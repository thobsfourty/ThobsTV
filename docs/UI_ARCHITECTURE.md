# UI Architecture Documentation

## Overview

The Android Emulator UI is built using Electron, providing a native desktop application experience on Windows. The architecture follows Electron's multi-process model with a main process and renderer process.

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                         Electron App                            │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌───────────────────────────────────────────────────────────┐ │
│  │                    Main Process                           │ │
│  │                  (electron-main.ts)                       │ │
│  │                                                           │ │
│  │  ┌─────────────────────────────────────────────────────┐ │ │
│  │  │           EmulatorWindow Manager                    │ │ │
│  │  │                                                     │ │ │
│  │  │  • Window lifecycle                                 │ │ │
│  │  │  • State persistence (electron-store)              │ │ │
│  │  │  • IPC handlers                                    │ │ │
│  │  │  • Performance metrics                             │ │ │
│  │  │  • Frame rendering coordination                    │ │ │
│  │  └─────────────────────────────────────────────────────┘ │ │
│  │                                                           │ │
│  │  ┌─────────────────────────────────────────────────────┐ │ │
│  │  │           AndroidEmulator                           │ │ │
│  │  │                                                     │ │ │
│  │  │  • VirtualizationManager                           │ │ │
│  │  │  • GraphicsRenderer                                │ │ │
│  │  │  • HostIntegration                                 │ │ │
│  │  │  • PackageManager                                  │ │ │
│  │  │  • SettingsManager                                 │ │ │
│  │  │  • PreferenceEngine                                │ │ │
│  │  └─────────────────────────────────────────────────────┘ │ │
│  └───────────────────────────────────────────────────────────┘ │
│                              │                                  │
│                              │ IPC                              │
│                              ▼                                  │
│  ┌───────────────────────────────────────────────────────────┐ │
│  │                  Renderer Process                         │ │
│  │                   (renderer.ts)                           │ │
│  │                                                           │ │
│  │  ┌─────────────────────────────────────────────────────┐ │ │
│  │  │                  EmulatorUI                         │ │ │
│  │  │                                                     │ │ │
│  │  │  • Window controls                                  │ │ │
│  │  │  • Settings panel                                   │ │ │
│  │  │  • Drag-and-drop handler                           │ │ │
│  │  │  • Canvas rendering                                │ │ │
│  │  │  • Performance display                             │ │ │
│  │  └─────────────────────────────────────────────────────┘ │ │
│  │                                                           │ │
│  │  ┌─────────────────────────────────────────────────────┐ │ │
│  │  │                  DOM/UI                             │ │ │
│  │  │                                                     │ │ │
│  │  │  • Title bar                                        │ │ │
│  │  │  • Android screen canvas                           │ │ │
│  │  │  • Settings panel                                   │ │ │
│  │  │  • Status bar                                       │ │ │
│  │  │  • Drop overlay                                     │ │ │
│  │  └─────────────────────────────────────────────────────┘ │ │
│  └───────────────────────────────────────────────────────────┘ │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

## Data Flow

### Frame Rendering Flow

```
GraphicsRenderer → EmulatorWindow → IPC → Renderer → Canvas
     (RGBA)           (send)              (receive)   (draw)
```

### Performance Metrics Flow

```
System Metrics → EmulatorWindow → IPC → Renderer → Status Bar
   (collect)        (update)           (receive)    (display)
```

### File Transfer Flow

```
User Drag → Drop Event → IPC → EmulatorWindow → HostIntegration
  (file)     (capture)        (send)   (handle)    (transfer)
```

### Settings Flow

```
User Input → Renderer → IPC → EmulatorWindow → SettingsManager
  (change)    (collect)      (send)   (handle)     (apply)
```

## IPC Communication

### Main → Renderer Messages

| Event | Data | Purpose |
|-------|------|---------|
| `android-frame` | `{ data: ArrayBuffer, width: number, height: number }` | Send frame for rendering |
| `performance-metrics-updated` | `PerformanceMetrics` | Update metrics display |
| `file-transfer-started` | `string` (file path) | Notify transfer start |
| `file-transfer-completed` | `string` (file path) | Notify transfer completion |
| `file-transfer-failed` | `string` (error) | Notify transfer failure |

### Renderer → Main Messages

| Event | Data | Purpose |
|-------|------|---------|
| `minimize-window` | none | Minimize window |
| `maximize-window` | none | Maximize/restore window |
| `close-window` | none | Close window |
| `file-dropped` | `string` (file path) | Handle dropped file |
| `get-settings` | none | Request settings |
| `save-settings` | `Settings` | Save settings |
| `get-performance-metrics` | none | Request metrics |

## Component Responsibilities

### EmulatorWindow (Main Process)

**Responsibilities:**
- Create and manage BrowserWindow
- Persist window state (size, position, maximized)
- Setup IPC communication
- Coordinate frame rendering
- Update performance metrics
- Handle file drops
- Manage settings

**Key Methods:**
- `createWindow()`: Create main window
- `saveWindowState()`: Persist window state
- `setupIpcHandlers()`: Setup IPC communication
- `updatePerformanceMetrics()`: Update metrics
- `renderFrame()`: Send frame to renderer
- `close()`: Close window

### EmulatorUI (Renderer Process)

**Responsibilities:**
- Handle UI interactions
- Render Android frames to canvas
- Display performance metrics
- Manage settings panel
- Handle drag-and-drop
- Update status messages

**Key Methods:**
- `setupWindowControls()`: Setup window buttons
- `setupSettingsPanel()`: Setup settings UI
- `setupDragAndDrop()`: Setup file transfer
- `setupPerformanceMetrics()`: Setup metrics display
- `renderAndroidFrame()`: Draw frame to canvas
- `updatePerformanceDisplay()`: Update metrics

