// @ts-nocheck
/**
 * Demo script for ApplicationLifecycleManager
 * 
 * This demonstrates the key functionality:
 * - Application launch, pause, resume, stop
 * - Multi-app memory management with foreground priority
 * - Application state preservation during switches
 * - Recent apps list with all running/suspended apps
 * - LRU-based background app termination
 */

import {
  ApplicationLifecycleManagerImpl,
  AppLifecycleState,
} from '../ApplicationLifecycleManager';

async function demo() {
  console.log('=== ApplicationLifecycleManager Demo ===\n');

  // Create manager with 512MB total memory
  const manager = new ApplicationLifecycleManagerImpl({
    totalMemoryMB: 512,
    foregroundPriorityMultiplier: 2.0,
    minAppMemoryMB: 64,
    maxAppMemoryMB: 256,
  });

  console.log('Initial memory:', manager.getMemoryUsage());
  console.log();

  // Demo 1: Launch applications
  console.log('--- Demo 1: Launching Applications ---');
  const app1 = await manager.launch('com.example.browser');
  console.log(`Launched browser: ${app1}`);
  console.log('Memory after launch:', manager.getMemoryUsage());
  console.log('Foreground app:', manager.getForegroundApp()?.packageName);
  console.log();

  const app2 = await manager.launch('com.example.music');
  console.log(`Launched music: ${app2}`);
  console.log('Memory after second launch:', manager.getMemoryUsage());
  console.log('Foreground app:', manager.getForegroundApp()?.packageName);
  console.log();

  // Demo 2: Switch between applications
  console.log('--- Demo 2: Switching Between Apps ---');
  await manager.switchToApp(app1);
  console.log(`Switched to browser`);
  console.log('Foreground app:', manager.getForegroundApp()?.packageName);
  
  const runningApps = manager.getRunningApps();
  console.log('\nRunning apps:');
  runningApps.forEach(app => {
    console.log(`  - ${app.packageName}: ${app.state}, foreground: ${app.isForeground}, memory: ${app.memoryUsageMB}MB`);
  });
  console.log();

  // Demo 3: Recent apps list
  console.log('--- Demo 3: Recent Apps List ---');
  const app3 = await manager.launch('com.example.video');
  await manager.stop(app1);
  
  const recentApps = manager.getRecentApps();
  console.log('Recent apps (sorted by last active):');
  recentApps.forEach(app => {
    console.log(`  - ${app.packageName}: ${app.state}, last active: ${app.lastActiveTime.toISOString()}`);
  });
  console.log();

  // Demo 4: Memory management and LRU termination
  console.log('--- Demo 4: Memory Management ---');
  console.log('Current memory:', manager.getMemoryUsage());
  
  // Launch more apps to trigger memory pressure
  console.log('\nLaunching more apps to trigger memory management...');
  try {
    await manager.launch('com.example.game1');
    await manager.launch('com.example.game2');
    await manager.launch('com.example.game3');
    console.log('Successfully launched additional apps');
  } catch (error) {
    console.log('Memory pressure triggered:', (error as Error).message);
  }
  
  console.log('\nFinal memory:', manager.getMemoryUsage());
  console.log('\nFinal running apps:');
  manager.getRunningApps().forEach(app => {
    console.log(`  - ${app.packageName}: ${app.state}, memory: ${app.memoryUsageMB}MB`);
  });
  console.log();

  // Demo 5: State preservation
  console.log('--- Demo 5: State Preservation ---');
  const testApp = await manager.launch('com.example.notes');
  console.log(`Launched notes app: ${testApp}`);
  
  await manager.pause(testApp);
  console.log('Paused notes app - state saved');
  
  const pausedApp = manager.getRunningApps().find(a => a.instanceId === testApp);
  console.log(`State preserved: ${pausedApp?.savedState ? 'Yes' : 'No'}`);
  
  await manager.resume(testApp);
  console.log('Resumed notes app - state restored');
  console.log();

  // Demo 6: Foreground priority
  console.log('--- Demo 6: Foreground Priority ---');
  const bg1 = await manager.launch('com.example.background1');
  const bg2 = await manager.launch('com.example.background2');
  
  const allApps = manager.getRunningApps();
  const foreground = allApps.find(a => a.isForeground);
  const background = allApps.filter(a => !a.isForeground);
  
  console.log(`Foreground app memory: ${foreground?.memoryUsageMB}MB`);
  console.log('Background apps memory:');
  background.forEach(app => {
    console.log(`  - ${app.packageName}: ${app.memoryUsageMB}MB`);
  });
  console.log('\nForeground apps receive more memory allocation!');
  console.log();

  console.log('=== Demo Complete ===');
}

// Run demo if executed directly
if (require.main === module) {
  demo().catch(console.error);
}

export { demo };
