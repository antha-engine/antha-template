import {KnownInput} from '@antha/gamepad-type';
import {createDefaultBindings, InputDeviceType, InputDirection} from '@antha/input';
import {PlayerBinding, type GameBinding} from '../player/player-binding.js';

/** Provides movement and menu controls for every local player when a game starts. */
export const defaultBindings = createDefaultBindings<GameBinding>({
    directionalBindingNames: {
        down: PlayerBinding.PlayerDown,
        left: PlayerBinding.PlayerLeft,
        right: PlayerBinding.PlayerRight,
        up: PlayerBinding.PlayerUp,
    },
});

/** The gamepad button that joins a new local player. */
export const joinGamepadInput = KnownInput.FaceAccept;
/** The keyboard key that joins a new local player. */
export const joinKeyboardInput = 'button-Enter';

/** The inputs that join a new local player, per device type. */
export const joinInputs = {
    [InputDeviceType.Gamepad]: [
        {
            direction: InputDirection.Positive,
            inputName: joinGamepadInput,
        },
    ],
    [InputDeviceType.Keyboard]: [
        {
            direction: InputDirection.Positive,
            inputName: joinKeyboardInput,
        },
    ],
};
