/**
 * Tests for SystemRequirementsChecker
 */

import { SystemRequirementsChecker } from '../SystemRequirementsChecker';
import { SystemRequirements } from '../../models';

describe('SystemRequirementsChecker', () => {
  describe('getSystemInfo', () => {
    test('returns valid system information', () => {
      const info = SystemRequirementsChecker.getSystemInfo();
      
      expect(info.cpuCores).toBeGreaterThan(0);
      expect(info.totalMemoryMB).toBeGreaterThan(0);
      expect(info.freeMemoryMB).toBeGreaterThanOrEqual(0);
      expect(info.availableStorageMB).toBeGreaterThan(0);
      expect(typeof info.platform).toBe('string');
      expect(typeof info.arch).toBe('string');
      expect(typeof info.hasGPU).toBe('boolean');
    });
  });

  describe('checkRequirements', () => {
    test('passes when all requirements are met', () => {
      const requirements: SystemRequirements = {
        minCpuCores: 1,
        minMemoryMB: 100,
        minStorageMB: 100,
        requiresGPU: false,
        supportedOS: [process.platform]
      };

      const result = SystemRequirementsChecker.checkRequirements(requirements);
      
      expect(result.met).toBe(true);
      expect(result.missingRequirements).toHaveLength(0);
      expect(result.errorMessage).toBeUndefined();
    });

    test('fails when CPU cores are insufficient', () => {
      const requirements: SystemRequirements = {
        minCpuCores: 999,
        minMemoryMB: 100,
        minStorageMB: 100,
        requiresGPU: false,
        supportedOS: [process.platform]
      };

      const result = SystemRequirementsChecker.checkRequirements(requirements);
      
      expect(result.met).toBe(false);
      expect(result.missingRequirements.length).toBeGreaterThan(0);
      expect(result.missingRequirements[0]).toContain('CPU cores');
      expect(result.errorMessage).toBeDefined();
      expect(result.errorMessage).toContain('CPU cores');
    });

    test('fails when memory is insufficient', () => {
      const requirements: SystemRequirements = {
        minCpuCores: 1,
        minMemoryMB: 999999,
        minStorageMB: 100,
        requiresGPU: false,
        supportedOS: [process.platform]
      };

      const result = SystemRequirementsChecker.checkRequirements(requirements);
      
      expect(result.met).toBe(false);
      expect(result.missingRequirements.some(req => req.includes('memory'))).toBe(true);
      expect(result.errorMessage).toContain('memory');
    });

    test('fails when storage is insufficient', () => {
      const requirements: SystemRequirements = {
        minCpuCores: 1,
        minMemoryMB: 100,
        minStorageMB: 999999999,
        requiresGPU: false,
        supportedOS: [process.platform]
      };

      const result = SystemRequirementsChecker.checkRequirements(requirements);
      
      expect(result.met).toBe(false);
      expect(result.missingRequirements.some(req => req.includes('storage'))).toBe(true);
      expect(result.errorMessage).toContain('storage');
    });

    test('fails when OS is not supported', () => {
      const requirements: SystemRequirements = {
        minCpuCores: 1,
        minMemoryMB: 100,
        minStorageMB: 100,
        requiresGPU: false,
        supportedOS: ['unsupported-os']
      };

      const result = SystemRequirementsChecker.checkRequirements(requirements);
      
      expect(result.met).toBe(false);
      expect(result.missingRequirements.some(req => req.includes('operating system'))).toBe(true);
      expect(result.errorMessage).toContain('operating system');
    });

    test('reports multiple missing requirements', () => {
      const requirements: SystemRequirements = {
        minCpuCores: 999,
        minMemoryMB: 999999,
        minStorageMB: 100,
        requiresGPU: false,
        supportedOS: [process.platform]
      };

      const result = SystemRequirementsChecker.checkRequirements(requirements);
      
      expect(result.met).toBe(false);
      expect(result.missingRequirements.length).toBeGreaterThanOrEqual(2);
      expect(result.errorMessage).toBeDefined();
    });
  });

  describe('validateOrThrow', () => {
    test('does not throw when requirements are met', () => {
      const requirements: SystemRequirements = {
        minCpuCores: 1,
        minMemoryMB: 100,
        minStorageMB: 100,
        requiresGPU: false,
        supportedOS: [process.platform]
      };

      expect(() => {
        SystemRequirementsChecker.validateOrThrow(requirements);
      }).not.toThrow();
    });

    test('throws when requirements are not met', () => {
      const requirements: SystemRequirements = {
        minCpuCores: 999,
        minMemoryMB: 100,
        minStorageMB: 100,
        requiresGPU: false,
        supportedOS: [process.platform]
      };

      expect(() => {
        SystemRequirementsChecker.validateOrThrow(requirements);
      }).toThrow();
    });

    test('throws with descriptive error message', () => {
      const requirements: SystemRequirements = {
        minCpuCores: 999,
        minMemoryMB: 100,
        minStorageMB: 100,
        requiresGPU: false,
        supportedOS: [process.platform]
      };

      expect(() => {
        SystemRequirementsChecker.validateOrThrow(requirements);
      }).toThrow(/CPU cores/);
    });
  });

  describe('getSystemSummary', () => {
    test('returns formatted system summary', () => {
      const summary = SystemRequirementsChecker.getSystemSummary();
      
      expect(summary).toContain('System Information:');
      expect(summary).toContain('Platform:');
      expect(summary).toContain('CPU Cores:');
      expect(summary).toContain('Total Memory:');
      expect(summary).toContain('Free Memory:');
      expect(summary).toContain('Available Storage:');
      expect(summary).toContain('GPU:');
    });
  });
});
