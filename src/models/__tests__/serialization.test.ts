/**
 * Unit tests for data model serialization/deserialization
 */

import {
  EmulatorConfig,
  PackageInfo,
  InstallResult,
  HomeScreenLayout,
  UsageStats,
  UserProfile,
  AppSuggestion,
  serializeEmulatorConfig,
  deserializeEmulatorConfig,
  serializePackageInfo,
  deserializePackageInfo,
  serializeInstallResult,
  deserializeInstallResult,
  serializeHomeScreenLayout,
  deserializeHomeScreenLayout,
  serializeUsageStats,
  deserializeUsageStats,
  serializeUserProfile,
  deserializeUserProfile,
  serializeAppSuggestion,
  deserializeAppSuggestion,
  serializePackageInfoArray,
  deserializePackageInfoArray,
} from '../index';

describe('Data Model Serialization', () => {
  describe('EmulatorConfig', () => {
    it('should serialize and deserialize EmulatorConfig', () => {
      const config: EmulatorConfig = {
        id: 'test-emulator-1',
        name: 'Test Emulator',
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
          dns: ['8.8.8.8', '8.8.4.4'],
        },
        createdAt: new Date('2024-01-01T00:00:00.000Z'),
        lastModified: new Date('2024-01-02T12:30:00.000Z'),
      };

      const serialized = serializeEmulatorConfig(config);
      const deserialized = deserializeEmulatorConfig(serialized);

      expect(deserialized).toEqual(config);
      expect(deserialized.createdAt).toBeInstanceOf(Date);
      expect(deserialized.lastModified).toBeInstanceOf(Date);
    });
  });

  describe('PackageInfo', () => {
    it('should serialize and deserialize PackageInfo', () => {
      const packageInfo: PackageInfo = {
        packageName: 'com.example.app',
        versionName: '1.0.0',
        versionCode: 1,
        installLocation: '/data/app/com.example.app',
        installTime: new Date('2024-01-01T10:00:00.000Z'),
        updateTime: new Date('2024-01-05T15:30:00.000Z'),
        permissions: ['android.permission.INTERNET', 'android.permission.CAMERA'],
        isSystemApp: false,
        isTVApp: false,
      };

      const serialized = serializePackageInfo(packageInfo);
      const deserialized = deserializePackageInfo(serialized);

      expect(deserialized).toEqual(packageInfo);
      expect(deserialized.installTime).toBeInstanceOf(Date);
      expect(deserialized.updateTime).toBeInstanceOf(Date);
    });

    it('should serialize and deserialize PackageInfo array', () => {
      const packages: PackageInfo[] = [
        {
          packageName: 'com.example.app1',
          versionName: '1.0.0',
          versionCode: 1,
          installLocation: '/data/app/com.example.app1',
          installTime: new Date('2024-01-01T10:00:00.000Z'),
          updateTime: new Date('2024-01-05T15:30:00.000Z'),
          permissions: ['android.permission.INTERNET'],
          isSystemApp: false,
          isTVApp: false,
        },
        {
          packageName: 'com.example.app2',
          versionName: '2.0.0',
          versionCode: 2,
          installLocation: '/data/app/com.example.app2',
          installTime: new Date('2024-01-02T11:00:00.000Z'),
          updateTime: new Date('2024-01-06T16:30:00.000Z'),
          permissions: ['android.permission.CAMERA'],
          isSystemApp: false,
          isTVApp: true,
        },
      ];

      const serialized = serializePackageInfoArray(packages);
      const deserialized = deserializePackageInfoArray(serialized);

      expect(deserialized).toEqual(packages);
      expect(deserialized[0].installTime).toBeInstanceOf(Date);
      expect(deserialized[1].updateTime).toBeInstanceOf(Date);
    });
  });

  describe('InstallResult', () => {
    it('should serialize and deserialize successful InstallResult', () => {
      const result: InstallResult = {
        success: true,
        packageName: 'com.example.app',
        installTime: new Date('2024-01-01T10:00:00.000Z'),
      };

      const serialized = serializeInstallResult(result);
      const deserialized = deserializeInstallResult(serialized);

      expect(deserialized).toEqual(result);
      expect(deserialized.installTime).toBeInstanceOf(Date);
    });

    it('should serialize and deserialize failed InstallResult', () => {
      const result: InstallResult = {
        success: false,
        packageName: 'com.example.app',
        errorMessage: 'Insufficient storage',
        installTime: new Date('2024-01-01T10:00:00.000Z'),
      };

      const serialized = serializeInstallResult(result);
      const deserialized = deserializeInstallResult(serialized);

      expect(deserialized).toEqual(result);
      expect(deserialized.errorMessage).toBe('Insufficient storage');
    });
  });

  describe('HomeScreenLayout', () => {
    it('should serialize and deserialize HomeScreenLayout', () => {
      const layout: HomeScreenLayout = {
        pages: [
          {
            pageIndex: 0,
            items: [
              {
                id: 'item-1',
                type: 'app',
                position: { row: 0, column: 0 },
                size: { rows: 1, columns: 1 },
                data: {
                  packageName: 'com.example.app',
                  label: 'Example App',
                  iconPath: '/icons/example.png',
                },
              },
              {
                id: 'item-2',
                type: 'widget',
                position: { row: 0, column: 1 },
                size: { rows: 2, columns: 2 },
                data: {
                  widgetId: 'widget-1',
                  packageName: 'com.example.widget',
                  className: 'com.example.widget.ClockWidget',
                  label: 'Clock',
                },
              },
            ],
          },
        ],
        currentPage: 0,
        gridRows: 5,
        gridColumns: 4,
      };

      const serialized = serializeHomeScreenLayout(layout);
      const deserialized = deserializeHomeScreenLayout(serialized);

      expect(deserialized).toEqual(layout);
    });
  });

  describe('UsageStats', () => {
    it('should serialize and deserialize UsageStats', () => {
      const stats: UsageStats = {
        packageName: 'com.example.app',
        totalLaunchCount: 42,
        totalUsageTime: 3600000,
        lastUsedTime: new Date('2024-01-01T10:00:00.000Z'),
        category: 'productivity',
        averageSessionDuration: 85714,
      };

      const serialized = serializeUsageStats(stats);
      const deserialized = deserializeUsageStats(serialized);

      expect(deserialized).toEqual(stats);
      expect(deserialized.lastUsedTime).toBeInstanceOf(Date);
    });
  });

  describe('UserProfile', () => {
    it('should serialize and deserialize UserProfile', () => {
      const usagePatterns = new Map<string, UsageStats>();
      usagePatterns.set('com.example.app1', {
        packageName: 'com.example.app1',
        totalLaunchCount: 10,
        totalUsageTime: 1000000,
        lastUsedTime: new Date('2024-01-01T10:00:00.000Z'),
        category: 'productivity',
        averageSessionDuration: 100000,
      });
      usagePatterns.set('com.example.app2', {
        packageName: 'com.example.app2',
        totalLaunchCount: 5,
        totalUsageTime: 500000,
        lastUsedTime: new Date('2024-01-02T11:00:00.000Z'),
        category: 'entertainment',
        averageSessionDuration: 100000,
      });

      const profile: UserProfile = {
        topCategories: ['productivity', 'entertainment'],
        usagePatterns,
        preferenceVector: [0.6, 0.3, 0.1],
      };

      const serialized = serializeUserProfile(profile);
      const deserialized = deserializeUserProfile(serialized);

      expect(deserialized.topCategories).toEqual(profile.topCategories);
      expect(deserialized.preferenceVector).toEqual(profile.preferenceVector);
      expect(deserialized.usagePatterns.size).toBe(2);
      expect(deserialized.usagePatterns.get('com.example.app1')).toEqual(
        usagePatterns.get('com.example.app1')
      );
      expect(deserialized.usagePatterns.get('com.example.app2')?.lastUsedTime).toBeInstanceOf(Date);
    });
  });

  describe('AppSuggestion', () => {
    it('should serialize and deserialize AppSuggestion', () => {
      const suggestion: AppSuggestion = {
        packageName: 'com.example.suggested',
        name: 'Suggested App',
        category: 'productivity',
        relevanceScore: 0.85,
        reason: 'Based on your usage of similar productivity apps',
      };

      const serialized = serializeAppSuggestion(suggestion);
      const deserialized = deserializeAppSuggestion(serialized);

      expect(deserialized).toEqual(suggestion);
    });
  });
});
