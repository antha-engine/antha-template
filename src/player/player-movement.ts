import {getDirectionalInputVector} from '@antha/input';
import {getObjectTypedValues} from '@augment-vir/common';
import {type FullGameState} from '../game-state/game-state.js';
import {MultiplayerPacketType} from '../game-state/multiplayer-packet.js';
import {PlayerBinding} from './player-binding.js';

/** Converts each local player's active controls into synchronized movement actions. */
export function moveLocalPlayers({
    localClientId,
    state,
}: Readonly<{
    localClientId: FullGameState['multiplayerP2pLockStep']['multiplayerController']['clientId'];
    state: Partial<FullGameState>;
}>) {
    if (!state.multiplayerP2pLockStep) {
        throw new Error('Cannot queue local movement: missing multiplayer mod.');
    }

    if (!state.multiplayerP2pLockStep.multiplayerController.isConnected()) {
        if (state.menuState) {
            return;
        } else {
            throw new Error('Cannot queue local movement: not connected.');
        }
    }

    getObjectTypedValues(state.players || {}).forEach((player) => {
        if (player.clientId !== localClientId) {
            return;
        }

        /**
         * Movement packets persist, so an open menu must clear held directions instead of skipping
         * the packet.
         */
        const direction = state.menuState
            ? undefined
            : getDirectionalInputVector({
                  activeBindings: state.activeBindings?.[player.playerPosition],
                  bindingNames: {
                      down: PlayerBinding.PlayerDown,
                      left: PlayerBinding.PlayerLeft,
                      right: PlayerBinding.PlayerRight,
                      up: PlayerBinding.PlayerUp,
                  },
              });

        /**
         * Compares against the applied direction rather than the last sent one, so a direction
         * still in flight gets corrected once it lands and a state sync can't leave a stale cache.
         */
        if (
            (direction?.x ?? 0) === (player.playerEntity.params.moveDirection?.x ?? 0) &&
            (direction?.y ?? 0) === (player.playerEntity.params.moveDirection?.y ?? 0)
        ) {
            return;
        }

        state.multiplayerP2pLockStep?.multiplayerController.act({
            playerPosition: player.playerPosition,
            type: MultiplayerPacketType.PlayerMovement,
            direction,
        });
    });
}
