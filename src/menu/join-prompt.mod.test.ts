import {AnthaEngine} from '@antha/engine';
import {KeyboardReturnIcon} from '@antha/gamepad-type';
import {InputDeviceKey, InputDeviceType} from '@antha/input';
import {assert} from '@augment-vir/assert';
import {describe, it, testWeb} from '@augment-vir/test';
import {html} from 'element-vir';
import {type FullGameState} from '../game-state/game-state.js';
import {JoinPrompt} from './join-prompt.element.js';
import {getJoinIconSets, joinPromptMod} from './join-prompt.mod.js';

const currentInputDevices = {
    [0]: {
        deviceKey: 0,
        deviceName: 'Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)',
        deviceType: InputDeviceType.Gamepad,
    },
    [1]: {
        deviceKey: 1,
        deviceName: 'Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)',
        deviceType: InputDeviceType.Gamepad,
    },
    [InputDeviceKey.Keyboard]: {
        deviceKey: InputDeviceKey.Keyboard,
        deviceName: 'keyboard',
        deviceType: InputDeviceType.Keyboard,
    },
    [InputDeviceKey.Mouse]: {
        deviceKey: InputDeviceKey.Mouse,
        deviceName: 'mouse',
        deviceType: InputDeviceType.Mouse,
    },
};

describe(getJoinIconSets.name, () => {
    it('shows identical gamepads once and the keyboard as Return', () => {
        const iconSets = getJoinIconSets({
            currentInputDevices,
            devicePlayerMap: {},
        });

        assert.deepEquals(
            {
                count: iconSets.length,
                keyboardIcons: iconSets.at(-1),
            },
            {
                count: 2,
                keyboardIcons: [
                    KeyboardReturnIcon,
                ],
            },
        );
    });

    it('keeps one icon set per gamepad model past four gamepads', () => {
        const iconSets = getJoinIconSets({
            currentInputDevices: {
                ...currentInputDevices,
                [4]: {
                    deviceKey: 4,
                    deviceName: 'Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)',
                    deviceType: InputDeviceType.Gamepad,
                },
                [5]: {
                    deviceKey: 5,
                    deviceName:
                        'Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)',
                    deviceType: InputDeviceType.Gamepad,
                },
            },
            devicePlayerMap: {},
        });

        assert.isLengthExactly(iconSets, 3);
    });

    it('leaves out devices that already joined', () => {
        assert.deepEquals(
            getJoinIconSets({
                currentInputDevices,
                devicePlayerMap: {
                    [0]: 2,
                    [1]: 3,
                    [InputDeviceKey.Keyboard]: 1,
                    [InputDeviceKey.Mouse]: 1,
                },
            }),
            [],
        );
    });
});

/** Renders the join prompt the mod returns, or `undefined` when it returns nothing. */
async function renderJoinPrompt(devicePlayerMap: NonNullable<FullGameState['devicePlayerMap']>) {
    const engine = new AnthaEngine<FullGameState>({
        hostElement: document.createElement('div'),
        initState: {
            currentInputDevices,
            devicePlayerMap,
        },
        mods: [
            joinPromptMod,
        ],
    });

    try {
        await engine.runSingleTick();
        const rendered = await testWeb.render(html`
            <div>${engine.observable.value}</div>
        `);
        const joinPrompt = rendered.querySelector(JoinPrompt.tagName);

        return joinPrompt instanceof JoinPrompt ? joinPrompt.instanceInputs.isLarge : undefined;
    } finally {
        testWeb.cleanupRender();
        await engine.reset();
    }
}

describe(joinPromptMod.modName, () => {
    it('shows a large prompt until the first player joins', async () => {
        assert.deepEquals(
            {
                afterFirstJoin: await renderJoinPrompt({
                    [0]: 1,
                }),
                beforeFirstJoin: await renderJoinPrompt({}),
                everyDeviceJoined: await renderJoinPrompt({
                    [0]: 2,
                    [1]: 3,
                    [InputDeviceKey.Keyboard]: 1,
                    [InputDeviceKey.Mouse]: 1,
                }),
            },
            {
                afterFirstJoin: false,
                beforeFirstJoin: true,
                everyDeviceJoined: undefined,
            },
        );
    });
});
