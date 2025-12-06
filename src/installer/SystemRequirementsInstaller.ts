/**
 * System Requirements Installer
 * Validates system requirements during installation process
 */

import { SystemRequirementsChecker } from '../utils/SystemRequirementsChecker';

export interface InstallationRequirements {
  cpuCores: number;
  memoryGB: number;
  storageGB: number;
  platform: string;
  virtualizationSupport: boolean;
}

export interface InstallationCheckResult {
  passed: boolean;
  errors: string[];
  warnings: string[];
  systemInfo: {
    cpuCores: number;
    memoryGB: number;
    storageGB: number;
    platform: string;
    virtualizationEnabled: boolean;
  };
}

export class SystemRequirementsInstaller {
  private checker: SystemRequirementsChecker;
  private requirements: InstallationRequirements;

  constructor() {
    this.checker = new SystemRequirementsChecker();
    this.requirements = {
      cpuCores: 2,
      memoryGB: 4,
      storageGB: 8,
      platform: 'win32',
      virtualizationSupport: true
    };
  }

  /**
   * Perform comprehensive system requirements check during installation
   */
  async checkInstallationRequirements(): Promise<InstallationCheckResult> {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Check platform
    if (process.platform !== this.requirements.platform) {
      errors.push(`Unsupported platform: ${process.platform}. This emulator requires Windows (win32).`);
    }

    // Check CPU cores
    const cpuCores = this.checker.getCPUCores();
    if (cpuCores < this.requirements.cpuCores) {
      errors.push(`Insufficient CPU cores: ${cpuCores} available, ${this.requirements.cpuCores} required.`);
    }

    // Check memory
    const memoryGB = this.checker.getMemoryGB();
    if (memoryGB < this.requirements.memoryGB) {
      errors.push(`Insufficient memory: ${memoryGB.toFixed(1)}GB available, ${this.requirements.memoryGB}GB required.`);
    }

    // Check storage
    const storageGB = await this.checker.getAvailableStorageGB();
    if (storageGB < this.requirements.storageGB) {
      errors.push(`Insufficient storage: ${storageGB.toFixed(1)}GB available, ${this.requirements.storageGB}GB required.`);
    }

    // Check virtualization (warning only, not blocking)
    const virtualizationEnabled = this.checker.isVirtualizationEnabled();
    if (!virtualizationEnabled) {
      warnings.push('Hardware virtualization is not enabled. Performance will be significantly reduced. Please enable Intel VT-x or AMD-V in BIOS.');
    }

    // Check GPU (warning only)
    const gpuAvailable = this.checker.isGPUAvailable();
    if (!gpuAvailable) {
      warnings.push('GPU hardware acceleration is not available. Graphics performance may be reduced.');
    }

    const systemInfo = {
      cpuCores,
      memoryGB,
      storageGB,
      platform: process.platform,
      virtualizationEnabled
    };

    return {
      passed: errors.length === 0,
      errors,
      warnings,
      systemInfo
    };
  }

  /**
   * Generate user-friendly installation report
   */
  generateInstallationReport(result: InstallationCheckResult): string {
    let report = '=== Android Emulator Installation Requirements Check ===\n\n';
    
    report += 'System Information:\n';
    report += `  Platform: ${result.systemInfo.platform}\n`;
    report += `  CPU Cores: ${result.systemInfo.cpuCores}\n`;
    report += `  Memory: ${result.systemInfo.memoryGB.toFixed(1)}GB\n`;
    report += `  Storage: ${result.systemInfo.storageGB.toFixed(1)}GB\n`;
    report += `  Virtualization: ${result.systemInfo.virtualizationEnabled ? 'Enabled' : 'Disabled'}\n\n`;

    if (result.errors.length > 0) {
      report += 'ERRORS (Installation cannot proceed):\n';
      result.errors.forEach((error, index) => {
        report += `  ${index + 1}. ${error}\n`;
      });
      report += '\n';
    }

    if (result.warnings.length > 0) {
      report += 'WARNINGS (Installation can proceed with reduced performance):\n';
      result.warnings.forEach((warning, index) => {
        report += `  ${index + 1}. ${warning}\n`;
      });
      report += '\n';
    }

    if (result.passed) {
      report += 'Status: ✓ All requirements met. Installation can proceed.\n';
    } else {
      report += 'Status: ✗ Requirements not met. Please resolve errors before installation.\n';
    }

    return report;
  }

  /**
   * Get minimum requirements for display in installer UI
   */
  getMinimumRequirements(): InstallationRequirements {
    return { ...this.requirements };
  }
}
