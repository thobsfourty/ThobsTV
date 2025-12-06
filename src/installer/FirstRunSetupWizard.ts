/**
 * First Run Setup Wizard
 * Guides users through initial emulator configuration
 */

import { AndroidImageDownloader, AndroidImage, DownloadProgress } from './AndroidImageDownloader';
import { SystemRequirementsInstaller, InstallationCheckResult } from './SystemRequirementsInstaller';
import { EmulatorConfig, DeviceProfile, HardwareConfig } from '../models/EmulatorConfig';
import * as fs from 'fs';
import * as path from 'path';

export interface SetupStep {
  id: string;
  title: string;
  description: string;
  completed: boolean;
}

export interface SetupConfiguration {
  androidImage: AndroidImage;
  deviceProfile: DeviceProfile;
  hardwareConfig: HardwareConfig;
  enableGPU: boolean;
  installLocation: string;
}

export type SetupProgressCallback = (step: SetupStep, progress: number) => void;

export class FirstRunSetupWizard {
  private requirementsChecker: SystemRequirementsInstaller;
  private imageDownloader: AndroidImageDownloader;
  private setupSteps: SetupStep[];
  private configPath: string;

  constructor() {
    this.requirementsChecker = new SystemRequirementsInstaller();
    this.imageDownloader = new AndroidImageDownloader();
    this.configPath = path.join(process.cwd(), 'config', 'first-run.json');
    
    this.setupSteps = [
      {
        id: 'requirements',
        title: 'System Requirements Check',
        description: 'Verifying your system meets minimum requirements',
        completed: false
      },
      {
        id: 'android-image',
        title: 'Android System Image',
        description: 'Selecting and downloading Android system image',
        completed: false
      },
      {
        id: 'device-profile',
        title: 'Device Configuration',
        description: 'Configuring virtual device profile',
        completed: false
      },
      {
        id: 'hardware',
        title: 'Hardware Settings',
        description: 'Allocating CPU, memory, and storage resources',
        completed: false
      },
      {
        id: 'finalize',
        title: 'Finalize Setup',
        description: 'Completing installation and creating emulator',
        completed: false
      }
    ];
  }

  /**
   * Check if first run setup is needed
   */
  isFirstRun(): boolean {
    return !fs.existsSync(this.configPath);
  }

  /**
   * Get all setup steps
   */
  getSetupSteps(): SetupStep[] {
    return [...this.setupSteps];
  }

  /**
   * Step 1: Check system requirements
   */
  async checkSystemRequirements(): Promise<InstallationCheckResult> {
    const result = await this.requirementsChecker.checkInstallationRequirements();
    
    if (result.passed) {
      this.markStepCompleted('requirements');
    }
    
    return result;
  }

  /**
   * Step 2: Select and download Android image
   */
  async selectAndDownloadAndroidImage(
    image?: AndroidImage,
    onProgress?: (progress: DownloadProgress) => void
  ): Promise<string> {
    const selectedImage = image || this.imageDownloader.getRecommendedImage();
    
    // Check if already downloaded
    if (this.imageDownloader.isImageDownloaded(selectedImage)) {
      this.markStepCompleted('android-image');
      return 'Image already downloaded';
    }

    // Download image
    const imagePath = await this.imageDownloader.downloadImage(selectedImage, onProgress);
    
    // Install image
    await this.imageDownloader.installImage(imagePath);
    
    this.markStepCompleted('android-image');
    return imagePath;
  }

  /**
   * Step 3: Configure device profile
   */
  async configureDeviceProfile(profile?: DeviceProfile): Promise<DeviceProfile> {
    const deviceProfile = profile || this.getDefaultDeviceProfile();
    
    // Validate device profile
    this.validateDeviceProfile(deviceProfile);
    
    this.markStepCompleted('device-profile');
    return deviceProfile;
  }

  /**
   * Step 4: Configure hardware resources
   */
  async configureHardware(config?: HardwareConfig): Promise<HardwareConfig> {
    const hardwareConfig = config || this.getDefaultHardwareConfig();
    
    // Validate hardware configuration
    await this.validateHardwareConfig(hardwareConfig);
    
    this.markStepCompleted('hardware');
    return hardwareConfig;
  }

