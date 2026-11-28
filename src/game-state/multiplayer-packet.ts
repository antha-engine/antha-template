import {type EntitySnapshot2d} from '@antha/entity-2d';
import {
    createMultiplayerPlayerId,
    extractMultiplayerPlayerIdParts,
    type ClientId,
} from '@antha/multiplayer-core';
import {type MultiplayerFramePacket} from '@antha/multiplayer-p2p-lock-step';
import {check} from '@augment-vir/assert';
import {
    filterObject,
    getObjectTypedValues,
    removeUndefinedValues,
    SeededRandom,
    typedObjectFromEntries,
    type Coords,
    type MaybePromise,
    type SeededRandomState,
} from '@augment-vir/common';
import {PlayerEntity, playerRadius} from '../player/player.entity.js';
import {type FullGameState} from './game-state.js';
import {clampToGameWorld, gameWorldSize} from './game-world.js';
import {WorldBoundsEntity} from './world-bounds.entity.js';

/**
 * The most players a single peer may own. Bounds how many physics bodies one peer can make every
 * other peer create.
 */
export const maxPlayersPerClient = 16;

export enum MultiplayerPacketType {
    /** Removes a single local player that dropped out. */
    DespawnPlayer = 'despawn-player',
    /** Removes every player owned by a peer has left the session. */
    DespawnPlayers = 'despawn-players',
    /** Sets the direction a single player is holding. */
    PlayerMovement = 'player-movement',
    /** Creates a player, triggered by a new local controller joining. */
    SpawnPlayer = 'spawn-player',
}

/** Carries a complete entity and random-state snapshot to a newly connected peer. */
export type MultiplayerStateForSync = {
    /** Leaves out `physicsState`, which isn't JSON. */
    entities: Omit<EntitySnapshot2d, 'physicsState'>;
    randomState: SeededRandomState;
};

/** Defines every action payload peers may send through the lock-step controller. */
export type MultiplayerPacket =
    | {
          type: MultiplayerPacketType.PlayerMovement;
          playerPosition: number;
          direction: Coords | undefined;
      }
    | {
          type: MultiplayerPacketType.SpawnPlayer;
          playerPosition: number;
      }
    | {
          type: MultiplayerPacketType.DespawnPlayer;
          playerPosition: number;
      }
    | {
          type: MultiplayerPacketType.DespawnPlayers;
          clientId: ClientId;
      };

/** Creates a serializable snapshot so a joining player can match the current game. */
export function createStateSync(state: Partial<FullGameState>): MultiplayerStateForSync {
    if (!state.seededRandom) {
        throw new Error('Missing seeded random: cannot sync multiplayer state.');
    } else if (state.entityStore) {
        return {
            entities: state.entityStore.createSnapshot(),
            randomState: state.seededRandom.exportState(),
        };
    } else {
        throw new Error('Missing entity store: cannot sync multiplayer state.');
    }
}

/**
 * Replaces a peer's entities and random state with the host's. Every peer runs this, the host
 * included, so each one rebuilds its entities the same way.
 */
export async function loadStateSync({
    state,
    stateSync,
}: Readonly<{
    state: Partial<FullGameState>;
    stateSync: Readonly<MultiplayerStateForSync>;
}>) {
    if (!state.entityStore) {
        throw new Error('Cannot load multiplayer state: no entity store exists.');
    }

    state.seededRandom = SeededRandom.fromState(stateSync.randomState);
    state.entityStore.registerEntities({
        entities: [
            PlayerEntity,
            WorldBoundsEntity,
        ],
    });

    state.players = typedObjectFromEntries(
        (await state.entityStore.loadSnapshot(stateSync.entities)).entities
            .filter((entity) => entity instanceof PlayerEntity)
            .map((playerEntity) => {
                const playerIdParts = extractMultiplayerPlayerIdParts({
                    playerId: playerEntity.params.playerId,
                });

                return [
                    playerEntity.params.playerId,
                    {
                        clientId: playerIdParts.clientId,
                        playerEntity,
                        playerPosition: playerIdParts.playerPosition,
                    },
                ] as const;
            }),
    );
}

