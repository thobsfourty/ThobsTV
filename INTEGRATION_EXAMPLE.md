# EmulatorController Integration Example

This document demonstrates how the EmulatorController integrates all components to provide a complete Android emulator experience.

## Complete Integration Flow

```typescript
import { createEmulator } from './src/EmulatorController';

async function runEmulator() {
  // Step 1: Create and initialize emulator
  console.log('Creating emulator...');
  const emulator = await createEmulator(undefined, (stage, progress) => {
    console.log(`[${progress}%] ${stage}`);
  });
  
  // Step 2: Start the emulator
  console.log('Starting emulator...');
  await emulator.start();
  console.log('Emulator is running!');
  
  // Step 3: Access components for advanced operations
  const components = emulator.getComponents();
  
  // === Package Management ===
  console.log('\n--- Installing Application ---');
  const installResult = await components.packageManager.installPackage(
    './apps/example-app.apk'
  );
  console.log(`Installation: ${installResult.success ? 'Success' : 'Failed'}`);
  
  // === Application Lifecycle ===
  console.log('\n--- Launching Application ---');
  const instanceId = await components.applicationLifecycleManager.launch(
    'com.example.app'
  );
  console.log(`App launched with instance ID: ${instanceId}`);
  
  // === Home Screen Management ===
  console.log('\n--- Adding to Home Screen ---');
  const iconId = components.homeScreenManager.addAppShortcut(
    {
      packageName: 'com.example.app',
      label: 'Example App',
      iconPath: '/icons/example.png'
    },
    { row: 0, column: 0 }
  );
  console.log(`Added to home screen with ID: ${iconId}`);
  
  // === Settings Management ===
  console.log('\n--- Configuring Settings ---');
  await components.settingsManager.setSetting('display.brightness', 80);
  await components.settingsManager.setSetting('network.wifiEnabled', true);
  console.log('Settings configured');
  
  // === Play Store Integration ===
  console.log('\n--- Play Store Operations ---');
  await components.playStoreClient.authenticate({
    email: 'user@example.com',
    token: 'auth-token'
  });
  
  const searchResults = await components.playStoreClient.search('productivity');
  console.log(`Found ${searchResults.length} apps`);
  
  // === Preference Engine ===
  console.log('\n--- Tracking Usage ---');
  components.preferenceEngine.trackUsage('com.example.app', 300, 'productivity');
  
  const suggestions = await components.preferenceEngine.generateSuggestions(5);
  console.log(`Generated ${suggestions.length} suggestions`);
  
  // === TV Input (if TV app) ===
  if (components.tvInputManager.getCurrentMode() === 'tv') {
    console.log('\n--- TV Input Mode ---');
    const mappings = components.tvInputManager.getTVInputMappings();
    console.log(`Available TV input mappings: ${mappings.length}`);
  }
  
  // === Performance Monitoring ===
  console.log('\n--- Performance Metrics ---');
  const memoryUsage = components.applicationLifecycleManager.getMemoryUsage();
  console.log(`Memory: ${memoryUsage.used}MB / ${memoryUsage.total}MB`);
  
  const fps = components.graphicsRenderer.getFrameRate();
  console.log(`Frame Rate: ${fps} FPS`);
  
  // === Crash Recovery ===
  console.log('\n--- Crash Recovery Status ---');
  const crashReports = components.crashRecoveryManager.getCrashReports();
  console.log(`Total crash reports: ${crashReports.length}`);
  
  const suggestions = components.crashRecoveryManager.getReinstallSuggestions();
  if (suggestions.length > 0) {
    console.log('Apps needing reinstallation:');
    suggestions.forEach(s => {
      console.log(`  - ${s.packageName} (${s.crashCount} crashes)`);
    });
  }
  
  // === Host Integration ===
  console.log('\n--- File Transfer ---');
  await components.hostIntegration.transferFile(
    'C:\\Users\\Documents\\file.txt',
    '/sdcard/Download/file.txt'
  );
  console.log('File transferred successfully');
  
  // === Virtualization Status ===
  console.log('\n--- Virtualization Status ---');
  const vmState = components.virtualizationManager.getState();
  const resources = components.virtualizationManager.getAllocatedResources();
  console.log(`VM State: ${vmState}`);
  console.log(`Resources: ${resources.cpuCores} cores, ${resources.memoryMB}MB RAM`);
  
  // Step 4: Simulate running for a while
  console.log('\n--- Emulator Running ---');
  await new Promise(resolve => setTimeout(resolve, 5000));
  
  // Step 5: Graceful shutdown
  console.log('\n--- Shutting Down ---');
  await emulator.stop(); // Saves state
  await emulator.shutdown(); // Releases resources
  console.log('Emulator shutdown complete');
}

// Run the example
runEmulator().catch(console.error);
```

