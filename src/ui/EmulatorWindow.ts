/**
 * Emulator Window Manager
 * Manages the main Electron window for the Android emulator
 */

import { BrowserWindow, ipcMain, screen } from 'electron';
import * as path from 'path';
import Store from 'electron-store';

export interface WindowState {
  width: number;
  height: number;
  x?: number;
  y?: number;
  isMaximized: boolean;
}

export interface PerformanceMetrics {
  fps: number;
  cpuUsage: number;
  memoryUsage: number;
  gpuUsage: number;
}

export class EmulatorWindow {
  private window: BrowserWindow | null = null;
  private store: Store<{ windowState: WindowState }>;
  private performanceMetrics: PerformanceMetrics = {
    fps: 0,
    cpuUsage: 0,
    memoryUsage: 0,
    gpuUsage: 0
  };

  constructor() {
    this.store = new Store({
      name: 'emulator-window-state',
      defaults: {
        windowState: {
          width: 1280,
          height: 720,
          isMaximized: false
        }
      }
    });
  }

  /**
   * Create and show the main emulator window
   */
  createWindow(): BrowserWindow {
    const savedState = this.store.get('windowState');
    const primaryDisplay = screen.getPrimaryDisplay();
    const { width: screenWidth, height: screenHeight } = primaryDisplay.workAreaSize;

    // Ensure window fits on screen
    const windowWidth = Math.min(savedState.width, screenWidth);
    const windowHeight = Math.min(savedState.height, screenHeight);

    this.window = new BrowserWindow({
      width: windowWidth,
      height: windowHeight,
      x: savedState.x,
      y: savedState.y,
      minWidth: 800,
      minHeight: 600,
      title: 'Android Emulator',
      backgroundColor: '#1e1e1e',
      webPreferences: {
        nodeIntegration: true,
        contextIsolation: false,
        preload: path.join(__dirname, 'preload.js')
      },
      show: false // Don't show until ready
    });

    // Restore maximized state
    if (savedState.isMaximized) {
      this.window.maximize();
    }

    // Load the UI
    this.window.loadFile(path.join(__dirname, '../ui/index.html'));

    // Show window when ready
    this.window.once('ready-to-show', () => {
      this.window?.show();
    });

    // Save window state on close
    this.window.on('close', () => {
      this.saveWindowState();
    });

    // Handle window state changes
    this.window.on('resize', () => {
      this.saveWindowState();
    });

    this.window.on('move', () => {
      this.saveWindowState();
    });

    this.setupIpcHandlers();

    return this.window;
  }

  /**
   * Save current window state to persistent storage
   */
  private saveWindowState(): void {
    if (!this.window) return;

    const bounds = this.window.getBounds();
    const isMaximized = this.window.isMaximized();

    this.store.set('windowState', {
      width: bounds.width,
      height: bounds.height,
      x: bounds.x,
      y: bounds.y,
      isMaximized
    });
  }

  /**
   * Setup IPC handlers for communication with renderer process
   */
  private setupIpcHandlers(): void {
    // Handle file drop events
    ipcMain.on('file-dropped', (event, filePath: string) => {
      this.handleFileDrop(filePath);
    });

    // Handle settings requests
    ipcMain.handle('get-settings', async () => {
      return this.getSettings();
    });

    ipcMain.handle('save-settings', async (event, settings: any) => {
      return this.saveSettings(settings);
    });

    // Handle performance metrics requests
    ipcMain.handle('get-performance-metrics', async () => {
      return this.performanceMetrics;
    });

    // Handle window control requests
    ipcMain.on('minimize-window', () => {
      this.window?.minimize();
    });

    ipcMain.on('maximize-window', () => {
      if (this.window?.isMaximized()) {
        this.window.unmaximize();
      } else {
        this.window?.maximize();
      }
    });

    ipcMain.on('close-window', () => {
      this.window?.close();
    });
  }

  /**
   * Handle file drop from host system
   */
  private handleFileDrop(filePath: string): void {
    // Emit event for host integration to handle
    this.window?.webContents.send('file-transfer-started', filePath);
    
    // This will be handled by HostIntegration component
    console.log('File dropped:', filePath);
  }

  /**
   * Get current settings
   */
  private async getSettings(): Promise<any> {
    // This will integrate with SettingsManager
    return {
      display: {},
      network: {},
      storage: {},
      applications: {}
    };
  }

  /**
   * Save settings
   */
  private async saveSettings(settings: any): Promise<void> {
    // This will integrate with SettingsManager
    console.log('Settings saved:', settings);
  }

  /**
   * Update performance metrics
   */
  updatePerformanceMetrics(metrics: Partial<PerformanceMetrics>): void {
    this.performanceMetrics = {
      ...this.performanceMetrics,
      ...metrics
    };

    // Send to renderer
    this.window?.webContents.send('performance-metrics-updated', this.performanceMetrics);
  }

  /**
   * Render Android screen frame
   */
  renderFrame(frameData: ArrayBuffer, width: number, height: number): void {
    // Send frame data to renderer
    this.window?.webContents.send('android-frame', {
      data: frameData,
      width,
      height
    });
  }

  /**
   * Get the BrowserWindow instance
   */
  getWindow(): BrowserWindow | null {
    return this.window;
  }

  /**
   * Close the window
   */
  close(): void {
    this.window?.close();
    this.window = null;
  }
}
