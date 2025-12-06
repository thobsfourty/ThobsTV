/**
 * Unit tests for SettingsManager
 * Requirements: 3.1, 3.2, 3.3, 3.4, 3.5
 */

import {
  SettingsManagerImpl,
  SettingsCategory,
  DisplaySettings,
  NetworkSettings,
  StorageSettings,
  ApplicationSettings,
  SettingsValidationError,
} from '../SettingsManager';
import * as fs from 'fs';
import * as path from 'path';

describe('SettingsManager', () => {
  let settingsManager: SettingsManagerImpl;
  const testPersistencePath = path.join(__dirname, 'test-settings.json');

  beforeEach(() => {
    // Clean up any existing test file
    if (fs.existsSync(testPersistencePath)) {
      fs.unlinkSync(testPersistencePath);
    }
    settingsManager = new SettingsManagerImpl(testPersistencePath);
  });

  afterEach(() => {
    // Clean up test file
    if (fs.existsSync(testPersistencePath)) {
      fs.unlinkSync(testPersistencePath);
    }
  });

  describe('Basic get/set operations', () => {
    test('should get default setting value', async () => {
      const brightness = await settingsManager.getSetting('display.brightness');
      expect(brightness).toBe(75);
    });

    test('should set and get setting value', async () => {
      await settingsManager.setSetting('display.brightness', 50);
      const brightness = await settingsManager.getSetting('display.brightness');
      expect(brightness).toBe(50);
    });

    test('should set custom setting', async () => {
      await settingsManager.setSetting('custom.setting', 'value');
      const value = await settingsManager.getSetting('custom.setting');
      expect(value).toBe('value');
    });
  });

  describe('Settings persistence (Requirement 3.2)', () => {
    test('should persist settings to disk', async () => {
      await settingsManager.setSetting('display.brightness', 90);
      
      // Verify file was created
      expect(fs.existsSync(testPersistencePath)).toBe(true);
      
      // Load settings in new instance
      const newManager = new SettingsManagerImpl(testPersistencePath);
      const brightness = await newManager.getSetting('display.brightness');
      expect(brightness).toBe(90);
    });

    test('should persist multiple settings', async () => {
      await settingsManager.setSetting('display.brightness', 80);
      await settingsManager.setSetting('network.wifiEnabled', false);
      await settingsManager.setSetting('storage.totalStorageMB', 16384);
      
      const newManager = new SettingsManagerImpl(testPersistencePath);
      expect(await newManager.getSetting('display.brightness')).toBe(80);
      expect(await newManager.getSetting('network.wifiEnabled')).toBe(false);
      expect(await newManager.getSetting('storage.totalStorageMB')).toBe(16384);
    });
  });

  describe('Category operations (Requirement 3.1)', () => {
    test('should get display category settings', async () => {
      const displaySettings = await settingsManager.getCategory(SettingsCategory.DISPLAY);
      
      expect(displaySettings).toHaveProperty('brightness');
      expect(displaySettings).toHaveProperty('screenTimeout');
      expect(displaySettings).toHaveProperty('orientation');
      expect(displaySettings).toHaveProperty('fontSize');
      expect(displaySettings).toHaveProperty('darkMode');
    });

    test('should get network category settings', async () => {
      const networkSettings = await settingsManager.getCategory(SettingsCategory.NETWORK);
      
      expect(networkSettings).toHaveProperty('wifiEnabled');
      expect(networkSettings).toHaveProperty('mobileDataEnabled');
      expect(networkSettings).toHaveProperty('airplaneMode');
      expect(networkSettings).toHaveProperty('networkAdapter');
    });

    test('should get storage category settings', async () => {
      const storageSettings = await settingsManager.getCategory(SettingsCategory.STORAGE);
      
      expect(storageSettings).toHaveProperty('totalStorageMB');
      expect(storageSettings).toHaveProperty('usedStorageMB');
      expect(storageSettings).toHaveProperty('availableStorageMB');
      expect(storageSettings).toHaveProperty('sdCardEnabled');
      expect(storageSettings).toHaveProperty('sdCardSizeMB');
    });

    test('should get applications category settings', async () => {
      const appSettings = await settingsManager.getCategory(SettingsCategory.APPLICATIONS);
      
      expect(appSettings).toHaveProperty('unknownSourcesEnabled');
      expect(appSettings).toHaveProperty('autoUpdateEnabled');
      expect(appSettings).toHaveProperty('notificationsEnabled');
      expect(appSettings).toHaveProperty('backgroundDataEnabled');
    });

    test('should set display category settings', async () => {
      const newDisplaySettings: DisplaySettings = {
        brightness: 60,
        screenTimeout: 600,
        orientation: 'landscape',
        fontSize: 'large',
        darkMode: true,
      };

      await settingsManager.setCategory(SettingsCategory.DISPLAY, newDisplaySettings);
      
      expect(await settingsManager.getSetting('display.brightness')).toBe(60);
      expect(await settingsManager.getSetting('display.screenTimeout')).toBe(600);
      expect(await settingsManager.getSetting('display.orientation')).toBe('landscape');
      expect(await settingsManager.getSetting('display.fontSize')).toBe('large');
      expect(await settingsManager.getSetting('display.darkMode')).toBe(true);
    });
  });

  describe('Display settings validation (Requirement 3.2)', () => {
    test('should validate correct display settings', () => {
      const validSettings: DisplaySettings = {
        brightness: 75,
        screenTimeout: 300,
        orientation: 'auto',
        fontSize: 'medium',
        darkMode: false,
      };

      expect(settingsManager.validateDisplaySettings(validSettings)).toBe(true);
    });

    test('should reject brightness out of range', () => {
      const invalidSettings: DisplaySettings = {
        brightness: 150,
        screenTimeout: 300,
        orientation: 'auto',
        fontSize: 'medium',
        darkMode: false,
      };

      expect(settingsManager.validateDisplaySettings(invalidSettings)).toBe(false);
    });

    test('should reject negative screen timeout', () => {
      const invalidSettings: DisplaySettings = {
        brightness: 75,
        screenTimeout: -10,
        orientation: 'auto',
        fontSize: 'medium',
        darkMode: false,
      };

      expect(settingsManager.validateDisplaySettings(invalidSettings)).toBe(false);
    });

    test('should reject invalid orientation', () => {
      const invalidSettings: any = {
        brightness: 75,
        screenTimeout: 300,
        orientation: 'invalid',
        fontSize: 'medium',
        darkMode: false,
      };

      expect(settingsManager.validateDisplaySettings(invalidSettings)).toBe(false);
    });

    test('should reject invalid font size', () => {
      const invalidSettings: any = {
        brightness: 75,
        screenTimeout: 300,
        orientation: 'auto',
        fontSize: 'huge',
        darkMode: false,
      };

      expect(settingsManager.validateDisplaySettings(invalidSettings)).toBe(false);
    });
  });

  describe('Network settings validation (Requirement 3.3)', () => {
    test('should validate correct network settings', () => {
      const validSettings: NetworkSettings = {
        wifiEnabled: true,
        mobileDataEnabled: false,
        airplaneMode: false,
        networkAdapter: 'default',
      };

      expect(settingsManager.validateNetworkSettings(validSettings)).toBe(true);
    });

    test('should validate network settings with proxy', () => {
      const validSettings: NetworkSettings = {
        wifiEnabled: true,
        mobileDataEnabled: false,
        airplaneMode: false,
        networkAdapter: 'default',
        proxyHost: 'proxy.example.com',
        proxyPort: 8080,
      };

      expect(settingsManager.validateNetworkSettings(validSettings)).toBe(true);
    });

    test('should reject invalid proxy port', () => {
      const invalidSettings: NetworkSettings = {
        wifiEnabled: true,
        mobileDataEnabled: false,
        airplaneMode: false,
        networkAdapter: 'default',
        proxyHost: 'proxy.example.com',
        proxyPort: 99999,
      };

      expect(settingsManager.validateNetworkSettings(invalidSettings)).toBe(false);
    });

    test('should reject empty network adapter', () => {
      const invalidSettings: NetworkSettings = {
        wifiEnabled: true,
        mobileDataEnabled: false,
        airplaneMode: false,
        networkAdapter: '',
      };

      expect(settingsManager.validateNetworkSettings(invalidSettings)).toBe(false);
    });
  });

  describe('Storage settings validation (Requirement 3.4)', () => {
    test('should validate correct storage settings', () => {
      const validSettings: StorageSettings = {
        totalStorageMB: 8192,
        usedStorageMB: 2048,
        availableStorageMB: 6144,
        sdCardEnabled: false,
        sdCardSizeMB: 0,
      };

      expect(settingsManager.validateStorageSettings(validSettings, 10000)).toBe(true);
    });

    test('should validate storage with SD card', () => {
      const validSettings: StorageSettings = {
        totalStorageMB: 8192,
        usedStorageMB: 2048,
        availableStorageMB: 6144,
        sdCardEnabled: true,
        sdCardSizeMB: 4096,
      };

      expect(settingsManager.validateStorageSettings(validSettings, 15000)).toBe(true);
    });

    test('should reject storage exceeding host capacity', () => {
      const invalidSettings: StorageSettings = {
        totalStorageMB: 8192,
        usedStorageMB: 2048,
        availableStorageMB: 6144,
        sdCardEnabled: true,
        sdCardSizeMB: 4096,
      };

      expect(settingsManager.validateStorageSettings(invalidSettings, 10000)).toBe(false);
    });

    test('should reject used storage exceeding total', () => {
      const invalidSettings: StorageSettings = {
        totalStorageMB: 8192,
        usedStorageMB: 10000,
        availableStorageMB: 0,
        sdCardEnabled: false,
        sdCardSizeMB: 0,
      };

      expect(settingsManager.validateStorageSettings(invalidSettings, 20000)).toBe(false);
    });

    test('should reject negative storage values', () => {
      const invalidSettings: StorageSettings = {
        totalStorageMB: -1000,
        usedStorageMB: 0,
        availableStorageMB: 0,
        sdCardEnabled: false,
        sdCardSizeMB: 0,
      };

      expect(settingsManager.validateStorageSettings(invalidSettings, 20000)).toBe(false);
    });
  });

  describe('Reset to defaults (Requirement 3.5)', () => {
    test('should reset all settings to defaults', async () => {
      // Modify some settings
      await settingsManager.setSetting('display.brightness', 50);
      await settingsManager.setSetting('network.wifiEnabled', false);
      await settingsManager.setSetting('storage.totalStorageMB', 16384);

      // Reset to defaults
      await settingsManager.resetToDefaults();

      // Verify defaults are restored
      expect(await settingsManager.getSetting('display.brightness')).toBe(75);
      expect(await settingsManager.getSetting('network.wifiEnabled')).toBe(true);
      expect(await settingsManager.getSetting('storage.totalStorageMB')).toBe(8192);
    });

    test('should persist reset settings', async () => {
      // Modify settings
      await settingsManager.setSetting('display.brightness', 50);
      
      // Reset
      await settingsManager.resetToDefaults();
      
      // Create new instance and verify defaults
      const newManager = new SettingsManagerImpl(testPersistencePath);
      expect(await newManager.getSetting('display.brightness')).toBe(75);
    });
  });

  describe('Export and import settings', () => {
    test('should export settings snapshot', async () => {
      await settingsManager.setSetting('display.brightness', 85);
      
      const snapshot = await settingsManager.exportSettings();
      
      expect(snapshot).toHaveProperty('settings');
      expect(snapshot).toHaveProperty('timestamp');
      expect(snapshot.settings.get('display.brightness')).toBe(85);
    });

    test('should import settings snapshot', async () => {
      // Create snapshot
      await settingsManager.setSetting('display.brightness', 85);
      const snapshot = await settingsManager.exportSettings();
      
      // Reset settings
      await settingsManager.resetToDefaults();
      expect(await settingsManager.getSetting('display.brightness')).toBe(75);
      
      // Import snapshot
      await settingsManager.importSettings(snapshot);
      expect(await settingsManager.getSetting('display.brightness')).toBe(85);
    });
  });

  describe('Validation errors', () => {
    test('should throw error for invalid display settings', async () => {
      const invalidSettings: DisplaySettings = {
        brightness: 150,
        screenTimeout: 300,
        orientation: 'auto',
        fontSize: 'medium',
        darkMode: false,
      };

      await expect(
        settingsManager.setCategory(SettingsCategory.DISPLAY, invalidSettings)
      ).rejects.toThrow(SettingsValidationError);
    });

    test('should throw error for invalid network settings', async () => {
      const invalidSettings: NetworkSettings = {
        wifiEnabled: true,
        mobileDataEnabled: false,
        airplaneMode: false,
        networkAdapter: '',
      };

      await expect(
        settingsManager.setCategory(SettingsCategory.NETWORK, invalidSettings)
      ).rejects.toThrow(SettingsValidationError);
    });
  });

  describe('Settings without persistence', () => {
    test('should work without persistence path', async () => {
      const noPersistManager = new SettingsManagerImpl();
      
      await noPersistManager.setSetting('display.brightness', 60);
      expect(await noPersistManager.getSetting('display.brightness')).toBe(60);
    });
  });
});
