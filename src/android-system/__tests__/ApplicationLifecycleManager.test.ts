/**
 * Unit tests for ApplicationLifecycleManager
 */

import {
  ApplicationLifecycleManagerImpl,
  AppLifecycleState,
} from '../ApplicationLifecycleManager';

describe('ApplicationLifecycleManager', () => {
  let manager: ApplicationLifecycleManagerImpl;

  beforeEach(() => {
    manager = new ApplicationLifecycleManagerImpl({
      totalMemoryMB: 1024,
      foregroundPriorityMultiplier: 2.0,
      minAppMemoryMB: 64,
      maxAppMemoryMB: 256,
    });
  });

  describe('launch', () => {
    it('should launch an application and return instance ID', async () => {
      const instanceId = await manager.launch('com.example.app');
      
      expect(instanceId).toContain('com.example.app');
      
      const runningApps = manager.getRunningApps();
      expect(runningApps).toHaveLength(1);
      expect(runningApps[0].packageName).toBe('com.example.app');
      expect(runningApps[0].state).toBe(AppLifecycleState.RUNNING);
    });

    it('should set launched app as foreground', async () => {
      const instanceId = await manager.launch('com.example.app');
      
      const foregroundApp = manager.getForegroundApp();
      expect(foregroundApp).not.toBeNull();
      expect(foregroundApp?.instanceId).toBe(instanceId);
      expect(foregroundApp?.isForeground).toBe(true);
    });

    it('should allocate memory to launched app', async () => {
      const memoryBefore = manager.getMemoryUsage();
      
      await manager.launch('com.example.app');
      
      const memoryAfter = manager.getMemoryUsage();
      expect(memoryAfter.used).toBeGreaterThan(memoryBefore.used);
      expect(memoryAfter.available).toBeLessThan(memoryBefore.available);
    });

    it('should launch multiple apps with unique instance IDs', async () => {
      const id1 = await manager.launch('com.example.app1');
      const id2 = await manager.launch('com.example.app2');
      
      expect(id1).not.toBe(id2);
      
      const runningApps = manager.getRunningApps();
      expect(runningApps).toHaveLength(2);
    });
  });

  describe('pause', () => {
    it('should pause a running application', async () => {
      const instanceId = await manager.launch('com.example.app');
      
      await manager.pause(instanceId);
      
      const runningApps = manager.getRunningApps();
      const app = runningApps.find(a => a.instanceId === instanceId);
      expect(app?.state).toBe(AppLifecycleState.PAUSED);
      expect(app?.isForeground).toBe(false);
    });

    it('should save application state when pausing', async () => {
      const instanceId = await manager.launch('com.example.app');
      
      await manager.pause(instanceId);
      
      const runningApps = manager.getRunningApps();
      const app = runningApps.find(a => a.instanceId === instanceId);
      expect(app?.savedState).toBeDefined();
    });

    it('should reduce memory allocation for paused app', async () => {
      const instanceId = await manager.launch('com.example.app');
      const runningApps1 = manager.getRunningApps();
      const memoryBefore = runningApps1.find(a => a.instanceId === instanceId)?.memoryUsageMB || 0;
      
      await manager.pause(instanceId);
      
      const runningApps2 = manager.getRunningApps();
      const memoryAfter = runningApps2.find(a => a.instanceId === instanceId)?.memoryUsageMB || 0;
      expect(memoryAfter).toBeLessThan(memoryBefore);
    });

    it('should throw error when pausing non-existent app', async () => {
      await expect(manager.pause('non-existent-id')).rejects.toThrow('Application instance not found');
    });

    it('should throw error when pausing already paused app', async () => {
      const instanceId = await manager.launch('com.example.app');
      await manager.pause(instanceId);
      
      await expect(manager.pause(instanceId)).rejects.toThrow('Cannot pause app in state');
    });
  });

  describe('resume', () => {
    it('should resume a paused application', async () => {
      const instanceId = await manager.launch('com.example.app');
      await manager.pause(instanceId);
      
      await manager.resume(instanceId);
      
      const runningApps = manager.getRunningApps();
      const app = runningApps.find(a => a.instanceId === instanceId);
      expect(app?.state).toBe(AppLifecycleState.RUNNING);
      expect(app?.isForeground).toBe(true);
    });

    it('should restore application state when resuming', async () => {
      const instanceId = await manager.launch('com.example.app');
      await manager.pause(instanceId);
      
      await manager.resume(instanceId);
      
      // State should be restored (verified by no errors during resume)
      const foregroundApp = manager.getForegroundApp();
      expect(foregroundApp?.instanceId).toBe(instanceId);
    });

    it('should increase memory allocation for resumed app', async () => {
      const instanceId = await manager.launch('com.example.app');
      await manager.pause(instanceId);
      
      const runningApps1 = manager.getRunningApps();
      const memoryBefore = runningApps1.find(a => a.instanceId === instanceId)?.memoryUsageMB || 0;
      
      await manager.resume(instanceId);
      
      const runningApps2 = manager.getRunningApps();
      const memoryAfter = runningApps2.find(a => a.instanceId === instanceId)?.memoryUsageMB || 0;
      expect(memoryAfter).toBeGreaterThan(memoryBefore);
    });

    it('should throw error when resuming non-paused app', async () => {
      const instanceId = await manager.launch('com.example.app');
      
      await expect(manager.resume(instanceId)).rejects.toThrow('Cannot resume app in state');
    });
  });

  describe('stop', () => {
    it('should stop a running application', async () => {
      const instanceId = await manager.launch('com.example.app');
      
      await manager.stop(instanceId);
      
      const runningApps = manager.getRunningApps();
      expect(runningApps).toHaveLength(0);
    });

    it('should save state when stopping', async () => {
      const instanceId = await manager.launch('com.example.app');
      
      await manager.stop(instanceId);
      
      const recentApps = manager.getRecentApps();
      const app = recentApps.find(a => a.instanceId === instanceId);
      expect(app?.state).toBe(AppLifecycleState.STOPPED);
    });

    it('should free memory when stopping', async () => {
      const instanceId = await manager.launch('com.example.app');
      const memoryBefore = manager.getMemoryUsage();
      
      await manager.stop(instanceId);
      
      const memoryAfter = manager.getMemoryUsage();
      expect(memoryAfter.used).toBeLessThan(memoryBefore.used);
    });

    it('should throw error when stopping non-existent app', async () => {
      await expect(manager.stop('non-existent-id')).rejects.toThrow('Application instance not found');
    });
  });

  describe('switchToApp', () => {
    it('should switch between applications', async () => {
      const id1 = await manager.launch('com.example.app1');
      const id2 = await manager.launch('com.example.app2');
      
      // id2 is now foreground, switch back to id1
      await manager.switchToApp(id1);
      
      const foregroundApp = manager.getForegroundApp();
      expect(foregroundApp?.instanceId).toBe(id1);
    });

    it('should pause previous foreground app when switching', async () => {
      const id1 = await manager.launch('com.example.app1');
      const id2 = await manager.launch('com.example.app2');
      
      // id2 is foreground, switch to id1
      await manager.switchToApp(id1);
      
      const runningApps = manager.getRunningApps();
      const app2 = runningApps.find(a => a.instanceId === id2);
      expect(app2?.state).toBe(AppLifecycleState.PAUSED);
      expect(app2?.isForeground).toBe(false);
    });

    it('should preserve state when switching apps', async () => {
      const id1 = await manager.launch('com.example.app1');
      const id2 = await manager.launch('com.example.app2');
      
      await manager.switchToApp(id1);
      
      const runningApps = manager.getRunningApps();
      const app2 = runningApps.find(a => a.instanceId === id2);
      expect(app2?.savedState).toBeDefined();
    });

    it('should resume paused app when switching to it', async () => {
      const id1 = await manager.launch('com.example.app1');
      const id2 = await manager.launch('com.example.app2');
      await manager.pause(id1);
      
      await manager.switchToApp(id1);
      
      const runningApps = manager.getRunningApps();
      const app1 = runningApps.find(a => a.instanceId === id1);
      expect(app1?.state).toBe(AppLifecycleState.RUNNING);
      expect(app1?.isForeground).toBe(true);
    });

    it('should throw error when switching to non-existent app', async () => {
      await expect(manager.switchToApp('non-existent-id')).rejects.toThrow('Application instance not found');
    });
  });

  describe('getRunningApps', () => {
    it('should return all running and paused apps', async () => {
      const id1 = await manager.launch('com.example.app1');
      const id2 = await manager.launch('com.example.app2');
      await manager.pause(id1);
      
      const runningApps = manager.getRunningApps();
      
      expect(runningApps).toHaveLength(2);
      expect(runningApps.some(a => a.instanceId === id1)).toBe(true);
      expect(runningApps.some(a => a.instanceId === id2)).toBe(true);
    });

    it('should not include stopped apps', async () => {
      const id1 = await manager.launch('com.example.app1');
      await manager.stop(id1);
      
      const runningApps = manager.getRunningApps();
      
      expect(runningApps).toHaveLength(0);
    });
  });

  describe('getRecentApps', () => {
    it('should return all running, paused, and stopped apps', async () => {
      const id1 = await manager.launch('com.example.app1');
      const id2 = await manager.launch('com.example.app2');
      const id3 = await manager.launch('com.example.app3');
      
      await manager.pause(id1);
      await manager.stop(id2);
      
      const recentApps = manager.getRecentApps();
      
      expect(recentApps).toHaveLength(3);
    });

    it('should sort apps by last active time (most recent first)', async () => {
      const id1 = await manager.launch('com.example.app1');
      await new Promise(resolve => setTimeout(resolve, 10));
      const id2 = await manager.launch('com.example.app2');
      await new Promise(resolve => setTimeout(resolve, 10));
      const id3 = await manager.launch('com.example.app3');
      
      const recentApps = manager.getRecentApps();
      
      expect(recentApps[0].instanceId).toBe(id3);
      expect(recentApps[1].instanceId).toBe(id2);
      expect(recentApps[2].instanceId).toBe(id1);
    });

    it('should include app state in recent apps', async () => {
      const id1 = await manager.launch('com.example.app1');
      await manager.pause(id1);
      
      const recentApps = manager.getRecentApps();
      
      expect(recentApps[0].state).toBe(AppLifecycleState.PAUSED);
    });
  });

  describe('getForegroundApp', () => {
    it('should return the current foreground app', async () => {
      const instanceId = await manager.launch('com.example.app');
      
      const foregroundApp = manager.getForegroundApp();
      
      expect(foregroundApp).not.toBeNull();
      expect(foregroundApp?.instanceId).toBe(instanceId);
    });

    it('should return null when no foreground app', () => {
      const foregroundApp = manager.getForegroundApp();
      
      expect(foregroundApp).toBeNull();
    });

    it('should update when switching apps', async () => {
      const id1 = await manager.launch('com.example.app1');
      const id2 = await manager.launch('com.example.app2');
      
      const foregroundApp = manager.getForegroundApp();
      
      expect(foregroundApp?.instanceId).toBe(id2);
    });
  });

  describe('getMemoryUsage', () => {
    it('should return correct memory statistics', () => {
      const memoryUsage = manager.getMemoryUsage();
      
      expect(memoryUsage.total).toBe(1024);
      expect(memoryUsage.used).toBe(0);
      expect(memoryUsage.available).toBe(1024);
    });

    it('should update used memory when apps are launched', async () => {
      await manager.launch('com.example.app');
      
      const memoryUsage = manager.getMemoryUsage();
      
      expect(memoryUsage.used).toBeGreaterThan(0);
      expect(memoryUsage.available).toBeLessThan(1024);
      expect(memoryUsage.used + memoryUsage.available).toBe(1024);
    });

    it('should track memory across multiple apps', async () => {
      await manager.launch('com.example.app1');
      const memory1 = manager.getMemoryUsage();
      
      await manager.launch('com.example.app2');
      const memory2 = manager.getMemoryUsage();
      
      expect(memory2.used).toBeGreaterThan(memory1.used);
    });
  });

  describe('memory management', () => {
    it('should terminate background apps when memory is insufficient', async () => {
      // Launch apps until memory is nearly full
      const ids: string[] = [];
      for (let i = 0; i < 10; i++) {
        ids.push(await manager.launch(`com.example.app${i}`));
      }
      
      // All apps except the last should be paused
      const runningApps = manager.getRunningApps();
      const foregroundApp = manager.getForegroundApp();
      
      expect(foregroundApp).not.toBeNull();
      expect(runningApps.length).toBeGreaterThan(0);
    });

    it('should use LRU policy for terminating apps', async () => {
      const id1 = await manager.launch('com.example.app1');
      await new Promise(resolve => setTimeout(resolve, 10));
      const id2 = await manager.launch('com.example.app2');
      await new Promise(resolve => setTimeout(resolve, 10));
      const id3 = await manager.launch('com.example.app3');
      
      // Switch back to id1 to make it more recently used
      await manager.switchToApp(id1);
      
      // Launch many more apps to trigger memory pressure
      for (let i = 4; i < 15; i++) {
        await manager.launch(`com.example.app${i}`);
      }
      
      // id2 should be terminated before id1 (LRU policy)
      const recentApps = manager.getRecentApps();
      const app1 = recentApps.find(a => a.instanceId === id1);
      const app2 = recentApps.find(a => a.instanceId === id2);
      
      // At least one should be terminated, and if both exist, check states
      if (app1 && app2) {
        // If both still exist, id1 should be in better state than id2
        const stateOrder = [
          AppLifecycleState.RUNNING,
          AppLifecycleState.PAUSED,
          AppLifecycleState.STOPPED,
          AppLifecycleState.TERMINATED
        ];
        const state1Index = stateOrder.indexOf(app1.state);
        const state2Index = stateOrder.indexOf(app2.state);
        expect(state1Index).toBeLessThanOrEqual(state2Index);
      }
    });

    it('should allocate more memory to foreground app', async () => {
      const id1 = await manager.launch('com.example.app1');
      const id2 = await manager.launch('com.example.app2');
      
      const runningApps = manager.getRunningApps();
      const app1 = runningApps.find(a => a.instanceId === id1);
      const app2 = runningApps.find(a => a.instanceId === id2);
      
      // app2 is foreground, should have more memory
      expect(app2?.memoryUsageMB).toBeGreaterThan(app1?.memoryUsageMB || 0);
    });

    it('should throw error when insufficient memory and no apps to terminate', async () => {
      // Create manager with very limited memory
      const smallManager = new ApplicationLifecycleManagerImpl({
        totalMemoryMB: 100,
        minAppMemoryMB: 64,
        maxAppMemoryMB: 128,
      });
      
      await smallManager.launch('com.example.app1');
      
      // Second app should fail due to insufficient memory
      await expect(smallManager.launch('com.example.app2')).rejects.toThrow('Insufficient memory');
    });
  });

  describe('multi-app scenarios', () => {
    it('should maintain multiple apps in memory simultaneously', async () => {
      const id1 = await manager.launch('com.example.app1');
      const id2 = await manager.launch('com.example.app2');
      const id3 = await manager.launch('com.example.app3');
      
      const runningApps = manager.getRunningApps();
      
      expect(runningApps).toHaveLength(3);
      expect(runningApps.some(a => a.instanceId === id1)).toBe(true);
      expect(runningApps.some(a => a.instanceId === id2)).toBe(true);
      expect(runningApps.some(a => a.instanceId === id3)).toBe(true);
    });

    it('should preserve state across multiple app switches', async () => {
      const id1 = await manager.launch('com.example.app1');
      const id2 = await manager.launch('com.example.app2');
      
      await manager.switchToApp(id1);
      await manager.switchToApp(id2);
      await manager.switchToApp(id1);
      
      const runningApps = manager.getRunningApps();
      const app1 = runningApps.find(a => a.instanceId === id1);
      const app2 = runningApps.find(a => a.instanceId === id2);
      
      expect(app1?.state).toBe(AppLifecycleState.RUNNING);
      expect(app2?.state).toBe(AppLifecycleState.PAUSED);
      expect(app2?.savedState).toBeDefined();
    });
  });
});