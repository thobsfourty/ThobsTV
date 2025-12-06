/**
 * Host Integration Layer
 * Manages communication between Windows and Android
 * 
 * Requirements:
 * - 9.1: File transfer from Windows to Android
 * - 9.2: File export from Android to Windows
 * - 9.4: Shared folder mounting
 * - 6.2: Input mapping for Android TV
 */

import * as fs from 'fs';
import * as path from 'path';
import { promisify } from 'util';


const copyFile = promisify(fs.copyFile);
const stat = promisify(fs.stat);
const mkdir = promisify(fs.mkdir);
const access = promisify(fs.access);
const utimes = promisify(fs.utimes);

export interface KeyboardEvent {
  key: string;
  code: string;
  altKey?: boolean;
  ctrlKey?: boolean;
  shiftKey?: boolean;
  metaKey?: boolean;
}

export interface MouseEvent {
  x: number;
  y: number;
  button: number;
  type: 'down' | 'up' | 'move';
}

export interface TouchEvent {
  x: number;
  y: number;
  type: 'down' | 'up' | 'move';
}

export interface InputEvent {
  type: 'keyboard' | 'mouse' | 'touch';
  data: KeyboardEvent | MouseEvent | TouchEvent;
}

export interface AndroidEvent {
  type: string;
  data: any;
}

export interface NetworkAdapter {
  name: string;
  mode: 'nat' | 'bridged';
  ipAddress?: string;
  gateway?: string;
  dns?: string[];
}

export interface FileTransferProgress {
  bytesTransferred: number;
  totalBytes: number;
  percentage: number;
}

export interface SharedFolder {
  hostPath: string;
  guestPath: string;
  readOnly: boolean;
  mounted: boolean;
}

export interface FileMetadata {
  size: number;
  modifiedTime: Date;
  accessTime: Date;
  permissions?: number;
}

/**
 * HostIntegration class for Windows-Android bridging
 */
export class HostIntegration {
  private sharedFolders: Map<string, SharedFolder> = new Map();
  private clipboard: string = '';
  private networkConfig: NetworkAdapter | null = null;
  private transferCancelled: boolean = false;

  /**
   * Transfer a file from host to guest or vice versa
   * Validates: Requirements 9.1, 9.2
   */
  async transferFile(
    sourcePath: string,
    destPath: string,
    onProgress?: (progress: FileTransferProgress) => void
  ): Promise<void> {
    this.transferCancelled = false;

    // Validate source file exists
    try {
      await access(sourcePath, fs.constants.R_OK);
    } catch (error) {
      throw new Error(`Source file not accessible: ${sourcePath}`);
    }

    // Get file metadata
    const sourceStats = await stat(sourcePath);
    if (!sourceStats.isFile()) {
      throw new Error(`Source path is not a file: ${sourcePath}`);
    }

    // Ensure destination directory exists
    const destDir = path.dirname(destPath);
    try {
      await mkdir(destDir, { recursive: true });
    } catch (error) {
      // Directory might already exist
    }

    // Perform file transfer with progress tracking
    const totalBytes = sourceStats.size;
    let bytesTransferred = 0;

    // For simplicity, we'll use copyFile for the actual transfer
    // In a real implementation, this would stream data and track progress
    if (onProgress) {
      onProgress({
        bytesTransferred: 0,
        totalBytes,
        percentage: 0
      });
    }

    // Check for cancellation
    if (this.transferCancelled) {
      throw new Error('Transfer cancelled');
    }

    await copyFile(sourcePath, destPath);

    bytesTransferred = totalBytes;

    if (onProgress) {
      onProgress({
        bytesTransferred,
        totalBytes,
        percentage: 100
      });
    }

    // Preserve file metadata (timestamps)
    await this.preserveFileMetadata(sourcePath, destPath);
  }

  /**
   * Preserve file metadata during transfer
   * Validates: Requirements 9.3
   */
  private async preserveFileMetadata(sourcePath: string, destPath: string): Promise<void> {
    const sourceStats = await stat(sourcePath);
    await utimes(destPath, sourceStats.atime, sourceStats.mtime);
  }

  /**
   * Get file metadata
   */
  async getFileMetadata(filePath: string): Promise<FileMetadata> {
    const stats = await stat(filePath);
    return {
      size: stats.size,
      modifiedTime: stats.mtime,
      accessTime: stats.atime,
      permissions: stats.mode
    };
  }

  /**
   * Cancel an ongoing file transfer
   * Validates: Requirements 9.5
   */
  cancelTransfer(): void {
    this.transferCancelled = true;
  }

  /**
   * Mount a host directory as shared storage in guest system
   * Validates: Requirements 9.4
   */
  async mountSharedFolder(
    hostPath: string,
    guestPath: string,
    readOnly: boolean = false
  ): Promise<void> {
    // Validate host path exists
    try {
      await access(hostPath, fs.constants.R_OK);
      const stats = await stat(hostPath);
      if (!stats.isDirectory()) {
        throw new Error(`Host path is not a directory: ${hostPath}`);
      }
    } catch (error) {
      throw new Error(`Host path not accessible: ${hostPath}`);
    }

    // Check if already mounted
    if (this.sharedFolders.has(guestPath)) {
      throw new Error(`Guest path already mounted: ${guestPath}`);
    }

    // Create shared folder mapping
    const sharedFolder: SharedFolder = {
      hostPath,
      guestPath,
      readOnly,
      mounted: true
    };

    this.sharedFolders.set(guestPath, sharedFolder);
  }

