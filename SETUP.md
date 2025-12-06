# Android Emulator - Development Environment Setup

## Prerequisites

### Required Software

1. **Node.js** (v18 or higher)
   - Download from: https://nodejs.org/
   - Includes npm package manager

2. **Java Development Kit (JDK)** (v17 or higher)
   - Download from: https://adoptium.net/
   - Required for Android/Gradle builds

3. **Android SDK**
   - Download Android Studio or standalone SDK tools
   - Set ANDROID_HOME environment variable

4. **Gradle** (v8.0 or higher)
   - Included with Android Studio
   - Or download from: https://gradle.org/

### Optional Software

1. **Intel HAXM** or **Windows Hypervisor Platform**
   - Required for hardware virtualization
   - Intel HAXM: https://github.com/intel/haxm
   - WHPX: Enable in Windows Features

2. **GPU Drivers**
   - Latest drivers for hardware acceleration
   - NVIDIA, AMD, or Intel graphics

## Installation Steps

### 1. Install Node.js Dependencies

```bash
npm install
```

This will install:
- TypeScript compiler
- Jest testing framework
- fast-check property-based testing library
- Webpack bundler
- Type definitions

### 2. Build TypeScript Components

```bash
# One-time build
npm run build

# Watch mode (auto-rebuild on changes)
npm run build:watch
```

### 3. Build Android Components

```bash
# Build Android library
gradle :android-components:build

# Run Android tests
gradle :android-components:test
```

### 4. Run Tests

```bash
# Run all TypeScript tests
npm test

# Run tests in watch mode
npm run test:watch

# Generate coverage report
npm run test:coverage
```

## Project Structure Verification

After setup, verify the following directories exist:

```
✓ src/models/                    # Data models
✓ src/virtualization-manager/   # VM management
✓ src/graphics/                  # Graphics rendering
✓ src/host-integration/          # Windows-Android bridge
✓ src/android-system/            # Android services
✓ src/preference-engine/         # ML suggestions
✓ src/play-store/                # Play Store client
✓ src/utils/                     # Utilities
✓ src/__tests__/                 # Test files
✓ android-components/src/        # Android/Kotlin code
✓ config/                        # Configuration files
```

## Configuration

### Emulator Configuration

Edit `config/emulator.config.json` to customize:
- Android version and API level
- Device profile (screen size, DPI)
- Hardware resources (CPU, memory, storage)
- Network settings
- GPU acceleration mode

### Device Profiles

Edit `config/device-profiles.json` to add custom device profiles:
- Phone profiles (Pixel, Galaxy, etc.)
- Tablet profiles
- Android TV profiles

## Testing Framework

### Unit Tests (Jest)

- Test files: `*.test.ts` or in `__tests__/` directory
- Run: `npm test`
- Configuration: `jest.config.js`

### Property-Based Tests (fast-check)

- Library: fast-check
- Minimum 100 iterations per property
- Tagged with design document references
- Example:
  ```typescript
  // Feature: android-emulator, Property 1: Installation validates system requirements
  test('property test name', () => {
    fc.assert(
      fc.property(fc.integer(), (n) => {
        // Test logic
      }),
      { numRuns: 100 }
    );
  });
  ```

## Build Outputs

### TypeScript Build
- Output directory: `dist/`
- Main entry: `dist/main.js`
- Source maps: `dist/*.map`

### Android Build
- Output directory: `android-components/build/`
- Library: `android-components/build/outputs/aar/`

### Test Coverage
- Output directory: `coverage/`
- HTML report: `coverage/lcov-report/index.html`

## Development Workflow

1. **Start development**
   ```bash
   npm run build:watch  # Terminal 1: Auto-rebuild
   npm run test:watch   # Terminal 2: Auto-test
   ```

2. **Make changes**
   - Edit TypeScript files in `src/`
   - Edit Kotlin files in `android-components/src/`

3. **Verify changes**
   - Check build output for errors
   - Ensure tests pass
   - Review coverage reports

4. **Run emulator**
   ```bash
   node dist/main.js
   ```

## Troubleshooting

### TypeScript Compilation Errors

- Check `tsconfig.json` configuration
- Ensure all dependencies are installed
- Run `npm install` to update packages

### Test Failures

- Check test output for specific errors
- Verify test data and mocks
- Run individual tests: `npm test -- <test-file>`

### Android Build Errors

- Verify ANDROID_HOME is set
- Check Java version: `java -version`
- Sync Gradle: `gradle --refresh-dependencies`

### Missing Dependencies

- Run `npm install` for Node.js packages
- Run `gradle build` for Android dependencies

## System Requirements

### Development Machine

- **OS**: Windows 10/11 (64-bit)
- **CPU**: 4+ cores recommended
- **RAM**: 8GB minimum, 16GB recommended
- **Storage**: 20GB free space
- **GPU**: Optional, for hardware acceleration testing

### Runtime Requirements

- **OS**: Windows 10/11 (64-bit)
- **CPU**: 2+ cores minimum
- **RAM**: 4GB minimum
- **Storage**: 8GB free space
- **Virtualization**: Intel VT-x or AMD-V enabled in BIOS

## Next Steps

After completing setup:

1. Review `PROJECT_STRUCTURE.md` for architecture overview
2. Read `.kiro/specs/android-emulator/design.md` for detailed design
3. Check `.kiro/specs/android-emulator/tasks.md` for implementation tasks
4. Start implementing features according to the task list

## Support

For issues or questions:
- Check the design document for architectural guidance
- Review test files for usage examples
- Consult the requirements document for feature specifications
