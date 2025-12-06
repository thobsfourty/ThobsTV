/**
 * Uninstaller Service
 * Handles complete cleanup of emulator installation
 */

import * as fs from 'fs';
import * as path from 'path';

export interface UninstallOptions {
  removeUserData: boolean;
  removeAndroidImages: boolean;
  removeConfiguration: boolean;
  removeCache: boolean;
}

export interface UninstallResult {
  success: boolean;
  itemsRemoved: string[];
  errors: string[];
  spaceFreed: number; // bytes
}

export class UninstallerService {
  private installationPaths: string[];
  private userDataPaths: string[];
  private cachePaths: string[];

  constructor() {
    const baseDir = process.cwd();
    
    this.installationPaths = [
      path.join(baseDir, 'dist'),
      path.join(baseDir, 'android-components', 'build'),
      path.join(baseDir, 'node_modules')
    ];

    this.userDataPaths = [
      path.join(baseDir, 'config', 'first-run.json'),
      path.join(baseDir, 'config', 'emulator.config.json'),
      path.join(baseDir, 'android-images'),
      path.join(baseDir, 'user-data')
    ];

    this.cachePaths = [
      path.join(baseDir, 'coverage'),
      path.join(baseDir, '.cache'),
      path.join(baseDir, 'temp')
    ];
  }

  /**
   * Perform uninstallation with specified options
   */
  async uninstall(options: UninstallOptions): Promise<UninstallResult> {
    const itemsRemoved: string[] = [];
    const errors: string[] = [];
    let spaceFreed = 0;

    try {
      // Always remove core installation files
      for (const installPath of this.installationPaths) {
        try {
          const size = await this.getDirectorySize(installPath);
          await this.removeDirectory(installPath);
          itemsRemoved.push(installPath);
          spaceFreed += size;
        } catch (error) {
          if (fs.existsSync(installPath)) {
            errors.push(`Failed to remove ${installPath}: ${error}`);
          }
        }
      }

      // Remove user data if requested
      if (options.removeUserData) {
        for (const dataPath of this.userDataPaths) {
          try {
            const size = await this.getPathSize(dataPath);
            await this.removePath(dataPath);
            itemsRemoved.push(dataPath);
            spaceFreed += size;
          } catch (error) {
            if (fs.existsSync(dataPath)) {
              errors.push(`Failed to remove ${dataPath}: ${error}`);
            }
          }
        }
      }

      // Remove cache if requested
      if (options.removeCache) {
        for (const cachePath of this.cachePaths) {
          try {
            const size = await this.getPathSize(cachePath);
            await this.removePath(cachePath);
            itemsRemoved.push(cachePath);
            spaceFreed += size;
          } catch (error) {
            if (fs.existsSync(cachePath)) {
              errors.push(`Failed to remove ${cachePath}: ${error}`);
            }
          }
        }
      }

      // Remove Android images if requested
      if (options.removeAndroidImages) {
        const imagesPath = path.join(process.cwd(), 'android-images');
        try {
          const size = await this.getDirectorySize(imagesPath);
          await this.removeDirectory(imagesPath);
          itemsRemoved.push(imagesPath);
          spaceFreed += size;
        } catch (error) {
          if (fs.existsSync(imagesPath)) {
            errors.push(`Failed to remove Android images: ${error}`);
          }
        }
      }

      // Remove configuration if requested
      if (options.removeConfiguration) {
        const configPath = path.join(process.cwd(), 'config');
        try {
          const size = await this.getDirectorySize(configPath);
          await this.removeDirectory(configPath);
          itemsRemoved.push(configPath);
          spaceFreed += size;
        } catch (error) {
          if (fs.existsSync(configPath)) {
            errors.push(`Failed to remove configuration: ${error}`);
          }
        }
      }

    } catch (error) {
      errors.push(`Uninstallation error: ${error}`);
    }

    return {
      success: errors.length === 0,
      itemsRemoved,
      errors,
      spaceFreed
    };
  }

  /**
   * Get default uninstall options
   */
  getDefaultUninstallOptions(): UninstallOptions {
    return {
      removeUserData: true,
      removeAndroidImages: true,
      removeConfiguration: true,
      removeCache: true
    };
  }

