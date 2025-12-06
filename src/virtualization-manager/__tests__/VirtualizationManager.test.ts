/**
 * Unit tests for VirtualizationManager
 */

import { VirtualizationManagerImpl, VMState } from '../VirtualizationManager';
import { EmulatorConfig } from '../../models';

describe('VirtualizationManager', () => {
  let vm: VirtualizationManagerImpl;
  let mockConfig: EmulatorConfig;

  beforeEach(() => {
    vm = new VirtualizationManagerImpl();
    mockConfig = {
      id: 'test-vm-1',
      name: 'Test VM',
      androidVersion: '13.0',
      apiLevel: 33,
      deviceProfile: {
        name: 'Pixel 6',
        screenWidth: 1080,
        screenHeight: 2400,
        dpi: 420,
        isTV: false,
        hasPhysicalKeyboard: false
      },
      hardware: {
        cpuCores: 2,
        memoryMB: 2048,
        storageMB: 8192,
        gpuEnabled: true,
        gpuMode: 'auto'
      },
      network: {
        enabled: true,
        mode: 'nat',
        dns: ['8.8.8.8', '8.8.4.4']
      },
      createdAt: new Date(),
      lastModified: new Date()
    };
  });

  describe('initialization', () => {
    test('should start in uninitialized state', () => {
      expect(vm.getState()).toBe('uninitialized');
    });

    test('should initialize with valid config', async () => {
      await vm.initialize(mockConfig);
      expect(vm.getState()).toBe('initialized');
    });

    test('should allocate resources during initialization', async () => {
      await vm.initialize(mockConfig);
      const resources = vm.getAllocatedResources();
      expect(resources.cpuCores).toBe(2);
      expect(resources.memoryMB).toBe(2048);
      expect(resources.storageMB).toBe(8192);
    });

    test('should throw error when initializing from non-stopped state', async () => {
      await vm.initialize(mockConfig);
      await vm.start();
      await expect(vm.initialize(mockConfig)).rejects.toThrow();
    });
  });

  describe('lifecycle management', () => {
    beforeEach(async () => {
      await vm.initialize(mockConfig);
    });

    test('should start from initialized state', async () => {
      await vm.start();
      expect(vm.getState()).toBe('running');
    });

    test('should pause from running state', async () => {
      await vm.start();
      await vm.pause();
      expect(vm.getState()).toBe('paused');
    });

    test('should resume from paused state', async () => {
      await vm.start();
      await vm.pause();
      await vm.resume();
      expect(vm.getState()).toBe('running');
    });

    test('should stop from any state', async () => {
      await vm.start();
      await vm.stop();
      expect(vm.getState()).toBe('stopped');
    });

    test('should throw error when starting without initialization', async () => {
      const uninitializedVm = new VirtualizationManagerImpl();
      await expect(uninitializedVm.start()).rejects.toThrow('not initialized');
    });

    test('should throw error when pausing from non-running state', async () => {
      await expect(vm.pause()).rejects.toThrow('Cannot pause from state');
    });

    test('should throw error when resuming from non-paused state', async () => {
      await expect(vm.resume()).rejects.toThrow('Cannot resume from state');
    });
  });

  describe('resource allocation', () => {
    test('should allocate resources with valid values', () => {
      vm.allocateResources(2, 2048, 8192);
      const resources = vm.getAllocatedResources();
      expect(resources.cpuCores).toBe(2);
      expect(resources.memoryMB).toBe(2048);
      expect(resources.storageMB).toBe(8192);
    });

    test('should throw error for zero CPU cores', () => {
      expect(() => vm.allocateResources(0, 2048, 8192)).toThrow('must be positive');
    });

    test('should throw error for negative memory', () => {
      expect(() => vm.allocateResources(2, -1, 8192)).toThrow('must be positive');
    });

    test('should throw error for zero storage', () => {
      expect(() => vm.allocateResources(2, 2048, 0)).toThrow('must be positive');
    });
  });

  describe('snapshot management', () => {
    beforeEach(async () => {
      await vm.initialize(mockConfig);
      await vm.start();
    });

    test('should save state snapshot', async () => {
      await expect(vm.saveState('test-snapshot')).resolves.not.toThrow();
    });

    test('should throw error for empty snapshot name', async () => {
      await expect(vm.saveState('')).rejects.toThrow('cannot be empty');
    });

    test('should restore state from snapshot', async () => {
      await vm.saveState('test-snapshot');
      await vm.stop();
      await vm.restoreState('test-snapshot');
      expect(vm.getState()).toBe('running');
    });

    test('should throw error when restoring non-existent snapshot', async () => {
      await expect(vm.restoreState('non-existent')).rejects.toThrow('not found');
    });

    test('should preserve allocated resources in snapshot', async () => {
      const originalResources = vm.getAllocatedResources();
      await vm.saveState('resource-test');
      await vm.stop();
      
      // Modify resources
      vm.allocateResources(4, 4096, 16384);
      
      // Restore snapshot
      await vm.restoreState('resource-test');
      const restoredResources = vm.getAllocatedResources();
      
      expect(restoredResources).toEqual(originalResources);
    });
  });

  describe('state transitions', () => {
    test('should follow valid state transition: uninitialized -> initialized -> running', async () => {
      expect(vm.getState()).toBe('uninitialized');
      await vm.initialize(mockConfig);
      expect(vm.getState()).toBe('initialized');
      await vm.start();
      expect(vm.getState()).toBe('running');
    });

    test('should follow valid state transition: running -> paused -> running', async () => {
      await vm.initialize(mockConfig);
      await vm.start();
      expect(vm.getState()).toBe('running');
      await vm.pause();
      expect(vm.getState()).toBe('paused');
      await vm.resume();
      expect(vm.getState()).toBe('running');
    });

    test('should follow valid state transition: running -> stopped -> initialized', async () => {
      await vm.initialize(mockConfig);
      await vm.start();
      expect(vm.getState()).toBe('running');
      await vm.stop();
      expect(vm.getState()).toBe('stopped');
      await vm.initialize(mockConfig);
      expect(vm.getState()).toBe('initialized');
    });
  });
});