### Electron Main (Application Entry)

**Responsibilities:**
- Initialize Electron app
- Create EmulatorWindow
- Initialize AndroidEmulator
- Monitor performance
- Handle app lifecycle
- Graceful shutdown

**Key Functions:**
- `createWindow()`: Create main window
- `initializeEmulator()`: Start emulator
- `startPerformanceMonitoring()`: Monitor metrics
- App lifecycle handlers

## State Management

### Window State (Persistent)

Stored using `electron-store`:

```typescript
{
  windowState: {
    width: number,
    height: number,
    x?: number,
    y?: number,
    isMaximized: boolean
  }
}
```

### Performance Metrics (Runtime)

Updated every second:

```typescript
{
  fps: number,
  cpuUsage: number,
  memoryUsage: number,
  gpuUsage: number
}
```

### Settings (Persistent)

Managed by SettingsManager:

```typescript
{
  display: {
    resolution: string,
    dpi: number
  },
  hardware: {
    cpuCores: number,
    memoryMB: number,
    storageMB: number,
    gpuEnabled: boolean
  },
  network: {
    mode: 'nat' | 'bridged' | 'host-only'
  }
}
```

## UI Layout Structure

```
┌─────────────────────────────────────────────────┐
│ Title Bar (32px)                                │
│ ┌─────────────────────────────────────────────┐ │
│ │ Android Emulator        [⚙️] [−] [□] [×]    │ │
│ └─────────────────────────────────────────────┘ │
├─────────────────────────────────────────────────┤
│ Main Content (flex: 1)                          │
│ ┌─────────────────────────────────────────────┐ │
│ │                                             │ │
│ │         Android Screen Canvas               │ │
│ │                                             │ │
│ │         (Drop Zone for Files)               │ │
│ │                                             │ │
│ └─────────────────────────────────────────────┘ │
│                                                 │
│ Settings Panel (slide-in from right, 400px)    │
│ ┌─────────────────────────────────────────────┐ │
│ │ Settings                              [×]   │ │
│ │ ─────────────────────────────────────────── │ │
│ │ Display                                     │ │
│ │   Resolution: [1080x1920 ▼]                │ │
│ │   DPI: [320]                                │ │
│ │                                             │ │
│ │ Hardware                                    │ │
│ │   CPU Cores: [4]                            │ │
│ │   Memory: [4096]                            │ │
│ │   Storage: [8192]                           │ │
│ │   [✓] Enable GPU                            │ │
│ │                                             │ │
│ │ Network                                     │ │
│ │   Mode: [NAT ▼]                             │ │
│ │                                             │ │
│ │ [Save Settings] [Reset to Defaults]        │ │
│ └─────────────────────────────────────────────┘ │
├─────────────────────────────────────────────────┤
│ Status Bar (24px)                               │
│ ┌─────────────────────────────────────────────┐ │
│ │ FPS: 60 | CPU: 45% | Memory: 2048 MB |      │ │
│ │ GPU: 30% | Ready                            │ │
│ └─────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────┘
```

## Styling

### Theme

- **Background**: Dark theme (#1e1e1e)
- **Foreground**: Light text (#e0e0e0)
- **Accent**: Blue (#007acc)
- **Borders**: Subtle gray (#3e3e3e)

### Typography

- **Font Family**: System fonts (Segoe UI, Roboto, etc.)
- **Title Bar**: 13px, weight 500
- **Settings**: 13-14px
- **Status Bar**: 12px, monospace for values

### Animations

- Settings panel slide: 0.3s ease
- Button hover: 0.2s transition
- Smooth scrolling

## Performance Considerations

1. **Frame Rendering**: Direct canvas manipulation for efficiency
2. **Metrics Updates**: Throttled to 1 second intervals
3. **IPC Communication**: Minimal data transfer
4. **State Persistence**: Debounced saves on window events
5. **Memory Management**: Proper cleanup on window close

## Security

1. **Context Isolation**: Disabled for simplicity (can be enabled)
2. **Node Integration**: Enabled for full API access
3. **File Access**: Limited to drag-and-drop events
4. **IPC Validation**: Input validation on all IPC handlers

## Testing Strategy

1. **Unit Tests**: Component-level testing with mocks
2. **Integration Tests**: UI interaction testing
3. **Demo Scripts**: Visual verification and examples
4. **Manual Testing**: Full workflow validation

## Build Process

```
Source Files → TypeScript Compilation → Webpack Bundling → Asset Copy → Distribution
   (.ts)              (.js)                 (dist/)          (html/css)     (ready)
```

### Build Outputs

```
dist/
├── electron-main.js        # Main process
├── main.js                 # Node library
└── ui/
    ├── renderer.js         # Renderer process
    ├── index.html          # UI markup
    └── styles.css          # UI styles
```

## Future Architecture Improvements

1. **Context Isolation**: Enable for better security
2. **Preload Scripts**: Separate preload for controlled API exposure
3. **Multi-Window**: Support multiple emulator instances
4. **Plugin System**: Extensible UI components
5. **Theme System**: Customizable themes
6. **State Management**: Redux or similar for complex state
7. **WebGL Rendering**: Hardware-accelerated canvas rendering
8. **Worker Threads**: Offload heavy processing

## Conclusion

The UI architecture provides a solid foundation for the Android Emulator with:
- Clean separation of concerns
- Efficient IPC communication
- Persistent state management
- Responsive and professional UI
- Integration with all emulator components
