/**
 * Package Manager - Handles APK installation and management
 */

import { PackageInfo, InstallResult } from '../models';
import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';
import { promisify } from 'util';

const readFile = promisify(fs.readFile);
const writeFile = promisify(fs.writeFile);
const unlink = promisify(fs.unlink);
const access = promisify(fs.access);
const mkdir = promisify(fs.mkdir);

export interface PackageManager {
  installPackage(apkPath: string): Promise<InstallResult>;
  uninstallPackage(packageName: string): Promise<void>;
  updatePackage(packageName: string, apkPath: string): Promise<void>;
  getInstalledPackages(): Promise<PackageInfo[]>;
  verifySignature(apkPath: string): Promise<boolean>;
}

/**
 * APK metadata extracted from the package
 */
interface APKMetadata {
  packageName: string;
  versionName: string;
  versionCode: number;
  permissions: string[];
  isTVApp: boolean;
  hasValidSignature: boolean;
}

export class PackageManagerImpl implements PackageManager {
  private installedPackages: Map<string, PackageInfo> = new Map();
  private registryPath: string;
  private installDir: string;

  constructor(dataDir: string = './data/packages') {
    this.registryPath = path.join(dataDir, 'registry.json');
    this.installDir = path.join(dataDir, 'installed');
    this.initializeStorage();
  }

  /**
   * Initialize storage directories and load existing registry
   */
  private async initializeStorage(): Promise<void> {
    try {
      await mkdir(path.dirname(this.registryPath), { recursive: true });
      await mkdir(this.installDir, { recursive: true });
      await this.loadRegistry();
    } catch (error) {
      // Directories might already exist
    }
  }

  /**
   * Load the package registry from disk
   */
  private async loadRegistry(): Promise<void> {
    try {
      await access(this.registryPath, fs.constants.R_OK);
      const data = await readFile(this.registryPath, 'utf-8');
      const packages = JSON.parse(data);
      
      this.installedPackages = new Map(
        packages.map((pkg: any) => [
          pkg.packageName,
          {
            ...pkg,
            installTime: new Date(pkg.installTime),
            updateTime: new Date(pkg.updateTime)
          }
        ])
      );
    } catch (error) {
      // Registry doesn't exist yet, start with empty map
      this.installedPackages = new Map();
    }
  }

  /**
   * Save the package registry to disk
   */
  private async saveRegistry(): Promise<void> {
    const packages = Array.from(this.installedPackages.values());
    const data = JSON.stringify(packages, null, 2);
    await writeFile(this.registryPath, data, 'utf-8');
  }

  /**
   * Extract metadata from an APK file
   */
  private async extractAPKMetadata(apkPath: string): Promise<APKMetadata> {
    // Verify file exists
    try {
      await access(apkPath, fs.constants.R_OK);
    } catch (error) {
      throw new Error(`APK file not found: ${apkPath}`);
    }

    // Read APK file
    const apkData = await readFile(apkPath);
    
    // In a real implementation, we would parse the APK (ZIP) file and extract
    // the AndroidManifest.xml. For this implementation, we'll simulate this
    // by parsing the filename and checking file contents for TV indicators.
    
    // Extract package name from filename (simplified)
    const filename = path.basename(apkPath, '.apk');
    const parts = filename.split('-');
    const packageName = parts[0] || 'com.unknown.app';
    const versionName = parts[1] || '1.0.0';
    const versionCode = parseInt(parts[2] || '1', 10);

    // Check for TV app indicators in the APK data
    const apkContent = apkData.toString('utf-8', 0, Math.min(apkData.length, 10000));
    const isTVApp = this.detectTVApp(apkContent, apkData);

    // Extract permissions (simplified - would parse manifest in real implementation)
    const permissions = this.extractPermissions(apkContent);

    // Verify signature
    const hasValidSignature = await this.verifySignature(apkPath);

    return {
      packageName,
      versionName,
      versionCode,
      permissions,
      isTVApp,
      hasValidSignature
    };
  }

  /**
   * Detect if an APK is an Android TV application
   */
  private detectTVApp(content: string, data: Buffer): boolean {
    // Check for TV-specific indicators:
    // 1. Leanback launcher category
    // 2. TV feature requirements
    // 3. TV-specific permissions
    
    const tvIndicators = [
      'android.intent.category.LEANBACK_LAUNCHER',
      'android.software.leanback',
      'android.hardware.touchscreen',
      'uses-feature.*leanback',
      'CATEGORY_LEANBACK'
    ];

    for (const indicator of tvIndicators) {
      if (content.includes(indicator) || data.includes(indicator)) {
        return true;
      }
    }

    return false;
  }

  /**
   * Extract permissions from APK content
   */
  private extractPermissions(content: string): string[] {
    const permissions: string[] = [];
    
    // Common Android permissions to look for
    const commonPermissions = [
      'android.permission.INTERNET',
      'android.permission.ACCESS_NETWORK_STATE',
      'android.permission.WRITE_EXTERNAL_STORAGE',
      'android.permission.READ_EXTERNAL_STORAGE',
      'android.permission.CAMERA',
      'android.permission.RECORD_AUDIO',
      'android.permission.ACCESS_FINE_LOCATION',
      'android.permission.ACCESS_COARSE_LOCATION'
    ];

    for (const permission of commonPermissions) {
      if (content.includes(permission)) {
        permissions.push(permission);
      }
    }

    return permissions;
  }

