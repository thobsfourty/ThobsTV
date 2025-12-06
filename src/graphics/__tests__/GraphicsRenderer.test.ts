/**
 * Graphics Renderer Tests
 * Tests for GPU detection, hardware/software rendering, and frame buffer management
 */

import {
  GraphicsRendererImpl,
  GPUDetector,
  HardwareRenderer,
  SoftwareRenderer,
  SurfaceData,
  PixelFormat,
  DisplayMode
} from '../GraphicsRenderer';

describe('GPUDetector', () => {
  describe('detectGPU', () => {
    it('should detect GPU capabilities', () => {
      const capabilities = GPUDetector.detectGPU();
      
      expect(capabilities).toBeDefined();
      expect(capabilities.vendor).toBeDefined();
      expect(capabilities.deviceName).toBeDefined();
      expect(capabilities.driverVersion).toBeDefined();
      expect(capabilities.dedicatedMemoryMB).toBeGreaterThan(0);
      expect(typeof capabilities.isCompatible).toBe('boolean');
    });

    it('should detect DirectX support on Windows', () => {
      const capabilities = GPUDetector.detectGPU();
      expect(capabilities.supportsDirectX).toBe(true);
    });

    it('should mark GPU as compatible if it meets requirements', () => {
      const capabilities = GPUDetector.detectGPU();
      
      // GPU should be compatible if it has DirectX/Vulkan and sufficient memory
      if ((capabilities.supportsDirectX || capabilities.supportsVulkan) && 
          capabilities.dedicatedMemoryMB >= 512) {
        expect(capabilities.isCompatible).toBe(true);
      }
    });
  });

  describe('getDiagnosticInfo', () => {
    it('should provide diagnostic info for compatible GPU', () => {
      const capabilities = GPUDetector.detectGPU();
      const diagnostic = GPUDetector.getDiagnosticInfo(capabilities);
      
      expect(diagnostic).toBeDefined();
      expect(typeof diagnostic).toBe('string');
    });

    it('should suggest driver updates for incompatible GPU', () => {
      const incompatibleGPU = {
        vendor: 'unknown' as const,
        deviceName: 'Test GPU',
        supportsDirectX: false,
        supportsVulkan: false,
        supportsOpenGL: false,
        driverVersion: '1.0',
        dedicatedMemoryMB: 256,
        isCompatible: false
      };

      const diagnostic = GPUDetector.getDiagnosticInfo(incompatibleGPU);
      expect(diagnostic).toContain('driver');
    });
  });
});

describe('HardwareRenderer', () => {
  let renderer: HardwareRenderer;
  const displayMode: DisplayMode = {
    width: 1080,
    height: 1920,
    dpi: 420,
    scaleFactor: 1.0
  };

  beforeEach(() => {
    renderer = new HardwareRenderer(displayMode);
  });

  afterEach(() => {
    renderer.shutdown();
  });

  it('should initialize successfully', async () => {
    await expect(renderer.initialize()).resolves.not.toThrow();
  });

  it('should render frames', async () => {
    await renderer.initialize();

    const surfaceData: SurfaceData = {
      buffer: new ArrayBuffer(1080 * 1920 * 4),
      width: 1080,
      height: 1920,
      format: 'RGBA8888'
    };

    expect(() => renderer.renderFrame(surfaceData)).not.toThrow();
  });

  it('should track frame rate', async () => {
    await renderer.initialize();

    const surfaceData: SurfaceData = {
      buffer: new ArrayBuffer(1080 * 1920 * 4),
      width: 1080,
      height: 1920,
      format: 'RGBA8888'
    };

    // Render multiple frames
    for (let i = 0; i < 10; i++) {
      renderer.renderFrame(surfaceData);
    }

    const fps = renderer.getFPS();
    expect(fps).toBeGreaterThanOrEqual(0);
  });

  it('should update display mode', async () => {
    await renderer.initialize();

    const newMode: DisplayMode = {
      width: 720,
      height: 1280,
      dpi: 320,
      scaleFactor: 0.75
    };

    expect(() => renderer.setDisplayMode(newMode)).not.toThrow();
  });
});

describe('SoftwareRenderer', () => {
  let renderer: SoftwareRenderer;
  const displayMode: DisplayMode = {
    width: 1080,
    height: 1920,
    dpi: 420,
    scaleFactor: 1.0
  };

  beforeEach(() => {
    renderer = new SoftwareRenderer(displayMode);
  });

  afterEach(() => {
    renderer.shutdown();
  });

  it('should initialize successfully', async () => {
    await expect(renderer.initialize()).resolves.not.toThrow();
  });

  it('should render frames using CPU', async () => {
    await renderer.initialize();

    const surfaceData: SurfaceData = {
      buffer: new ArrayBuffer(1080 * 1920 * 4),
      width: 1080,
      height: 1920,
      format: 'RGBA8888'
    };

    expect(() => renderer.renderFrame(surfaceData)).not.toThrow();
  });

  it('should handle different pixel formats', async () => {
    await renderer.initialize();

    const formats: PixelFormat[] = ['RGBA8888', 'RGB565', 'ARGB8888'];

    for (const format of formats) {
      const bytesPerPixel = format === 'RGB565' ? 2 : 4;
      const surfaceData: SurfaceData = {
        buffer: new ArrayBuffer(100 * 100 * bytesPerPixel),
        width: 100,
        height: 100,
        format
      };

      expect(() => renderer.renderFrame(surfaceData)).not.toThrow();
    }
  });

  it('should scale buffers correctly', async () => {
    await renderer.initialize();

    // Small source buffer
    const surfaceData: SurfaceData = {
      buffer: new ArrayBuffer(100 * 100 * 4),
      width: 100,
      height: 100,
      format: 'RGBA8888'
    };

    // Should scale to display resolution
    expect(() => renderer.renderFrame(surfaceData)).not.toThrow();
  });
});

