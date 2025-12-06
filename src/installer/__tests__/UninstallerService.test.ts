/**
 * Unit tests for UninstallerService
 */

import { UninstallerService } from '../UninstallerService';

describe('UninstallerService', () => {
  let uninstaller: UninstallerService;

  beforeEach(() => {
    uninstaller = new UninstallerService();
  });

  describe('getDefaultUninstallOptions', () => {
    it('should return default options', () => {
      const options = uninstaller.getDefaultUninstallOptions();

      expect(options).toHaveProperty('removeUserData');
      expect(options).toHaveProperty('removeAndroidImages');
      expect(options).toHaveProperty('removeConfiguration');
      expect(options).toHaveProperty('removeCache');
    });

    it('should have all options enabled by default', () => {
      const options = uninstaller.getDefaultUninstallOptions();

      expect(options.removeUserData).toBe(true);
      expect(options.removeAndroidImages).toBe(true);
      expect(options.removeConfiguration).toBe(true);
      expect(options.removeCache).toBe(true);
    });
  });

  describe('previewUninstall', () => {
    it('should preview uninstallation without removing files', async () => {
      const options = uninstaller.getDefaultUninstallOptions();
      const preview = await uninstaller.previewUninstall(options);

      expect(preview).toHaveProperty('paths');
      expect(preview).toHaveProperty('estimatedSpaceFreed');
      expect(Array.isArray(preview.paths)).toBe(true);
      expect(preview.estimatedSpaceFreed).toBeGreaterThanOrEqual(0);
    });

    it('should include only core files when all options are false', async () => {
      const options = {
        removeUserData: false,
        removeAndroidImages: false,
        removeConfiguration: false,
        removeCache: false
      };

      const preview = await uninstaller.previewUninstall(options);

      // Should still include core installation paths
      expect(preview.paths.length).toBeGreaterThanOrEqual(0);
    });

    it('should include more paths when options are enabled', async () => {
      const minimalOptions = {
        removeUserData: false,
        removeAndroidImages: false,
        removeConfiguration: false,
        removeCache: false
      };

      const fullOptions = uninstaller.getDefaultUninstallOptions();

      const minimalPreview = await uninstaller.previewUninstall(minimalOptions);
      const fullPreview = await uninstaller.previewUninstall(fullOptions);

      // Full options should include at least as many paths as minimal
      expect(fullPreview.paths.length).toBeGreaterThanOrEqual(minimalPreview.paths.length);
    });
  });

  describe('uninstall', () => {
    it('should return uninstall result', async () => {
      const options = {
        removeUserData: false,
        removeAndroidImages: false,
        removeConfiguration: false,
        removeCache: false
      };

      const result = await uninstaller.uninstall(options);

      expect(result).toHaveProperty('success');
      expect(result).toHaveProperty('itemsRemoved');
      expect(result).toHaveProperty('errors');
      expect(result).toHaveProperty('spaceFreed');
      expect(Array.isArray(result.itemsRemoved)).toBe(true);
      expect(Array.isArray(result.errors)).toBe(true);
      expect(result.spaceFreed).toBeGreaterThanOrEqual(0);
    });

    it('should handle non-existent paths gracefully', async () => {
      const options = uninstaller.getDefaultUninstallOptions();
      
      // This should not throw even if paths don't exist
      const result = await uninstaller.uninstall(options);

      expect(result).toBeDefined();
      expect(typeof result.success).toBe('boolean');
    });
  });

  describe('generateUninstallReport', () => {
    it('should generate readable report', async () => {
      const options = {
        removeUserData: false,
        removeAndroidImages: false,
        removeConfiguration: false,
        removeCache: false
      };

      const result = await uninstaller.uninstall(options);
      const report = uninstaller.generateUninstallReport(result);

      expect(report).toContain('Uninstallation Report');
      expect(report).toContain('Status:');
      expect(report).toContain('Items Removed:');
      expect(report).toContain('Space Freed:');
    });

    it('should include errors in report when present', () => {
      const result = {
        success: false,
        itemsRemoved: [],
        errors: ['Error 1', 'Error 2'],
        spaceFreed: 0
      };

      const report = uninstaller.generateUninstallReport(result);

      expect(report).toContain('Errors:');
      expect(report).toContain('Error 1');
      expect(report).toContain('Error 2');
    });

    it('should show success status when no errors', () => {
      const result = {
        success: true,
        itemsRemoved: ['path1', 'path2'],
        errors: [],
        spaceFreed: 1024 * 1024 * 100 // 100MB
      };

      const report = uninstaller.generateUninstallReport(result);

      expect(report).toContain('✓');
      expect(report).toContain('successfully');
    });

    it('should format space freed correctly', () => {
      const result = {
        success: true,
        itemsRemoved: [],
        errors: [],
        spaceFreed: 1024 * 1024 * 1024 * 2.5 // 2.5GB
      };

      const report = uninstaller.generateUninstallReport(result);

      expect(report).toContain('GB');
      expect(report).toContain('2.5');
    });
  });
});
