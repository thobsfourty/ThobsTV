/**
 * Tests for EmulatorController
 */

import { EmulatorControllerImpl, EmulatorState, validateConfig } from '../EmulatorController';
import { EmulatorConfig } from '../models';

describe('EmulatorController', () => {
  let controller: EmulatorControllerImpl;
  let mockConfig: EmulatorConfig;

  beforeEach(() => {
    controller = new EmulatorControllerImpl();
    
    mockConfig = {
      id: 'test-emulator-1',
      name: 'Test Emulator',
      androidVersion: '11.0',
      apiLevel: 30,
      deviceProfile: {
        name: 'Pixel 4',
        screenWidth: 1080,
        screenHeight: 1920,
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
        dns: '8.8.8.8'
      },
      createdAt: new Date(),
      lastModified: new Date()
    };
  });

  describe('initialization', () => {
    it('should start in UNINITIALIZED state', () => {
      expect(controller.getState()).toBe(EmulatorState.UNINITIALIZED);
    });

    it('should initialize successfully with valid config', async () => {
      await controller.initialize(mockConfig);
      expect(controller.getState()).toBe(EmulatorState.READY);
    });

    it('should call progress callback during initialization', async () => {
      const progressCalls: Array<{ stage: string; progress: number }> = [];
      
      await controller.initialize(mockConfig, (stage, progress) => {
        progressCalls.push({ stage, progress });
      });

      expect(progressCalls.length).toBeGreaterThan(0);
      expect(progressCalls[progressCalls.length - 1].progress).toBe(100);
    });

    it('should store configuration after initialization', async () => {
      await controller.initialize(mockConfig);
      const storedConfig = controller.getConfig();
      
      expect(storedConfig).not.toBeNull();
      expect(storedConfig?.id).toBe(mockConfig.id);
      expect(storedConfig?.name).toBe(mockConfig.name);
    });

    it('should not allow initialization from non-UNINITIALIZED state', async () => {
      await controller.initialize(mockConfig);
      
      await expect(controller.initialize(mockConfig)).rejects.toThrow(
        'Cannot initialize from state'
      );
    });
  });

  describe('lifecycle management', () => {
    beforeEach(async () => {
      await controller.initialize(mockConfig);
    });

    it('should start from READY state', async () => {
      await controller.start();
      expect(controller.getState()).toBe(EmulatorState.RUNNING);
    });

    it('should not allow start from invalid state', async () => {
      await controller.start();
      
      await expect(controller.start()).rejects.toThrow(
        'Cannot start from state'
      );
    });

    it('should pause from RUNNING state', async () => {
      await controller.start();
      await controller.pause();
      
      expect(controller.getState()).toBe(EmulatorState.PAUSED);
    });

    it('should not allow pause from non-RUNNING state', async () => {
      await expect(controller.pause()).rejects.toThrow(
        'Cannot pause from state'
      );
    });

    it('should resume from PAUSED state', async () => {
      await controller.start();
      await controller.pause();
      await controller.resume();
      
      expect(controller.getState()).toBe(EmulatorState.RUNNING);
    });

    it('should not allow resume from non-PAUSED state', async () => {
      await expect(controller.resume()).rejects.toThrow(
        'Cannot resume from state'
      );
    });

    it('should stop from RUNNING state', async () => {
      await controller.start();
      await controller.stop();
      
      expect(controller.getState()).toBe(EmulatorState.STOPPED);
    });

    it('should stop from PAUSED state', async () => {
      await controller.start();
      await controller.pause();
      await controller.stop();
      
      expect(controller.getState()).toBe(EmulatorState.STOPPED);
    });

    it('should allow stop when already stopped', async () => {
      await controller.start();
      await controller.stop();
      await controller.stop(); // Should not throw
      
      expect(controller.getState()).toBe(EmulatorState.STOPPED);
    });
  });

  describe('shutdown', () => {
    it('should shutdown from RUNNING state', async () => {
      await controller.initialize(mockConfig);
      await controller.start();
      await controller.shutdown();
      
      expect(controller.getState()).toBe(EmulatorState.UNINITIALIZED);
      expect(controller.getConfig()).toBeNull();
    });

    it('should shutdown from STOPPED state', async () => {
      await controller.initialize(mockConfig);
      await controller.start();
      await controller.stop();
      await controller.shutdown();
      
      expect(controller.getState()).toBe(EmulatorState.UNINITIALIZED);
    });

    it('should shutdown from UNINITIALIZED state', async () => {
      await controller.shutdown();
      expect(controller.getState()).toBe(EmulatorState.UNINITIALIZED);
    });
  });

  describe('component access', () => {
    beforeEach(async () => {
      await controller.initialize(mockConfig);
    });

    it('should provide access to all components', () => {
      const components = controller.getComponents();
      
      expect(components.virtualizationManager).toBeDefined();
      expect(components.hostIntegration).toBeDefined();
      expect(components.graphicsRenderer).toBeDefined();
      expect(components.packageManager).toBeDefined();
      expect(components.settingsManager).toBeDefined();
      expect(components.preferenceEngine).toBeDefined();
      expect(components.homeScreenManager).toBeDefined();
      expect(components.tvInputManager).toBeDefined();
      expect(components.applicationLifecycleManager).toBeDefined();
      expect(components.crashRecoveryManager).toBeDefined();
      expect(components.playStoreClient).toBeDefined();
    });
  });
});

