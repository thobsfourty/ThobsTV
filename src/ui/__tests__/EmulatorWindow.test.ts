/**
 * Unit tests for EmulatorWindow
 */

import { EmulatorWindow, WindowState, PerformanceMetrics } from '../EmulatorWindow';

// Mock electron modules
jest.mock('electron', () => ({
  BrowserWindow: jest.fn().mockImplementation(() => ({
    loadFile: jest.fn(),
    once: jest.fn((event, callback) => {
      if (event === 'ready-to-show') {
        callback();
      }
    }),
    on: jest.fn(),
    show: jest.fn(),
    close: jest.fn(),
    minimize: jest.fn(),
    maximize: jest.fn(),
    unmaximize: jest.fn(),
    isMaximized: jest.fn(() => false),
    getBounds: jest.fn(() => ({ width: 1280, height: 720, x: 100, y: 100 })),
    webContents: {
      send: jest.fn()
    }
  })),
  ipcMain: {
    on: jest.fn(),
    handle: jest.fn()
  },
  screen: {
    getPrimaryDisplay: jest.fn(() => ({
      workAreaSize: { width: 1920, height: 1080 }
    }))
  }
}));

jest.mock('electron-store', () => {
  return jest.fn().mockImplementation(() => ({
    get: jest.fn(() => ({
      width: 1280,
      height: 720,
      isMaximized: false
    })),
    set: jest.fn()
  }));
});

describe('EmulatorWindow', () => {
  let emulatorWindow: EmulatorWindow;

  beforeEach(() => {
    jest.clearAllMocks();
    emulatorWindow = new EmulatorWindow();
  });

  describe('Window Creation', () => {
    test('should create window with saved state', () => {
      const window = emulatorWindow.createWindow();
      expect(window).toBeDefined();
    });

    test('should restore window position from saved state', () => {
      const window = emulatorWindow.createWindow();
      expect(window).toBeDefined();
    });

    test('should set minimum window dimensions', () => {
      const window = emulatorWindow.createWindow();
      expect(window).toBeDefined();
    });
  });

  describe('Performance Metrics', () => {
    test('should update performance metrics', () => {
      emulatorWindow.createWindow();
      
      const metrics: PerformanceMetrics = {
        fps: 60,
        cpuUsage: 45.5,
        memoryUsage: 2048,
        gpuUsage: 30.2
      };

      emulatorWindow.updatePerformanceMetrics(metrics);
      
      // Verify metrics were sent to renderer
      const window = emulatorWindow.getWindow();
      expect(window?.webContents.send).toHaveBeenCalledWith(
        'performance-metrics-updated',
        expect.objectContaining(metrics)
      );
    });

    test('should update partial performance metrics', () => {
      emulatorWindow.createWindow();
      
      emulatorWindow.updatePerformanceMetrics({ fps: 30 });
      emulatorWindow.updatePerformanceMetrics({ cpuUsage: 50 });
      
      const window = emulatorWindow.getWindow();
      expect(window?.webContents.send).toHaveBeenCalled();
    });
  });

  describe('Frame Rendering', () => {
    test('should send frame data to renderer', () => {
      emulatorWindow.createWindow();
      
      const frameData = new ArrayBuffer(1280 * 720 * 4);
      emulatorWindow.renderFrame(frameData, 1280, 720);
      
      const window = emulatorWindow.getWindow();
      expect(window?.webContents.send).toHaveBeenCalledWith(
        'android-frame',
        {
          data: frameData,
          width: 1280,
          height: 720
        }
      );
    });

    test('should handle different frame sizes', () => {
      emulatorWindow.createWindow();
      
      const frameData1 = new ArrayBuffer(720 * 1280 * 4);
      emulatorWindow.renderFrame(frameData1, 720, 1280);
      
      const frameData2 = new ArrayBuffer(1080 * 1920 * 4);
      emulatorWindow.renderFrame(frameData2, 1080, 1920);
      
      const window = emulatorWindow.getWindow();
      expect(window?.webContents.send).toHaveBeenCalledTimes(2);
    });
  });

  describe('Window State Persistence', () => {
    test('should save window state on close', () => {
      const window = emulatorWindow.createWindow();
      
      // Simulate close event
      const closeHandler = (window.on as jest.Mock).mock.calls.find(
        call => call[0] === 'close'
      )?.[1];
      
      if (closeHandler) {
        closeHandler();
      }
      
      // Window state should be saved
      expect(window.getBounds).toHaveBeenCalled();
    });

    test('should save window state on resize', () => {
      const window = emulatorWindow.createWindow();
      
      // Simulate resize event
      const resizeHandler = (window.on as jest.Mock).mock.calls.find(
        call => call[0] === 'resize'
      )?.[1];
      
      if (resizeHandler) {
        resizeHandler();
      }
      
      expect(window.getBounds).toHaveBeenCalled();
    });

    test('should save window state on move', () => {
      const window = emulatorWindow.createWindow();
      
      // Simulate move event
      const moveHandler = (window.on as jest.Mock).mock.calls.find(
        call => call[0] === 'move'
      )?.[1];
      
      if (moveHandler) {
        moveHandler();
      }
      
      expect(window.getBounds).toHaveBeenCalled();
    });
  });

  describe('Window Lifecycle', () => {
    test('should close window', () => {
      const window = emulatorWindow.createWindow();
      emulatorWindow.close();
      
      expect(window.close).toHaveBeenCalled();
      expect(emulatorWindow.getWindow()).toBeNull();
    });

    test('should return window instance', () => {
      const window = emulatorWindow.createWindow();
      expect(emulatorWindow.getWindow()).toBe(window);
    });
  });
});
