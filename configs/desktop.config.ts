import {type DesktopConfig, OperatingSystem, SteamLogoPin} from '@antha/desktop';

export default {
    appId: 'com.electrovir.antha-template',
    productName: 'Antha Template',
    webDir: 'dist',
    outputDir: 'dist-desktop',
    viteConfigPath: 'configs/vite.config.ts',
    appIcons: {
        [OperatingSystem.Linux]: 'app-icons/linux.png',
        [OperatingSystem.Mac]: 'app-icons/mac.png',
        [OperatingSystem.Windows]: 'app-icons/windows.png',
    },
    steam: {
        images: {
            cover: 'steam-art/cover.png',
            wideCover: 'steam-art/wide-cover.png',
            hero: 'steam-art/hero.png',
            logo: 'steam-art/logo.png',
            icon: 'steam-art/icon.png',
        },
        logoPosition: {
            pin: SteamLogoPin.CenterCenter,
            widthPercent: 40,
            heightPercent: 50,
        },
    },
} satisfies DesktopConfig;
