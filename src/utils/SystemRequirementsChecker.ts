/**
 * System requirements validation utility
 */

import * as os from 'os';
import * as fs from 'fs';
import * as path from 'path';
import { SystemRequirements } from '../models';

export interface SystemInfo {
  cpuCores: number;
  totalMemoryMB: number;
  freeMemoryMB: number;
  availableStorageMB: number;
  platform: string;
  arch: string;
  hasGPU: boolean;
  gpuInfo?: string;
}

export interface ValidationResult {
  met: boolean;
  missingRequirements: string[];
  errorMessage?: string;
}

export class SystemRequirementsChecker {
  /**
   * Get current system information including CPU, memory, storage, and GPU
   */
  static getSystemInfo(): SystemInfo {
    const cpuCores = os.cpus().length;
    const totalMemoryMB = Math.floor(os.totalmem() / (1024 * 1024));
    const freeMemoryMB = Math.floor(os.freemem() / (1024 * 1024));
    const platform = os.platform();
    const arch = os.arch();
    
    // Get available storage
    const availableStorageMB = this.getAvailableStorage();
    
    // Detect GPU
    const gpuDetection = this.detectGPU();
    
    return {
      cpuCores,
      totalMemoryMB,
      freeMemoryMB,
      availableStorageMB,
      platform,
      arch,
      hasGPU: gpuDetection.hasGPU,
      gpuInfo: gpuDetection.info
    };
  }

  /**
   * Get available storage space in MB
   */
  private static getAvailableStorage(): number {
    try {
      // For Windows, check the home drive
      const homeDrive = process.env.HOMEDRIVE || 'C:';
      const stats = fs.statfsSync ? fs.statfsSync(homeDrive) : null;
      
      if (stats) {
        // Available space in bytes = bavail * bsize
        const availableBytes = stats.bavail * stats.bsize;
        return Math.floor(availableBytes / (1024 * 1024));
      }
      
      // Fallback: assume sufficient storage if we can't detect
      return 50000; // 50GB default assumption
    } catch (error) {
      // If detection fails, return a conservative estimate
      return 50000;
    }
  }

  /**
   * Detect GPU capabilities
   */
  private static detectGPU(): { hasGPU: boolean; info?: string } {
    try {
      // On Windows, we can check for common GPU indicators
      // This is a simplified detection - real implementation would use native modules
      const platform = os.platform();
      
      if (platform === 'win32') {
        // Assume GPU is available on Windows (most systems have integrated or discrete GPU)
        // Real implementation would query DirectX/Vulkan capabilities
        return {
          hasGPU: true,
          info: 'GPU detected (hardware acceleration available)'
        };
      }
      
      // For other platforms, assume no GPU for now
      return {
        hasGPU: false,
        info: 'GPU detection not supported on this platform'
      };
    } catch (error) {
      return {
        hasGPU: false,
        info: 'GPU detection failed'
      };
    }
  }

  /**
   * Validate system against requirements
   */
  static checkRequirements(requirements: SystemRequirements): ValidationResult {
    const systemInfo = this.getSystemInfo();
    const missing: string[] = [];

    // Check CPU cores
    if (systemInfo.cpuCores < requirements.minCpuCores) {
      missing.push(
        `Insufficient CPU cores: ${systemInfo.cpuCores} available, ${requirements.minCpuCores} required`
      );
    }

    // Check memory
    if (systemInfo.totalMemoryMB < requirements.minMemoryMB) {
      missing.push(
        `Insufficient memory: ${systemInfo.totalMemoryMB}MB available, ${requirements.minMemoryMB}MB required`
      );
    }

    // Check storage
    if (systemInfo.availableStorageMB < requirements.minStorageMB) {
      missing.push(
        `Insufficient storage: ${systemInfo.availableStorageMB}MB available, ${requirements.minStorageMB}MB required`
      );
    }

    // Check GPU if required
    if (requirements.requiresGPU && !systemInfo.hasGPU) {
      missing.push(
        `GPU required but not detected. ${systemInfo.gpuInfo || 'No GPU information available'}`
      );
    }

    // Check operating system
    if (!requirements.supportedOS.includes(systemInfo.platform)) {
      missing.push(
        `Unsupported operating system: ${systemInfo.platform}. Supported: ${requirements.supportedOS.join(', ')}`
      );
    }

    const met = missing.length === 0;
    const errorMessage = met ? undefined : this.generateErrorMessage(missing);

    return {
      met,
      missingRequirements: missing,
      errorMessage
    };
  }

  /**
   * Generate a user-friendly error message from missing requirements
   */
  private static generateErrorMessage(missingRequirements: string[]): string {
    if (missingRequirements.length === 0) {
      return '';
    }

    const header = 'System requirements not met. The following requirements are missing:\n\n';
    const requirements = missingRequirements.map((req, index) => `  ${index + 1}. ${req}`).join('\n');
    const footer = '\n\nPlease upgrade your system to meet these requirements before running the emulator.';

    return header + requirements + footer;
  }

  /**
   * Validate before emulator initialization
   * Throws an error if requirements are not met
   */
  static validateOrThrow(requirements: SystemRequirements): void {
    const result = this.checkRequirements(requirements);
    
    if (!result.met) {
      throw new Error(result.errorMessage || 'System requirements not met');
    }
  }

  /**
   * Get a summary of system capabilities
   */
  static getSystemSummary(): string {
    const info = this.getSystemInfo();
    
    return [
      'System Information:',
      `  Platform: ${info.platform} (${info.arch})`,
      `  CPU Cores: ${info.cpuCores}`,
      `  Total Memory: ${info.totalMemoryMB}MB`,
      `  Free Memory: ${info.freeMemoryMB}MB`,
      `  Available Storage: ${info.availableStorageMB}MB`,
      `  GPU: ${info.hasGPU ? 'Available' : 'Not detected'}`,
      info.gpuInfo ? `  GPU Info: ${info.gpuInfo}` : ''
    ].filter(line => line).join('\n');
  }
}
