import {AssetLoader} from '@antha/asset';
import {AnthaEngine} from '@antha/engine';
import {createMockPixi} from '@antha/graphics-2d';
import {
    InputDeviceHandler,
    InputDeviceKey,
    InputDeviceType,
    InputDirection,
    type RawInputs,
} from '@antha/input';
import {createMultiplayerPlayerId, emptyApiAndRoomConnectionState} from '@antha/multiplayer-core';
import {
    MultiplayerControllerFrameEvent,
    P2pLockStepMultiplayerController,
} from '@antha/multiplayer-p2p-lock-step';
import {assert, assertWrap} from '@augment-vir/assert';
import {typedObjectFromEntries} from '@augment-vir/common';
import {describe, it} from '@augment-vir/test';
import {gameAudio, GameAudioKey} from '../audio/game-audio.js';
import {PlayerEntity} from '../player/player.entity.js';
import {joinGamepadInput} from './default-bindings.js';
import {createEntityStore} from './game-entity.mod.js';
import {type FullGameState} from './game-state.js';
import {gameUpdateMod} from './game-update.mod.js';
import {MultiplayerPacketType, type MultiplayerPacket} from './multiplayer-packet.js';
import {createDefaultGameSaveState} from './save-data.js';

function createConnectedGameUpdateEngine(initState: Readonly<Partial<FullGameState>>) {
    const controller = new P2pLockStepMultiplayerController<MultiplayerPacket>({
        gameId: 'antha-template-game-update-test',
    });
    const sentPackets: MultiplayerPacket[] = [];

    controller.listen(MultiplayerControllerFrameEvent, ({detail}) => {
        sentPackets.push(
            ...detail.packets.map(({packet}) => {
                return packet;
            }),
        );
    });
    controller.startSingleplayer();

    const engine = new AnthaEngine<
        FullGameState & {
            hasStartedInitialGame: boolean;
        }
    >({
        hostElement: document.createElement('div'),
        initState: {
            hasStartedInitialGame: true,
            multiplayerP2pLockStep: {
                connectionState: emptyApiAndRoomConnectionState,
                multiplayerController: controller,
            },
            pixi: {
                pixiApplication: createMockPixi(),
            },
            players: {},
            ...initState,
        },
        mods: [
            gameUpdateMod,
        ],
    });

    return {
        controller,
        engine,
        localClientId: assertWrap.isDefined(controller.getClientId()),
        sentPackets,
    };
}

describe(gameUpdateMod.modName, () => {
    it('syncs the saved joystick dead zone to the input device handler', async () => {
        const deviceHandler = new InputDeviceHandler({
            globalDeadZone: 0.2,
            startLoopImmediately: false,
        });
        const engine = new AnthaEngine<FullGameState>({
            hostElement: document.createElement('div'),
            initState: {
                deviceHandler,
                saveState: {
                    ...createDefaultGameSaveState(),
                    joystickDeadZone: 0.6,
                },
            },
            mods: [
                gameUpdateMod,
            ],
        });

        try {
            await engine.runSingleTick();

            assert.strictEquals(deviceHandler.globalDeadZone, 0.6);
        } finally {
            await engine.reset();
        }
    });

    it('only lets joined local players use menus', async () => {
        const engine = new AnthaEngine<FullGameState>({
            hostElement: document.createElement('div'),
            initState: {
                devicePlayerMap: {
                    [0]: 2,
                },
            },
            mods: [
                gameUpdateMod,
            ],
        });

        try {
            await engine.runSingleTick();

            assert.deepEquals(engine.state.allowedPlayerMenuNavigation, {
                [2]: true,
            });
        } finally {
            await engine.reset();
        }
    });

    it('waits for the first player to join before starting music', async () => {
        const engine = new AnthaEngine<FullGameState>({
            hostElement: document.createElement('div'),
            initState: {
                devicePlayerMap: {},
            },
            mods: [
                gameUpdateMod,
            ],
        });

        try {
            await engine.runSingleTick();
            const audioBeforeJoin = engine.state.currentBackgroundAudio;

            engine.state.devicePlayerMap = {
                [0]: 1,
            };
            await engine.runSingleTick();

            assert.deepEquals(
                {
                    audioAfterJoin: engine.state.currentBackgroundAudio,
                    audioBeforeJoin,
                },
                {
                    audioAfterJoin: gameAudio[GameAudioKey.GameMusic],
                    audioBeforeJoin: undefined,
                },
            );
        } finally {
            await engine.reset();
        }
    });

    it('spawns a player for a gamepad past the first four', async () => {
        const gamepadKey = 4;
        const {controller, engine, sentPackets} = createConnectedGameUpdateEngine({
            currentInputDevices: {
                [gamepadKey]: {
                    deviceKey: gamepadKey,
                    deviceName: 'test gamepad',
                    deviceType: InputDeviceType.Gamepad,
                },
            },
            devicePlayerMap: {},
            rawInputs: {
                [gamepadKey]: {
                    [joinGamepadInput]: {
                        consumedBy: undefined,
                        deviceKey: gamepadKey,
                        deviceName: 'test gamepad',
                        deviceType: InputDeviceType.Gamepad,
                        direction: InputDirection.Positive,
                        duration: {
                            milliseconds: 0,
                        },
                        inputName: joinGamepadInput,
                        inputValue: 1,
                        isIgnoredByConsumer: false,
                        mapped: {
                            deviceName: 'test gamepad',
                            gamepadBrand: undefined,
                            inputName: joinGamepadInput,
                        },
                    },
                },
            } satisfies RawInputs,
        });

        try {
            await engine.runSingleTick();
            controller.runFrame();

            assert.deepEquals(
                {
                    devicePlayerMap: engine.state.devicePlayerMap,
                    sentPackets,
                },
                {
                    devicePlayerMap: {
                        [gamepadKey]: 1,
                    },
                    sentPackets: [
                        {
                            playerPosition: 1,
                            type: MultiplayerPacketType.SpawnPlayer,
                        },
                    ],
                },
            );
        } finally {
            controller.destroy();
            await engine.reset();
        }
    });

    it('removes local players whose device is gone', async () => {
        const {controller, engine, localClientId, sentPackets} = createConnectedGameUpdateEngine({
            devicePlayerMap: {
                [InputDeviceKey.Keyboard]: 1,
            },
        });
        const entityStore = await createEntityStore({
            assetLoader: new AssetLoader(),
            pixi: createMockPixi(),
            state: engine.state,
        });
        const players = await Promise.all(
            [
                1,
                2,
            ].map(async (playerPosition) => {
                const playerEntity = await entityStore.addEntity(PlayerEntity, {
                    params: {
                        playerId: createMultiplayerPlayerId({
                            clientId: localClientId,
                            playerPosition,
                        }),
                    },
                    position: {
                        x: 100 * playerPosition,
                        y: 100,
                    },
                });

                return [
                    playerEntity.params.playerId,
                    {
                        clientId: localClientId,
                        playerEntity,
                        playerPosition,
                    },
                ] as const;
            }),
        );

        engine.state.players = typedObjectFromEntries(players);

        try {
            await engine.runSingleTick();
            controller.runFrame();

            assert.deepEquals(sentPackets, [
                {
                    playerPosition: 2,
                    type: MultiplayerPacketType.DespawnPlayer,
                },
            ]);
        } finally {
            controller.destroy();
            await engine.reset();
        }
    });
});
