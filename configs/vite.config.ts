import {defineConfig} from '@virmator/frontend/configs/vite.config.base.js';
import {resolve} from 'node:path';

export default defineConfig(
    {
        forGitHubPages: !!process.env.FOR_GITHUB_PAGES,
        packageDirPath: resolve(import.meta.dirname, '..'),
    },
    (baseConfig) => {
        return {
            ...baseConfig,
        };
    },
);
