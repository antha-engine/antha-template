import {AssetLoader} from '@antha/asset';
import {
    AnthaEngine,
    ModExecutionTriggerType,
    type ModExecuteParams,
    type ModInstanceId,
} from '@antha/engine';
import {type EntityStore2d} from '@antha/entity-2d';
import {createMockPixi} from '@antha/graphics-2d';
import {
    createMultiplayerPlayerId,
    emptyApiAndRoomConnectionState,
    type ClientId,
} from '@antha/multiplayer-core';
import {P2pLockStepMultiplayerController} from '@antha/multiplayer-p2p-lock-step';
import {assert, assertWrap, check} from '@augment-vir/assert';
import {
    applyBrand,
    awaitedForEach,
    createArray,
    SeededRandom,
    type AnyObject,
} from '@augment-vir/common';
import {describe, it} from '@augment-vir/test';
import {Graphics} from 'pixi.js';
import {createEntityStore} from '../game-state/game-entity.mod.js';
import {type FullGameState, type GameState} from '../game-state/game-state.js';
import {gameWorldSize} from '../game-state/game-world.js';
import {type MultiplayerPacket} from '../game-state/multiplayer-packet.js';
import {WorldBoundsEntity} from '../game-state/world-bounds.entity.js';
import {
    firstPlayerPosition,
    playerColorPalette,
    PlayerEntity,
    playerRadius,
} from './player.entity.js';

const localClientId = applyBrand<ClientId>('c_blue');

const playerIds = {
    blue: createMultiplayerPlayerId({
        clientId: localClientId,
        playerPosition: 1,
    }),
    green: createMultiplayerPlayerId({
        clientId: applyBrand<ClientId>('c_green'),
        playerPosition: 2,
    }),
};

function createEntityUpdateParams<State extends AnyObject>({
    msSinceLastExecute,
    state,
}: Readonly<{
    msSinceLastExecute: number;
    state: Partial<State>;
}>) {
    const engine = new AnthaEngine();

    return {
        currentTick: 0,
        engine,
        executionTrigger: {
            type: ModExecutionTriggerType.Tick,
        },
        hostElement: document.createElement('div'),
        lastExecution: undefined,
        modInstanceId: applyBrand<ModInstanceId>('player-entity-test'),
        msSinceLastExecute,
        state,
        ticksSinceLastExecute: 0,
        trigger: undefined,
    } satisfies ModExecuteParams<State>;
}

async function createPlayerEntityStore({
    isMultiplayerRoomConnected = false,
}: Readonly<{
    isMultiplayerRoomConnected?: boolean | undefined;
}> = {}) {
    const controller = new P2pLockStepMultiplayerController<MultiplayerPacket>({
        gameId: 'player-collision-test',
    });

    controller.startSingleplayer();
    if (isMultiplayerRoomConnected) {
        Object.defineProperty(controller, 'roomId', {
            configurable: true,
            get() {
                return 'test-room';
            },
        });
    }
    const state = {
        menuState: undefined,
        players: {},
        saveState: undefined,
        seededRandom: SeededRandom.fromSeed('player collision test'),
        multiplayerP2pLockStep: {
            connectionState: emptyApiAndRoomConnectionState,
            multiplayerController: controller,
        },
    } satisfies Pick<GameState, 'menuState' | 'players' | 'saveState' | 'seededRandom'> &
        Pick<FullGameState, 'multiplayerP2pLockStep'>;

    return {
        controller,
        entityStore: await createEntityStore({
            assetLoader: new AssetLoader(),
            pixi: createMockPixi(),
            state,
        }),
        state,
    };
}

async function addOverlappingPlayers(entityStore: EntityStore2d) {
    return {
        blue: await entityStore.addEntity(PlayerEntity, {
            params: {
                playerId: playerIds.blue,
            },
            position: {
                x: 100,
                y: 100,
            },
        }),
        green: await entityStore.addEntity(PlayerEntity, {
            params: {
                playerId: playerIds.green,
            },
            position: {
                x: 100 + playerRadius,
                y: 100,
            },
        }),
    };
}

async function runSteps<State extends AnyObject>({
    count,
    entityStore,
    state,
}: Readonly<{
    count: number;
    entityStore: EntityStore2d;
    state: Partial<State>;
}>) {
    await awaitedForEach(
        createArray(count, () => undefined),
        async () => {
            await entityStore.updateAllEntities(
                createEntityUpdateParams({
                    msSinceLastExecute: 0,
                    state,
                }),
            );
        },
    );
}

