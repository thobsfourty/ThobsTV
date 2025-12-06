#!/usr/bin/env node
/**
 * Installer CLI Tool
 * Command-line interface for installation and setup operations
 */

import { SystemRequirementsInstaller } from './SystemRequirementsInstaller';
import { AndroidImageDownloader, DownloadProgress } from './AndroidImageDownloader';
import { FirstRunSetupWizard } from './FirstRunSetupWizard';
import { UninstallerService } from './UninstallerService';

// Parse command line arguments
const args = process.argv.slice(2);
const command = args[0];

async function main() {
  switch (command) {
    case 'check-requirements':
      await checkRequirements();
      break;
    
    case 'download-image':
      await downloadImage();
      break;
    
    case 'first-run':
      await firstRunSetup();
      break;
    
    case 'uninstall':
      await uninstall();
      break;
    
    case 'help':
    default:
      showHelp();
      break;
  }
}

async function checkRequirements() {
  console.log('Checking system requirements...\n');
  
  const checker = new SystemRequirementsInstaller();
  const result = await checker.checkInstallationRequirements();
  const report = checker.generateInstallationReport(result);
  
  console.log(report);
  
  process.exit(result.passed ? 0 : 1);
}

async function downloadImage() {
  console.log('Android System Image Download\n');
  
  const downloader = new AndroidImageDownloader();
  const image = downloader.getRecommendedImage();
  
  console.log(`Downloading: Android ${image.version} (API ${image.apiLevel})`);
  console.log(`Size: ${downloader.formatBytes(image.size)}\n`);
  
  const progressBar = (progress: DownloadProgress) => {
    const percent = progress.percentage.toFixed(1);
    const downloaded = downloader.formatBytes(progress.bytesDownloaded);
    const total = downloader.formatBytes(progress.totalBytes);
    const speed = downloader.formatBytes(progress.speed);
    
    process.stdout.write(`\rProgress: ${percent}% (${downloaded} / ${total}) - ${speed}/s`);
  };
  
  try {
    await downloader.downloadImage(image, progressBar);
    console.log('\n\nDownload completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error(`\n\nDownload failed: ${error}`);
    process.exit(1);
  }
}

async function firstRunSetup() {
  console.log('=== Android Emulator First Run Setup ===\n');
  
  const wizard = new FirstRunSetupWizard();
  
  if (!wizard.isFirstRun()) {
    console.log('First run setup has already been completed.');
    process.exit(0);
  }
  
  try {
    // Step 1: Check requirements
    console.log('Step 1: Checking system requirements...');
    const reqResult = await wizard.checkSystemRequirements();
    if (!reqResult.passed) {
      console.error('System requirements not met. Setup cannot continue.');
      process.exit(1);
    }
    console.log('✓ System requirements met\n');
    
    // Step 2: Download Android image
    console.log('Step 2: Downloading Android system image...');
    const image = wizard.getRecommendedAndroidImage();
    console.log(`  Android ${image.version} (API ${image.apiLevel})`);
    
    const downloader = new AndroidImageDownloader();
    await downloader.downloadImage(image, (progress) => {
      process.stdout.write(`\r  Progress: ${progress.percentage.toFixed(1)}%`);
    });
    console.log('\n✓ Android image downloaded\n');
    
    // Step 3: Configure device
    console.log('Step 3: Configuring device profile...');
    const deviceProfile = await wizard.configureDeviceProfile();
    console.log(`✓ Device configured: ${deviceProfile.name}\n`);
    
    // Step 4: Configure hardware
    console.log('Step 4: Configuring hardware resources...');
    const hardwareConfig = await wizard.configureHardware();
    console.log(`✓ Hardware configured: ${hardwareConfig.cpuCores} cores, ${hardwareConfig.memoryMB}MB RAM\n`);
    
    // Step 5: Finalize
    console.log('Step 5: Finalizing setup...');
    const config = await wizard.finalizeSetup({
      androidImage: image,
      deviceProfile,
      hardwareConfig,
      enableGPU: true,
      installLocation: process.cwd()
    });
    console.log('✓ Setup complete!\n');
    
    console.log('=== Setup Summary ===');
    console.log(`Emulator ID: ${config.id}`);
    console.log(`Android Version: ${config.androidVersion}`);
    console.log(`Device: ${config.deviceProfile.name}`);
    console.log(`CPU Cores: ${config.hardware.cpuCores}`);
    console.log(`Memory: ${config.hardware.memoryMB}MB`);
    console.log(`Storage: ${config.hardware.storageMB}MB`);
    console.log('\nYou can now start the Android Emulator!');
    
    process.exit(0);
  } catch (error) {
    console.error(`\nSetup failed: ${error}`);
    process.exit(1);
  }
}

async function uninstall() {
  console.log('=== Android Emulator Uninstaller ===\n');
  
  const uninstaller = new UninstallerService();
  const options = uninstaller.getDefaultUninstallOptions();
  
  // Preview what will be removed
  console.log('Previewing uninstallation...\n');
  const preview = await uninstaller.previewUninstall(options);
  
  console.log('The following items will be removed:');
  preview.paths.forEach(p => console.log(`  - ${p}`));
  console.log(`\nEstimated space to be freed: ${formatBytes(preview.estimatedSpaceFreed)}\n`);
  
  // In a real CLI, we would prompt for confirmation
  console.log('Proceeding with uninstallation...\n');
  
  const result = await uninstaller.uninstall(options);
  const report = uninstaller.generateUninstallReport(result);
  
  console.log(report);
  
  process.exit(result.success ? 0 : 1);
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

function showHelp() {
  console.log(`
Android Emulator Installer CLI

Usage: installer-cli <command>

Commands:
  check-requirements    Check if system meets minimum requirements
  download-image        Download Android system image
  first-run            Run first-time setup wizard
  uninstall            Uninstall the emulator
  help                 Show this help message

Examples:
  installer-cli check-requirements
  installer-cli download-image
  installer-cli first-run
  installer-cli uninstall
`);
}

// Run main function
main().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});
