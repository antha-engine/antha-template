import {BodyType, ShapeType, type BaseEntity2d, type ViewCreation2d} from '@antha/entity-2d';
import {Graphics} from '@antha/graphics-2d';
import {isGamepadDeviceKey} from '@antha/input';
import {
    extractMultiplayerPlayerIdParts,
    multiplayerPlayerIdShape,
    type MultiplayerPlayerId,
} from '@antha/multiplayer-core';
import {LocalPlayerPosition, selectItemByHash, StableMath} from '@antha/util';
import {assertWrap, check} from '@augment-vir/assert';
import {
    clamp,
    getObjectTypedEntries,
    getObjectTypedValues,
    type AtLeastTuple,
} from '@augment-vir/common';
import {getGamepads} from 'input-device-handler';
import {defineShape, optionalShape} from 'object-shape-tester';
import {GameAudioKey, playGameAudio} from '../audio/game-audio.js';
import {defineEntity} from '../game-state/game-entity.mod.js';
import {WorldBoundsEntity} from '../game-state/world-bounds.entity.js';

export const playerRadius = 18;

const playerSpeedPxPerSecond = 600;
const playerBounceSpeedPxPerSecond = 3000;
/** How long it takes momentum to fade to about a third of its speed. */
const playerMomentumDecayMs = 40;

const playerColorPalette = [
    '#14d7fe',
    '#30d158',
    '#ff9f0a',
    '#ff2d55',
    '#bf5af2',
    '#ffd60a',
    '#0067a5',
    '#be0032',
    '#008856',
    '#b3446c',
    '#8db600',
    '#264653',
    '#f99379',
    '#604e97',
    '#a66a00',
    '#848482',
] as const satisfies Readonly<AtLeastTuple<string, 4>>;

const playerCollisionAudio = [
    GameAudioKey.PlayerCollisionOne,
    GameAudioKey.PlayerCollisionTwo,
    GameAudioKey.PlayerCollisionThree,
] as const satisfies ReadonlyArray<GameAudioKey>;

function selectPlayerColor({playerId}: Readonly<{playerId: MultiplayerPlayerId}>) {
    const playerIdParts = extractMultiplayerPlayerIdParts({
        playerId,
    });
    const firstColor = selectItemByHash({
        items: playerColorPalette,
        key: playerIdParts.clientId,
    });
    const firstColorIndex = playerColorPalette.indexOf(firstColor);
    const playerPositionIndex = getObjectTypedValues(LocalPlayerPosition).indexOf(
        playerIdParts.playerPosition,
    );

    return assertWrap.isDefined(
        playerColorPalette[(firstColorIndex + playerPositionIndex) % playerColorPalette.length],
    );
}

/**
 * The player's entity. Physics keeps it out of walls and other players; this class moves and
 * bounces it.
 */
