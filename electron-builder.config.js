/**
 * Electron Builder Configuration
 * Creates Windows installer package with system requirements check
 */

module.exports = {
  appId: 'com.emulator.android',
  productName: 'Android Emulator',
  copyright: 'Copyright © 2024',
  
  directories: {
    output: 'release',
    buildResources: 'build-resources'
  },

  files: [
    'dist/**/*',
    'config/**/*',
    'android-components/build/**/*',
    'package.json',
    'node_modules/**/*'
  ],

  extraResources: [
    {
      from: 'config',
      to: 'config',
      filter: ['**/*']
    }
  ],

  win: {
    target: [
      {
        target: 'nsis',
        arch: ['x64']
      }
    ],
    icon: 'build-resources/icon.ico',
    artifactName: '${productName}-Setup-${version}.${ext}'
  },

  nsis: {
    oneClick: false,
    allowToChangeInstallationDirectory: true,
    allowElevation: true,
    installerIcon: 'build-resources/icon.ico',
    uninstallerIcon: 'build-resources/icon.ico',
    installerHeaderIcon: 'build-resources/icon.ico',
    createDesktopShortcut: true,
    createStartMenuShortcut: true,
    shortcutName: 'Android Emulator',
    
    // Custom NSIS script for system requirements check
    include: 'installer-scripts/system-check.nsh',
    
    // Uninstaller configuration
    deleteAppDataOnUninstall: false, // Let user choose
    
    // Installation script
    script: 'installer-scripts/installer.nsh'
  },

  // Publish configuration (for auto-updates)
  publish: null,

  // Compression
  compression: 'maximum',

  // Metadata
  extraMetadata: {
    name: 'android-emulator',
    main: 'dist/electron-main.js'
  }
};
