/**
 * Virtualization Manager - Handles VM lifecycle and resource management
 */

import { EmulatorConfig, SystemRequirements } from '../models';
import { SystemRequirementsChecker } from '../utils';
import * as os from 'os';
import * as fs from 'fs';
import * as path from 'path';

export interface VirtualizationManager {
  initialize(config: EmulatorConfig): Promise<void>;
  start(): Promise<void>;
  pause(): Promise<void>;
  resume(): Promise<void>;
  stop(): Promise<void>;
  saveState(snapshotName: string): Promise<void>;
  restoreState(snapshotName: string): Promise<void>;
  allocateResources(cpu: number, memory: number, storage: number): void;
  getState(): VMState;
  getAllocatedResources(): AllocatedResources;
}

export type VMState = 'uninitialized' | 'initialized' | 'running' | 'paused' | 'stopped';

export type HypervisorType = 'haxm' | 'whpx' | 'none';

export interface AllocatedResources {
  cpuCores: number;
  memoryMB: number;
  storageMB: number;
}

export interface VirtualHardwareDevice {
  type: 'cpu' | 'memory' | 'storage' | 'gpu' | 'network' | 'sensor';
  name: string;
  enabled: boolean;
  config: Record<string, any>;
}

export interface VMSnapshot {
  name: string;
  timestamp: Date;
  state: any;
  config: EmulatorConfig;
}

export class VirtualizationManagerImpl implements VirtualizationManager {
  private config?: EmulatorConfig;
  private state: VMState = 'uninitialized';
  private hypervisorType: HypervisorType = 'none';
  private allocatedResources: AllocatedResources = {
    cpuCores: 0,
    memoryMB: 0,
    storageMB: 0
  };
  private virtualDevices: Map<string, VirtualHardwareDevice> = new Map();
  private snapshots: Map<string, VMSnapshot> = new Map();
  private snapshotDir: string = path.join(process.cwd(), '.emulator-snapshots');

  /**
   * Initialize the virtualization manager with the given configuration
   * Validates system requirements and detects available hypervisor
   */
  async initialize(config: EmulatorConfig): Promise<void> {
    if (this.state !== 'uninitialized' && this.state !== 'stopped') {
      throw new Error(`Cannot initialize from state: ${this.state}`);
    }

    // Validate system requirements before initialization
    const requirements: SystemRequirements = {
      minCpuCores: config.hardware.cpuCores,
      minMemoryMB: config.hardware.memoryMB,
      minStorageMB: config.hardware.storageMB,
      requiresGPU: config.hardware.gpuEnabled,
      supportedOS: ['win32'] // Windows only for now
    };

    // This will throw an error if requirements are not met
    SystemRequirementsChecker.validateOrThrow(requirements);

    this.config = config;

    // Detect available hypervisor
    this.hypervisorType = await this.detectHypervisor();

    // Allocate resources based on configuration
    this.allocateResources(
      config.hardware.cpuCores,
      config.hardware.memoryMB,
      config.hardware.storageMB
    );

    // Initialize virtual hardware devices
    await this.initializeVirtualDevices();

    // Ensure snapshot directory exists
    await this.ensureSnapshotDirectory();

    this.state = 'initialized';
  }

  /**
   * Start the virtual machine
   */
  async start(): Promise<void> {
    if (!this.config) {
      throw new Error('VirtualizationManager not initialized');
    }

    if (this.state !== 'initialized' && this.state !== 'stopped') {
      throw new Error(`Cannot start from state: ${this.state}`);
    }

    // Verify resources are still available
    this.verifyResourceAvailability();

    // Start virtual devices
    for (const device of this.virtualDevices.values()) {
      if (device.enabled) {
        // Simulate device startup
        await this.startDevice(device);
      }
    }

    this.state = 'running';
  }

  /**
   * Pause the virtual machine
   */
  async pause(): Promise<void> {
    if (this.state !== 'running') {
      throw new Error(`Cannot pause from state: ${this.state}`);
    }

    // Pause all virtual devices
    for (const device of this.virtualDevices.values()) {
      if (device.enabled) {
        await this.pauseDevice(device);
      }
    }

    this.state = 'paused';
  }

  /**
   * Resume the virtual machine from paused state
   */
  async resume(): Promise<void> {
    if (this.state !== 'paused') {
      throw new Error(`Cannot resume from state: ${this.state}`);
    }

    // Resume all virtual devices
    for (const device of this.virtualDevices.values()) {
      if (device.enabled) {
        await this.resumeDevice(device);
      }
    }

    this.state = 'running';
  }

