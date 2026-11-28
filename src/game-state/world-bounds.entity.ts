import {BodyType, ShapeType} from '@antha/entity-2d';
import {defineEntity} from './game-entity.mod.js';
import {gameWorldSize} from './game-world.js';

const wallThickness = 200;

/** Invisible walls around the game world that keep every physics body on screen. */
export class WorldBoundsEntity extends defineEntity({
    key: 'WorldBoundsEntity',
    physics: {
        type: BodyType.Static,
        shapes: [
            {
                type: ShapeType.Box,
                width: gameWorldSize.width,
                height: wallThickness,
                offset: {
                    x: gameWorldSize.width / 2,
                    y: -wallThickness / 2,
                },
            },
            {
                type: ShapeType.Box,
                width: gameWorldSize.width,
                height: wallThickness,
                offset: {
                    x: gameWorldSize.width / 2,
                    y: gameWorldSize.height + wallThickness / 2,
                },
            },
            {
                type: ShapeType.Box,
                width: wallThickness,
                height: gameWorldSize.height,
                offset: {
                    x: -wallThickness / 2,
                    y: gameWorldSize.height / 2,
                },
            },
            {
                type: ShapeType.Box,
                width: wallThickness,
                height: gameWorldSize.height,
                offset: {
                    x: gameWorldSize.width + wallThickness / 2,
                    y: gameWorldSize.height / 2,
                },
            },
        ],
    },
}) {}
