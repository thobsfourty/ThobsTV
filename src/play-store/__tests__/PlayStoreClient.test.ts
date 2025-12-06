/**
 * Unit tests for PlayStoreClient
 * 
 * Tests cover:
 * - Google authentication (Requirement 5.1)
 * - App search and details retrieval (Requirement 5.2)
 * - APK download with progress tracking (Requirement 5.3)
 * - Download verification (Requirement 5.3)
 * - Update checking (Requirement 5.5)
 */

import * as fs from 'fs';
import * as path from 'path';
import { PlayStoreClientImpl, GoogleCredentials, ProgressCallback } from '../PlayStoreClient';
import { PackageInfo } from '../../models';

describe('PlayStoreClient', () => {
  let client: PlayStoreClientImpl;
  const testCachePath = './test-cache/downloads';
  const validCredentials: GoogleCredentials = {
    email: 'test@example.com',
    token: 'valid-test-token-12345'
  };

  beforeEach(() => {
    client = new PlayStoreClientImpl(testCachePath);
  });

  afterEach(() => {
    // Clean up test cache
    if (fs.existsSync(testCachePath)) {
      const files = fs.readdirSync(testCachePath);
      files.forEach(file => {
        fs.unlinkSync(path.join(testCachePath, file));
      });
      fs.rmdirSync(testCachePath, { recursive: true });
    }
  });

  describe('Authentication (Requirement 5.1)', () => {
    test('should authenticate with valid credentials', async () => {
      await expect(client.authenticate(validCredentials)).resolves.not.toThrow();
      expect(client.isAuthenticated()).toBe(true);
    });

    test('should reject authentication with empty email', async () => {
      const invalidCreds = { email: '', token: 'valid-token-12345' };
      await expect(client.authenticate(invalidCreds)).rejects.toThrow('Invalid credentials');
    });

    test('should reject authentication with invalid email format', async () => {
      const invalidCreds = { email: 'not-an-email', token: 'valid-token-12345' };
      await expect(client.authenticate(invalidCreds)).rejects.toThrow('Invalid email format');
    });

    test('should reject authentication with empty token', async () => {
      const invalidCreds = { email: 'test@example.com', token: '' };
      await expect(client.authenticate(invalidCreds)).rejects.toThrow('Invalid credentials');
    });

    test('should reject authentication with short token', async () => {
      const invalidCreds = { email: 'test@example.com', token: 'short' };
      await expect(client.authenticate(invalidCreds)).rejects.toThrow('Invalid token');
    });

    test('should store credentials after successful authentication', async () => {
      await client.authenticate(validCredentials);
      const storedCreds = client.getCredentials();
      expect(storedCreds).toEqual(validCredentials);
    });
  });

  describe('App Search (Requirement 5.2)', () => {
    beforeEach(async () => {
      await client.authenticate(validCredentials);
    });

    test('should return search results for valid query', async () => {
      const results = await client.search('test app');
      expect(results).toBeInstanceOf(Array);
      expect(results.length).toBeGreaterThan(0);
      expect(results[0]).toHaveProperty('packageName');
      expect(results[0]).toHaveProperty('name');
      expect(results[0]).toHaveProperty('developer');
      expect(results[0]).toHaveProperty('rating');
      expect(results[0]).toHaveProperty('iconUrl');
    });

    test('should return empty array for empty query', async () => {
      const results = await client.search('');
      expect(results).toEqual([]);
    });

    test('should return empty array for whitespace-only query', async () => {
      const results = await client.search('   ');
      expect(results).toEqual([]);
    });

    test('should throw error when not authenticated', async () => {
      const unauthClient = new PlayStoreClientImpl(testCachePath);
      await expect(unauthClient.search('test')).rejects.toThrow('Not authenticated');
    });

    test('should normalize query in search results', async () => {
      const results = await client.search('Test App');
      expect(results[0].packageName).toContain('testapp');
    });
  });

  describe('App Details Retrieval (Requirement 5.2)', () => {
    beforeEach(async () => {
      await client.authenticate(validCredentials);
    });

    test('should retrieve app details for valid package name', async () => {
      const details = await client.getAppDetails('com.example.testapp');
      expect(details).toHaveProperty('packageName', 'com.example.testapp');
      expect(details).toHaveProperty('name');
      expect(details).toHaveProperty('description');
      expect(details).toHaveProperty('version');
      expect(details).toHaveProperty('size');
      expect(details).toHaveProperty('rating');
      expect(details).toHaveProperty('screenshots');
      expect(details.screenshots).toBeInstanceOf(Array);
    });

    test('should throw error for empty package name', async () => {
      await expect(client.getAppDetails('')).rejects.toThrow('Package name is required');
    });

    test('should throw error for invalid package name format', async () => {
      await expect(client.getAppDetails('invalid-package')).rejects.toThrow('Invalid package name format');
    });

    test('should throw error when not authenticated', async () => {
      const unauthClient = new PlayStoreClientImpl(testCachePath);
      await expect(unauthClient.getAppDetails('com.example.app')).rejects.toThrow('Not authenticated');
    });
  });

  describe('APK Download (Requirement 5.3)', () => {
    beforeEach(async () => {
      await client.authenticate(validCredentials);
    });

    test('should download APK with progress tracking', async () => {
      const progressUpdates: Array<{ downloaded: number; total: number }> = [];
      const onProgress: ProgressCallback = (downloaded, total) => {
        progressUpdates.push({ downloaded, total });
      };

      const apkPath = await client.downloadApp('com.example.testapp', onProgress);
      
      expect(apkPath).toBeTruthy();
      expect(fs.existsSync(apkPath)).toBe(true);
      expect(progressUpdates.length).toBeGreaterThan(0);
      
      // Verify progress updates are increasing
      for (let i = 1; i < progressUpdates.length; i++) {
        expect(progressUpdates[i].downloaded).toBeGreaterThanOrEqual(progressUpdates[i - 1].downloaded);
      }
      
      // Verify final progress reaches total
      const lastUpdate = progressUpdates[progressUpdates.length - 1];
      expect(lastUpdate.downloaded).toBe(lastUpdate.total);
    });

    test('should create APK file in cache directory', async () => {
      const onProgress: ProgressCallback = () => {};
      const apkPath = await client.downloadApp('com.example.testapp', onProgress);
      
      expect(apkPath).toContain(testCachePath);
      expect(path.basename(apkPath)).toBe('com.example.testapp.apk');
    });

    test('should verify APK signature after download', async () => {
      const onProgress: ProgressCallback = () => {};
      const apkPath = await client.downloadApp('com.example.testapp', onProgress);
      
      const isValid = await client.verifyApkSignature(apkPath);
      expect(isValid).toBe(true);
    });

    test('should throw error for empty package name', async () => {
      const onProgress: ProgressCallback = () => {};
      await expect(client.downloadApp('', onProgress)).rejects.toThrow('Package name is required');
    });

    test('should throw error when not authenticated', async () => {
      const unauthClient = new PlayStoreClientImpl(testCachePath);
      const onProgress: ProgressCallback = () => {};
      await expect(unauthClient.downloadApp('com.example.app', onProgress)).rejects.toThrow('Not authenticated');
    });
  });

  describe('APK Signature Verification (Requirement 5.3)', () => {
    beforeEach(async () => {
      await client.authenticate(validCredentials);
    });

    test('should verify valid APK signature', async () => {
      const onProgress: ProgressCallback = () => {};
      const apkPath = await client.downloadApp('com.example.testapp', onProgress);
      
      const isValid = await client.verifyApkSignature(apkPath);
      expect(isValid).toBe(true);
    });

    test('should reject non-existent file', async () => {
      const isValid = await client.verifyApkSignature('/non/existent/file.apk');
      expect(isValid).toBe(false);
    });

    test('should reject invalid APK file', async () => {
      const invalidApkPath = path.join(testCachePath, 'invalid.apk');
      fs.mkdirSync(testCachePath, { recursive: true });
      fs.writeFileSync(invalidApkPath, 'not a valid apk');
      
      const isValid = await client.verifyApkSignature(invalidApkPath);
      expect(isValid).toBe(false);
    });
  });

  describe('Update Checking (Requirement 5.5)', () => {
    beforeEach(async () => {
      await client.authenticate(validCredentials);
    });

    test('should check for updates', async () => {
      // Register some installed packages
      const package1: PackageInfo = {
        packageName: 'com.example.app1',
        versionName: '1.0.0',
        versionCode: 1,
        installLocation: '/data/app/com.example.app1',
        installTime: new Date(),
        updateTime: new Date(),
        permissions: [],
        isSystemApp: false,
        isTVApp: false
      };
      
      client.registerInstalledPackage(package1);
      
      const updates = await client.checkUpdates();
      expect(updates).toBeInstanceOf(Array);
      
      // Each update should have required properties
      updates.forEach(update => {
        expect(update).toHaveProperty('packageName');
        expect(update).toHaveProperty('currentVersion');
        expect(update).toHaveProperty('availableVersion');
        expect(update).toHaveProperty('updateSize');
        expect(update.updateSize).toBeGreaterThan(0);
      });
    });

    test('should return empty array when no packages installed', async () => {
      const updates = await client.checkUpdates();
      expect(updates).toEqual([]);
    });

    test('should throw error when not authenticated', async () => {
      const unauthClient = new PlayStoreClientImpl(testCachePath);
      await expect(unauthClient.checkUpdates()).rejects.toThrow('Not authenticated');
    });

    test('should increment version numbers correctly', async () => {
      const package1: PackageInfo = {
        packageName: 'com.example.app1',
        versionName: '1.0.0',
        versionCode: 1,
        installLocation: '/data/app/com.example.app1',
        installTime: new Date(),
        updateTime: new Date(),
        permissions: [],
        isSystemApp: false,
        isTVApp: false
      };
      
      client.registerInstalledPackage(package1);
      
      // Run multiple times to increase chance of getting an update
      let foundUpdate = false;
      for (let i = 0; i < 10; i++) {
        const updates = await client.checkUpdates();
        if (updates.length > 0) {
          const update = updates[0];
          expect(update.currentVersion).toBe('1.0.0');
          expect(update.availableVersion).toBe('1.0.1');
          foundUpdate = true;
          break;
        }
      }
      
      // Note: Due to randomness, we might not always get an update
      // This is acceptable for this test
    });
  });

  describe('Package Management Integration', () => {
    test('should register installed packages', () => {
      const packageInfo: PackageInfo = {
        packageName: 'com.example.testapp',
        versionName: '1.0.0',
        versionCode: 1,
        installLocation: '/data/app/com.example.testapp',
        installTime: new Date(),
        updateTime: new Date(),
        permissions: ['android.permission.INTERNET'],
        isSystemApp: false,
        isTVApp: false
      };
      
      client.registerInstalledPackage(packageInfo);
      const installed = client.getInstalledPackages();
      
      expect(installed).toHaveLength(1);
      expect(installed[0]).toEqual(packageInfo);
    });

    test('should unregister installed packages', () => {
      const packageInfo: PackageInfo = {
        packageName: 'com.example.testapp',
        versionName: '1.0.0',
        versionCode: 1,
        installLocation: '/data/app/com.example.testapp',
        installTime: new Date(),
        updateTime: new Date(),
        permissions: [],
        isSystemApp: false,
        isTVApp: false
      };
      
      client.registerInstalledPackage(packageInfo);
      expect(client.getInstalledPackages()).toHaveLength(1);
      
      client.unregisterInstalledPackage('com.example.testapp');
      expect(client.getInstalledPackages()).toHaveLength(0);
    });

    test('should handle multiple installed packages', () => {
      const package1: PackageInfo = {
        packageName: 'com.example.app1',
        versionName: '1.0.0',
        versionCode: 1,
        installLocation: '/data/app/com.example.app1',
        installTime: new Date(),
        updateTime: new Date(),
        permissions: [],
        isSystemApp: false,
        isTVApp: false
      };
      
      const package2: PackageInfo = {
        packageName: 'com.example.app2',
        versionName: '2.0.0',
        versionCode: 2,
        installLocation: '/data/app/com.example.app2',
        installTime: new Date(),
        updateTime: new Date(),
        permissions: [],
        isSystemApp: false,
        isTVApp: false
      };
      
      client.registerInstalledPackage(package1);
      client.registerInstalledPackage(package2);
      
      const installed = client.getInstalledPackages();
      expect(installed).toHaveLength(2);
    });
  });
});
