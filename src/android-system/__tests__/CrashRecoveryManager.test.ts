/**
 * Unit tests for CrashRecoveryManager
 */

import { CrashRecoveryManagerImpl } from '../CrashRecoveryManager';

describe('CrashRecoveryManager', () => {
  let crashManager: CrashRecoveryManagerImpl;

  beforeEach(() => {
    crashManager = new CrashRecoveryManagerImpl(10000, 3);
  });

  describe('reportCrash', () => {
    it('should create a crash report when an app crashes', async () => {
      const instanceId = 'com.example.app-1';
      const packageName = 'com.example.app';
      const error = new Error('Null pointer exception');

      const report = await crashManager.reportCrash(instanceId, packageName, error);

      expect(report.packageName).toBe(packageName);
      expect(report.instanceId).toBe(instanceId);
      expect(report.errorType).toBe('CRASH');
      expect(report.errorMessage).toBe('Null pointer exception');
      expect(report.crashTime).toBeInstanceOf(Date);
    });

    it('should store crash reports for retrieval', async () => {
      const instanceId = 'com.example.app-1';
      const packageName = 'com.example.app';
      const error = new Error('Test error');

      await crashManager.reportCrash(instanceId, packageName, error);

      const reports = crashManager.getCrashReports(packageName);
      expect(reports).toHaveLength(1);
      expect(reports[0].packageName).toBe(packageName);
    });

    it('should isolate crashes to prevent cascade failures', async () => {
      const instanceId1 = 'com.example.app1-1';
      const instanceId2 = 'com.example.app2-1';
      const packageName1 = 'com.example.app1';
      const packageName2 = 'com.example.app2';

      // Crash first app
      await crashManager.reportCrash(instanceId1, packageName1, new Error('Crash 1'));

      // Second app should still be able to report crashes (not affected)
      const report2 = await crashManager.reportCrash(instanceId2, packageName2, new Error('Crash 2'));

      expect(report2.packageName).toBe(packageName2);
      
      // Both crashes should be recorded independently
      const reports1 = crashManager.getCrashReports(packageName1);
      const reports2 = crashManager.getCrashReports(packageName2);
      
      expect(reports1).toHaveLength(1);
      expect(reports2).toHaveLength(1);
    });
  });

  describe('detectANR', () => {
    it('should detect ANR when app is unresponsive beyond threshold', async () => {
      const instanceId = 'com.example.app-1';
      const packageName = 'com.example.app';

      // First check establishes baseline
      await crashManager.detectANR(instanceId, packageName);

      // Wait for ANR threshold (using a shorter threshold for testing)
      const shortThresholdManager = new CrashRecoveryManagerImpl(100, 3);
      await shortThresholdManager.detectANR(instanceId, packageName);
      
      // Wait beyond threshold
      await new Promise(resolve => setTimeout(resolve, 150));
      
      const anr = await shortThresholdManager.detectANR(instanceId, packageName);

      expect(anr.instanceId).toBe(instanceId);
      expect(anr.packageName).toBe(packageName);
      expect(anr.unresponsiveDurationMs).toBeGreaterThanOrEqual(100);
    });

    it('should create ANR crash report when detected', async () => {
      const instanceId = 'com.example.app-1';
      const packageName = 'com.example.app';

      const shortThresholdManager = new CrashRecoveryManagerImpl(50, 3);
      await shortThresholdManager.detectANR(instanceId, packageName);
      
      await new Promise(resolve => setTimeout(resolve, 100));
      await shortThresholdManager.detectANR(instanceId, packageName);

      const reports = shortThresholdManager.getCrashReports(packageName);
      const anrReports = reports.filter(r => r.errorType === 'ANR');
      
      expect(anrReports.length).toBeGreaterThan(0);
    });
  });

  describe('forceClose', () => {
    it('should clean up resources when force-closing an app', async () => {
      const instanceId = 'com.example.app-1';

      const result = await crashManager.forceClose(instanceId);

      expect(result.success).toBe(true);
      expect(result.instanceId).toBe(instanceId);
      expect(result.memoryFreedMB).toBeGreaterThan(0);
      expect(result.resourcesCleaned).toContain('process');
      expect(result.resourcesCleaned).toContain('memory');
      expect(result.resourcesCleaned).toContain('file_handles');
      expect(result.resourcesCleaned).toContain('network_connections');
      expect(result.resourcesCleaned).toContain('ui_resources');
    });

    it('should create force-close crash report', async () => {
      const instanceId = 'com.example.app-1';
      const packageName = 'com.example.app';

      await crashManager.forceClose(instanceId);

      const reports = crashManager.getCrashReports(packageName);
      const forceCloseReports = reports.filter(r => r.errorType === 'FORCE_CLOSE');
      
      expect(forceCloseReports).toHaveLength(1);
      expect(forceCloseReports[0].packageName).toBe(packageName);
    });

    it('should free memory when force-closing', async () => {
      const instanceId = 'com.example.app-1';

      const result = await crashManager.forceClose(instanceId);

      expect(result.memoryFreedMB).toBeGreaterThan(0);
      expect(result.memoryFreedMB).toBeLessThan(300); // Reasonable upper bound
    });
  });

  describe('getCrashReports', () => {
    it('should return crash reports for a specific package', async () => {
      const packageName = 'com.example.app';
      
      await crashManager.reportCrash('com.example.app-1', packageName, new Error('Error 1'));
      await crashManager.reportCrash('com.example.app-2', packageName, new Error('Error 2'));

      const reports = crashManager.getCrashReports(packageName);

      expect(reports).toHaveLength(2);
      expect(reports[0].packageName).toBe(packageName);
      expect(reports[1].packageName).toBe(packageName);
    });

    it('should return all crash reports when no package specified', async () => {
      await crashManager.reportCrash('com.example.app1-1', 'com.example.app1', new Error('Error 1'));
      await crashManager.reportCrash('com.example.app2-1', 'com.example.app2', new Error('Error 2'));

      const reports = crashManager.getCrashReports();

      expect(reports.length).toBeGreaterThanOrEqual(2);
    });

    it('should return reports sorted by crash time (most recent first)', async () => {
      const packageName = 'com.example.app';
      
      await crashManager.reportCrash('com.example.app-1', packageName, new Error('Error 1'));
      await new Promise(resolve => setTimeout(resolve, 10));
      await crashManager.reportCrash('com.example.app-2', packageName, new Error('Error 2'));

      const reports = crashManager.getCrashReports(packageName);

      expect(reports[0].crashTime.getTime()).toBeGreaterThanOrEqual(reports[1].crashTime.getTime());
    });
  });

  describe('getReinstallSuggestions', () => {
    it('should suggest reinstallation after 3 crashes', async () => {
      const packageName = 'com.example.app';

      // Report 3 crashes
      await crashManager.reportCrash('com.example.app-1', packageName, new Error('Error 1'));
      await crashManager.reportCrash('com.example.app-2', packageName, new Error('Error 2'));
      await crashManager.reportCrash('com.example.app-3', packageName, new Error('Error 3'));

      const suggestions = crashManager.getReinstallSuggestions();

      expect(suggestions).toHaveLength(1);
      expect(suggestions[0].packageName).toBe(packageName);
      expect(suggestions[0].crashCount).toBe(3);
      expect(suggestions[0].reason).toContain('crashed 3 times');
    });

    it('should not suggest reinstallation for fewer than 3 crashes', async () => {
      const packageName = 'com.example.app';

      await crashManager.reportCrash('com.example.app-1', packageName, new Error('Error 1'));
      await crashManager.reportCrash('com.example.app-2', packageName, new Error('Error 2'));

      const suggestions = crashManager.getReinstallSuggestions();

      expect(suggestions).toHaveLength(0);
    });

    it('should not count force-closes toward reinstallation suggestion', async () => {
      const packageName = 'com.example.app';

      await crashManager.reportCrash('com.example.app-1', packageName, new Error('Error 1'));
      await crashManager.forceClose('com.example.app-2');
      await crashManager.forceClose('com.example.app-3');

      const suggestions = crashManager.getReinstallSuggestions();

      expect(suggestions).toHaveLength(0);
    });

    it('should sort suggestions by crash count (highest first)', async () => {
      await crashManager.reportCrash('com.example.app1-1', 'com.example.app1', new Error('E1'));
      await crashManager.reportCrash('com.example.app1-2', 'com.example.app1', new Error('E2'));
      await crashManager.reportCrash('com.example.app1-3', 'com.example.app1', new Error('E3'));

      await crashManager.reportCrash('com.example.app2-1', 'com.example.app2', new Error('E1'));
      await crashManager.reportCrash('com.example.app2-2', 'com.example.app2', new Error('E2'));
      await crashManager.reportCrash('com.example.app2-3', 'com.example.app2', new Error('E3'));
      await crashManager.reportCrash('com.example.app2-4', 'com.example.app2', new Error('E4'));

      const suggestions = crashManager.getReinstallSuggestions();

      expect(suggestions.length).toBeGreaterThanOrEqual(2);
      expect(suggestions[0].crashCount).toBeGreaterThanOrEqual(suggestions[1].crashCount);
    });
  });

  describe('restartSystemService', () => {
    it('should restart a system service', async () => {
      const serviceName = 'ActivityManager';

      await crashManager.restartSystemService(serviceName);

      const services = crashManager.getSystemServices();
      const service = services.find(s => s.serviceName === serviceName);

      expect(service).toBeDefined();
      expect(service!.isRunning).toBe(true);
      expect(service!.lastRestartTime).toBeInstanceOf(Date);
      expect(service!.crashCount).toBe(1);
    });

    it('should throw error for unknown service', async () => {
      await expect(
        crashManager.restartSystemService('UnknownService')
      ).rejects.toThrow('Unknown system service');
    });

    it('should increment crash count on each restart', async () => {
      const serviceName = 'PackageManager';

      await crashManager.restartSystemService(serviceName);
      await crashManager.restartSystemService(serviceName);

      const services = crashManager.getSystemServices();
      const service = services.find(s => s.serviceName === serviceName);

      expect(service!.crashCount).toBe(2);
    });
  });

  describe('getSystemServices', () => {
    it('should return all system services', () => {
      const services = crashManager.getSystemServices();

      expect(services.length).toBeGreaterThan(0);
      expect(services.every(s => s.serviceName && typeof s.isRunning === 'boolean')).toBe(true);
    });

    it('should include standard Android services', () => {
      const services = crashManager.getSystemServices();
      const serviceNames = services.map(s => s.serviceName);

      expect(serviceNames).toContain('ActivityManager');
      expect(serviceNames).toContain('PackageManager');
      expect(serviceNames).toContain('WindowManager');
    });
  });

  describe('clearCrashHistory', () => {
    it('should clear crash history for a package', async () => {
      const packageName = 'com.example.app';

      await crashManager.reportCrash('com.example.app-1', packageName, new Error('Error 1'));
      await crashManager.reportCrash('com.example.app-2', packageName, new Error('Error 2'));

      crashManager.clearCrashHistory(packageName);

      const reports = crashManager.getCrashReports(packageName);
      expect(reports).toHaveLength(0);
    });

    it('should not affect other packages when clearing history', async () => {
      await crashManager.reportCrash('com.example.app1-1', 'com.example.app1', new Error('E1'));
      await crashManager.reportCrash('com.example.app2-1', 'com.example.app2', new Error('E2'));

      crashManager.clearCrashHistory('com.example.app1');

      const reports1 = crashManager.getCrashReports('com.example.app1');
      const reports2 = crashManager.getCrashReports('com.example.app2');

      expect(reports1).toHaveLength(0);
      expect(reports2).toHaveLength(1);
    });
  });
});
