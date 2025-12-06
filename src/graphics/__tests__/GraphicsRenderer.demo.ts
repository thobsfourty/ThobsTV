/**
 * Graphics Renderer Demo
 * Demonstrates the graphics rendering pipeline functionality
 */

import {
  GraphicsRendererImpl,
  GPUDetector,
  SurfaceData
} from '../GraphicsRenderer';

async function demoGraphicsRenderer() {
  console.log('=== Graphics Renderer Demo ===\n');

  // Demo 1: GPU Detection
  console.log('1. GPU Detection:');
  const gpuCapabilities = GPUDetector.detectGPU();
  console.log(`   Vendor: ${gpuCapabilities.vendor}`);
  console.log(`   Device: ${gpuCapabilities.deviceName}`);
  console.log(`   Driver: ${gpuCapabilities.driverVersion}`);
  console.log(`   Memory: ${gpuCapabilities.dedicatedMemoryMB}MB`);
  console.log(`   DirectX: ${gpuCapabilities.supportsDirectX}`);
  console.log(`   Vulkan: ${gpuCapabilities.supportsVulkan}`);
  console.log(`   Compatible: ${gpuCapabilities.isCompatible}`);
  
  const diagnostic = GPUDetector.getDiagnosticInfo(gpuCapabilities);
  console.log(`   Diagnostic: ${diagnostic}\n`);

  // Demo 2: Hardware Rendering
  console.log('2. Hardware Rendering:');
  const hwRenderer = new GraphicsRendererImpl();
  await hwRenderer.initialize(true);
  console.log(`   Rendering Mode: ${hwRenderer.getRenderingMode()}`);
  console.log(`   HW Acceleration: ${hwRenderer.enableHardwareAcceleration()}`);

  // Create test surface data
  const surfaceData: SurfaceData = {
    buffer: new ArrayBuffer(1080 * 1920 * 4),
    width: 1080,
    height: 1920,
    format: 'RGBA8888'
  };

  // Render some frames
  for (let i = 0; i < 10; i++) {
    hwRenderer.renderFrame(surfaceData);
  }
  console.log(`   Frame Rate: ${hwRenderer.getFrameRate()} FPS\n`);

  await hwRenderer.shutdown();

  // Demo 3: Software Rendering
  console.log('3. Software Rendering:');
  const swRenderer = new GraphicsRendererImpl();
  await swRenderer.initialize(false);
  console.log(`   Rendering Mode: ${swRenderer.getRenderingMode()}`);
  console.log(`   HW Acceleration: ${swRenderer.enableHardwareAcceleration()}`);

  // Render frames with software renderer
  for (let i = 0; i < 10; i++) {
    swRenderer.renderFrame(surfaceData);
  }
  console.log(`   Frame Rate: ${swRenderer.getFrameRate()} FPS\n`);

  await swRenderer.shutdown();

  // Demo 4: Display Mode Changes
  console.log('4. Display Mode Changes:');
  const renderer = new GraphicsRendererImpl();
  await renderer.initialize(true);
  
  console.log('   Setting 1080x1920 @ 420 DPI');
  renderer.setDisplayMode(1080, 1920, 420);
  renderer.renderFrame(surfaceData);
  
  console.log('   Setting 720x1280 @ 320 DPI');
  renderer.setDisplayMode(720, 1280, 320);
  renderer.renderFrame(surfaceData);
  
  console.log('   Display mode changes successful\n');

  await renderer.shutdown();

  // Demo 5: Different Pixel Formats
  console.log('5. Different Pixel Formats:');
  const formatRenderer = new GraphicsRendererImpl();
  await formatRenderer.initialize(true);

  const formats = [
    { format: 'RGBA8888' as const, bpp: 4 },
    { format: 'RGB565' as const, bpp: 2 },
    { format: 'ARGB8888' as const, bpp: 4 }
  ];

  for (const { format, bpp } of formats) {
    const data: SurfaceData = {
      buffer: new ArrayBuffer(100 * 100 * bpp),
      width: 100,
      height: 100,
      format
    };
    formatRenderer.renderFrame(data);
    console.log(`   Rendered ${format} format successfully`);
  }

  await formatRenderer.shutdown();

  console.log('\n=== Demo Complete ===');
}

// Run demo if executed directly
if (require.main === module) {
  demoGraphicsRenderer().catch(console.error);
}

export { demoGraphicsRenderer };
