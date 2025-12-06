/**
 * Demo: EmulatorController Integration
 * 
 * This demo shows how to use the EmulatorController to orchestrate
 * all emulator components and manage the complete emulator lifecycle.
 */

import { createEmulator, EmulatorControllerImpl, validateConfig } from '../EmulatorController';
import { EmulatorConfig } from '../models';
import { ConfigLoader } from '../utils/ConfigLoader';

/**
 * Demo 1: Basic emulator lifecycle
 */
async function demoBasicLifecycle() {
  console.log('\n=== Demo 1: Basic Emulator Lifecycle ===\n');

  // Create a test configuration
  const config: EmulatorConfig = {
    id: 'demo-emulator-1',
    name: 'Demo Emulator',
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

  // Validate configuration
  const validation = validateConfig(config);
  if (!validation.valid) {
    console.error('Configuration validation failed:', validation.errors);
    return;
  }
  console.log('✓ Configuration validated');

  // Create controller
  const controller = new EmulatorControllerImpl();
  console.log(`Initial state: ${controller.getState()}`);

  // Initialize with progress tracking
  console.log('\nInitializing emulator...');
  await controller.initialize(config, (stage, progress) => {
    console.log(`  [${progress}%] ${stage}`);
  });
  console.log(`✓ Initialized - State: ${controller.getState()}`);

  // Start emulator
  console.log('\nStarting emulator...');
  await controller.start();
  console.log(`✓ Started - State: ${controller.getState()}`);

  // Simulate running for a bit
  await new Promise(resolve => setTimeout(resolve, 1000));

  // Pause emulator
  console.log('\nPausing emulator...');
  await controller.pause();
  console.log(`✓ Paused - State: ${controller.getState()}`);

  // Resume emulator
  console.log('\nResuming emulator...');
  await controller.resume();
  console.log(`✓ Resumed - State: ${controller.getState()}`);

  // Stop emulator
  console.log('\nStopping emulator...');
  await controller.stop();
  console.log(`✓ Stopped - State: ${controller.getState()}`);

  // Shutdown
  console.log('\nShutting down...');
  await controller.shutdown();
  console.log(`✓ Shutdown complete - State: ${controller.getState()}`);
}

/**
 * Demo 2: Component integration
 */
async function demoComponentIntegration() {
  console.log('\n=== Demo 2: Component Integration ===\n');

  const config: EmulatorConfig = {
    id: 'demo-emulator-2',
    name: 'Component Demo',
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

  const controller = new EmulatorControllerImpl();
  await controller.initialize(config);
  await controller.start();

  // Access individual components
  const components = controller.getComponents();
  console.log('Available components:');
  console.log('  - VirtualizationManager');
  console.log('  - HostIntegration');
  console.log('  - GraphicsRenderer');
  console.log('  - PackageManager');
  console.log('  - SettingsManager');
  console.log('  - PreferenceEngine');
  console.log('  - HomeScreenManager');
  console.log('  - TVInputManager');
  console.log('  - ApplicationLifecycleManager');
  console.log('  - CrashRecoveryManager');
  console.log('  - PlayStoreClient');

  // Demonstrate component usage
  console.log('\n--- VirtualizationManager ---');
  const vmState = components.virtualizationManager.getState();
  const resources = components.virtualizationManager.getAllocatedResources();
  console.log(`VM State: ${vmState}`);
  console.log(`Allocated Resources: ${resources.cpuCores} cores, ${resources.memoryMB} MB RAM, ${resources.storageMB} MB storage`);

  console.log('\n--- GraphicsRenderer ---');
  const renderingMode = components.graphicsRenderer.getRenderingMode();
  const gpuCaps = components.graphicsRenderer.getGPUCapabilities();
  console.log(`Rendering Mode: ${renderingMode}`);
  if (gpuCaps) {
    console.log(`GPU: ${gpuCaps.deviceName} (${gpuCaps.vendor})`);
    console.log(`Hardware Acceleration: ${gpuCaps.isCompatible ? 'Enabled' : 'Disabled'}`);
  }

  console.log('\n--- HomeScreenManager ---');
  const layout = components.homeScreenManager.getLayout();
  console.log(`Home Screen: ${layout.pages.length} page(s), ${layout.gridRows}x${layout.gridColumns} grid`);
  console.log(`Current Page: ${layout.currentPage + 1}`);

  console.log('\n--- ApplicationLifecycleManager ---');
  const memoryUsage = components.applicationLifecycleManager.getMemoryUsage();
  console.log(`Memory: ${memoryUsage.used} MB used, ${memoryUsage.available} MB available (${memoryUsage.total} MB total)`);

  console.log('\n--- TVInputManager ---');
  const inputMode = components.tvInputManager.getCurrentMode();
  console.log(`Input Mode: ${inputMode}`);

  // Cleanup
  await controller.shutdown();
  console.log('\n✓ Demo complete');
}

/**
 * Demo 3: Using the factory function
 */
async function demoFactoryFunction() {
  console.log('\n=== Demo 3: Factory Function ===\n');

  try {
    // Create emulator using factory function with default config
    console.log('Creating emulator with default configuration...');
    const emulator = await createEmulator(undefined, (stage, progress) => {
      console.log(`  [${progress}%] ${stage}`);
    });

    console.log(`✓ Emulator created - State: ${emulator.getState()}`);

    // Start it
    await emulator.start();
    console.log(`✓ Emulator started - State: ${emulator.getState()}`);

    // Get configuration
    const config = emulator.getConfig();
    if (config) {
      console.log(`\nConfiguration:`);
      console.log(`  Name: ${config.name}`);
      console.log(`  Android Version: ${config.androidVersion}`);
      console.log(`  Device: ${config.deviceProfile.name}`);
      console.log(`  Resolution: ${config.deviceProfile.screenWidth}x${config.deviceProfile.screenHeight}`);
    }

    // Cleanup
    await emulator.shutdown();
    console.log('\n✓ Demo complete');
  } catch (error) {
    console.error('Error:', error instanceof Error ? error.message : error);
  }
}

/**
 * Demo 4: Configuration validation
 */
function demoConfigValidation() {
  console.log('\n=== Demo 4: Configuration Validation ===\n');

  // Valid configuration
  const validConfig: EmulatorConfig = {
    id: 'valid-emulator',
    name: 'Valid Emulator',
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

  console.log('Testing valid configuration...');
  const validResult = validateConfig(validConfig);
  console.log(`  Valid: ${validResult.valid}`);
  console.log(`  Errors: ${validResult.errors.length}`);

  // Invalid configuration (multiple errors)
  const invalidConfig: EmulatorConfig = {
    id: '',
    name: '',
    androidVersion: '',
    apiLevel: 19, // Too low
    deviceProfile: {
      name: 'Test',
      screenWidth: 240, // Too small
      screenHeight: 320, // Too small
      dpi: 100, // Too low
      isTV: false,
      hasPhysicalKeyboard: false
    },
    hardware: {
      cpuCores: 0, // Invalid
      memoryMB: 256, // Too low
      storageMB: 512, // Too low
      gpuEnabled: false,
      gpuMode: 'software'
    },
    network: {
      enabled: false,
      mode: 'nat',
      dns: ''
    },
    createdAt: new Date(),
    lastModified: new Date()
  };

  console.log('\nTesting invalid configuration...');
  const invalidResult = validateConfig(invalidConfig);
  console.log(`  Valid: ${invalidResult.valid}`);
  console.log(`  Errors: ${invalidResult.errors.length}`);
  console.log('  Error messages:');
  invalidResult.errors.forEach(error => {
    console.log(`    - ${error}`);
  });

  console.log('\n✓ Demo complete');
}

/**
 * Demo 5: State persistence
 */
async function demoStatePersistence() {
  console.log('\n=== Demo 5: State Persistence ===\n');

  const config: EmulatorConfig = {
    id: 'persistence-demo',
    name: 'Persistence Demo',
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

  // First session
  console.log('Session 1: Creating and running emulator...');
  const controller1 = new EmulatorControllerImpl();
  await controller1.initialize(config);
  await controller1.start();
  console.log('  ✓ Emulator running');

  // Simulate some work
  await new Promise(resolve => setTimeout(resolve, 500));

  // Stop and save state
  console.log('  Stopping and saving state...');
  await controller1.stop();
  console.log('  ✓ State saved');

  await controller1.shutdown();

  // Second session - restore state
  console.log('\nSession 2: Restoring from saved state...');
  const controller2 = new EmulatorControllerImpl();
  await controller2.initialize(config);
  console.log('  ✓ State restored (if available)');

  await controller2.start();
  console.log('  ✓ Emulator running with restored state');

  // Cleanup
  await controller2.shutdown();
  console.log('\n✓ Demo complete');
}

/**
 * Run all demos
 */
async function runAllDemos() {
  console.log('╔════════════════════════════════════════════════════════╗');
  console.log('║   EmulatorController Integration Demos                ║');
  console.log('╚════════════════════════════════════════════════════════╝');

  try {
    await demoBasicLifecycle();
    await demoComponentIntegration();
    await demoFactoryFunction();
    demoConfigValidation();
    await demoStatePersistence();

    console.log('\n╔════════════════════════════════════════════════════════╗');
    console.log('║   All demos completed successfully!                   ║');
    console.log('╚════════════════════════════════════════════════════════╝\n');
  } catch (error) {
    console.error('\n❌ Demo failed:', error);
  }
}

// Run demos if this file is executed directly
if (require.main === module) {
  runAllDemos().catch(console.error);
}

export {
  demoBasicLifecycle,
  demoComponentIntegration,
  demoFactoryFunction,
  demoConfigValidation,
  demoStatePersistence,
  runAllDemos
};
