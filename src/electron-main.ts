/**
 * Electron Main Process
 * Entry point for the Electron application
 */

import { app, BrowserWindow } from 'electron';
import { EmulatorWindow } from './ui/EmulatorWindow';
import { AndroidEmulator } from './main';

let emulatorWindow: EmulatorWindow | null = null;
let androidEmulator: AndroidEmulator | null = null;

/**
 * Create the main application window
 */
function createWindow(): void {
  emulatorWindow = new EmulatorWindow();
  const window = emulatorWindow.createWindow();

  // Initialize Android emulator
  initializeEmulator();

  window.on('closed', () => {
    emulatorWindow = null;
  });
}

/**
 * Initialize the Android emulator
 */
async function initializeEmulator(): Promise<void> {
  try {
    androidEmulator = new AndroidEmulator();
    await androidEmulator.initialize();
    
    // Start performance monitoring
    startPerformanceMonitoring();
    
    console.log('Android Emulator initialized successfully');
  } catch (error) {
    console.error('Failed to initialize Android Emulator:', error);
    // Show error dialog to user
  }
}

/**
 * Start monitoring performance metrics
 */
function startPerformanceMonitoring(): void {
  setInterval(() => {
    if (emulatorWindow && androidEmulator) {
      // Get performance metrics
      const metrics = {
        fps: calculateFPS(),
        cpuUsage: getCPUUsage(),
        memoryUsage: getMemoryUsage(),
        gpuUsage: getGPUUsage()
      };

      emulatorWindow.updatePerformanceMetrics(metrics);
    }
  }, 1000);
}

/**
 * Calculate current FPS
 */
function calculateFPS(): number {
  // This would be calculated from actual frame rendering
  return 60;
}

/**
 * Get CPU usage percentage
 */
function getCPUUsage(): number {
  // This would query actual CPU usage
  const usage = process.cpuUsage();
  return (usage.user + usage.system) / 1000000; // Convert to percentage
}

/**
 * Get memory usage in MB
 */
function getMemoryUsage(): number {
  const usage = process.memoryUsage();
  return usage.heapUsed / 1024 / 1024; // Convert to MB
}

/**
 * Get GPU usage percentage
 */
function getGPUUsage(): number {
  // This would query actual GPU usage
  return 0;
}

// App lifecycle events
app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('before-quit', async () => {
  // Save emulator state before quitting
  if (androidEmulator) {
    try {
      await androidEmulator.stop();
    } catch (error) {
      console.error('Error stopping emulator:', error);
    }
  }
});

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  console.error('Uncaught exception:', error);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled rejection at:', promise, 'reason:', reason);
});