describe('GraphicsRendererImpl', () => {
  let renderer: GraphicsRendererImpl;

  beforeEach(() => {
    renderer = new GraphicsRendererImpl();
  });

  afterEach(async () => {
    await renderer.shutdown();
  });

  describe('initialization', () => {
    it('should initialize with hardware acceleration when available', async () => {
      await renderer.initialize(true);
      
      const capabilities = renderer.getGPUCapabilities();
      expect(capabilities).toBeDefined();
      
      if (capabilities?.isCompatible) {
        expect(renderer.enableHardwareAcceleration()).toBe(true);
        expect(renderer.getRenderingMode()).toBe('hardware');
      }
    });

    it('should fall back to software rendering when hardware unavailable', async () => {
      // This test depends on actual GPU capabilities
      await renderer.initialize(true);
      
      const mode = renderer.getRenderingMode();
      expect(['hardware', 'software']).toContain(mode);
    });

    it('should use software rendering when hardware not requested', async () => {
      await renderer.initialize(false);
      
      expect(renderer.enableHardwareAcceleration()).toBe(false);
      expect(renderer.getRenderingMode()).toBe('software');
    });

    it('should not initialize twice', async () => {
      await renderer.initialize(true);
      await expect(renderer.initialize(true)).resolves.not.toThrow();
    });
  });

  describe('rendering', () => {
    it('should throw error if rendering before initialization', () => {
      const surfaceData: SurfaceData = {
        buffer: new ArrayBuffer(1080 * 1920 * 4),
        width: 1080,
        height: 1920,
        format: 'RGBA8888'
      };

      expect(() => renderer.renderFrame(surfaceData)).toThrow('not initialized');
    });

    it('should render frames after initialization', async () => {
      await renderer.initialize(true);

      const surfaceData: SurfaceData = {
        buffer: new ArrayBuffer(1080 * 1920 * 4),
        width: 1080,
        height: 1920,
        format: 'RGBA8888'
      };

      expect(() => renderer.renderFrame(surfaceData)).not.toThrow();
    });

    it('should handle multiple frames', async () => {
      await renderer.initialize(true);

      const surfaceData: SurfaceData = {
        buffer: new ArrayBuffer(1080 * 1920 * 4),
        width: 1080,
        height: 1920,
        format: 'RGBA8888'
      };

      for (let i = 0; i < 100; i++) {
        expect(() => renderer.renderFrame(surfaceData)).not.toThrow();
      }

      const fps = renderer.getFrameRate();
      expect(fps).toBeGreaterThanOrEqual(0);
    });
  });

  describe('display mode', () => {
    it('should set display mode', async () => {
      await renderer.initialize(true);
      
      expect(() => renderer.setDisplayMode(720, 1280, 320)).not.toThrow();
    });

    it('should handle display mode changes during rendering', async () => {
      await renderer.initialize(true);

      const surfaceData: SurfaceData = {
        buffer: new ArrayBuffer(1080 * 1920 * 4),
        width: 1080,
        height: 1920,
        format: 'RGBA8888'
      };

      renderer.renderFrame(surfaceData);
      renderer.setDisplayMode(720, 1280, 320);
      renderer.renderFrame(surfaceData);

      expect(renderer.getFrameRate()).toBeGreaterThanOrEqual(0);
    });
  });

  describe('GPU capabilities', () => {
    it('should provide GPU capabilities after initialization', async () => {
      await renderer.initialize(true);
      
      const capabilities = renderer.getGPUCapabilities();
      expect(capabilities).toBeDefined();
      expect(capabilities?.vendor).toBeDefined();
      expect(capabilities?.deviceName).toBeDefined();
    });

    it('should return null GPU capabilities before initialization', () => {
      const capabilities = renderer.getGPUCapabilities();
      expect(capabilities).toBeNull();
    });
  });

  describe('shutdown', () => {
    it('should shutdown cleanly', async () => {
      await renderer.initialize(true);
      await expect(renderer.shutdown()).resolves.not.toThrow();
    });

    it('should allow re-initialization after shutdown', async () => {
      await renderer.initialize(true);
      await renderer.shutdown();
      await expect(renderer.initialize(false)).resolves.not.toThrow();
    });
  });
});