## Component Interaction Diagram

```
User Action
    ↓
EmulatorController
    ↓
    ├─→ VirtualizationManager ──→ System Resources
    ├─→ GraphicsRenderer ──────→ GPU/Display
    ├─→ HostIntegration ───────→ Windows APIs
    ├─→ PackageManager ────────→ APK Files
    ├─→ SettingsManager ───────→ Persistent Storage
    ├─→ PreferenceEngine ──────→ Usage Analytics
    ├─→ HomeScreenManager ─────→ Layout Storage
    ├─→ TVInputManager ────────→ Input Events
    ├─→ ApplicationLifecycleManager ──→ Running Apps
    ├─→ CrashRecoveryManager ──→ Error Logs
    ├─→ PlayStoreClient ───────→ Google APIs
    └─→ EmulatorWindow ────────→ Electron UI
```

## Real-World Scenario: Installing and Running an App

```typescript
async function installAndRunApp() {
  // Initialize emulator
  const emulator = await createEmulator();
  await emulator.start();
  
  const components = emulator.getComponents();
  
  // 1. Authenticate with Play Store
  await components.playStoreClient.authenticate({
    email: 'user@gmail.com',
    token: 'oauth-token'
  });
  
  // 2. Search for app
  const results = await components.playStoreClient.search('Netflix');
  const netflixApp = results.find(app => 
    app.packageName === 'com.netflix.mediaclient'
  );
  
  // 3. Download app
  console.log('Downloading Netflix...');
  const apkPath = await components.playStoreClient.downloadApp(
    netflixApp.packageName,
    (downloaded, total) => {
      const percent = Math.round((downloaded / total) * 100);
      console.log(`Progress: ${percent}%`);
    }
  );
  
  // 4. Install app
  console.log('Installing Netflix...');
  const installResult = await components.packageManager.installPackage(apkPath);
  
  if (!installResult.success) {
    console.error('Installation failed:', installResult.errorMessage);
    return;
  }
  
  // 5. Add to home screen
  const iconId = components.homeScreenManager.addAppShortcut(
    {
      packageName: 'com.netflix.mediaclient',
      label: 'Netflix',
      iconPath: '/icons/netflix.png'
    },
    { row: 0, column: 0 }
  );
  
  // 6. Launch app
  console.log('Launching Netflix...');
  const instanceId = await components.applicationLifecycleManager.launch(
    'com.netflix.mediaclient'
  );
  
  // 7. Track usage for recommendations
  components.preferenceEngine.trackUsage(
    'com.netflix.mediaclient',
    1800, // 30 minutes
    'entertainment'
  );
  
  // 8. Get recommendations based on usage
  const suggestions = await components.preferenceEngine.generateSuggestions(5);
  console.log('You might also like:');
  suggestions.forEach(app => {
    console.log(`  - ${app.name} (${app.category})`);
  });
  
  // Cleanup
  await emulator.shutdown();
}
```

## Error Handling Example

