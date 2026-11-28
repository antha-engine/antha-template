import {defineAnthaMod} from '@antha/engine';
import {claimPlayerDevices} from '@antha/input';
import {arrayToObject, getObjectTypedKeys, getObjectTypedValues} from '@augment-vir/common';
import {gameAudio, GameAudioKey} from '../audio/game-audio.js';
import {moveLocalPlayers} from '../player/player-movement.js';
import {joinInputs} from './default-bindings.js';
import {type FullGameState} from './game-state.js';
import {MultiplayerPacketType, type MultiplayerPacket} from './multiplayer-packet.js';
import {startLocalGame} from './multiplayer-session.js';

/** Local players can use menus once they've joined. */
function getAllowedPlayerMenuNavigation(
    state: Readonly<Pick<Partial<FullGameState>, 'devicePlayerMap'>>,
) {
    return arrayToObject(getObjectTypedValues(state.devicePlayerMap || {}), (playerPosition) => {
        return {
            key: playerPosition,
            value: true,
        };
    });
}

/** Coordinates game state and local players. */
export const gameUpdateMod = defineAnthaMod<
    FullGameState & {
        hasStartedInitialGame: boolean;
    }
>({
    modName: 'game-update',
    async execute({state}) {
        if (state.saveState) {
            if (state.deviceHandler) {
                state.deviceHandler.globalDeadZone = state.saveState.joystickDeadZone;
            }

            state.audioChannelVolume = {
                channels: state.saveState.volume,
                master: state.saveState.masterVolume,
            };
        }

        state.allowedPlayerMenuNavigation = getAllowedPlayerMenuNavigation(state);

        if (
            !state.currentBackgroundAudio &&
            getObjectTypedKeys(state.devicePlayerMap || {}).length
        ) {
            state.currentBackgroundAudio = gameAudio[GameAudioKey.GameMusic];
        }

        if (!state.multiplayerP2pLockStep || !state.pixi?.pixiApplication?.screen) {
            return;
        }

        const localClientId = state.multiplayerP2pLockStep.multiplayerController.getClientId();

        if (localClientId) {
            const joinedPlayerPositions = claimPlayerDevices({
                joinInputs,
                state,
            });

            const claimedPlayerPositions = getObjectTypedValues(state.devicePlayerMap || {});
            /**
             * Players whose device was unplugged or dropped out. This repeats every frame until the
             * despawn lands, which is harmless because a repeated despawn does nothing.
             */
            const unclaimedPlayerPositions = getObjectTypedValues(state.players || {})
                .filter((player) => {
                    return (
                        player.clientId === localClientId &&
                        !claimedPlayerPositions.includes(player.playerPosition)
                    );
                })
                .map((player) => {
                    return player.playerPosition;
                });

            if (joinedPlayerPositions.length || unclaimedPlayerPositions.length) {
                state.multiplayerP2pLockStep.multiplayerController.act([
                    ...unclaimedPlayerPositions.map((playerPosition) => {
                        return {
                            playerPosition,
                            type: MultiplayerPacketType.DespawnPlayer,
                        } satisfies MultiplayerPacket;
                    }),
                    ...joinedPlayerPositions.map((playerPosition) => {
                        return {
                            playerPosition,
                            type: MultiplayerPacketType.SpawnPlayer,
                        } satisfies MultiplayerPacket;
                    }),
                ]);
            }

            moveLocalPlayers({
                localClientId,
                state,
            });
        }

        if (!state.hasStartedInitialGame && state.entityStore) {
            await startLocalGame(state);
            state.hasStartedInitialGame = true;
        }
    },
});
