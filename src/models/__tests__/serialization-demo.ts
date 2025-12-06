/**
 * Demonstration of serialization functionality
 * This file can be run to verify serialization works correctly
 */

import {
  EmulatorConfig,
  PackageInfo,
  InstallResult,
  HomeScreenLayout,
  UsageStats,
  UserProfile,
  serializeEmulatorConfig,
  deserializeEmulatorConfig,
  serializePackageInfo,
  deserializePackageInfo,
  serializeHomeScreenLayout,
  deserializeHomeScreenLayout,
  serializeUserProfile,
  deserializeUserProfile,
} from '../index';

// Demo: EmulatorConfig serialization
const demoConfig: EmulatorConfig = {
  id: 'demo-emulator',
  name: 'Demo Emulator',
  androidVersion: '13.0',
  apiLevel: 33,
  deviceProfile: {
    name: 'Pixel 6',
    screenWidth: 1080,
    screenHeight: 2400,
    dpi: 420,
    isTV: false,
    hasPhysicalKeyboard: false,
  },
  hardware: {
    cpuCores: 4,
    memoryMB: 4096,
    storageMB: 8192,
    gpuEnabled: true,
    gpuMode: 'auto',
  },
  network: {
    enabled: true,
    mode: 'nat',
    dns: ['8.8.8.8'],
  },
  createdAt: new Date(),
  lastModified: new Date(),
};

console.log('=== EmulatorConfig Serialization Demo ===');
const configJson = serializeEmulatorConfig(demoConfig);
console.log('Serialized:', configJson);
const configRestored = deserializeEmulatorConfig(configJson);
console.log('Deserialized:', configRestored);
console.log('Dates preserved:', configRestored.createdAt instanceof Date);

// Demo: PackageInfo serialization
const demoPackage: PackageInfo = {
  packageName: 'com.example.demo',
  versionName: '1.0.0',
  versionCode: 1,
  installLocation: '/data/app/com.example.demo',
  installTime: new Date(),
  updateTime: new Date(),
  permissions: ['android.permission.INTERNET'],
  isSystemApp: false,
  isTVApp: false,
};

console.log('\n=== PackageInfo Serialization Demo ===');
const packageJson = serializePackageInfo(demoPackage);
console.log('Serialized:', packageJson);
const packageRestored = deserializePackageInfo(packageJson);
console.log('Deserialized:', packageRestored);

// Demo: HomeScreenLayout serialization
const demoLayout: HomeScreenLayout = {
  pages: [
    {
      pageIndex: 0,
      items: [
        {
          id: 'app-1',
          type: 'app',
          position: { row: 0, column: 0 },
          size: { rows: 1, columns: 1 },
          data: {
            packageName: 'com.example.app',
            label: 'Demo App',
            iconPath: '/icons/demo.png',
          },
        },
      ],
    },
  ],
  currentPage: 0,
  gridRows: 5,
  gridColumns: 4,
};

console.log('\n=== HomeScreenLayout Serialization Demo ===');
const layoutJson = serializeHomeScreenLayout(demoLayout);
console.log('Serialized:', layoutJson);
const layoutRestored = deserializeHomeScreenLayout(layoutJson);
console.log('Deserialized:', layoutRestored);

// Demo: UserProfile serialization
const demoUsagePatterns = new Map<string, UsageStats>();
demoUsagePatterns.set('com.example.app', {
  packageName: 'com.example.app',
  totalLaunchCount: 10,
  totalUsageTime: 1000000,
  lastUsedTime: new Date(),
  category: 'productivity',
  averageSessionDuration: 100000,
});

const demoProfile: UserProfile = {
  topCategories: ['productivity', 'entertainment'],
  usagePatterns: demoUsagePatterns,
  preferenceVector: [0.6, 0.3, 0.1],
};

console.log('\n=== UserProfile Serialization Demo ===');
const profileJson = serializeUserProfile(demoProfile);
console.log('Serialized:', profileJson);
const profileRestored = deserializeUserProfile(profileJson);
console.log('Deserialized:', profileRestored);
console.log('Map preserved:', profileRestored.usagePatterns instanceof Map);
console.log('Map size:', profileRestored.usagePatterns.size);

console.log('\n=== All Serialization Demos Complete ===');
