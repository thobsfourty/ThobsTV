# EmulatorController

The `EmulatorController` is the main orchestrator for the Android Emulator. It integrates and coordinates all emulator components to provide a complete Android runtime environment on Windows desktop.

## Overview

The EmulatorController manages the entire emulator lifecycle from initialization through shutdown, coordinating:

- **VirtualizationManager**: VM lifecycle and resource management
- **HostIntegration**: Windows-Android bridging (file transfer, input mapping, clipboard)
- **GraphicsRenderer**: Display rendering with hardware acceleration
- **PackageManager**: APK installation and management
- **SettingsManager**: System settings persistence
- **PreferenceEngine**: Application suggestions based on usage
- **HomeScreenManager**: Home screen layout management
- **TVInputManager**: Android TV input handling
- **ApplicationLifecycleManager**: Multi-app memory management
- **CrashRecoveryManager**: Error handling and recovery
- **PlayStoreClient**: Google Play Store integration
- **EmulatorWindow**: UI window management

## Requirements Addressed

- **Requirement 1.1**: Verify system requirements and complete installation
- **Requirement 1.2**: Initialize Virtual Device and display Android Home Screen within 60 seconds
- **Requirement 1.5**: Save current Guest System state and release all allocated Host System resources

## Usage

### Basic Usage

```typescript
import { createEmulator } from './EmulatorController';

// Create and initialize emulator with default configuration
const emulator = await createEmulator(undefined, (stage, progress) => {
  console.log(`[${progress}%] ${stage}`);
});

// Start the emulator
await emulator.start();

// ... emulator is running ...

// Stop and shutdown
await emulator.stop();
await emulator.shutdown();
```

### Manual Initialization

```typescript
import { EmulatorControllerImpl, validateConfig } from './EmulatorController';
import { EmulatorConfig } from './models';

// Create configuration
const config: EmulatorConfig = {
  id: 'my-emulator',
  name: 'My Emulator',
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
  console.error('Invalid configuration:', validation.errors);
  return;
}

// Create controller
const controller = new EmulatorControllerImpl();

// Initialize with progress tracking
await controller.initialize(config, (stage, progress) => {
  console.log(`[${progress}%] ${stage}`);
});

// Start emulator
await controller.start();
```

### Lifecycle Management

```typescript
// Pause emulator
await controller.pause();

// Resume emulator
await controller.resume();

// Stop emulator (saves state)
await controller.stop();

// Shutdown completely (releases all resources)
await controller.shutdown();
```

### Accessing Components

```typescript
const components = controller.getComponents();

// Access individual components
const packageManager = components.packageManager;
const settingsManager = components.settingsManager;
const homeScreenManager = components.homeScreenManager;

// Use components
const installedApps = await packageManager.getInstalledPackages();
const displaySettings = await settingsManager.getCategory('display');
const homeLayout = homeScreenManager.getLayout();
```

## Emulator States

The emulator progresses through the following states:

1. **UNINITIALIZED**: Initial state, no configuration loaded
2. **INITIALIZING**: Loading configuration and initializing components
3. **READY**: Initialized and ready to start
4. **STARTING**: Starting virtualization and Android system
5. **RUNNING**: Emulator is running
6. **PAUSED**: Emulator is paused
7. **STOPPING**: Stopping and saving state
8. **STOPPED**: Stopped but can be restarted
9. **ERROR**: An error occurred

## Initialization Sequence

The controller follows a specific initialization order to ensure proper component dependencies:

1. **Virtualization Manager** (10%): Validates system requirements and initializes VM
2. **Graphics Renderer** (20%): Initializes rendering pipeline with GPU detection
3. **Host Integration** (30%): Configures network and file system bridging
4. **Android System** (40%): Initializes Android components (PackageManager, SettingsManager, etc.)
5. **Persisted State** (60%): Loads saved state from previous session
6. **UI Window** (80%): Creates and configures the emulator window
7. **Component Wiring** (90%): Connects components for inter-component communication
8. **Complete** (100%): Ready to start

## Startup Sequence

When starting the emulator:

1. Start virtualization manager
2. Start rendering loop
3. Display Android home screen
4. Begin accepting input events

## Shutdown Sequence

When shutting down:

1. Save current state (VM state, home screen layout, settings)
2. Stop all running applications
3. Stop virtualization manager
4. Shutdown graphics renderer
5. Close UI window
6. Disable network
7. Release all resources