  /**
   * Step 5: Finalize setup and create emulator configuration
   */
  async finalizeSetup(setupConfig: SetupConfiguration): Promise<EmulatorConfig> {
    // Create emulator configuration
    const emulatorConfig: EmulatorConfig = {
      id: this.generateEmulatorId(),
      name: 'Android Emulator',
      androidVersion: setupConfig.androidImage.version,
      apiLevel: setupConfig.androidImage.apiLevel,
      deviceProfile: setupConfig.deviceProfile,
      hardware: setupConfig.hardwareConfig,
      network: {
        mode: 'nat',
        dns: 'auto'
      },
      createdAt: new Date(),
      lastModified: new Date()
    };

    // Save configuration
    await this.saveFirstRunConfig(emulatorConfig);
    
    this.markStepCompleted('finalize');
    
    return emulatorConfig;
  }

  /**
   * Get available Android images
   */
  getAvailableAndroidImages(): AndroidImage[] {
    return this.imageDownloader.getAvailableImages();
  }

  /**
   * Get recommended Android image
   */
  getRecommendedAndroidImage(): AndroidImage {
    return this.imageDownloader.getRecommendedImage();
  }

  /**
   * Get default device profile
   */
  private getDefaultDeviceProfile(): DeviceProfile {
    return {
      name: 'Pixel 6',
      screenWidth: 1080,
      screenHeight: 2400,
      dpi: 420,
      isTV: false,
      hasPhysicalKeyboard: false
    };
  }

  /**
   * Get default hardware configuration based on system capabilities
   */
  private getDefaultHardwareConfig(): HardwareConfig {
    const requirements = this.requirementsChecker.getMinimumRequirements();
    
    return {
      cpuCores: Math.max(2, Math.floor(requirements.cpuCores / 2)),
      memoryMB: 2048,
      storageMB: 4096,
      gpuEnabled: true,
      gpuMode: 'auto'
    };
  }

  /**
   * Validate device profile
   */
  private validateDeviceProfile(profile: DeviceProfile): void {
    if (profile.screenWidth <= 0 || profile.screenHeight <= 0) {
      throw new Error('Invalid screen dimensions');
    }
    if (profile.dpi <= 0) {
      throw new Error('Invalid DPI value');
    }
  }

  /**
   * Validate hardware configuration against system capabilities
   */
  private async validateHardwareConfig(config: HardwareConfig): Promise<void> {
    const result = await this.requirementsChecker.checkInstallationRequirements();
    
    if (config.cpuCores > result.systemInfo.cpuCores) {
      throw new Error(`Requested ${config.cpuCores} CPU cores, but only ${result.systemInfo.cpuCores} available`);
    }
    
    const requestedMemoryGB = config.memoryMB / 1024;
    if (requestedMemoryGB > result.systemInfo.memoryGB * 0.5) {
      throw new Error(`Requested ${requestedMemoryGB.toFixed(1)}GB memory exceeds safe allocation limit`);
    }
    
    const requestedStorageGB = config.storageMB / 1024;
    if (requestedStorageGB > result.systemInfo.storageGB) {
      throw new Error(`Requested ${requestedStorageGB.toFixed(1)}GB storage, but only ${result.systemInfo.storageGB.toFixed(1)}GB available`);
    }
  }

  /**
   * Mark a setup step as completed
   */
  private markStepCompleted(stepId: string): void {
    const step = this.setupSteps.find(s => s.id === stepId);
    if (step) {
      step.completed = true;
    }
  }

  /**
   * Generate unique emulator ID
   */
  private generateEmulatorId(): string {
    return `emulator-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Save first run configuration
   */
  private async saveFirstRunConfig(config: EmulatorConfig): Promise<void> {
    const configDir = path.dirname(this.configPath);
    if (!fs.existsSync(configDir)) {
      fs.mkdirSync(configDir, { recursive: true });
    }

    const data = {
      completed: true,
      completedAt: new Date().toISOString(),
      emulatorConfig: config
    };

    fs.writeFileSync(this.configPath, JSON.stringify(data, null, 2));
  }

  /**
   * Get setup progress percentage
   */
  getSetupProgress(): number {
    const completedSteps = this.setupSteps.filter(s => s.completed).length;
    return (completedSteps / this.setupSteps.length) * 100;
  }

  /**
   * Reset setup wizard (for testing or re-installation)
   */
  resetSetup(): void {
    if (fs.existsSync(this.configPath)) {
      fs.unlinkSync(this.configPath);
    }
    this.setupSteps.forEach(step => step.completed = false);
  }
}