  /**
   * Stop the virtual machine
   */
  async stop(): Promise<void> {
    if (this.state === 'uninitialized' || this.state === 'stopped') {
      return; // Already stopped
    }

    // Stop all virtual devices
    for (const device of this.virtualDevices.values()) {
      if (device.enabled) {
        await this.stopDevice(device);
      }
    }

    this.state = 'stopped';
  }

  /**
   * Save the current VM state as a snapshot
   */
  async saveState(snapshotName: string): Promise<void> {
    if (!this.config) {
      throw new Error('VirtualizationManager not initialized');
    }

    if (!snapshotName || snapshotName.trim().length === 0) {
      throw new Error('Snapshot name cannot be empty');
    }

    // Capture current state
    const snapshot: VMSnapshot = {
      name: snapshotName,
      timestamp: new Date(),
      state: {
        vmState: this.state,
        allocatedResources: { ...this.allocatedResources },
        devices: Array.from(this.virtualDevices.entries()).map(([key, device]) => ({
          key,
          device: { ...device }
        }))
      },
      config: { ...this.config }
    };

    // Save to memory
    this.snapshots.set(snapshotName, snapshot);

    // Persist to disk
    await this.persistSnapshot(snapshot);
  }

  /**
   * Restore VM state from a snapshot
   */
  async restoreState(snapshotName: string): Promise<void> {
    if (!snapshotName || snapshotName.trim().length === 0) {
      throw new Error('Snapshot name cannot be empty');
    }

    // Try to load from memory first
    let snapshot = this.snapshots.get(snapshotName);

    // If not in memory, try to load from disk
    if (!snapshot) {
      const loadedSnapshot = await this.loadSnapshot(snapshotName);
      if (!loadedSnapshot) {
        throw new Error(`Snapshot not found: ${snapshotName}`);
      }
      snapshot = loadedSnapshot;
    }

    // Stop current VM if running
    if (this.state === 'running' || this.state === 'paused') {
      await this.stop();
    }

    // Restore configuration
    this.config = snapshot.config;

    // Restore allocated resources
    this.allocatedResources = { ...snapshot.state.allocatedResources };

    // Restore virtual devices
    this.virtualDevices.clear();
    for (const { key, device } of snapshot.state.devices) {
      this.virtualDevices.set(key, { ...device });
    }

    // Restore VM state
    this.state = snapshot.state.vmState;
  }

  /**
   * Allocate resources for the virtual machine
   */
  allocateResources(cpu: number, memory: number, storage: number): void {
    if (cpu <= 0 || memory <= 0 || storage <= 0) {
      throw new Error('Resource values must be positive');
    }

    // Verify available system resources
    const availableCpus = os.cpus().length;
    const availableMemoryMB = Math.floor(os.totalmem() / (1024 * 1024));

    if (cpu > availableCpus) {
      throw new Error(
        `Requested ${cpu} CPU cores but only ${availableCpus} available`
      );
    }

    if (memory > availableMemoryMB) {
      throw new Error(
        `Requested ${memory} MB memory but only ${availableMemoryMB} MB available`
      );
    }

    this.allocatedResources = {
      cpuCores: cpu,
      memoryMB: memory,
      storageMB: storage
    };
  }

  /**
   * Get the current VM state
   */
  getState(): VMState {
    return this.state;
  }

  /**
   * Get the currently allocated resources
   */
  getAllocatedResources(): AllocatedResources {
    return { ...this.allocatedResources };
  }

  /**
   * Detect available hypervisor on the system
   */
  private async detectHypervisor(): Promise<HypervisorType> {
    // On Windows, check for Intel HAXM or Windows Hypervisor Platform
    if (process.platform === 'win32') {
      // Check for WHPX (Windows Hypervisor Platform)
      if (await this.isWHPXAvailable()) {
        return 'whpx';
      }

      // Check for Intel HAXM
      if (await this.isHAXMAvailable()) {
        return 'haxm';
      }
    }

    return 'none';
  }

  /**
   * Check if Windows Hypervisor Platform is available
   */
  private async isWHPXAvailable(): Promise<boolean> {
    // In a real implementation, this would check Windows features
    // For now, we'll do a simple check based on OS version
    try {
      const release = os.release();
      const version = parseInt(release.split('.')[0]);
      // WHPX requires Windows 10 version 1803 or later (build 10.0.17134)
      return version >= 10;
    } catch {
      return false;
    }
  }

  /**
   * Check if Intel HAXM is available
   */
  private async isHAXMAvailable(): Promise<boolean> {
    // In a real implementation, this would check for HAXM driver installation
    // For now, we'll check if the CPU is Intel
    try {
      const cpus = os.cpus();
      if (cpus.length > 0) {
        const cpuModel = cpus[0].model.toLowerCase();
        return cpuModel.includes('intel');
      }
    } catch {
      return false;
    }
    return false;
  }

