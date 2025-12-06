# Emulator UI and Window Management

This module implements the user interface and window management for the Android Emulator using Electron.

## Overview

The UI provides a complete desktop application experience with:
- Main emulator window with custom title bar
- Android screen rendering via HTML5 Canvas
- Window state persistence (size, position, maximized state)
- Settings panel for emulator configuration
- Drag-and-drop file transfer from Windows to Android
- Real-time performance metrics in status bar

## Architecture

### Components

1. **EmulatorWindow** (`EmulatorWindow.ts`)
   - Main window manager
   - Handles window lifecycle and state persistence
   - Manages IPC communication between main and renderer processes
   - Integrates with Android emulator components

2. **Renderer Process** (`renderer.ts`)
   - UI event handling
   - Canvas rendering for Android screen
   - Settings panel management
   - Drag-and-drop file transfer UI
   - Performance metrics display

3. **Electron Main** (`electron-main.ts`)
   - Application entry point
   - Window creation and lifecycle management
   - Performance monitoring
   - Integration with AndroidEmulator class

### UI Layout

```
┌─────────────────────────────────────────────────┐
│ Android Emulator                    [⚙️] [−][□][×] │ ← Title Bar
├─────────────────────────────────────────────────┤
│                                                 │
│                                                 │
│           Android Screen Canvas                 │ ← Main Content
│                                                 │
│                                                 │
├─────────────────────────────────────────────────┤
│ FPS: 60 | CPU: 45% | Memory: 2048 MB | GPU: 30% │ ← Status Bar
└─────────────────────────────────────────────────┘
```

## Features

### 1. Window Management

- **State Persistence**: Window size, position, and maximized state are saved and restored
- **Custom Title Bar**: Native-looking title bar with minimize, maximize, and close buttons
- **Responsive Layout**: Adapts to different screen sizes and resolutions

### 2. Android Screen Rendering

- **Canvas-based Rendering**: Uses HTML5 Canvas for efficient frame rendering
- **Frame Buffer Support**: Handles RGBA frame data from graphics renderer
- **Dynamic Sizing**: Automatically adjusts to different Android screen resolutions

### 3. Settings Panel

Configurable settings include:
- **Display**: Resolution, DPI
- **Hardware**: CPU cores, Memory, Storage, GPU acceleration
- **Network**: Network mode (NAT, Bridged, Host-Only)

Settings are persisted and applied to the emulator configuration.

### 4. Drag-and-Drop File Transfer

- Visual feedback with drop overlay
- Supports multiple file types (APK, images, documents)
- Progress indication in status bar
- Integration with HostIntegration component

### 5. Performance Metrics

Real-time monitoring of:
- **FPS**: Frames per second
- **CPU Usage**: Percentage of CPU utilization
- **Memory Usage**: Memory consumption in MB
- **GPU Usage**: GPU utilization percentage

## Usage

### Starting the Emulator

```bash
# Build the application
npm run build

# Start the emulator
npm start
```

### Development Mode

```bash
# Watch mode with auto-reload
npm run dev
```

## Integration with Android Emulator

The UI integrates with the Android emulator through several interfaces:

### Frame Rendering

```typescript
// Graphics renderer sends frames to UI
emulatorWindow.renderFrame(frameData, width, height);
```

### Performance Metrics

```typescript
// Update metrics from emulator
emulatorWindow.updatePerformanceMetrics({
  fps: 60,
  cpuUsage: 45.5,
  memoryUsage: 2048,
  gpuUsage: 30.2
});
```

### File Transfer

```typescript
// Handle file drops via IPC
ipcMain.on('file-dropped', (event, filePath) => {
  hostIntegration.transferFile(filePath, '/sdcard/Download/');
});
```

### Settings Management

```typescript
// Save settings to emulator configuration
ipcMain.handle('save-settings', async (event, settings) => {
  await settingsManager.applySettings(settings);
});
```

## IPC Communication

### Main → Renderer

- `android-frame`: Send frame data for rendering
- `performance-metrics-updated`: Update performance display
- `file-transfer-started`: Notify file transfer start
- `file-transfer-completed`: Notify file transfer completion
- `file-transfer-failed`: Notify file transfer failure

### Renderer → Main

- `minimize-window`: Minimize the window
- `maximize-window`: Maximize/restore the window
- `close-window`: Close the window
- `file-dropped`: Handle dropped file
- `get-settings`: Request current settings
- `save-settings`: Save new settings
- `get-performance-metrics`: Request performance metrics

## File Structure

```
src/ui/
├── EmulatorWindow.ts       # Main window manager
├── renderer.ts             # Renderer process
├── index.html              # UI markup
├── styles.css              # UI styles
├── index.ts                # Module exports
├── README.md               # This file
└── __tests__/
    ├── EmulatorWindow.test.ts      # Unit tests
    ├── EmulatorWindow.demo.ts      # Demo/examples
    └── ui-integration.test.ts      # Integration tests
```

## Requirements Validation

This implementation satisfies the following requirements:

### Requirement 1.2
- ✓ Emulator launches and displays Android Home Screen within 60 seconds
- ✓ Window management with proper initialization

### Requirement 9.1
- ✓ Drag-and-drop file transfer from Windows to Android
- ✓ Visual feedback during file transfer
- ✓ Progress indication in status bar

## Testing

Run the tests:

```bash
npm test -- src/ui/__tests__/
```

Run the demo:

```bash
npm test -- src/ui/__tests__/EmulatorWindow.demo.ts
```

## Future Enhancements

- Multi-monitor support
- Custom keyboard shortcuts
- Screen recording functionality
- Screenshot capture
- Touch gesture simulation
- Virtual sensor controls
- Network traffic monitoring
- Log viewer integration