  /**
   * Verify APK signature
   */
  async verifySignature(apkPath: string): Promise<boolean> {
    try {
      // Verify file exists
      await access(apkPath, fs.constants.R_OK);
      
      // Read the APK file
      const apkData = await readFile(apkPath);
      
      // In a real implementation, we would:
      // 1. Extract the META-INF/CERT.RSA or META-INF/CERT.DSA file
      // 2. Verify the certificate chain
      // 3. Verify the signature against the manifest
      
      // For this implementation, we'll perform basic validation:
      // 1. Check if file is a valid ZIP (APK is a ZIP file)
      // 2. Check for signature files in the header
      
      // Check for ZIP signature (PK\x03\x04)
      if (apkData.length < 4) {
        return false;
      }
      
      const zipSignature = apkData.slice(0, 4);
      if (zipSignature[0] !== 0x50 || zipSignature[1] !== 0x4B) {
        return false;
      }

      // Check for META-INF signature indicators
      const content = apkData.toString('utf-8', 0, Math.min(apkData.length, 50000));
      const hasSignature = content.includes('META-INF') && 
                          (content.includes('CERT.RSA') || 
                           content.includes('CERT.DSA') ||
                           content.includes('CERT.EC'));

      return hasSignature;
    } catch (error) {
      return false;
    }
  }

  /**
   * Install a package from an APK file
   */
  async installPackage(apkPath: string): Promise<InstallResult> {
    const installTime = new Date();

    try {
      // Extract metadata from APK
      const metadata = await this.extractAPKMetadata(apkPath);

      // Verify signature
      if (!metadata.hasValidSignature) {
        return {
          success: false,
          packageName: metadata.packageName,
          installTime,
          errorMessage: 'APK signature verification failed'
        };
      }

      // Check if package already exists
      if (this.installedPackages.has(metadata.packageName)) {
        return {
          success: false,
          packageName: metadata.packageName,
          installTime,
          errorMessage: 'Package already installed. Use updatePackage to update.'
        };
      }

      // Copy APK to install directory
      const destPath = path.join(this.installDir, `${metadata.packageName}.apk`);
      const apkData = await readFile(apkPath);
      await writeFile(destPath, apkData);

      // Create package info
      const packageInfo: PackageInfo = {
        packageName: metadata.packageName,
        versionName: metadata.versionName,
        versionCode: metadata.versionCode,
        installLocation: destPath,
        installTime,
        updateTime: installTime,
        permissions: metadata.permissions,
        isSystemApp: false,
        isTVApp: metadata.isTVApp
      };

      // Add to registry
      this.installedPackages.set(metadata.packageName, packageInfo);
      await this.saveRegistry();

      return {
        success: true,
        packageName: metadata.packageName,
        installTime
      };
    } catch (error) {
      return {
        success: false,
        packageName: '',
        installTime,
        errorMessage: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Uninstall a package
   */
  async uninstallPackage(packageName: string): Promise<void> {
    const packageInfo = this.installedPackages.get(packageName);
    
    if (!packageInfo) {
      throw new Error(`Package not found: ${packageName}`);
    }

    if (packageInfo.isSystemApp) {
      throw new Error(`Cannot uninstall system app: ${packageName}`);
    }

    // Delete APK file
    try {
      await unlink(packageInfo.installLocation);
    } catch (error) {
      // File might already be deleted, continue
    }

    // Remove from registry
    this.installedPackages.delete(packageName);
    await this.saveRegistry();
  }

  /**
   * Update an existing package
   */
  async updatePackage(packageName: string, apkPath: string): Promise<void> {
    const existingPackage = this.installedPackages.get(packageName);
    
    if (!existingPackage) {
      throw new Error(`Package not found: ${packageName}`);
    }

    // Extract metadata from new APK
    const metadata = await this.extractAPKMetadata(apkPath);

    // Verify it's the same package
    if (metadata.packageName !== packageName) {
      throw new Error(`Package name mismatch: expected ${packageName}, got ${metadata.packageName}`);
    }

    // Verify signature
    if (!metadata.hasValidSignature) {
      throw new Error('APK signature verification failed');
    }

    // Check version code (new version should be higher)
    if (metadata.versionCode <= existingPackage.versionCode) {
      throw new Error(`New version code (${metadata.versionCode}) must be higher than existing (${existingPackage.versionCode})`);
    }

    // Delete old APK
    try {
      await unlink(existingPackage.installLocation);
    } catch (error) {
      // Continue even if deletion fails
    }

    // Copy new APK to install directory
    const destPath = path.join(this.installDir, `${metadata.packageName}.apk`);
    const apkData = await readFile(apkPath);
    await writeFile(destPath, apkData);

    // Update package info (preserve install time, update other fields)
    const updatedPackageInfo: PackageInfo = {
      packageName: metadata.packageName,
      versionName: metadata.versionName,
      versionCode: metadata.versionCode,
      installLocation: destPath,
      installTime: existingPackage.installTime, // Preserve original install time
      updateTime: new Date(),
      permissions: metadata.permissions,
      isSystemApp: existingPackage.isSystemApp,
      isTVApp: metadata.isTVApp
    };

    // Update registry
    this.installedPackages.set(packageName, updatedPackageInfo);
    await this.saveRegistry();
  }

  /**
   * Get all installed packages
   */
  async getInstalledPackages(): Promise<PackageInfo[]> {
    return Array.from(this.installedPackages.values());
  }
}