  /**
   * Initialize virtual hardware devices
   */
  private async initializeVirtualDevices(): Promise<void> {
    if (!this.config) {
      throw new Error('Configuration not set');
    }

    // CPU device
    this.virtualDevices.set('cpu', {
      type: 'cpu',
      name: 'Virtual CPU',
      enabled: true,
      config: {
        cores: this.config.hardware.cpuCores,
        hypervisor: this.hypervisorType
      }
    });

    // Memory device
    this.virtualDevices.set('memory', {
      type: 'memory',
      name: 'Virtual Memory',
      enabled: true,
      config: {
        sizeMB: this.config.hardware.memoryMB
      }
    });

    // Storage device
    this.virtualDevices.set('storage', {
      type: 'storage',
      name: 'Virtual Storage',
      enabled: true,
      config: {
        sizeMB: this.config.hardware.storageMB
      }
    });

    // GPU device (if enabled)
    if (this.config.hardware.gpuEnabled) {
      this.virtualDevices.set('gpu', {
        type: 'gpu',
        name: 'Virtual GPU',
        enabled: true,
        config: {
          mode: this.config.hardware.gpuMode
        }
      });
    }

    // Network device (if enabled)
    if (this.config.network.enabled) {
      this.virtualDevices.set('network', {
        type: 'network',
        name: 'Virtual Network Adapter',
        enabled: true,
        config: {
          mode: this.config.network.mode,
          dns: this.config.network.dns
        }
      });
    }
  }

  /**
   * Verify that allocated resources are still available
   */
  private verifyResourceAvailability(): void {
    const availableCpus = os.cpus().length;
    const availableMemoryMB = Math.floor(os.totalmem() / (1024 * 1024));

    if (this.allocatedResources.cpuCores > availableCpus) {
      throw new Error(
        `Insufficient CPU cores: need ${this.allocatedResources.cpuCores}, have ${availableCpus}`
      );
    }

    if (this.allocatedResources.memoryMB > availableMemoryMB) {
      throw new Error(
        `Insufficient memory: need ${this.allocatedResources.memoryMB} MB, have ${availableMemoryMB} MB`
      );
    }
  }

  /**
   * Start a virtual device
   */
  private async startDevice(device: VirtualHardwareDevice): Promise<void> {
    // Simulate device startup
    // In a real implementation, this would interact with the hypervisor
    await new Promise(resolve => setTimeout(resolve, 10));
  }

  /**
   * Pause a virtual device
   */
  private async pauseDevice(device: VirtualHardwareDevice): Promise<void> {
    // Simulate device pause
    await new Promise(resolve => setTimeout(resolve, 5));
  }

  /**
   * Resume a virtual device
   */
  private async resumeDevice(device: VirtualHardwareDevice): Promise<void> {
    // Simulate device resume
    await new Promise(resolve => setTimeout(resolve, 5));
  }

  /**
   * Stop a virtual device
   */
  private async stopDevice(device: VirtualHardwareDevice): Promise<void> {
    // Simulate device stop
    await new Promise(resolve => setTimeout(resolve, 10));
  }

  /**
   * Ensure snapshot directory exists
   */
  private async ensureSnapshotDirectory(): Promise<void> {
    try {
      await fs.promises.mkdir(this.snapshotDir, { recursive: true });
    } catch (error) {
      // Directory might already exist, ignore error
    }
  }

  /**
   * Persist snapshot to disk
   */
  private async persistSnapshot(snapshot: VMSnapshot): Promise<void> {
    const snapshotPath = path.join(this.snapshotDir, `${snapshot.name}.json`);
    const data = JSON.stringify(snapshot, null, 2);
    await fs.promises.writeFile(snapshotPath, data, 'utf-8');
  }

  /**
   * Load snapshot from disk
   */
  private async loadSnapshot(snapshotName: string): Promise<VMSnapshot | null> {
    const snapshotPath = path.join(this.snapshotDir, `${snapshotName}.json`);
    
    try {
      const data = await fs.promises.readFile(snapshotPath, 'utf-8');
      const snapshot = JSON.parse(data);
      
      // Convert timestamp back to Date object
      snapshot.timestamp = new Date(snapshot.timestamp);
      snapshot.config.createdAt = new Date(snapshot.config.createdAt);
      snapshot.config.lastModified = new Date(snapshot.config.lastModified);
      
      return snapshot;
    } catch (error) {
      return null;
    }
  }
}