export const multiplayerPacketHandlers = {
    [MultiplayerPacketType.DespawnPlayer]({detail, state}) {
        const playerId = createMultiplayerPlayerId({
            clientId: detail.sourceClientId,
            playerPosition: detail.packet.playerPosition,
        });

        state.players?.[playerId]?.playerEntity.immediatelyDestroy();
        state.players = removeUndefinedValues(
            filterObject(state.players || {}, (existingPlayerId) => {
                return existingPlayerId !== playerId;
            }),
        );
    },
    [MultiplayerPacketType.DespawnPlayers]({detail, state}) {
        getObjectTypedValues(state.players || {}).forEach((player) => {
            if (player.clientId !== detail.packet.clientId) {
                /** Only despawn players for the disconnected peer. */
                return;
            }
            player.playerEntity.immediatelyDestroy();
        });
        state.players = removeUndefinedValues(
            filterObject(state.players || {}, (_playerId, player) => {
                return player.clientId !== detail.packet.clientId;
            }),
        );
    },
    [MultiplayerPacketType.PlayerMovement]({detail, state}) {
        const playerId = createMultiplayerPlayerId({
            clientId: detail.sourceClientId,
            playerPosition: detail.packet.playerPosition,
        });
        const player = state.players?.[playerId];

        if (!player) {
            throw new Error(`Cannot move player '${playerId}'. Player does not exist.`);
        } else if (player.clientId !== detail.sourceClientId) {
            throw new Error(
                `Cannot move player '${playerId}'. Player owner does not match source.`,
            );
        }

        player.playerEntity.params.moveDirection = validateMoveDirection(detail.packet.direction);
    },
    async [MultiplayerPacketType.SpawnPlayer]({detail, state}) {
        const playerId = createMultiplayerPlayerId({
            clientId: detail.sourceClientId,
            playerPosition: detail.packet.playerPosition,
        });

        if (state.players?.[playerId]) {
            return;
        } else if (!state.entityStore) {
            throw new Error('Cannot add player: no entity store exists.');
        } else if (
            getObjectTypedValues(state.players || {}).filter((player) => {
                return player.clientId === detail.sourceClientId;
            }).length >= maxPlayersPerClient
        ) {
            throw new Error(
                `Cannot add player '${playerId}': its peer already has the most players allowed.`,
            );
        }

        const playerEntity = await state.entityStore.addEntity(PlayerEntity, {
            params: {
                playerId,
            },
            position: createRandomPlayerPosition(state),
        });

        state.players = {
            ...state.players,
            [playerId]: {
                clientId: detail.sourceClientId,
                playerEntity,
                playerPosition: detail.packet.playerPosition,
            },
        };
    },
} satisfies Readonly<{
    [PacketType in MultiplayerPacketType]: (
        params: Readonly<{
            detail: Readonly<
                MultiplayerFramePacket<
                    Extract<
                        MultiplayerPacket,
                        {
                            type: PacketType;
                        }
                    >
                >
            >;
            state: Partial<FullGameState>;
        }>,
    ) => MaybePromise<void>;
}> as Readonly<
    Record<
        MultiplayerPacketType,
        (
            params: Readonly<{
                detail: Readonly<MultiplayerFramePacket<MultiplayerPacket>>;
                state: Partial<FullGameState>;
            }>,
        ) => MaybePromise<void>
    >
>;

/** Peers send directions, so reject anything that isn't a finite vector and cap its length at 1. */
function validateMoveDirection(direction: unknown) {
    if (direction == undefined) {
        return undefined;
    } else if (
        !check.isObject(direction) ||
        !check.hasKeys(direction, [
            'x',
            'y',
        ]) ||
        !check.isNumber(direction.x) ||
        !check.isNumber(direction.y) ||
        !Number.isFinite(direction.x) ||
        !Number.isFinite(direction.y)
    ) {
        throw new Error('Cannot move player: invalid direction.');
    }

    const magnitude = Math.hypot(direction.x, direction.y);

    return magnitude > 1
        ? {
              x: direction.x / magnitude,
              y: direction.y / magnitude,
          }
        : {
              x: direction.x,
              y: direction.y,
          };
}

function createRandomPlayerPosition(state: Partial<FullGameState>) {
    if (state.seededRandom) {
        return clampToGameWorld({
            edgeOffset: playerRadius,
            position: {
                x: state.seededRandom.next() * gameWorldSize.width,
                y: state.seededRandom.next() * gameWorldSize.height,
            },
        });
    } else {
        throw new Error('Cannot create player position: seeded random is missing.');
    }
}
