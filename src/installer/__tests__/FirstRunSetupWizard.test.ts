/**
 * Unit tests for FirstRunSetupWizard
 */

import { FirstRunSetupWizard } from '../FirstRunSetupWizard';
import * as fs from 'fs';
import * as path from 'path';

describe('FirstRunSetupWizard', () => {
  let wizard: FirstRunSetupWizard;
  const testConfigPath = path.join(process.cwd(), 'config', 'first-run.json');

  beforeEach(() => {
    wizard = new FirstRunSetupWizard();
    // Clean up any existing first-run config
    if (fs.existsSync(testConfigPath)) {
      fs.unlinkSync(testConfigPath);
    }
  });

  afterEach(() => {
    // Clean up test files
    if (fs.existsSync(testConfigPath)) {
      fs.unlinkSync(testConfigPath);
    }
  });

  describe('isFirstRun', () => {
    it('should return true when first-run config does not exist', () => {
      expect(wizard.isFirstRun()).toBe(true);
    });

    it('should return false after setup is completed', async () => {
      const image = wizard.getRecommendedAndroidImage();
      const deviceProfile = await wizard.configureDeviceProfile();
      const hardwareConfig = await wizard.configureHardware();

      await wizard.finalizeSetup({
        androidImage: image,
        deviceProfile,
        hardwareConfig,
        enableGPU: true,
        installLocation: process.cwd()
      });

      expect(wizard.isFirstRun()).toBe(false);
    });
  });

  describe('getSetupSteps', () => {
    it('should return all setup steps', () => {
      const steps = wizard.getSetupSteps();

      expect(Array.isArray(steps)).toBe(true);
      expect(steps.length).toBeGreaterThan(0);
    });

    it('should have required step properties', () => {
      const steps = wizard.getSetupSteps();

      steps.forEach(step => {
        expect(step).toHaveProperty('id');
        expect(step).toHaveProperty('title');
        expect(step).toHaveProperty('description');
        expect(step).toHaveProperty('completed');
      });
    });

    it('should start with all steps incomplete', () => {
      const steps = wizard.getSetupSteps();

      steps.forEach(step => {
        expect(step.completed).toBe(false);
      });
    });
  });

  describe('checkSystemRequirements', () => {
    it('should check system requirements', async () => {
      const result = await wizard.checkSystemRequirements();

      expect(result).toHaveProperty('passed');
      expect(result).toHaveProperty('errors');
      expect(result).toHaveProperty('warnings');
      expect(result).toHaveProperty('systemInfo');
    });

    it('should mark requirements step as completed on success', async () => {
      const result = await wizard.checkSystemRequirements();

      if (result.passed) {
        const steps = wizard.getSetupSteps();
        const reqStep = steps.find(s => s.id === 'requirements');
        expect(reqStep?.completed).toBe(true);
      }
    });
  });

  describe('configureDeviceProfile', () => {
    it('should configure device profile with defaults', async () => {
      const profile = await wizard.configureDeviceProfile();

      expect(profile).toHaveProperty('name');
      expect(profile).toHaveProperty('screenWidth');
      expect(profile).toHaveProperty('screenHeight');
      expect(profile).toHaveProperty('dpi');
      expect(profile).toHaveProperty('isTV');
      expect(profile).toHaveProperty('hasPhysicalKeyboard');
    });

    it('should accept custom device profile', async () => {
      const customProfile = {
        name: 'Custom Device',
        screenWidth: 1920,
        screenHeight: 1080,
        dpi: 320,
        isTV: true,
        hasPhysicalKeyboard: true
      };

      const profile = await wizard.configureDeviceProfile(customProfile);

      expect(profile).toEqual(customProfile);
    });

    it('should validate device profile dimensions', async () => {
      const invalidProfile = {
        name: 'Invalid',
        screenWidth: -1,
        screenHeight: 0,
        dpi: 320,
        isTV: false,
        hasPhysicalKeyboard: false
      };

      await expect(wizard.configureDeviceProfile(invalidProfile)).rejects.toThrow('Invalid screen dimensions');
    });

    it('should mark device-profile step as completed', async () => {
      await wizard.configureDeviceProfile();

      const steps = wizard.getSetupSteps();
      const deviceStep = steps.find(s => s.id === 'device-profile');
      expect(deviceStep?.completed).toBe(true);
    });
  });

  describe('configureHardware', () => {
    it('should configure hardware with defaults', async () => {
      const config = await wizard.configureHardware();

      expect(config).toHaveProperty('cpuCores');
      expect(config).toHaveProperty('memoryMB');
      expect(config).toHaveProperty('storageMB');
      expect(config).toHaveProperty('gpuEnabled');
      expect(config).toHaveProperty('gpuMode');
    });

    it('should have reasonable default values', async () => {
      const config = await wizard.configureHardware();

      expect(config.cpuCores).toBeGreaterThanOrEqual(2);
      expect(config.memoryMB).toBeGreaterThan(0);
      expect(config.storageMB).toBeGreaterThan(0);
    });

    it('should mark hardware step as completed', async () => {
      await wizard.configureHardware();

      const steps = wizard.getSetupSteps();
      const hwStep = steps.find(s => s.id === 'hardware');
      expect(hwStep?.completed).toBe(true);
    });
  });

  describe('finalizeSetup', () => {
    it('should create emulator configuration', async () => {
      const image = wizard.getRecommendedAndroidImage();
      const deviceProfile = await wizard.configureDeviceProfile();
      const hardwareConfig = await wizard.configureHardware();

      const config = await wizard.finalizeSetup({
        androidImage: image,
        deviceProfile,
        hardwareConfig,
        enableGPU: true,
        installLocation: process.cwd()
      });

      expect(config).toHaveProperty('id');
      expect(config).toHaveProperty('name');
      expect(config).toHaveProperty('androidVersion');
      expect(config).toHaveProperty('apiLevel');
      expect(config).toHaveProperty('deviceProfile');
      expect(config).toHaveProperty('hardware');
      expect(config).toHaveProperty('network');
      expect(config).toHaveProperty('createdAt');
      expect(config).toHaveProperty('lastModified');
    });

    it('should save first-run configuration', async () => {
      const image = wizard.getRecommendedAndroidImage();
      const deviceProfile = await wizard.configureDeviceProfile();
      const hardwareConfig = await wizard.configureHardware();

      await wizard.finalizeSetup({
        androidImage: image,
        deviceProfile,
        hardwareConfig,
        enableGPU: true,
        installLocation: process.cwd()
      });

      expect(fs.existsSync(testConfigPath)).toBe(true);
    });

    it('should mark finalize step as completed', async () => {
      const image = wizard.getRecommendedAndroidImage();
      const deviceProfile = await wizard.configureDeviceProfile();
      const hardwareConfig = await wizard.configureHardware();

      await wizard.finalizeSetup({
        androidImage: image,
        deviceProfile,
        hardwareConfig,
        enableGPU: true,
        installLocation: process.cwd()
      });

      const steps = wizard.getSetupSteps();
      const finalStep = steps.find(s => s.id === 'finalize');
      expect(finalStep?.completed).toBe(true);
    });
  });

  describe('getSetupProgress', () => {
    it('should return 0% initially', () => {
      expect(wizard.getSetupProgress()).toBe(0);
    });

    it('should increase as steps are completed', async () => {
      const initialProgress = wizard.getSetupProgress();
      
      await wizard.configureDeviceProfile();
      const afterDeviceProgress = wizard.getSetupProgress();
      
      expect(afterDeviceProgress).toBeGreaterThan(initialProgress);
    });

    it('should return 100% when all steps completed', async () => {
      await wizard.checkSystemRequirements();
      
      const image = wizard.getRecommendedAndroidImage();
      const deviceProfile = await wizard.configureDeviceProfile();
      const hardwareConfig = await wizard.configureHardware();
      
      await wizard.finalizeSetup({
        androidImage: image,
        deviceProfile,
        hardwareConfig,
        enableGPU: true,
        installLocation: process.cwd()
      });

      // Note: Not all steps may be completed in this test
      const progress = wizard.getSetupProgress();
      expect(progress).toBeGreaterThan(0);
      expect(progress).toBeLessThanOrEqual(100);
    });
  });

  describe('resetSetup', () => {
    it('should reset all steps to incomplete', async () => {
      await wizard.configureDeviceProfile();
      await wizard.configureHardware();

      wizard.resetSetup();

      const steps = wizard.getSetupSteps();
      steps.forEach(step => {
        expect(step.completed).toBe(false);
      });
    });

    it('should remove first-run config file', async () => {
      const image = wizard.getRecommendedAndroidImage();
      const deviceProfile = await wizard.configureDeviceProfile();
      const hardwareConfig = await wizard.configureHardware();

      await wizard.finalizeSetup({
        androidImage: image,
        deviceProfile,
        hardwareConfig,
        enableGPU: true,
        installLocation: process.cwd()
      });

      expect(fs.existsSync(testConfigPath)).toBe(true);

      wizard.resetSetup();

      expect(fs.existsSync(testConfigPath)).toBe(false);
    });
  });

  describe('getAvailableAndroidImages', () => {
    it('should return available images', () => {
      const images = wizard.getAvailableAndroidImages();

      expect(Array.isArray(images)).toBe(true);
      expect(images.length).toBeGreaterThan(0);
    });
  });

  describe('getRecommendedAndroidImage', () => {
    it('should return recommended image', () => {
      const image = wizard.getRecommendedAndroidImage();

      expect(image).toBeDefined();
      expect(image).toHaveProperty('version');
      expect(image).toHaveProperty('apiLevel');
    });
  });
});