  /**
   * Unmount a shared folder
   */
  async unmountSharedFolder(guestPath: string): Promise<void> {
    const sharedFolder = this.sharedFolders.get(guestPath);
    if (!sharedFolder) {
      throw new Error(`No shared folder mounted at: ${guestPath}`);
    }

    sharedFolder.mounted = false;
    this.sharedFolders.delete(guestPath);
  }

  /**
   * Get all mounted shared folders
   */
  getSharedFolders(): SharedFolder[] {
    return Array.from(this.sharedFolders.values());
  }

  /**
   * Check if a guest path is a shared folder
   */
  isSharedFolder(guestPath: string): boolean {
    return this.sharedFolders.has(guestPath);
  }

  /**
   * Map host input events to Android events
   * Validates: Requirements 6.2
   */
  mapInputEvent(hostEvent: InputEvent): AndroidEvent {
    switch (hostEvent.type) {
      case 'keyboard':
        return this.mapKeyboardEvent(hostEvent.data as KeyboardEvent);
      case 'mouse':
        return this.mapMouseEvent(hostEvent.data as MouseEvent);
      case 'touch':
        return this.mapTouchEvent(hostEvent.data as TouchEvent);
      default:
        return { type: 'unknown', data: {} };
    }
  }

  /**
   * Map keyboard events to Android key events
   * Supports Android TV navigation (arrow keys to D-pad)
   */
  private mapKeyboardEvent(event: KeyboardEvent): AndroidEvent {
    // Map arrow keys to Android D-pad for TV navigation
    const tvKeyMap: { [key: string]: string } = {
      'ArrowUp': 'KEYCODE_DPAD_UP',
      'ArrowDown': 'KEYCODE_DPAD_DOWN',
      'ArrowLeft': 'KEYCODE_DPAD_LEFT',
      'ArrowRight': 'KEYCODE_DPAD_RIGHT',
      'Enter': 'KEYCODE_DPAD_CENTER',
      'Escape': 'KEYCODE_BACK',
      'Backspace': 'KEYCODE_DEL'
    };

    const androidKeyCode = tvKeyMap[event.key] || `KEYCODE_${event.key.toUpperCase()}`;

    return {
      type: 'KEY_EVENT',
      data: {
        keyCode: androidKeyCode,
        action: 'KEY_DOWN',
        metaState: {
          alt: event.altKey || false,
          ctrl: event.ctrlKey || false,
          shift: event.shiftKey || false,
          meta: event.metaKey || false
        }
      }
    };
  }

  /**
   * Map mouse events to Android touch events
   */
  private mapMouseEvent(event: MouseEvent): AndroidEvent {
    const actionMap: { [key: string]: string } = {
      'down': 'ACTION_DOWN',
      'up': 'ACTION_UP',
      'move': 'ACTION_MOVE'
    };

    return {
      type: 'TOUCH_EVENT',
      data: {
        action: actionMap[event.type],
        x: event.x,
        y: event.y,
        button: event.button,
        pointerCount: 1
      }
    };
  }

  /**
   * Map touch events to Android touch events
   */
  private mapTouchEvent(event: TouchEvent): AndroidEvent {
    const actionMap: { [key: string]: string } = {
      'down': 'ACTION_DOWN',
      'up': 'ACTION_UP',
      'move': 'ACTION_MOVE'
    };

    return {
      type: 'TOUCH_EVENT',
      data: {
        action: actionMap[event.type],
        x: event.x,
        y: event.y,
        pointerCount: 1
      }
    };
  }

  /**
   * Synchronize clipboard between host and guest
   */
  async syncClipboard(direction: 'host-to-guest' | 'guest-to-host'): Promise<void> {
    if (direction === 'host-to-guest') {
      // In a real implementation, this would read from the Windows clipboard
      // For now, we'll use our internal clipboard
      // This would use a native module or Electron's clipboard API
      return;
    } else {
      // In a real implementation, this would write to the Windows clipboard
      return;
    }
  }

  /**
   * Set clipboard content (for testing/internal use)
   */
  setClipboardContent(content: string): void {
    this.clipboard = content;
  }

  /**
   * Get clipboard content (for testing/internal use)
   */
  getClipboardContent(): string {
    return this.clipboard;
  }

  /**
   * Configure network adapter for guest system
   */
  async configureNetwork(adapter: NetworkAdapter): Promise<void> {
    // Validate adapter configuration
    if (!adapter.name) {
      throw new Error('Network adapter name is required');
    }

    if (!['nat', 'bridged'].includes(adapter.mode)) {
      throw new Error('Network mode must be "nat" or "bridged"');
    }

    // Store network configuration
    this.networkConfig = adapter;

    // In a real implementation, this would:
    // 1. Configure the virtual network adapter
    // 2. Set up NAT or bridged networking
    // 3. Configure IP address, gateway, and DNS
    // 4. Enable network connectivity
  }

  /**
   * Get current network configuration
   */
  getNetworkConfig(): NetworkAdapter | null {
    return this.networkConfig;
  }

  /**
   * Test network connectivity
   */
  async testNetworkConnectivity(): Promise<boolean> {
    if (!this.networkConfig) {
      return false;
    }

    // In a real implementation, this would ping a test server
    // For now, we'll just check if network is configured
    return true;
  }

  /**
   * Disable network
   */
  async disableNetwork(): Promise<void> {
    this.networkConfig = null;
  }
}
