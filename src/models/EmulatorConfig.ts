/**
 * Core data models for Android Emulator configuration
 */

export interface EmulatorConfig {
  id: string;
  name: string;
  androidVersion: string;
  apiLevel: number;
  deviceProfile: DeviceProfile;
  hardware: HardwareConfig;
  network: NetworkConfig;
  createdAt: Date;
  lastModified: Date;
}

export interface DeviceProfile {
  name: string;
  screenWidth: number;
  screenHeight: number;
  dpi: number;
  isTV: boolean;
  hasPhysicalKeyboard: boolean;
}

export interface HardwareConfig {
  cpuCores: number;
  memoryMB: number;
  storageMB: number;
  gpuEnabled: boolean;
  gpuMode: 'auto' | 'host' | 'software';
}

export interface NetworkConfig {
  enabled: boolean;
  mode: 'nat' | 'bridge' | 'isolated';
  dns?: string[];
}

export interface SystemRequirements {
  minCpuCores: number;
  minMemoryMB: number;
  minStorageMB: number;
  requiresGPU: boolean;
  supportedOS: string[];
}
