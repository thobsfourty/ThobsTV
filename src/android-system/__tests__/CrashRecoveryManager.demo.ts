/**
 * Demo: CrashRecoveryManager Usage Examples
 * 
 * This file demonstrates how to use the CrashRecoveryManager to handle
 * application crashes, ANR detection, force-close operations, and system
 * service recovery.
 */

import { CrashRecoveryManagerImpl } from '../CrashRecoveryManager';

async function demonstrateCrashRecovery() {
  console.log('=== CrashRecoveryManager Demo ===\n');

  // Create crash recovery manager
  // Parameters: ANR threshold (10 seconds), crash threshold for suggestions (3)
  const crashManager = new CrashRecoveryManagerImpl(10000, 3);

  // Demo 1: Report an application crash
  console.log('Demo 1: Reporting Application Crash');
  console.log('-----------------------------------');
  
  const crashedApp = 'com.example.videoapp-1';
  const packageName = 'com.example.videoapp';
  const error = new Error('NullPointerException: Attempted to access null video stream');
  error.stack = `
    at VideoPlayer.play(VideoPlayer.java:123)
    at MainActivity.onCreate(MainActivity.java:45)
    at android.app.Activity.performCreate(Activity.java:7136)
  `;

  const crashReport = await crashManager.reportCrash(crashedApp, packageName, error);
  console.log('Crash Report Created:');
  console.log(`  Package: ${crashReport.packageName}`);
  console.log(`  Instance: ${crashReport.instanceId}`);
  console.log(`  Type: ${crashReport.errorType}`);
  console.log(`  Error: ${crashReport.errorMessage}`);
  console.log(`  Memory Usage: ${crashReport.memoryUsageMB}MB`);
  console.log(`  Time: ${crashReport.crashTime.toISOString()}`);
  console.log();

  // Demo 2: Crash Isolation - Other apps continue running
  console.log('Demo 2: Crash Isolation');
  console.log('----------------------');
  
  const otherApp = 'com.example.musicapp-1';
  const otherPackage = 'com.example.musicapp';
  
  console.log(`App "${packageName}" crashed, but "${otherPackage}" continues running...`);
  
  // Simulate another app reporting a crash - it should work independently
  const otherCrash = await crashManager.reportCrash(otherApp, otherPackage, new Error('Audio codec error'));
  console.log(`✓ "${otherPackage}" can still report crashes independently`);
  console.log(`  Both apps have isolated crash reports`);
  console.log();

  // Demo 3: ANR Detection
  console.log('Demo 3: ANR (Application Not Responding) Detection');
  console.log('--------------------------------------------------');
  
  const unresponsiveApp = 'com.example.gameapp-1';
  const gamePackage = 'com.example.gameapp';
  
  console.log('Simulating unresponsive application...');
  
  // First check establishes baseline
  await crashManager.detectANR(unresponsiveApp, gamePackage);
  console.log('  Initial health check recorded');
  
  // Wait beyond ANR threshold (using shorter threshold for demo)
  const quickManager = new CrashRecoveryManagerImpl(100, 3);
  await quickManager.detectANR(unresponsiveApp, gamePackage);
  
  await new Promise(resolve => setTimeout(resolve, 150));
  
  const anrDetection = await quickManager.detectANR(unresponsiveApp, gamePackage);
  console.log(`✓ ANR Detected!`);
  console.log(`  Instance: ${anrDetection.instanceId}`);
  console.log(`  Unresponsive Duration: ${anrDetection.unresponsiveDurationMs}ms`);
  console.log(`  Detection Time: ${anrDetection.detectedAt.toISOString()}`);
  console.log();

  // Demo 4: Force Close with Resource Cleanup
  console.log('Demo 4: Force Close Application');
  console.log('-------------------------------');
  
  const frozenApp = 'com.example.browserapp-1';
  
  console.log(`Force-closing "${frozenApp}"...`);
  const cleanupResult = await crashManager.forceClose(frozenApp);
  
  console.log(`✓ Force Close Complete`);
  console.log(`  Success: ${cleanupResult.success}`);
  console.log(`  Memory Freed: ${cleanupResult.memoryFreedMB}MB`);
  console.log(`  Resources Cleaned:`);
  cleanupResult.resourcesCleaned.forEach(resource => {
    console.log(`    - ${resource}`);
  });
  console.log();

  // Demo 5: Crash Reports and History
  console.log('Demo 5: Retrieving Crash Reports');
  console.log('--------------------------------');
  
  // Report multiple crashes for the same app
  await crashManager.reportCrash('com.example.videoapp-2', packageName, new Error('OutOfMemoryError'));
  await crashManager.reportCrash('com.example.videoapp-3', packageName, new Error('NetworkException'));
  
  const videoCrashes = crashManager.getCrashReports(packageName);
  console.log(`Crash reports for "${packageName}": ${videoCrashes.length} total`);
  videoCrashes.forEach((report, index) => {
    console.log(`  ${index + 1}. ${report.errorType}: ${report.errorMessage}`);
    console.log(`     Time: ${report.crashTime.toISOString()}`);
  });
  console.log();

  // Get all crash reports
  const allReports = crashManager.getCrashReports();
  console.log(`Total crash reports across all apps: ${allReports.length}`);
  console.log();

  // Demo 6: Reinstallation Suggestions
  console.log('Demo 6: Reinstallation Suggestions');
  console.log('----------------------------------');
  
  // Report enough crashes to trigger suggestion
  const problematicApp = 'com.example.crashyapp';
  await crashManager.reportCrash('com.example.crashyapp-1', problematicApp, new Error('Crash 1'));
  await crashManager.reportCrash('com.example.crashyapp-2', problematicApp, new Error('Crash 2'));
  await crashManager.reportCrash('com.example.crashyapp-3', problematicApp, new Error('Crash 3'));
  
  const suggestions = crashManager.getReinstallSuggestions();
  console.log(`Apps with reinstallation suggestions: ${suggestions.length}`);
  suggestions.forEach(suggestion => {
    console.log(`  Package: ${suggestion.packageName}`);
    console.log(`  Crash Count: ${suggestion.crashCount}`);
    console.log(`  Last Crash: ${suggestion.lastCrashTime.toISOString()}`);
    console.log(`  Reason: ${suggestion.reason}`);
    console.log();
  });

  // Demo 7: System Service Management
  console.log('Demo 7: System Service Restart');
  console.log('------------------------------');
  
  const services = crashManager.getSystemServices();
  console.log(`System Services: ${services.length} total`);
  services.slice(0, 3).forEach(service => {
    console.log(`  - ${service.serviceName}: ${service.isRunning ? 'Running' : 'Stopped'}`);
  });
  console.log();

  // Simulate service crash and restart
  const serviceName = 'ActivityManager';
  console.log(`Restarting system service: ${serviceName}...`);
  await crashManager.restartSystemService(serviceName);
  
  const restartedService = crashManager.getSystemServices().find(s => s.serviceName === serviceName);
  console.log(`✓ Service Restarted`);
  console.log(`  Status: ${restartedService?.isRunning ? 'Running' : 'Stopped'}`);
  console.log(`  Crash Count: ${restartedService?.crashCount}`);
  console.log(`  Last Restart: ${restartedService?.lastRestartTime?.toISOString()}`);
  console.log();

  // Demo 8: Clear Crash History
  console.log('Demo 8: Clear Crash History');
  console.log('---------------------------');
  
  console.log(`Crash reports for "${problematicApp}" before clear: ${crashManager.getCrashReports(problematicApp).length}`);
  crashManager.clearCrashHistory(problematicApp);
  console.log(`Crash reports for "${problematicApp}" after clear: ${crashManager.getCrashReports(problematicApp).length}`);
  console.log('✓ Crash history cleared (useful after reinstallation)');
  console.log();

  console.log('=== Demo Complete ===');
}

// Run the demo
if (require.main === module) {
  demonstrateCrashRecovery().catch(console.error);
}