/**
 * Unit tests for HostIntegration
 */

import { HostIntegration, InputEvent, NetworkAdapter } from '../HostIntegration';
import * as fs from 'fs';
import * as path from 'path';
import { promisify } from 'util';

const writeFile = promisify(fs.writeFile);
const unlink = promisify(fs.unlink);
const mkdir = promisify(fs.mkdir);
const rmdir = promisify(fs.rmdir);
const stat = promisify(fs.stat);

describe('HostIntegration', () => {
  let hostIntegration: HostIntegration;
  const testDir = path.join(__dirname, 'test-files');
  const sourceFile = path.join(testDir, 'source.txt');
  const destFile = path.join(testDir, 'dest.txt');

  beforeAll(async () => {
    // Create test directory
    try {
      await mkdir(testDir, { recursive: true });
    } catch (error) {
      // Directory might already exist
    }
  });

  beforeEach(() => {
    hostIntegration = new HostIntegration();
  });

  afterEach(async () => {
    // Clean up test files
    try {
      await unlink(sourceFile);
    } catch (error) {
      // File might not exist
    }
    try {
      await unlink(destFile);
    } catch (error) {
      // File might not exist
    }
  });

  afterAll(async () => {
    // Remove test directory
    try {
      await rmdir(testDir);
    } catch (error) {
      // Directory might not be empty or not exist
    }
  });

  describe('File Transfer', () => {
    test('should transfer file from source to destination', async () => {
      // Create source file
      const content = 'Test file content';
      await writeFile(sourceFile, content);

      // Transfer file
      await hostIntegration.transferFile(sourceFile, destFile);

      // Verify destination file exists and has correct content
      const destContent = await promisify(fs.readFile)(destFile, 'utf-8');
      expect(destContent).toBe(content);
    });

    test('should preserve file metadata during transfer', async () => {
      // Create source file with specific timestamp
      const content = 'Test content';
      await writeFile(sourceFile, content);
      
      const pastDate = new Date('2023-01-01');
      await promisify(fs.utimes)(sourceFile, pastDate, pastDate);

      // Transfer file
      await hostIntegration.transferFile(sourceFile, destFile);

      // Get metadata
      const sourceMetadata = await hostIntegration.getFileMetadata(sourceFile);
      const destMetadata = await hostIntegration.getFileMetadata(destFile);

      // Verify timestamps are preserved (within 1 second tolerance)
      expect(Math.abs(destMetadata.modifiedTime.getTime() - sourceMetadata.modifiedTime.getTime())).toBeLessThan(1000);
    });

    test('should report progress during file transfer', async () => {
      const content = 'Test file content';
      await writeFile(sourceFile, content);

      const progressUpdates: number[] = [];
      await hostIntegration.transferFile(sourceFile, destFile, (progress) => {
        progressUpdates.push(progress.percentage);
      });

      expect(progressUpdates.length).toBeGreaterThan(0);
      expect(progressUpdates[progressUpdates.length - 1]).toBe(100);
    });

    test('should throw error if source file does not exist', async () => {
      await expect(
        hostIntegration.transferFile('/nonexistent/file.txt', destFile)
      ).rejects.toThrow('Source file not accessible');
    });

    test('should throw error if source path is not a file', async () => {
      await expect(
        hostIntegration.transferFile(testDir, destFile)
      ).rejects.toThrow('Source path is not a file');
    });
  });

  describe('Shared Folder Mounting', () => {
    test('should mount a shared folder', async () => {
      const guestPath = '/mnt/shared';
      await hostIntegration.mountSharedFolder(testDir, guestPath);

      expect(hostIntegration.isSharedFolder(guestPath)).toBe(true);
      
      const sharedFolders = hostIntegration.getSharedFolders();
      expect(sharedFolders).toHaveLength(1);
      expect(sharedFolders[0].hostPath).toBe(testDir);
      expect(sharedFolders[0].guestPath).toBe(guestPath);
      expect(sharedFolders[0].mounted).toBe(true);
    });

    test('should mount shared folder as read-only', async () => {
      const guestPath = '/mnt/readonly';
      await hostIntegration.mountSharedFolder(testDir, guestPath, true);

      const sharedFolders = hostIntegration.getSharedFolders();
      expect(sharedFolders[0].readOnly).toBe(true);
    });

    test('should throw error if host path does not exist', async () => {
      await expect(
        hostIntegration.mountSharedFolder('/nonexistent/path', '/mnt/shared')
      ).rejects.toThrow('Host path not accessible');
    });

    test('should throw error if host path is not a directory', async () => {
      await writeFile(sourceFile, 'test');
      
      await expect(
        hostIntegration.mountSharedFolder(sourceFile, '/mnt/shared')
      ).rejects.toThrow('Host path is not a directory');
    });

    test('should throw error if guest path is already mounted', async () => {
      const guestPath = '/mnt/shared';
      await hostIntegration.mountSharedFolder(testDir, guestPath);

      await expect(
        hostIntegration.mountSharedFolder(testDir, guestPath)
      ).rejects.toThrow('Guest path already mounted');
    });

    test('should unmount a shared folder', async () => {
      const guestPath = '/mnt/shared';
      await hostIntegration.mountSharedFolder(testDir, guestPath);
      await hostIntegration.unmountSharedFolder(guestPath);

      expect(hostIntegration.isSharedFolder(guestPath)).toBe(false);
      expect(hostIntegration.getSharedFolders()).toHaveLength(0);
    });

    test('should throw error when unmounting non-existent folder', async () => {
      await expect(
        hostIntegration.unmountSharedFolder('/mnt/nonexistent')
      ).rejects.toThrow('No shared folder mounted at');
    });
  });

  describe('Input Event Mapping', () => {
    test('should map arrow up key to DPAD_UP', () => {
      const inputEvent: InputEvent = {
        type: 'keyboard',
        data: { key: 'ArrowUp', code: 'ArrowUp' }
      };

      const androidEvent = hostIntegration.mapInputEvent(inputEvent);

      expect(androidEvent.type).toBe('KEY_EVENT');
      expect(androidEvent.data.keyCode).toBe('KEYCODE_DPAD_UP');
      expect(androidEvent.data.action).toBe('KEY_DOWN');
    });

    test('should map arrow down key to DPAD_DOWN', () => {
      const inputEvent: InputEvent = {
        type: 'keyboard',
        data: { key: 'ArrowDown', code: 'ArrowDown' }
      };

      const androidEvent = hostIntegration.mapInputEvent(inputEvent);

      expect(androidEvent.type).toBe('KEY_EVENT');
      expect(androidEvent.data.keyCode).toBe('KEYCODE_DPAD_DOWN');
    });

    test('should map arrow left key to DPAD_LEFT', () => {
      const inputEvent: InputEvent = {
        type: 'keyboard',
        data: { key: 'ArrowLeft', code: 'ArrowLeft' }
      };

      const androidEvent = hostIntegration.mapInputEvent(inputEvent);

      expect(androidEvent.data.keyCode).toBe('KEYCODE_DPAD_LEFT');
    });

    test('should map arrow right key to DPAD_RIGHT', () => {
      const inputEvent: InputEvent = {
        type: 'keyboard',
        data: { key: 'ArrowRight', code: 'ArrowRight' }
      };

      const androidEvent = hostIntegration.mapInputEvent(inputEvent);

      expect(androidEvent.data.keyCode).toBe('KEYCODE_DPAD_RIGHT');
    });

    test('should map Enter key to DPAD_CENTER', () => {
      const inputEvent: InputEvent = {
        type: 'keyboard',
        data: { key: 'Enter', code: 'Enter' }
      };

      const androidEvent = hostIntegration.mapInputEvent(inputEvent);

      expect(androidEvent.data.keyCode).toBe('KEYCODE_DPAD_CENTER');
    });

    test('should map Escape key to BACK', () => {
      const inputEvent: InputEvent = {
        type: 'keyboard',
        data: { key: 'Escape', code: 'Escape' }
      };

      const androidEvent = hostIntegration.mapInputEvent(inputEvent);

      expect(androidEvent.data.keyCode).toBe('KEYCODE_BACK');
    });

    test('should preserve modifier keys in keyboard events', () => {
      const inputEvent: InputEvent = {
        type: 'keyboard',
        data: {
          key: 'ArrowUp',
          code: 'ArrowUp',
          altKey: true,
          ctrlKey: true,
          shiftKey: false
        }
      };

      const androidEvent = hostIntegration.mapInputEvent(inputEvent);

      expect(androidEvent.data.metaState.alt).toBe(true);
      expect(androidEvent.data.metaState.ctrl).toBe(true);
      expect(androidEvent.data.metaState.shift).toBe(false);
    });

    test('should map mouse down event to touch down', () => {
      const inputEvent: InputEvent = {
        type: 'mouse',
        data: { x: 100, y: 200, button: 0, type: 'down' }
      };

      const androidEvent = hostIntegration.mapInputEvent(inputEvent);

      expect(androidEvent.type).toBe('TOUCH_EVENT');
      expect(androidEvent.data.action).toBe('ACTION_DOWN');
      expect(androidEvent.data.x).toBe(100);
      expect(androidEvent.data.y).toBe(200);
    });

    test('should map mouse move event to touch move', () => {
      const inputEvent: InputEvent = {
        type: 'mouse',
        data: { x: 150, y: 250, button: 0, type: 'move' }
      };

      const androidEvent = hostIntegration.mapInputEvent(inputEvent);

      expect(androidEvent.data.action).toBe('ACTION_MOVE');
    });

    test('should map touch events correctly', () => {
      const inputEvent: InputEvent = {
        type: 'touch',
        data: { x: 300, y: 400, type: 'down' }
      };

      const androidEvent = hostIntegration.mapInputEvent(inputEvent);

      expect(androidEvent.type).toBe('TOUCH_EVENT');
      expect(androidEvent.data.action).toBe('ACTION_DOWN');
      expect(androidEvent.data.x).toBe(300);
      expect(androidEvent.data.y).toBe(400);
    });
  });

  describe('Clipboard Synchronization', () => {
    test('should sync clipboard from host to guest', async () => {
      await expect(
        hostIntegration.syncClipboard('host-to-guest')
      ).resolves.not.toThrow();
    });

    test('should sync clipboard from guest to host', async () => {
      await expect(
        hostIntegration.syncClipboard('guest-to-host')
      ).resolves.not.toThrow();
    });

    test('should set and get clipboard content', () => {
      const content = 'Test clipboard content';
      hostIntegration.setClipboardContent(content);
      
      expect(hostIntegration.getClipboardContent()).toBe(content);
    });
  });

  describe('Network Configuration', () => {
    test('should configure network adapter in NAT mode', async () => {
      const adapter: NetworkAdapter = {
        name: 'eth0',
        mode: 'nat',
        ipAddress: '10.0.2.15',
        gateway: '10.0.2.2',
        dns: ['8.8.8.8', '8.8.4.4']
      };

      await hostIntegration.configureNetwork(adapter);

      const config = hostIntegration.getNetworkConfig();
      expect(config).not.toBeNull();
      expect(config?.name).toBe('eth0');
      expect(config?.mode).toBe('nat');
      expect(config?.ipAddress).toBe('10.0.2.15');
    });

    test('should configure network adapter in bridged mode', async () => {
      const adapter: NetworkAdapter = {
        name: 'eth0',
        mode: 'bridged'
      };

      await hostIntegration.configureNetwork(adapter);

      const config = hostIntegration.getNetworkConfig();
      expect(config?.mode).toBe('bridged');
    });

    test('should throw error if adapter name is missing', async () => {
      const adapter: NetworkAdapter = {
        name: '',
        mode: 'nat'
      };

      await expect(
        hostIntegration.configureNetwork(adapter)
      ).rejects.toThrow('Network adapter name is required');
    });

    test('should throw error if network mode is invalid', async () => {
      const adapter: any = {
        name: 'eth0',
        mode: 'invalid'
      };

      await expect(
        hostIntegration.configureNetwork(adapter)
      ).rejects.toThrow('Network mode must be "nat" or "bridged"');
    });

    test('should test network connectivity', async () => {
      const adapter: NetworkAdapter = {
        name: 'eth0',
        mode: 'nat'
      };

      await hostIntegration.configureNetwork(adapter);
      
      const isConnected = await hostIntegration.testNetworkConnectivity();
      expect(isConnected).toBe(true);
    });

    test('should return false for connectivity test when network not configured', async () => {
      const isConnected = await hostIntegration.testNetworkConnectivity();
      expect(isConnected).toBe(false);
    });

    test('should disable network', async () => {
      const adapter: NetworkAdapter = {
        name: 'eth0',
        mode: 'nat'
      };

      await hostIntegration.configureNetwork(adapter);
      await hostIntegration.disableNetwork();

      expect(hostIntegration.getNetworkConfig()).toBeNull();
    });
  });
});
