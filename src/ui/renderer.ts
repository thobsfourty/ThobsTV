/**
 * Renderer process for the Emulator UI
 * Handles UI interactions and communication with main process
 */

import { ipcRenderer } from 'electron';

class EmulatorUI {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private settingsPanel: HTMLElement;
  private dropOverlay: HTMLElement;

  constructor() {
    this.canvas = document.getElementById('android-screen') as HTMLCanvasElement;
    this.ctx = this.canvas.getContext('2d')!;
    this.settingsPanel = document.getElementById('settings-panel')!;
    this.dropOverlay = document.getElementById('drop-overlay')!;

    this.setupWindowControls();
    this.setupSettingsPanel();
    this.setupDragAndDrop();
    this.setupPerformanceMetrics();
    this.setupIpcListeners();
  }

  /**
   * Setup window control buttons
   */
  private setupWindowControls(): void {
    document.getElementById('minimize-btn')?.addEventListener('click', () => {
      ipcRenderer.send('minimize-window');
    });

    document.getElementById('maximize-btn')?.addEventListener('click', () => {
      ipcRenderer.send('maximize-window');
    });

    document.getElementById('close-btn')?.addEventListener('click', () => {
      ipcRenderer.send('close-window');
    });
  }

  /**
   * Setup settings panel
   */
  private setupSettingsPanel(): void {
    const settingsBtn = document.getElementById('settings-btn');
    const closeSettingsBtn = document.getElementById('close-settings-btn');
    const saveSettingsBtn = document.getElementById('save-settings-btn');
    const resetSettingsBtn = document.getElementById('reset-settings-btn');

    settingsBtn?.addEventListener('click', () => {
      this.toggleSettingsPanel();
    });

    closeSettingsBtn?.addEventListener('click', () => {
      this.hideSettingsPanel();
    });

    saveSettingsBtn?.addEventListener('click', async () => {
      await this.saveSettings();
    });

    resetSettingsBtn?.addEventListener('click', async () => {
      await this.resetSettings();
    });

    // Load current settings
    this.loadSettings();
  }

  /**
   * Toggle settings panel visibility
   */
  private toggleSettingsPanel(): void {
    this.settingsPanel.classList.toggle('hidden');
  }

  /**
   * Hide settings panel
   */
  private hideSettingsPanel(): void {
    this.settingsPanel.classList.add('hidden');
  }

  /**
   * Load settings from main process
   */
  private async loadSettings(): Promise<void> {
    try {
      const settings = await ipcRenderer.invoke('get-settings');
      // Populate settings UI with loaded values
      console.log('Settings loaded:', settings);
    } catch (error) {
      console.error('Failed to load settings:', error);
    }
  }

  /**
   * Save settings to main process
   */
  private async saveSettings(): Promise<void> {
    try {
      const settings = {
        display: {
          resolution: (document.getElementById('resolution-select') as HTMLSelectElement).value,
          dpi: parseInt((document.getElementById('dpi-input') as HTMLInputElement).value)
        },
        hardware: {
          cpuCores: parseInt((document.getElementById('cpu-cores-input') as HTMLInputElement).value),
          memoryMB: parseInt((document.getElementById('memory-input') as HTMLInputElement).value),
          storageMB: parseInt((document.getElementById('storage-input') as HTMLInputElement).value),
          gpuEnabled: (document.getElementById('gpu-enabled-checkbox') as HTMLInputElement).checked
        },
        network: {
          mode: (document.getElementById('network-mode-select') as HTMLSelectElement).value
        }
      };

      await ipcRenderer.invoke('save-settings', settings);
      this.updateStatusMessage('Settings saved successfully');
      this.hideSettingsPanel();
    } catch (error) {
      console.error('Failed to save settings:', error);
      this.updateStatusMessage('Failed to save settings');
    }
  }