describe('player collisions', () => {
    it('gives local players distinct colors until the palette wraps', async () => {
        const {controller, entityStore} = await createPlayerEntityStore();

        try {
            const playerColors = await Promise.all(
                createArray(playerColorPalette.length + 1, (index) => {
                    return index + firstPlayerPosition;
                }).map(async (playerPosition, index) => {
                    const player = await entityStore.addEntity(PlayerEntity, {
                        params: {
                            playerId: createMultiplayerPlayerId({
                                clientId: localClientId,
                                playerPosition,
                            }),
                        },
                        position: {
                            x: 100 + index * playerRadius * 3,
                            y: 100,
                        },
                    });

                    assert.instanceOf(player.view, Graphics);
                    const fillStyle = assertWrap.isDefined(player.view.context.instructions[0]).data
                        .style;

                    return check.isNumber(fillStyle) ? fillStyle : fillStyle.color;
                }),
            );

            assert.strictEquals(new Set(playerColors).size, playerColorPalette.length);
            assert.strictEquals(playerColors.at(-1), playerColors[0]);
        } finally {
            controller.destroy();
        }
    });

    it('copies body positions to views when rendering', async () => {
        const {controller, entityStore, state} = await createPlayerEntityStore();

        try {
            const player = await entityStore.addEntity(PlayerEntity, {
                params: {
                    playerId: playerIds.blue,
                },
                position: {
                    x: 100,
                    y: 100,
                },
            });

            player.physics.setPosition({
                x: 200,
                y: 300,
            });
            await entityStore.renderAllEntities(
                createEntityUpdateParams({
                    msSinceLastExecute: 0,
                    state,
                }),
            );

            assert.deepEquals(
                {
                    x: player.view.x,
                    y: player.view.y,
                },
                {
                    x: 200,
                    y: 300,
                },
            );
        } finally {
            controller.destroy();
        }
    });

    it('pushes overlapping players apart', async () => {
        const {controller, entityStore, state} = await createPlayerEntityStore();

        try {
            const players = await addOverlappingPlayers(entityStore);
            const expectedSeededRandom = state.seededRandom.clone();

            expectedSeededRandom.next();

            await entityStore.updateAllEntities(
                createEntityUpdateParams({
                    msSinceLastExecute: 0,
                    state,
                }),
            );

            assert.isBelow(players.blue.physics.getPosition().x, 100);
            assert.isAbove(players.green.physics.getPosition().x, 100 + playerRadius);
            assert.deepEquals(state.seededRandom.exportState(), expectedSeededRandom.exportState());
        } finally {
            controller.destroy();
        }
    });

    it('pushes overlapping players apart while in a multiplayer room', async () => {
        const {controller, entityStore, state} = await createPlayerEntityStore({
            isMultiplayerRoomConnected: true,
        });

        try {
            const players = await addOverlappingPlayers(entityStore);
            const expectedSeededRandom = state.seededRandom.clone();

            expectedSeededRandom.next();

            await entityStore.updateAllEntities(
                createEntityUpdateParams({
                    msSinceLastExecute: 20,
                    state,
                }),
            );

            assert.isBelow(players.blue.physics.getPosition().x, 100);
            assert.isAbove(players.green.physics.getPosition().x, 100 + playerRadius);
            assert.deepEquals(state.seededRandom.exportState(), expectedSeededRandom.exportState());
        } finally {
            controller.destroy();
        }
    });

    it('does not move players that only touch', async () => {
        const {controller, entityStore, state} = await createPlayerEntityStore();

        try {
            const bluePlayer = await entityStore.addEntity(PlayerEntity, {
                params: {
                    playerId: playerIds.blue,
                },
                position: {
                    x: 100,
                    y: 100,
                },
            });
            const greenPlayer = await entityStore.addEntity(PlayerEntity, {
                params: {
                    playerId: playerIds.green,
                },
                position: {
                    x: 100 + playerRadius * 2,
                    y: 100,
                },
            });

            await entityStore.updateAllEntities(
                createEntityUpdateParams({
                    msSinceLastExecute: 0,
                    state,
                }),
            );

            assert.deepEquals(
                {
                    blue: bluePlayer.physics.getPosition(),
                    green: greenPlayer.physics.getPosition(),
                },
                {
                    blue: {
                        x: 100,
                        y: 100,
                    },
                    green: {
                        x: 100 + playerRadius * 2,
                        y: 100,
                    },
                },
            );
        } finally {
            controller.destroy();
        }
    });

    it('stops as soon as its controls are released', async () => {
        const {controller, entityStore, state} = await createPlayerEntityStore();

        try {
            const player = await entityStore.addEntity(PlayerEntity, {
                params: {
                    playerId: playerIds.blue,
                },
                position: {
                    x: 500,
                    y: 500,
                },
            });

            player.params.moveDirection = {
                x: 1,
                y: 0,
            };
            await runSteps({
                count: 5,
                entityStore,
                state,
            });
            const heldVelocity = player.physics.getVelocity();
            player.params.moveDirection = undefined;
            await runSteps({
                count: 1,
                entityStore,
                state,
            });

            assert.deepEquals(
                {
                    heldVelocity,
                    releasedVelocity: player.physics.getVelocity(),
                },
                {
                    heldVelocity: {
                        x: 600,
                        y: 0,
                    },
                    releasedVelocity: {
                        x: 0,
                        y: 0,
                    },
                },
            );
        } finally {
            controller.destroy();
        }
    });

    it('bounces touching players a fixed distance apart, then stops them', async () => {
        const {controller, entityStore, state} = await createPlayerEntityStore();

        try {
            const players = await addOverlappingPlayers(entityStore);

            await runSteps({
                count: 60,
                entityStore,
                state,
            });

            /** The overlap itself pushes each player half a radius before the bounce adds more. */
            assert.isAbove(
                players.green.physics.getPosition().x - players.blue.physics.getPosition().x,
                230,
            );
            assert.isBelow(
                Math.max(
                    ...[
                        players.blue,
                        players.green,
                    ].map((player) => {
                        const velocity = player.physics.getVelocity();
                        return Math.abs(velocity.x) + Math.abs(velocity.y);
                    }),
                ),
                1,
            );
        } finally {
            controller.destroy();
        }
    });

    it('bounces a player straight back off another player in a corner', async () => {
        const {controller, entityStore, state} = await createPlayerEntityStore();

        try {
            await entityStore.addEntity(WorldBoundsEntity, {
                position: {
                    x: 0,
                    y: 0,
                },
            });
            const players = {
                cornered: await entityStore.addEntity(PlayerEntity, {
                    params: {
                        playerId: playerIds.green,
                        moveDirection: {
                            x: 1,
                            y: -1,
                        },
                    },
                    position: {
                        x: gameWorldSize.width - playerRadius,
                        y: playerRadius,
                    },
                }),
                pushing: await entityStore.addEntity(PlayerEntity, {
                    params: {
                        playerId: playerIds.blue,
                        moveDirection: {
                            x: 1,
                            y: 0,
                        },
                    },
                    position: {
                        x: gameWorldSize.width - 300,
                        y: playerRadius,
                    },
                }),
            };

            await runSteps({
                count: 1200,
                entityStore,
                state,
            });

            assert.isBelow(Math.abs(players.pushing.physics.getPosition().y - playerRadius), 0.01);
        } finally {
            controller.destroy();
        }
    });

    it('does not bounce off walls', async () => {
        const {controller, entityStore, state} = await createPlayerEntityStore();

        try {
            await entityStore.addEntity(WorldBoundsEntity, {
                position: {
                    x: 0,
                    y: 0,
                },
            });
            const player = await entityStore.addEntity(PlayerEntity, {
                params: {
                    playerId: playerIds.blue,
                },
                position: {
                    x: playerRadius * 2,
                    y: 100,
                },
            });

            player.params.moveDirection = {
                x: -1,
                y: 0,
            };
            await runSteps({
                count: 30,
                entityStore,
                state,
            });
            player.params.moveDirection = undefined;
            const releasedX = player.physics.getPosition().x;
            await runSteps({
                count: 30,
                entityStore,
                state,
            });

            /** Box2D eases a body out of the small overlap it allows with walls. */
            assert.isBelow(Math.abs(player.physics.getPosition().x - releasedX), 1);
        } finally {
            controller.destroy();
        }
    });

    it('keeps players inside the world bounds', async () => {
        const {controller, entityStore, state} = await createPlayerEntityStore();

        try {
            await entityStore.addEntity(WorldBoundsEntity, {
                position: {
                    x: 0,
                    y: 0,
                },
            });
            const player = await entityStore.addEntity(PlayerEntity, {
                params: {
                    playerId: playerIds.blue,
                },
                position: {
                    x: playerRadius * 2,
                    y: 100,
                },
            });

            player.physics.setVelocity({
                x: -2000,
                y: 0,
            });
            await awaitedForEach(
                createArray(30, () => undefined),
                async () => {
                    await entityStore.updateAllEntities(
                        createEntityUpdateParams({
                            msSinceLastExecute: 0,
                            state,
                        }),
                    );
                },
            );

            /** Box2D lets touching shapes overlap by a small slop distance. */
            assert.isAtLeast(player.physics.getPosition().x, playerRadius - 1);
        } finally {
            controller.destroy();
        }
    });
});