  /**
   * Preview what will be removed without actually removing
   */
  async previewUninstall(options: UninstallOptions): Promise<{
    paths: string[];
    estimatedSpaceFreed: number;
  }> {
    const paths: string[] = [];
    let estimatedSpaceFreed = 0;

    // Core installation
    for (const installPath of this.installationPaths) {
      if (fs.existsSync(installPath)) {
        paths.push(installPath);
        estimatedSpaceFreed += await this.getPathSize(installPath);
      }
    }

    // User data
    if (options.removeUserData) {
      for (const dataPath of this.userDataPaths) {
        if (fs.existsSync(dataPath)) {
          paths.push(dataPath);
          estimatedSpaceFreed += await this.getPathSize(dataPath);
        }
      }
    }

    // Cache
    if (options.removeCache) {
      for (const cachePath of this.cachePaths) {
        if (fs.existsSync(cachePath)) {
          paths.push(cachePath);
          estimatedSpaceFreed += await this.getPathSize(cachePath);
        }
      }
    }

    // Android images
    if (options.removeAndroidImages) {
      const imagesPath = path.join(process.cwd(), 'android-images');
      if (fs.existsSync(imagesPath)) {
        paths.push(imagesPath);
        estimatedSpaceFreed += await this.getDirectorySize(imagesPath);
      }
    }

    // Configuration
    if (options.removeConfiguration) {
      const configPath = path.join(process.cwd(), 'config');
      if (fs.existsSync(configPath)) {
        paths.push(configPath);
        estimatedSpaceFreed += await this.getDirectorySize(configPath);
      }
    }

    return { paths, estimatedSpaceFreed };
  }

  /**
   * Generate uninstallation report
   */
  generateUninstallReport(result: UninstallResult): string {
    let report = '=== Android Emulator Uninstallation Report ===\n\n';

    if (result.success) {
      report += 'Status: ✓ Uninstallation completed successfully\n\n';
    } else {
      report += 'Status: ⚠ Uninstallation completed with errors\n\n';
    }

    report += `Items Removed: ${result.itemsRemoved.length}\n`;
    result.itemsRemoved.forEach(item => {
      report += `  - ${item}\n`;
    });
    report += '\n';

    if (result.errors.length > 0) {
      report += `Errors: ${result.errors.length}\n`;
      result.errors.forEach(error => {
        report += `  - ${error}\n`;
      });
      report += '\n';
    }

    report += `Space Freed: ${this.formatBytes(result.spaceFreed)}\n`;

    return report;
  }

  /**
   * Remove a file or directory
   */
  private async removePath(targetPath: string): Promise<void> {
    if (!fs.existsSync(targetPath)) {
      return;
    }

    const stats = fs.statSync(targetPath);
    if (stats.isDirectory()) {
      await this.removeDirectory(targetPath);
    } else {
      fs.unlinkSync(targetPath);
    }
  }

  /**
   * Recursively remove a directory
   */
  private async removeDirectory(dirPath: string): Promise<void> {
    if (!fs.existsSync(dirPath)) {
      return;
    }

    const entries = fs.readdirSync(dirPath, { withFileTypes: true });
    
    for (const entry of entries) {
      const fullPath = path.join(dirPath, entry.name);
      
      if (entry.isDirectory()) {
        await this.removeDirectory(fullPath);
      } else {
        fs.unlinkSync(fullPath);
      }
    }

    fs.rmdirSync(dirPath);
  }

  /**
   * Get size of a file or directory
   */
  private async getPathSize(targetPath: string): Promise<number> {
    if (!fs.existsSync(targetPath)) {
      return 0;
    }

    const stats = fs.statSync(targetPath);
    if (stats.isDirectory()) {
      return await this.getDirectorySize(targetPath);
    } else {
      return stats.size;
    }
  }

  /**
   * Calculate total size of a directory
   */
  private async getDirectorySize(dirPath: string): Promise<number> {
    if (!fs.existsSync(dirPath)) {
      return 0;
    }

    let totalSize = 0;
    const entries = fs.readdirSync(dirPath, { withFileTypes: true });

    for (const entry of entries) {
      const fullPath = path.join(dirPath, entry.name);
      
      if (entry.isDirectory()) {
        totalSize += await this.getDirectorySize(fullPath);
      } else {
        const stats = fs.statSync(fullPath);
        totalSize += stats.size;
      }
    }

    return totalSize;
  }

  /**
   * Format bytes to human-readable string
   */
  private formatBytes(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`;
    if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  }
}
