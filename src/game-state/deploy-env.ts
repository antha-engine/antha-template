import {anthaDesktop} from '@antha/util';

export enum DeployEnv {
    Dev = 'dev',
    Prod = 'prod',
}

export function detectDeployEnv({
    hostname,
    isDesktopApp,
}: Readonly<{
    hostname: string;
    isDesktopApp: boolean;
}>) {
    /**
     * A packaged desktop build serves the game from `app://game/`. `npm run desktop` loads the Vite
     * dev server instead.
     */
    return hostname === 'antha-engine.github.io' || (isDesktopApp && hostname === 'game')
        ? DeployEnv.Prod
        : DeployEnv.Dev;
}

export const deployEnv = detectDeployEnv({
    hostname: globalThis.location.hostname,
    isDesktopApp: !!anthaDesktop,
});
