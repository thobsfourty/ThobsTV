# Android Emulator Project Structure

## Directory Layout

```
android-emulator/
├── src/                              # TypeScript source code
│   ├── models/                       # Data models and interfaces
│   │   ├── EmulatorConfig.ts        # Emulator configuration models
│   │   ├── PackageInfo.ts           # Package management models
│   │   ├── HomeScreenLayout.ts      # Home screen layout models
│   │   ├── UsageStats.ts            # Usage tracking models
│   │   └── index.ts                 # Model exports
│   ├── virtualization-manager/      # VM lifecycle and resource management
│   │   └── VirtualizationManager.ts
│   ├── graphics/                     # Graphics rendering and acceleration
│   │   └── GraphicsRenderer.ts
│   ├── host-integration/            # Windows-Android bridging
│   │   └── HostIntegration.ts
│   ├── android-system/              # Android system services
│   │   ├── PackageManager.ts
│   │   └── SettingsManager.ts
│   ├── preference-engine/           # Usage analysis and suggestions
│   │   └── PreferenceEngine.ts
│   ├── play-store/                  # Google Play Store integration
│   │   └── PlayStoreClient.ts
│   ├── utils/                       # Utility functions
│   │   ├── ConfigLoader.ts
│   │   ├── SystemRequirementsChecker.ts
│   │   └── index.ts
│   ├── __tests__/                   # Test files
│   │   ├── setup.test.ts
│   │   └── property-based-setup.test.ts
│   └── main.ts                      # Application entry point
├── android-components/              # Android/Kotlin components
│   ├── src/
│   │   ├── main/
│   │   │   ├── java/com/emulator/android/
│   │   │   └── AndroidManifest.xml
│   │   └── test/
│   │       └── java/com/emulator/android/
│   ├── build.gradle                 # Android build configuration
│   └── proguard-rules.pro          # ProGuard rules
├── config/                          # Configuration files
│   ├── emulator.config.json        # Default emulator configuration
│   └── device-profiles.json        # Device profile definitions
├── dist/                            # Compiled output (generated)
├── coverage/                        # Test coverage reports (generated)
├── package.json                     # Node.js dependencies
├── tsconfig.json                    # TypeScript configuration
├── jest.config.js                   # Jest test configuration
├── webpack.config.js                # Webpack build configuration
├── settings.gradle                  # Gradle settings
└── build.gradle                     # Root Gradle build file

## Component Overview

### Host Integration Layer (TypeScript)
- **HostIntegration**: Bridges Windows and Android environments
- Handles file transfers, clipboard sync, input mapping, network configuration

### Virtualization Manager (TypeScript)
- **VirtualizationManager**: Manages VM lifecycle and resources
- CPU virtualization, memory allocation, state snapshots

### Graphics Pipeline (TypeScript)
- **GraphicsRenderer**: Hardware-accelerated rendering
- OpenGL ES to DirectX translation, frame buffer management

### Android System Services (TypeScript)
- **PackageManager**: APK installation and management
- **SettingsManager**: System settings persistence

### Preference Engine (TypeScript)
- **PreferenceEngine**: Usage tracking and ML-based suggestions
- Analyzes user behavior, generates app recommendations

### Play Store Integration (TypeScript)
- **PlayStoreClient**: Google Play Services integration
- App search, download, updates

### Android Components (Java/Kotlin)
- Native Android system components
- Hardware abstraction layer implementations

## Build System

### TypeScript/Node.js
- **Build**: `npm run build`
- **Watch**: `npm run build:watch`
- **Test**: `npm test`
- **Coverage**: `npm run test:coverage`

### Android/Gradle
- **Build**: `gradle build`
- **Test**: `gradle test`

## Testing Strategy

### Unit Tests (Jest)
- Located in `src/__tests__/` or co-located with source files
- Run with `npm test`

### Property-Based Tests (fast-check)
- Minimum 100 iterations per property
- Tagged with design document property references
- Format: `// Feature: android-emulator, Property {number}: {property_text}`

## Configuration

### Emulator Configuration
- Default config: `config/emulator.config.json`
- Device profiles: `config/device-profiles.json`

### System Requirements
- Minimum 2 CPU cores
- Minimum 2GB RAM
- Minimum 4GB storage
- Windows platform (win32)
- Optional GPU acceleration
