import {defineAnthaMod} from '@antha/engine';
import {
    findMatchingGamepadModel,
    getGamepadInputIcons,
    keyboardInputIcons,
} from '@antha/gamepad-type';
import {getUnclaimedDevices, InputDeviceType} from '@antha/input';
import {getObjectTypedValues} from '@augment-vir/common';
import {html} from 'element-vir';
import {type ViraIconSvg} from 'vira';
import {joinGamepadInput, joinKeyboardInput} from '../game-state/default-bindings.js';
import {type FullGameState} from '../game-state/game-state.js';
import {JoinPrompt} from './join-prompt.element.js';

/**
 * The join button's icons for each device that can still join, so a player sees their own
 * controller's button. Identical devices share one icon set.
 */
export function getJoinIconSets(
    state: Readonly<
        Pick<
            Partial<FullGameState>,
            'currentInputDevices' | 'devicePlayerMap' | 'gamepadBrandMap' | 'gamepadModelMap'
        >
    >,
) {
    return getUnclaimedDevices(state)
        .map((device): ReadonlyArray<ViraIconSvg> => {
            if (device.deviceType === InputDeviceType.Keyboard) {
                return keyboardInputIcons[joinKeyboardInput] || [];
            }

            return getGamepadInputIcons({
                ...findMatchingGamepadModel({
                    gamepad: device,
                    gamepadBrandMap: state.gamepadBrandMap,
                    gamepadModelMap: state.gamepadModelMap,
                }),
                input: joinGamepadInput,
            });
        })
        .filter((iconSet, index, iconSets) => {
            return (
                iconSet.length &&
                iconSets.findIndex((otherIconSet) => {
                    return (
                        otherIconSet.length === iconSet.length &&
                        otherIconSet.every((icon, iconIndex) => icon === iconSet[iconIndex])
                    );
                }) === index
            );
        });
}

/** Shows the join prompt while any device can still join as a new local player. */
export const joinPromptMod = defineAnthaMod<FullGameState>({
    modName: 'join-prompt',
    execute({state}) {
        const iconSets = getJoinIconSets(state);

        if (!iconSets.length) {
            return undefined;
        }

        return html`
            <${JoinPrompt.assign({
                iconSets,
                isLarge: !getObjectTypedValues(state.devicePlayerMap || {}).length,
            })}></${JoinPrompt}>
        `;
    },
});
