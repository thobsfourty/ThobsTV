# Installer Module

This module provides comprehensive installation and deployment functionality for the Android Emulator, including system requirements checking, Android image downloading, first-run setup wizard, and uninstallation services.

## Components

### SystemRequirementsInstaller

Validates system requirements during installation process.

**Features:**
- Checks CPU cores, memory, storage, and platform
- Validates virtualization support
- Generates detailed installation reports
- Provides clear error messages for missing requirements

**Usage:**
```typescript
import { SystemRequirementsInstaller } from './installer';

const installer = new SystemRequirementsInstaller();
const result = await installer.checkInstallationRequirements();

if (result.passed) {
  console.log('System meets all requirements');
} else {
  console.error('Requirements not met:', result.errors);
}
```

### AndroidImageDownloader

Handles downloading and installing Android system images.

**Features:**
- Lists available Android system images
- Recommends optimal image based on system
- Downloads images with progress tracking
- Verifies image integrity
- Supports download cancellation

**Usage:**
```typescript
import { AndroidImageDownloader } from './installer';

const downloader = new AndroidImageDownloader();
const image = downloader.getRecommendedImage();

await downloader.downloadImage(image, (progress) => {
  console.log(`Progress: ${progress.percentage.toFixed(1)}%`);
});
```

### FirstRunSetupWizard

Guides users through initial emulator configuration.

**Features:**
- Multi-step setup process
- System requirements validation
- Android image selection and download
- Device profile configuration
- Hardware resource allocation
- Progress tracking

**Usage:**
```typescript
import { FirstRunSetupWizard } from './installer';

const wizard = new FirstRunSetupWizard();

if (wizard.isFirstRun()) {
  // Step 1: Check requirements
  await wizard.checkSystemRequirements();
  
  // Step 2: Download Android image
  const image = wizard.getRecommendedAndroidImage();
  await wizard.selectAndDownloadAndroidImage(image);
  
  // Step 3: Configure device
  const deviceProfile = await wizard.configureDeviceProfile();
  
  // Step 4: Configure hardware
  const hardwareConfig = await wizard.configureHardware();
  
  // Step 5: Finalize
  const config = await wizard.finalizeSetup({
    androidImage: image,
    deviceProfile,
    hardwareConfig,
    enableGPU: true,
    installLocation: process.cwd()
  });
}
```

### UninstallerService

Handles complete cleanup of emulator installation.

**Features:**
- Removes core installation files
- Optional removal of user data, cache, and configuration
- Preview uninstallation before executing
- Calculates space to be freed
- Generates uninstallation reports

**Usage:**
```typescript
import { UninstallerService } from './installer';

const uninstaller = new UninstallerService();

// Preview what will be removed
const preview = await uninstaller.previewUninstall(options);
console.log('Will remove:', preview.paths);
console.log('Space to free:', preview.estimatedSpaceFreed);

// Perform uninstallation
const result = await uninstaller.uninstall(options);
console.log(uninstaller.generateUninstallReport(result));
```

## CLI Tool

The installer includes a command-line interface for installation operations:

```bash
# Check system requirements
node dist/installer/installer-cli.js check-requirements

# Download Android system image
node dist/installer/installer-cli.js download-image

# Run first-run setup wizard
node dist/installer/installer-cli.js first-run

# Uninstall emulator
node dist/installer/installer-cli.js uninstall

# Show help
node dist/installer/installer-cli.js help
```

## Windows Installer Package

The project uses Electron Builder to create a Windows installer (NSIS).

### Building the Installer

```bash
# Install dependencies
npm install

# Build the application
npm run build

# Create installer package
npm run dist:win
```

This will create:
- `release/Android Emulator-Setup-1.0.0.exe` - Windows installer

### Installer Features

- System requirements check during installation
- Custom installation directory selection
- Desktop and Start Menu shortcuts
- First-run setup wizard on first launch
- Uninstaller with cleanup options

### Configuration

Edit `electron-builder.config.js` to customize:
- Application metadata
- Installer appearance
- File inclusions/exclusions
- Compression settings

## System Requirements

### Minimum Requirements
- **OS**: Windows 10/11 (64-bit)
- **CPU**: 2+ cores
- **RAM**: 4GB
- **Storage**: 8GB free space
- **Platform**: win32

### Recommended Requirements
- **CPU**: 4+ cores
- **RAM**: 8GB
- **Storage**: 16GB free space
- **Virtualization**: Intel VT-x or AMD-V enabled
- **GPU**: Hardware acceleration support

## Installation Process

1. **Pre-Installation Check**
   - Validates system requirements
   - Checks available resources
   - Warns about missing features

2. **Installation**
   - Copies application files
   - Creates shortcuts
   - Sets up configuration directories

3. **First Run Setup**
   - Downloads Android system image
   - Configures device profile
   - Allocates hardware resources
   - Creates emulator configuration

4. **Post-Installation**
   - Emulator ready to use
   - Configuration saved for future runs

## Uninstallation Process

1. **Preview**
   - Shows what will be removed
   - Calculates space to be freed

2. **Removal**
   - Removes core application files
   - Optionally removes user data
   - Optionally removes Android images
   - Optionally removes configuration

3. **Cleanup**
   - Removes shortcuts
   - Removes registry entries
   - Frees allocated space

## Testing

Run installer tests:

```bash
npm test -- src/installer/__tests__
```

Tests cover:
- System requirements validation
- Android image downloading
- First-run setup wizard
- Uninstallation service

## Error Handling

All installer components include comprehensive error handling:

- **System Requirements**: Clear messages for missing requirements
- **Download**: Retry logic and cancellation support
- **Setup**: Validation at each step
- **Uninstall**: Graceful handling of missing files

## Future Enhancements

- Auto-update support
- Multiple emulator instances
- Cloud backup of configurations
- Silent installation mode
- Custom device profile templates