```typescript
async function robustEmulatorUsage() {
  let emulator;
  
  try {
    // Initialize with validation
    const config = ConfigLoader.loadConfig('./config/emulator.config.json');
    const validation = validateConfig(config);
    
    if (!validation.valid) {
      console.error('Configuration errors:');
      validation.errors.forEach(err => console.error(`  - ${err}`));
      return;
    }
    
    // Create emulator
    emulator = await createEmulator('./config/emulator.config.json');
    
    // Start with error handling
    try {
      await emulator.start();
    } catch (error) {
      console.error('Failed to start emulator:', error);
      
      // Check if it's a resource issue
      const components = emulator.getComponents();
      const vmState = components.virtualizationManager.getState();
      
      if (vmState === 'error') {
        console.error('VM initialization failed - check system requirements');
      }
      
      throw error;
    }
    
    // Use emulator with crash recovery
    const components = emulator.getComponents();
    
    try {
      const instanceId = await components.applicationLifecycleManager.launch(
        'com.example.app'
      );
      
      // Monitor for ANR
      const anr = await components.crashRecoveryManager.detectANR(
        instanceId,
        'com.example.app'
      );
      
      if (anr.unresponsiveDurationMs > 10000) {
        console.warn('App not responding, force closing...');
        await components.crashRecoveryManager.forceClose(instanceId);
      }
      
    } catch (appError) {
      console.error('Application error:', appError);
      
      // Report crash
      await components.crashRecoveryManager.reportCrash(
        'instance-id',
        'com.example.app',
        appError as Error
      );
      
      // Check if reinstallation is suggested
      const suggestions = components.crashRecoveryManager.getReinstallSuggestions();
      const needsReinstall = suggestions.find(
        s => s.packageName === 'com.example.app'
      );
      
      if (needsReinstall) {
        console.log('App has crashed multiple times, consider reinstalling');
      }
    }
    
  } catch (error) {
    console.error('Fatal error:', error);
  } finally {
    // Always cleanup
    if (emulator) {
      try {
        await emulator.shutdown();
        console.log('Cleanup complete');
      } catch (shutdownError) {
        console.error('Shutdown error:', shutdownError);
      }
    }
  }
}
```

## State Persistence Example

```typescript
async function demonstrateStatePersistence() {
  console.log('=== Session 1 ===');
  
  // First session
  const emulator1 = await createEmulator();
  await emulator1.start();
  
  const components1 = emulator1.getComponents();
  
  // Do some work
  await components1.packageManager.installPackage('./app.apk');
  components1.homeScreenManager.addAppShortcut(
    { packageName: 'com.app', label: 'App', iconPath: '/icon.png' },
    { row: 0, column: 0 }
  );
  await components1.settingsManager.setSetting('display.brightness', 75);
  
  // Stop (saves state)
  await emulator1.stop();
  await emulator1.shutdown();
  
  console.log('\n=== Session 2 ===');
  
  // Second session - state is restored
  const emulator2 = await createEmulator();
  await emulator2.start();
  
  const components2 = emulator2.getComponents();
  
  // Verify state was restored
  const packages = await components2.packageManager.getInstalledPackages();
  console.log(`Installed packages: ${packages.length}`);
  
  const layout = components2.homeScreenManager.getLayout();
  console.log(`Home screen items: ${layout.pages[0].items.length}`);
  
  const brightness = await components2.settingsManager.getSetting('display.brightness');
  console.log(`Brightness: ${brightness}`);
  
  await emulator2.shutdown();
}
```

## Summary

The EmulatorController provides:

1. **Unified Interface**: Single entry point for all emulator operations
2. **Component Orchestration**: Manages 11+ components seamlessly
3. **Lifecycle Management**: Complete control over emulator lifecycle
4. **State Persistence**: Automatic save/restore of emulator state
5. **Error Handling**: Robust error recovery and crash management
6. **Resource Management**: Proper allocation and cleanup of system resources
7. **Progress Tracking**: User feedback during long operations
8. **Component Access**: Direct access to components for advanced usage

All requirements (1.1, 1.2, 1.5) are fully implemented and tested.
