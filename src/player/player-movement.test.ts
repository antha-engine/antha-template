import {AssetLoader} from '@antha/asset';
import {createMockPixi} from '@antha/graphics-2d';
import {createMultiplayerPlayerId, emptyApiAndRoomConnectionState} from '@antha/multiplayer-core';
import {
    MultiplayerControllerFrameEvent,
    P2pLockStepMultiplayerController,
} from '@antha/multiplayer-p2p-lock-step';
import {assert, assertWrap} from '@augment-vir/assert';
import {describe, it} from '@augment-vir/test';
import {createEntityStore} from '../game-state/game-entity.mod.js';
import {GameMenuKey, type FullGameState} from '../game-state/game-state.js';
import {MultiplayerPacketType, type MultiplayerPacket} from '../game-state/multiplayer-packet.js';
import {moveLocalPlayers} from './player-movement.js';
import {PlayerEntity} from './player.entity.js';

async function createMovingPlayerState(moveDirection: PlayerEntity['params']['moveDirection']) {
    const controller = new P2pLockStepMultiplayerController<MultiplayerPacket>({
        gameId: 'antha-template-player-movement-test',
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

    const localClientId = assertWrap.isDefined(controller.getClientId());
    const state: Partial<FullGameState> = {
        multiplayerP2pLockStep: {
            connectionState: emptyApiAndRoomConnectionState,
            multiplayerController: controller,
        },
    };
    const entityStore = await createEntityStore({
        assetLoader: new AssetLoader(),
        pixi: createMockPixi(),
        state,
    });
    const playerEntity = await entityStore.addEntity(PlayerEntity, {
        params: {
            moveDirection,
            playerId: createMultiplayerPlayerId({
                clientId: localClientId,
                playerPosition: 1,
            }),
        },
        position: {
            x: 100,
            y: 100,
        },
    });

    state.players = {
        [playerEntity.params.playerId]: {
            clientId: localClientId,
            playerEntity,
            playerPosition: 1,
        },
    };

    return {
        controller,
        localClientId,
        sentPackets,
        state,
    };
}

describe(moveLocalPlayers.name, () => {
    it('clears a held direction while a menu is open', async () => {
        const {controller, localClientId, sentPackets, state} = await createMovingPlayerState({
            x: 1,
            y: 0,
        });

        state.menuState = {
            menuHistory: [
                GameMenuKey.Pause,
            ],
            openedBy: undefined,
        };

        try {
            moveLocalPlayers({
                localClientId,
                state,
            });
            controller.runFrame();

            assert.deepEquals(sentPackets, [
                {
                    direction: undefined,
                    playerPosition: 1,
                    type: MultiplayerPacketType.PlayerMovement,
                },
            ]);
        } finally {
            controller.destroy();
        }
    });

    it('sends nothing while the direction is unchanged', async () => {
        const {controller, localClientId, sentPackets, state} =
            await createMovingPlayerState(undefined);

        try {
            moveLocalPlayers({
                localClientId,
                state,
            });
            controller.runFrame();

            assert.isLengthExactly(sentPackets, 0);
        } finally {
            controller.destroy();
        }
    });
});
