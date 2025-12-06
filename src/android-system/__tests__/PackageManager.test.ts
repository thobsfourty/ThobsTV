/**
 * Tests for PackageManager
 */

import { PackageManagerImpl } from '../PackageManager';
import { InstallResult, PackageInfo } from '../../models';
import * as fs from 'fs';
import * as path from 'path';
import { promisify } from 'util';

const writeFile = promisify(fs.writeFile);
const mkdir = promisify(fs.mkdir);
const rmdir = promisify(fs.rmdir);
const unlink = promisify(fs.unlink);
const readdir = promisify(fs.readdir);

describe('PackageManager', () => {
  let packageManager: PackageManagerImpl;
  let testDir: string;
  let apkDir: string;

  beforeEach(async () => {
    // Create test directories
    testDir = path.join(__dirname, 'test-packages');
    apkDir = path.join(__dirname, 'test-apks');
    
    await mkdir(testDir, { recursive: true });
    await mkdir(apkDir, { recursive: true });
    
    packageManager = new PackageManagerImpl(testDir);
    
    // Wait for initialization
    await new Promise(resolve => setTimeout(resolve, 100));
  });

  afterEach(async () => {
    // Clean up test directories
    try {
      const files = await readdir(testDir);
      for (const file of files) {
        const filePath = path.join(testDir, file);
        try {
          await unlink(filePath);
        } catch (e) {
          // Might be a directory
          try {
            const subFiles = await readdir(filePath);
            for (const subFile of subFiles) {
              await unlink(path.join(filePath, subFile));
            }
            await rmdir(filePath);
          } catch (e2) {
            // Ignore
          }
        }
      }
      await rmdir(testDir);
    } catch (error) {
      // Directory might not exist
    }

    try {
      const files = await readdir(apkDir);
      for (const file of files) {
        await unlink(path.join(apkDir, file));
      }
      await rmdir(apkDir);
    } catch (error) {
      // Directory might not exist
    }
  });

  /**
   * Helper function to create a mock APK file
   */
  async function createMockAPK(
    packageName: string,
    versionName: string,
    versionCode: number,
    isTVApp: boolean = false
  ): Promise<string> {
    const filename = `${packageName}-${versionName}-${versionCode}.apk`;
    const apkPath = path.join(apkDir, filename);

    // Create a mock APK with ZIP signature and metadata
    const zipHeader = Buffer.from([0x50, 0x4B, 0x03, 0x04]); // PK\x03\x04
    
    let content = 'META-INF/CERT.RSA\n';
    content += 'AndroidManifest.xml\n';
    content += `package="${packageName}"\n`;
    content += `versionName="${versionName}"\n`;
    content += `versionCode="${versionCode}"\n`;
    content += 'android.permission.INTERNET\n';
    content += 'android.permission.ACCESS_NETWORK_STATE\n';
    
    if (isTVApp) {
      content += 'android.intent.category.LEANBACK_LAUNCHER\n';
      content += 'android.software.leanback\n';
    }

    const contentBuffer = Buffer.from(content, 'utf-8');
    const apkData = Buffer.concat([zipHeader, contentBuffer]);

    await writeFile(apkPath, apkData);
    return apkPath;
  }

  describe('installPackage', () => {
    test('should install a valid APK', async () => {
      const apkPath = await createMockAPK('com.test.app', '1.0.0', 1);
      
      const result = await packageManager.installPackage(apkPath);
      
      expect(result.success).toBe(true);
      expect(result.packageName).toBe('com.test.app');
      expect(result.errorMessage).toBeUndefined();
    });

    test('should reject APK without valid signature', async () => {
      const apkPath = path.join(apkDir, 'invalid.apk');
      await writeFile(apkPath, 'invalid content');
      
      const result = await packageManager.installPackage(apkPath);
      
      expect(result.success).toBe(false);
      expect(result.errorMessage).toContain('signature');
    });

    test('should reject installing already installed package', async () => {
      const apkPath = await createMockAPK('com.test.app', '1.0.0', 1);
      
      await packageManager.installPackage(apkPath);
      const result = await packageManager.installPackage(apkPath);
      
      expect(result.success).toBe(false);
      expect(result.errorMessage).toContain('already installed');
    });

    test('should detect TV apps correctly', async () => {
      const apkPath = await createMockAPK('com.test.tvapp', '1.0.0', 1, true);
      
      const result = await packageManager.installPackage(apkPath);
      expect(result.success).toBe(true);
      
      const packages = await packageManager.getInstalledPackages();
      const tvApp = packages.find(p => p.packageName === 'com.test.tvapp');
      
      expect(tvApp).toBeDefined();
      expect(tvApp!.isTVApp).toBe(true);
    });

    test('should handle non-existent APK file', async () => {
      const result = await packageManager.installPackage('/non/existent/path.apk');
      
      expect(result.success).toBe(false);
      expect(result.errorMessage).toBeDefined();
    });
  });

  describe('verifySignature', () => {
    test('should verify valid APK signature', async () => {
      const apkPath = await createMockAPK('com.test.app', '1.0.0', 1);
      
      const isValid = await packageManager.verifySignature(apkPath);
      
      expect(isValid).toBe(true);
    });

    test('should reject invalid signature', async () => {
      const apkPath = path.join(apkDir, 'invalid.apk');
      await writeFile(apkPath, 'not a valid apk');
      
      const isValid = await packageManager.verifySignature(apkPath);
      
      expect(isValid).toBe(false);
    });

    test('should reject non-existent file', async () => {
      const isValid = await packageManager.verifySignature('/non/existent.apk');
      
      expect(isValid).toBe(false);
    });
  });

  describe('uninstallPackage', () => {
    test('should uninstall an installed package', async () => {
      const apkPath = await createMockAPK('com.test.app', '1.0.0', 1);
      await packageManager.installPackage(apkPath);
      
      await packageManager.uninstallPackage('com.test.app');
      
      const packages = await packageManager.getInstalledPackages();
      expect(packages.find(p => p.packageName === 'com.test.app')).toBeUndefined();
    });

    test('should throw error for non-existent package', async () => {
      await expect(
        packageManager.uninstallPackage('com.non.existent')
      ).rejects.toThrow('Package not found');
    });

    test('should prevent uninstalling system apps', async () => {
      const apkPath = await createMockAPK('com.test.app', '1.0.0', 1);
      await packageManager.installPackage(apkPath);
      
      // Manually mark as system app
      const packages = await packageManager.getInstalledPackages();
      const pkg = packages[0];
      pkg.isSystemApp = true;
      
      await expect(
        packageManager.uninstallPackage('com.test.app')
      ).rejects.toThrow('Cannot uninstall system app');
    });
  });

  describe('updatePackage', () => {
    test('should update an existing package', async () => {
      const apkPath1 = await createMockAPK('com.test.app', '1.0.0', 1);
      await packageManager.installPackage(apkPath1);
      
      const apkPath2 = await createMockAPK('com.test.app', '2.0.0', 2);
      await packageManager.updatePackage('com.test.app', apkPath2);
      
      const packages = await packageManager.getInstalledPackages();
      const updated = packages.find(p => p.packageName === 'com.test.app');
      
      expect(updated).toBeDefined();
      expect(updated!.versionName).toBe('2.0.0');
      expect(updated!.versionCode).toBe(2);
    });

    test('should preserve install time during update', async () => {
      const apkPath1 = await createMockAPK('com.test.app', '1.0.0', 1);
      await packageManager.installPackage(apkPath1);
      
      const packages1 = await packageManager.getInstalledPackages();
      const originalInstallTime = packages1[0].installTime;
      
      // Wait a bit to ensure different timestamps
      await new Promise(resolve => setTimeout(resolve, 10));
      
      const apkPath2 = await createMockAPK('com.test.app', '2.0.0', 2);
      await packageManager.updatePackage('com.test.app', apkPath2);
      
      const packages2 = await packageManager.getInstalledPackages();
      const updated = packages2.find(p => p.packageName === 'com.test.app');
      
      expect(updated!.installTime).toEqual(originalInstallTime);
      expect(updated!.updateTime.getTime()).toBeGreaterThan(originalInstallTime.getTime());
    });

    test('should reject update with lower version code', async () => {
      const apkPath1 = await createMockAPK('com.test.app', '2.0.0', 2);
      await packageManager.installPackage(apkPath1);
      
      const apkPath2 = await createMockAPK('com.test.app', '1.0.0', 1);
      
      await expect(
        packageManager.updatePackage('com.test.app', apkPath2)
      ).rejects.toThrow('version code');
    });

    test('should reject update for non-existent package', async () => {
      const apkPath = await createMockAPK('com.test.app', '1.0.0', 1);
      
      await expect(
        packageManager.updatePackage('com.non.existent', apkPath)
      ).rejects.toThrow('Package not found');
    });

    test('should reject update with mismatched package name', async () => {
      const apkPath1 = await createMockAPK('com.test.app1', '1.0.0', 1);
      await packageManager.installPackage(apkPath1);
      
      const apkPath2 = await createMockAPK('com.test.app2', '2.0.0', 2);
      
      await expect(
        packageManager.updatePackage('com.test.app1', apkPath2)
      ).rejects.toThrow('Package name mismatch');
    });
  });

  describe('getInstalledPackages', () => {
    test('should return empty array when no packages installed', async () => {
      const packages = await packageManager.getInstalledPackages();
      
      expect(packages).toEqual([]);
    });

    test('should return all installed packages', async () => {
      const apk1 = await createMockAPK('com.test.app1', '1.0.0', 1);
      const apk2 = await createMockAPK('com.test.app2', '2.0.0', 2);
      const apk3 = await createMockAPK('com.test.tvapp', '1.5.0', 3, true);
      
      await packageManager.installPackage(apk1);
      await packageManager.installPackage(apk2);
      await packageManager.installPackage(apk3);
      
      const packages = await packageManager.getInstalledPackages();
      
      expect(packages).toHaveLength(3);
      expect(packages.map(p => p.packageName)).toContain('com.test.app1');
      expect(packages.map(p => p.packageName)).toContain('com.test.app2');
      expect(packages.map(p => p.packageName)).toContain('com.test.tvapp');
    });
  });

  describe('persistence', () => {
    test('should persist installed packages across instances', async () => {
      const apkPath = await createMockAPK('com.test.app', '1.0.0', 1);
      await packageManager.installPackage(apkPath);
      
      // Create new instance with same data directory
      const newPackageManager = new PackageManagerImpl(testDir);
      await new Promise(resolve => setTimeout(resolve, 100));
      
      const packages = await newPackageManager.getInstalledPackages();
      
      expect(packages).toHaveLength(1);
      expect(packages[0].packageName).toBe('com.test.app');
    });
  });
});