export class PlayerEntity extends defineEntity({
    key: 'PlayerEntity',
    paramsShape: defineShape({
        playerId: multiplayerPlayerIdShape,
        /** The joystick direction this player is holding, no longer than 1. */
        moveDirection: optionalShape(
            {
                x: 0,
                y: 0,
            },
            {
                alsoUndefined: true,
            },
        ),
        /** The velocity that the controls added to the body in the last step. */
        controlVelocity: optionalShape(
            {
                x: 0,
                y: 0,
            },
            {
                alsoUndefined: true,
            },
        ),
        /** The rest of the body's velocity as of the last step: bounces and pushes from physics. */
        momentum: optionalShape(
            {
                x: 0,
                y: 0,
            },
            {
                alsoUndefined: true,
            },
        ),
    }),
    physics: {
        type: BodyType.Dynamic,
        motionLocks: {
            angularZ: true,
        },
        shapes: [
            {
                type: ShapeType.Circle,
                radius: playerRadius,
                material: {
                    friction: 0,
                    /** Walls never bounce. Players bounce off each other in `contactStart`. */
                    restitution: 0,
                },
            },
        ],
    },
    touchesSelf: true,
    touches: [
        WorldBoundsEntity,
    ],
}) {
    public override createView(): ViewCreation2d {
        return {
            view: new Graphics()
                .circle(0, 0, playerRadius)
                .fill({
                    color: selectPlayerColor({
                        playerId: this.params.playerId,
                    }),
                })
                .stroke({
                    color: '#eee',
                    width: 4,
                }),
        };
    }

    /**
     * Swaps last step's control velocity for the current one, leaving the rest of the body's
     * velocity to Box2D. Releasing the controls stops a player at once, while bounces carry on and
     * fade.
     */
    public override update() {
        const velocity = this.physics.getVelocity();
        const momentum = this.params.momentum ?? {
            x: 0,
            y: 0,
        };
        const lastControl = this.params.controlVelocity ?? {
            x: 0,
            y: 0,
        };
        const lastControlSquared = lastControl.x ** 2 + lastControl.y ** 2;
        /**
         * How much of last step's control velocity the body still has. A wall or player in the way
         * takes it away, and subtracting the full control then would push the player backwards.
         */
        const controlLeft = lastControlSquared
            ? clamp(
                  ((velocity.x - momentum.x) * lastControl.x +
                      (velocity.y - momentum.y) * lastControl.y) /
                      lastControlSquared,
                  {
                      min: 0,
                      max: 1,
                  },
              )
            : 0;
        const decay = StableMath.exp(
            -this.entityStore.stepDuration.milliseconds / playerMomentumDecayMs,
        );
        const stepSeconds = this.entityStore.stepDuration.milliseconds / 1000;
        const contacts = this.physics.getContacts();
        /**
         * Controls only close the gap to whatever the player touches. Pressing on into a wall sinks
         * the player into it a little, which also puts it off the line of other players there.
         */
        const newControl = contacts.reduce(
            (control, contact) => {
                const speedInto = -(control.x * contact.normal.x + control.y * contact.normal.y);
                const excessSpeed = speedInto - Math.max(contact.separation, 0) / stepSeconds;

                return excessSpeed > 0
                    ? {
                          x: control.x + contact.normal.x * excessSpeed,
                          y: control.y + contact.normal.y * excessSpeed,
                      }
                    : control;
            },
            {
                x: (this.params.moveDirection?.x ?? 0) * playerSpeedPxPerSecond,
                y: (this.params.moveDirection?.y ?? 0) * playerSpeedPxPerSecond,
            },
        );
        /**
         * Box2D pushes overlapping players apart along their centers, and two players lined up
         * along a wall are always a hair off its line. Each bounce would then tip them further off
         * it, until one ends up under the other. So momentum never carries a player away from a
         * wall, and a player that isn't steering away gets pulled back against it.
         */
        const newMomentum = contacts
            .filter((contact) => contact.otherBodyType === BodyType.Static)
            .reduce(
                (momentumLeft, contact) => {
                    const speedAway =
                        momentumLeft.x * contact.normal.x + momentumLeft.y * contact.normal.y;
                    const isSteeringAway =
                        newControl.x * contact.normal.x + newControl.y * contact.normal.y > 0;
                    const speedAwayChange =
                        Math.min(
                            speedAway,
                            isSteeringAway ? 0 : -Math.max(contact.separation, 0) / stepSeconds,
                        ) - speedAway;

                    return {
                        x: momentumLeft.x + contact.normal.x * speedAwayChange,
                        y: momentumLeft.y + contact.normal.y * speedAwayChange,
                    };
                },
                {
                    x: (velocity.x - lastControl.x * controlLeft) * decay,
                    y: (velocity.y - lastControl.y * controlLeft) * decay,
                },
            );

        this.params.momentum = newMomentum;
        this.params.controlVelocity = newControl;
        this.physics.setVelocity({
            x: newMomentum.x + newControl.x,
            y: newMomentum.y + newControl.y,
        });
    }

    public override contactStart(otherEntity: BaseEntity2d) {
        if (!(otherEntity instanceof PlayerEntity)) {
            return;
        }

        const position = this.physics.getPosition();
        const otherPosition = otherEntity.physics.getPosition();
        const away = {
            x: position.x - otherPosition.x,
            y: position.y - otherPosition.y,
        };
        const distance = StableMath.hypot([
            away.x,
            away.y,
        ]);
        /** Players at the exact same spot still need to push apart, in opposite directions. */
        const direction = distance
            ? {
                  x: away.x / distance,
                  y: away.y / distance,
              }
            : {
                  x: this.params.playerId < otherEntity.params.playerId ? -1 : 1,
                  y: 0,
              };

        const bounce = {
            x: direction.x * playerBounceSpeedPxPerSecond,
            y: direction.y * playerBounceSpeedPxPerSecond,
        };
        const mass = this.physics.getMass();

        this.physics.applyImpulse({
            x: bounce.x * mass,
            y: bounce.y * mass,
        });
        /** Keeps `update()` from mistaking the bounce for control velocity. */
        this.params.momentum = {
            x: (this.params.momentum?.x ?? 0) + bounce.x,
            y: (this.params.momentum?.y ?? 0) + bounce.y,
        };

        /** Both players get this hook, but the pair should only make one sound. */
        if (this.params.playerId < otherEntity.params.playerId) {
            const collisionAudio = assertWrap.isDefined(
                playerCollisionAudio[
                    Math.floor(this.state.seededRandom.next() * playerCollisionAudio.length)
                ],
            );

            void playGameAudio(this.state, collisionAudio);
        }

        this.vibrateController();
    }

    protected vibrateController() {
        const localClientId = this.state.multiplayerP2pLockStep.multiplayerController.getClientId();
        const playerIdParts = extractMultiplayerPlayerIdParts({
            playerId: this.params.playerId,
        });

        if (!localClientId || playerIdParts.clientId !== localClientId) {
            return;
        }

        const gamepadKey = getObjectTypedEntries(this.state.devicePlayerMap || {})
            .map(
                ([
                    deviceKey,
                    playerPosition,
                ]) => {
                    return playerPosition === playerIdParts.playerPosition &&
                        isGamepadDeviceKey(deviceKey)
                        ? deviceKey
                        : undefined;
                },
            )
            .find(check.isDefined);
        const gamepad = gamepadKey ? getGamepads()[gamepadKey] : undefined;

        if (!gamepad?.vibrationActuator) {
            return;
        }

        void gamepad.vibrationActuator
            .playEffect('dual-rumble', {
                duration: 100,
                strongMagnitude: 0.5,
                weakMagnitude: 0.5,
            })
            .catch(() => {});
    }
}
