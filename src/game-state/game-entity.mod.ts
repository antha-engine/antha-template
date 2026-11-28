import {type AnthaAudioState} from '@antha/audio';
import {createAnthaEntity2dSuite} from '@antha/entity-2d';
import {type AnthaInputBindingsModState} from '@antha/input';
import {type AnthaMultiplayerP2pLockStepState} from '@antha/multiplayer-p2p-lock-step';
import {type GameState} from './game-state.js';
import {type MultiplayerPacket} from './multiplayer-packet.js';

type GameEntityState = GameState &
    AnthaAudioState &
    Pick<AnthaInputBindingsModState, 'currentInputDevices' | 'devicePlayerMap'> &
    AnthaMultiplayerP2pLockStepState<MultiplayerPacket>;

/** Entity data updates run in `multiplayerLockstepMod` so every peer simulates the same frames. */
export const {createEntityStore, defineEntity, entityKeys, updateEntitiesMod, defineLogicEntity} =
    createAnthaEntity2dSuite<GameEntityState>({
        disableEntityUpdate: true,
        physics: {
            /** Makes a player about one meter wide, the size range Box2D is tuned for. */
            pixelsPerMeter: 36,
        },
    });