  /**
   * Reset settings to defaults
   */
  private async resetSettings(): Promise<void> {
    // Reset UI to default values
    (document.getElementById('resolution-select') as HTMLSelectElement).value = '720x1280';
    (document.getElementById('dpi-input') as HTMLInputElement).value = '320';
    (document.getElementById('cpu-cores-input') as HTMLInputElement).value = '4';
    (document.getElementById('memory-input') as HTMLInputElement).value = '4096';
    (document.getElementById('storage-input') as HTMLInputElement).value = '8192';
    (document.getElementById('gpu-enabled-checkbox') as HTMLInputElement).checked = true;
    (document.getElementById('network-mode-select') as HTMLSelectElement).value = 'nat';

    this.updateStatusMessage('Settings reset to defaults');
  }

  /**
   * Setup drag and drop for file transfer
   */
  private setupDragAndDrop(): void {
    const container = document.getElementById('android-screen-container')!;

    container.addEventListener('dragover', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.dropOverlay.classList.remove('hidden');
    });

    container.addEventListener('dragleave', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.target === container) {
        this.dropOverlay.classList.add('hidden');
      }
    });

    container.addEventListener('drop', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.dropOverlay.classList.add('hidden');

      const files = e.dataTransfer?.files;
      if (files && files.length > 0) {
        for (let i = 0; i < files.length; i++) {
          const file = files[i];
          ipcRenderer.send('file-dropped', file.path);
          this.updateStatusMessage(`Transferring: ${file.name}`);
        }
      }
    });
  }

  /**
   * Setup performance metrics updates
   */
  private setupPerformanceMetrics(): void {
    // Request metrics every second
    setInterval(async () => {
      try {
        const metrics = await ipcRenderer.invoke('get-performance-metrics');
        this.updatePerformanceDisplay(metrics);
      } catch (error) {
        console.error('Failed to get performance metrics:', error);
      }
    }, 1000);
  }

  /**
   * Update performance metrics display
   */
  private updatePerformanceDisplay(metrics: any): void {
    document.getElementById('fps-value')!.textContent = metrics.fps.toFixed(0);
    document.getElementById('cpu-value')!.textContent = `${metrics.cpuUsage.toFixed(1)}%`;
    document.getElementById('memory-value')!.textContent = `${metrics.memoryUsage.toFixed(0)} MB`;
    document.getElementById('gpu-value')!.textContent = `${metrics.gpuUsage.toFixed(1)}%`;
  }

  /**
   * Update status message
   */
  private updateStatusMessage(message: string): void {
    document.getElementById('status-message')!.textContent = message;
  }

  /**
   * Setup IPC listeners for main process events
   */
  private setupIpcListeners(): void {
    // Listen for Android frame updates
    ipcRenderer.on('android-frame', (event, frameData) => {
      this.renderAndroidFrame(frameData);
    });

    // Listen for performance metrics updates
    ipcRenderer.on('performance-metrics-updated', (event, metrics) => {
      this.updatePerformanceDisplay(metrics);
    });

    // Listen for file transfer status
    ipcRenderer.on('file-transfer-started', (event, filePath) => {
      this.updateStatusMessage(`Transferring: ${filePath}`);
    });

    ipcRenderer.on('file-transfer-completed', (event, filePath) => {
      this.updateStatusMessage(`Transfer completed: ${filePath}`);
    });

    ipcRenderer.on('file-transfer-failed', (event, error) => {
      this.updateStatusMessage(`Transfer failed: ${error}`);
    });
  }

  /**
   * Render Android screen frame
   */
  private renderAndroidFrame(frameData: { data: ArrayBuffer; width: number; height: number }): void {
    // Resize canvas if needed
    if (this.canvas.width !== frameData.width || this.canvas.height !== frameData.height) {
      this.canvas.width = frameData.width;
      this.canvas.height = frameData.height;
    }

    // Create ImageData from frame buffer
    const imageData = new ImageData(
      new Uint8ClampedArray(frameData.data),
      frameData.width,
      frameData.height
    );

    // Draw to canvas
    this.ctx.putImageData(imageData, 0, 0);
  }
}

// Initialize UI when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  new EmulatorUI();
});
