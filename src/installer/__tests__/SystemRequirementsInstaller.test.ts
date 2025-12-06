/**
 * Unit tests for SystemRequirementsInstaller
 */

import { SystemRequirementsInstaller } from '../SystemRequirementsInstaller';

describe('SystemRequirementsInstaller', () => {
  let installer: SystemRequirementsInstaller;

  beforeEach(() => {
    installer = new SystemRequirementsInstaller();
  });

  describe('checkInstallationRequirements', () => {
    it('should check all system requirements', async () => {
      const result = await installer.checkInstallationRequirements();

      expect(result).toHaveProperty('passed');
      expect(result).toHaveProperty('errors');
      expect(result).toHaveProperty('warnings');
      expect(result).toHaveProperty('systemInfo');
      expect(Array.isArray(result.errors)).toBe(true);
      expect(Array.isArray(result.warnings)).toBe(true);
    });

    it('should include system information in result', async () => {
      const result = await installer.checkInstallationRequirements();

      expect(result.systemInfo).toHaveProperty('cpuCores');
      expect(result.systemInfo).toHaveProperty('memoryGB');
      expect(result.systemInfo).toHaveProperty('storageGB');
      expect(result.systemInfo).toHaveProperty('platform');
      expect(result.systemInfo).toHaveProperty('virtualizationEnabled');
    });

    it('should pass on Windows platform', async () => {
      const result = await installer.checkInstallationRequirements();

      if (process.platform === 'win32') {
        const platformError = result.errors.find(e => e.includes('Unsupported platform'));
        expect(platformError).toBeUndefined();
      }
    });

    it('should validate CPU cores', async () => {
      const result = await installer.checkInstallationRequirements();

      if (result.systemInfo.cpuCores < 2) {
        expect(result.errors.some(e => e.includes('CPU cores'))).toBe(true);
      }
    });

    it('should validate memory', async () => {
      const result = await installer.checkInstallationRequirements();

      if (result.systemInfo.memoryGB < 4) {
        expect(result.errors.some(e => e.includes('memory'))).toBe(true);
      }
    });
  });

  describe('generateInstallationReport', () => {
    it('should generate a readable report', async () => {
      const result = await installer.checkInstallationRequirements();
      const report = installer.generateInstallationReport(result);

      expect(report).toContain('System Information');
      expect(report).toContain('Platform:');
      expect(report).toContain('CPU Cores:');
      expect(report).toContain('Memory:');
      expect(report).toContain('Storage:');
      expect(report).toContain('Status:');
    });

    it('should include errors in report when present', async () => {
      const result = await installer.checkInstallationRequirements();
      const report = installer.generateInstallationReport(result);

      if (result.errors.length > 0) {
        expect(report).toContain('ERRORS');
      }
    });

    it('should include warnings in report when present', async () => {
      const result = await installer.checkInstallationRequirements();
      const report = installer.generateInstallationReport(result);

      if (result.warnings.length > 0) {
        expect(report).toContain('WARNINGS');
      }
    });
  });

  describe('getMinimumRequirements', () => {
    it('should return minimum requirements', () => {
      const requirements = installer.getMinimumRequirements();

      expect(requirements).toHaveProperty('cpuCores');
      expect(requirements).toHaveProperty('memoryGB');
      expect(requirements).toHaveProperty('storageGB');
      expect(requirements).toHaveProperty('platform');
      expect(requirements).toHaveProperty('virtualizationSupport');
    });

    it('should have reasonable minimum values', () => {
      const requirements = installer.getMinimumRequirements();

      expect(requirements.cpuCores).toBeGreaterThanOrEqual(2);
      expect(requirements.memoryGB).toBeGreaterThanOrEqual(4);
      expect(requirements.storageGB).toBeGreaterThanOrEqual(8);
      expect(requirements.platform).toBe('win32');
    });
  });
});