## Configuration Validation

The controller validates configurations before initialization:

```typescript
import { validateConfig } from './EmulatorController';

const validation = validateConfig(config);
if (!validation.valid) {
  console.error('Configuration errors:');
  validation.errors.forEach(error => {
    console.error(`  - ${error}`);
  });
}
```

Validation checks:
- Required fields (id, name, androidVersion)
- Minimum API level (21+)
- Hardware requirements (CPU, memory, storage)
- Device profile (screen dimensions, DPI)

## State Persistence

The controller automatically saves and restores state:

### Saved State Includes:
- VM state (memory, CPU, devices)
- Home screen layout
- System settings
- Running applications

### State is Saved:
- When stopping the emulator
- On normal shutdown
- Periodically during operation (future enhancement)

### State is Restored:
- During initialization (if available)
- Automatically on next launch

## Error Handling

The controller handles errors at multiple levels:

1. **Initialization Errors**: Validation failures, system requirement issues
2. **Runtime Errors**: Component failures, resource exhaustion
3. **Application Crashes**: Isolated by CrashRecoveryManager
4. **System Service Crashes**: Automatically restarted

## Performance Monitoring

Access performance metrics through the UI window:

```typescript
const components = controller.getComponents();
const window = components.emulatorWindow;

// Metrics are automatically updated
// - FPS (frames per second)
// - CPU usage
// - Memory usage
// - GPU usage
```

## Component Integration

### Package Manager Integration

```typescript
const components = controller.getComponents();

// Install APK
const result = await components.packageManager.installPackage('/path/to/app.apk');

// Get installed packages
const packages = await components.packageManager.getInstalledPackages();

// Uninstall package
await components.packageManager.uninstallPackage('com.example.app');
```

### Settings Manager Integration

```typescript
const components = controller.getComponents();

// Get setting
const brightness = await components.settingsManager.getSetting('display.brightness');

// Set setting
await components.settingsManager.setSetting('display.brightness', 80);

// Reset to defaults
await components.settingsManager.resetToDefaults();
```

### Application Lifecycle Integration

```typescript
const components = controller.getComponents();

// Launch app
const instanceId = await components.applicationLifecycleManager.launch('com.example.app');

// Switch to app
await components.applicationLifecycleManager.switchToApp(instanceId);

// Get running apps
const runningApps = components.applicationLifecycleManager.getRunningApps();

// Get memory usage
const memory = components.applicationLifecycleManager.getMemoryUsage();
```

### Play Store Integration

```typescript
const components = controller.getComponents();

// Authenticate
await components.playStoreClient.authenticate({
  email: 'user@example.com',
  token: 'auth-token'
});

// Search for apps
const results = await components.playStoreClient.search('games');

// Download app
const apkPath = await components.playStoreClient.downloadApp(
  'com.example.game',
  (downloaded, total) => {
    console.log(`Downloaded: ${downloaded}/${total} bytes`);
  }
);

// Install downloaded app
await components.packageManager.installPackage(apkPath);
```

## Best Practices

1. **Always validate configuration** before initialization
2. **Use progress callbacks** to provide user feedback during initialization
3. **Handle errors gracefully** with try-catch blocks
4. **Save state before shutdown** to preserve user data
5. **Access components through getComponents()** for advanced operations
6. **Monitor emulator state** before performing operations
7. **Clean up resources** by calling shutdown() when done

## Examples

See `src/__tests__/EmulatorController.demo.ts` for comprehensive examples including:
- Basic lifecycle management
- Component integration
- Factory function usage
- Configuration validation
- State persistence

## Testing

Run tests with:
```bash
npm test -- EmulatorController.test.ts
```

Run demos with:
```bash
npm run build && node dist/__tests__/EmulatorController.demo.js
```

## Architecture

```
EmulatorController
├── VirtualizationManager (VM lifecycle)
├── HostIntegration (Windows bridge)
├── GraphicsRenderer (Display)
├── Android System
│   ├── PackageManager
│   ├── SettingsManager
│   ├── HomeScreenManager
│   ├── TVInputManager
│   ├── ApplicationLifecycleManager
│   └── CrashRecoveryManager
├── PreferenceEngine (App suggestions)
├── PlayStoreClient (Play Store)
└── EmulatorWindow (UI)
```

## Future Enhancements

- Automatic state snapshots during operation
- Multiple emulator instances
- Remote debugging support
- Performance profiling tools
- Plugin system for extensions
