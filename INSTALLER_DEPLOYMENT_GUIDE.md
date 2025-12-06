# Android Emulator - Installer and Deployment Guide

This guide covers the complete installation and deployment process for the Android Emulator on Windows.

## Table of Contents

1. [Overview](#overview)
2. [Building the Installer](#building-the-installer)
3. [Installation Process](#installation-process)
4. [First-Run Setup](#first-run-setup)
5. [Uninstallation](#uninstallation)
6. [CLI Tools](#cli-tools)
7. [Troubleshooting](#troubleshooting)

## Overview

The Android Emulator uses a multi-stage installation and deployment process:

1. **Pre-Installation**: System requirements validation
2. **Installation**: Application files and dependencies
3. **First-Run Setup**: Android system image download and configuration
4. **Runtime**: Normal emulator operation
5. **Uninstallation**: Complete cleanup with user options

## Building the Installer

### Prerequisites

Before building the installer, ensure you have:

- Node.js 18+ installed
- All dependencies installed (`npm install`)
- Application built (`npm run build`)

### Build Commands

```bash
# Install electron-builder if not already installed
npm install --save-dev electron-builder

# Build the application
npm run build

# Create installer package (Windows)
npm run dist:win

# Create installer for all platforms
npm run dist

# Create unpacked directory (for testing)
npm run pack
```

### Output

The installer will be created in the `release/` directory:

```
release/
├── Android Emulator-Setup-1.0.0.exe    # Windows installer
└── win-unpacked/                        # Unpacked application (for testing)
```

## Installation Process

### Step 1: Run the Installer

Double-click `Android Emulator-Setup-1.0.0.exe` to start the installation.

### Step 2: System Requirements Check

The installer automatically checks:

- **Platform**: Windows 10/11 (64-bit)
- **CPU**: Minimum 2 cores
- **Memory**: Minimum 4GB RAM
- **Storage**: Minimum 8GB free space
- **Virtualization**: Intel VT-x or AMD-V (recommended)

If requirements are not met, the installer will:
- Show specific error messages
- Prevent installation (for critical requirements)
- Show warnings (for recommended features)

### Step 3: Choose Installation Directory

Select where to install the emulator:
- Default: `C:\Program Files\Android Emulator`
- Custom: Choose any directory with sufficient space

### Step 4: Select Components

Choose installation options:
- ✓ Download Android 13 system image (Recommended)
- ✓ Enable GPU hardware acceleration
- ✓ Create desktop shortcut

### Step 5: Installation

The installer will:
- Copy application files
- Create shortcuts
- Set up configuration directories
- Register uninstaller

### Step 6: Completion

After installation:
- Click "Finish" to exit
- Launch the emulator from desktop shortcut or Start Menu
- First-run setup wizard will start automatically

## First-Run Setup

When you launch the emulator for the first time, the setup wizard guides you through configuration.

### Setup Steps

#### 1. System Requirements Verification

The wizard re-checks system requirements and displays:
- CPU cores available
- Memory available
- Storage available
- Virtualization status
- GPU capabilities

#### 2. Android System Image

Select and download an Android system image:

**Available Images:**
- Android 13 (API 33) - Recommended
- Android 12 (API 32)
- Android 11 (API 30)

**Download Process:**
- Image size: ~1GB
- Progress tracking with speed indicator
- Automatic verification after download
- Installation to emulator directory

#### 3. Device Profile Configuration

Choose or customize a device profile:

**Preset Profiles:**
- Pixel 6 (1080x2400, 420 DPI)
- Pixel Tablet (2560x1600, 320 DPI)
- Android TV (1920x1080, 320 DPI)

**Custom Profile:**
- Screen width and height
- DPI (dots per inch)
- TV mode (yes/no)
- Physical keyboard (yes/no)

#### 4. Hardware Resource Allocation

Configure resources for the emulator:

**CPU Cores:**
- Minimum: 2 cores
- Recommended: Half of available cores
- Maximum: Total available cores

**Memory:**
- Minimum: 2GB (2048MB)
- Recommended: 4GB (4096MB)
- Maximum: 50% of system RAM

**Storage:**
- Minimum: 4GB (4096MB)
- Recommended: 8GB (8192MB)
- Maximum: Available disk space

**GPU:**
- Auto: Detect and use if available
- Host: Force use of host GPU
- Software: CPU-based rendering

#### 5. Finalization

The wizard will:
- Create emulator configuration
- Save settings
- Prepare emulator for first launch
- Display setup summary

### Setup Summary

After completion, you'll see:
```
=== Setup Summary ===
Emulator ID: emulator-1234567890-abc123
Android Version: 13.0
Device: Pixel 6
CPU Cores: 4
Memory: 4096MB
Storage: 8192MB

You can now start the Android Emulator!
```

## Uninstallation

### Using Windows Uninstaller

1. Open "Add or Remove Programs" in Windows Settings
2. Find "Android Emulator"
3. Click "Uninstall"
4. Follow the uninstallation wizard

### Uninstallation Options

The uninstaller will ask what to remove:

- ✓ **Core Application Files** (always removed)
  - Program files
  - Dependencies
  - Executables

- ☐ **User Data and Configuration**
  - Emulator configurations
  - User preferences
  - Saved states

- ☐ **Android System Images**
  - Downloaded Android images (~1GB each)
  - System files

- ☐ **Cache and Temporary Files**
  - Build cache
  - Temporary downloads
  - Log files

### Uninstallation Report

After completion, you'll see:
```
=== Android Emulator Uninstallation Report ===

Status: ✓ Uninstallation completed successfully

Items Removed: 5
  - C:\Program Files\Android Emulator\dist
  - C:\Program Files\Android Emulator\android-components
  - C:\Program Files\Android Emulator\node_modules
  - C:\Users\YourName\AppData\Local\AndroidEmulator\config
  - C:\Users\YourName\AppData\Local\AndroidEmulator\android-images

Space Freed: 2.45 GB
```

## CLI Tools

The installer includes command-line tools for advanced operations.

### Check System Requirements

```bash
cd "C:\Program Files\Android Emulator"
node dist/installer/installer-cli.js check-requirements
```

Output:
```
=== Android Emulator Installation Requirements Check ===

System Information:
  Platform: win32
  CPU Cores: 8
  Memory: 16.0GB
  Storage: 245.3GB
  Virtualization: Enabled

Status: ✓ All requirements met. Installation can proceed.
```

### Download Android Image

```bash
node dist/installer/installer-cli.js download-image
```

Output:
```
Android System Image Download

Downloading: Android 13.0 (API 33)
Size: 1.02 GB

Progress: 45.3% (462.34 MB / 1.02 GB) - 5.23 MB/s
```

### Run First-Run Setup

```bash
node dist/installer/installer-cli.js first-run
```

This runs the complete first-run setup wizard in CLI mode.

### Uninstall

```bash
node dist/installer/installer-cli.js uninstall
```

This performs uninstallation with default options.

### Help

```bash
node dist/installer/installer-cli.js help
```

Shows all available commands and usage.

## Troubleshooting

### Installation Issues

#### "System requirements not met"

**Problem**: Installer reports insufficient resources.

**Solution**:
1. Check the specific error message
2. Free up disk space if needed
3. Close other applications to free memory
4. Upgrade hardware if below minimum requirements

#### "Virtualization not enabled"

**Problem**: Warning about virtualization support.

**Solution**:
1. Restart computer and enter BIOS/UEFI
2. Enable Intel VT-x or AMD-V
3. Save and restart
4. Run installer again

Note: Emulator will work without virtualization but with reduced performance.

#### "GPU acceleration unavailable"

**Problem**: Warning about GPU support.

**Solution**:
1. Update graphics drivers
2. Check GPU compatibility
3. Emulator will fall back to software rendering

### First-Run Setup Issues

#### "Download failed"

**Problem**: Android image download fails.

**Solution**:
1. Check internet connection
2. Disable VPN or proxy temporarily
3. Try again later
4. Use CLI tool to retry: `installer-cli.js download-image`

#### "Insufficient storage"

**Problem**: Not enough space for Android image.

**Solution**:
1. Free up disk space (need ~8GB)
2. Choose different installation directory
3. Remove old Android images if present

#### "Setup wizard stuck"

**Problem**: Setup wizard not progressing.

**Solution**:
1. Close emulator
2. Delete `config/first-run.json`
3. Restart emulator to run setup again

### Runtime Issues

#### "Emulator won't start"

**Problem**: Emulator fails to launch.

**Solution**:
1. Check system requirements again
2. Verify Android image is installed
3. Check logs in `logs/` directory
4. Re-run first-run setup

#### "Poor performance"

**Problem**: Emulator is slow.

**Solution**:
1. Enable virtualization in BIOS
2. Enable GPU acceleration
3. Allocate more CPU cores and memory
4. Close other applications

### Uninstallation Issues

#### "Files still present after uninstall"

**Problem**: Some files remain after uninstallation.

**Solution**:
1. Manually delete installation directory
2. Delete user data: `%LOCALAPPDATA%\AndroidEmulator`
3. Remove shortcuts if present

#### "Cannot uninstall"

**Problem**: Uninstaller fails or is missing.

**Solution**:
1. Use CLI uninstaller: `installer-cli.js uninstall`
2. Manually remove from "Add or Remove Programs"
3. Delete files manually as last resort

## Advanced Configuration

### Silent Installation

For automated deployment:

```bash
Android-Emulator-Setup-1.0.0.exe /S /D=C:\CustomPath
```

### Custom Configuration

Edit `config/emulator.config.json` before first run:

```json
{
  "androidVersion": "13.0",
  "apiLevel": 33,
  "deviceProfile": {
    "name": "Custom Device",
    "screenWidth": 1080,
    "screenHeight": 2400,
    "dpi": 420,
    "isTV": false,
    "hasPhysicalKeyboard": false
  },
  "hardware": {
    "cpuCores": 4,
    "memoryMB": 4096,
    "storageMB": 8192,
    "gpuEnabled": true,
    "gpuMode": "auto"
  }
}
```

### Multiple Instances

To run multiple emulator instances:

1. Install to different directories
2. Use different configuration files
3. Allocate resources appropriately

## Support

For additional help:

- Check `SETUP.md` for development setup
- Review `PROJECT_STRUCTURE.md` for architecture
- See `src/installer/README.md` for technical details
- Check logs in `logs/` directory

## Version History

### Version 1.0.0
- Initial release
- Windows installer with NSIS
- System requirements validation
- Android image downloader
- First-run setup wizard
- Uninstaller with cleanup options
- CLI tools for advanced operations
