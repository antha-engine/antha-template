import {assert} from '@augment-vir/assert';
import {describe, it} from '@augment-vir/test';
import {DeployEnv, detectDeployEnv} from './deploy-env.js';

describe(detectDeployEnv.name, () => {
    it('detects the production frontend domain', () => {
        assert.strictEquals(
            detectDeployEnv({
                hostname: 'antha-engine.github.io',
                isDesktopApp: false,
            }),
            DeployEnv.Prod,
        );
    });

    it('detects the desktop app', () => {
        assert.strictEquals(
            detectDeployEnv({
                hostname: 'game',
                isDesktopApp: true,
            }),
            DeployEnv.Prod,
        );
    });

    it('treats the desktop app on the dev server as development', () => {
        assert.strictEquals(
            detectDeployEnv({
                hostname: '127.0.0.1',
                isDesktopApp: true,
            }),
            DeployEnv.Dev,
        );
    });

    it('treats every other frontend domain as development', () => {
        assert.strictEquals(
            detectDeployEnv({
                hostname: 'localhost',
                isDesktopApp: false,
            }),
            DeployEnv.Dev,
        );
    });
});