describe('validateConfig', () => {
  let validConfig: EmulatorConfig;

  beforeEach(() => {
    validConfig = {
      id: 'test-emulator-1',
      name: 'Test Emulator',
      androidVersion: '11.0',
      apiLevel: 30,
      deviceProfile: {
        name: 'Pixel 4',
        screenWidth: 1080,
        screenHeight: 1920,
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
        dns: '8.8.8.8'
      },
      createdAt: new Date(),
      lastModified: new Date()
    };
  });

  it('should validate a correct configuration', () => {
    const result = validateConfig(validConfig);
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it('should reject empty ID', () => {
    validConfig.id = '';
    const result = validateConfig(validConfig);
    
    expect(result.valid).toBe(false);
    expect(result.errors).toContain('Configuration ID is required');
  });

  it('should reject empty name', () => {
    validConfig.name = '';
    const result = validateConfig(validConfig);
    
    expect(result.valid).toBe(false);
    expect(result.errors).toContain('Configuration name is required');
  });

  it('should reject empty Android version', () => {
    validConfig.androidVersion = '';
    const result = validateConfig(validConfig);
    
    expect(result.valid).toBe(false);
    expect(result.errors).toContain('Android version is required');
  });

  it('should reject API level below 21', () => {
    validConfig.apiLevel = 20;
    const result = validateConfig(validConfig);
    
    expect(result.valid).toBe(false);
    expect(result.errors).toContain('API level must be 21 or higher');
  });

  it('should reject CPU cores less than 1', () => {
    validConfig.hardware.cpuCores = 0;
    const result = validateConfig(validConfig);
    
    expect(result.valid).toBe(false);
    expect(result.errors).toContain('CPU cores must be at least 1');
  });

  it('should reject memory less than 512 MB', () => {
    validConfig.hardware.memoryMB = 256;
    const result = validateConfig(validConfig);
    
    expect(result.valid).toBe(false);
    expect(result.errors).toContain('Memory must be at least 512 MB');
  });

  it('should reject storage less than 1024 MB', () => {
    validConfig.hardware.storageMB = 512;
    const result = validateConfig(validConfig);
    
    expect(result.valid).toBe(false);
    expect(result.errors).toContain('Storage must be at least 1024 MB');
  });

  it('should reject screen width less than 320', () => {
    validConfig.deviceProfile.screenWidth = 240;
    const result = validateConfig(validConfig);
    
    expect(result.valid).toBe(false);
    expect(result.errors).toContain('Screen width must be at least 320 pixels');
  });

  it('should reject screen height less than 480', () => {
    validConfig.deviceProfile.screenHeight = 320;
    const result = validateConfig(validConfig);
    
    expect(result.valid).toBe(false);
    expect(result.errors).toContain('Screen height must be at least 480 pixels');
  });

  it('should reject DPI less than 120', () => {
    validConfig.deviceProfile.dpi = 100;
    const result = validateConfig(validConfig);
    
    expect(result.valid).toBe(false);
    expect(result.errors).toContain('DPI must be at least 120');
  });

  it('should collect multiple errors', () => {
    validConfig.id = '';
    validConfig.name = '';
    validConfig.hardware.cpuCores = 0;
    
    const result = validateConfig(validConfig);
    
    expect(result.valid).toBe(false);
    expect(result.errors.length).toBeGreaterThanOrEqual(3);
  });
});
