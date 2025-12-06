/**
 * Main entry point for the Android Emulator
 */

import { createEmulator, EmulatorControllerImpl, validateConfig } from './EmulatorController';
import { ConfigLoader } from './utils/ConfigLoader';

/**
 * Legacy AndroidEmulator class for backward compatibility
 * @deprecated Use EmulatorControllerImpl instead
 */
export class AndroidEmulator {
  private controller: EmulatorControllerImpl;

  constructor() {
    this.controller = new EmulatorControllerImpl();
  }

  async initialize(): Promise<void> {
    const config = ConfigLoader.loadConfig(ConfigLoader.getDefaultConfigPath());
    
    // Validate configuration
    const validation = validateConfig(config);
    if (!validation.valid) {
      throw new Error(`Invalid configuration: ${validation.errors.join(', ')}`);
    }
    
    await this.controller.initialize(config, (stage, progress) => {
      console.log(`[${progress}%] ${stage}`);
    });
  }

  async start(): Promise<void> {
    await this.controller.start();
  }

  async stop(): Promise<void> {
    await this.controller.stop();
  }

  async shutdown(): Promise<void> {
    await this.controller.shutdown();
  }

  getController(): EmulatorControllerImpl {
    return this.controller;
  }
}

/**
 * Main entry function
 */
export async function main(): Promise<void> {
  console.log('Android Emulator starting...');

  try {
    // Load default configuration
    const configPath = ConfigLoader.getDefaultConfigPath();
    console.log(`Loading configuration from: ${configPath}`);

    // Create and initialize emulator
    const emulator = await createEmulator(configPath, (stage, progress) => {
      console.log(`[${progress}%] ${stage}`);
    });

    console.log('Emulator initialized successfully');
    console.log(`State: ${emulator.getState()}`);

    // Start the emulator
    console.log('Starting emulator...');
    await emulator.start();
    console.log('Emulator started successfully');

    // Handle shutdown on process termination
    process.on('SIGINT', async () => {
      console.log('\nShutting down emulator...');
      await emulator.shutdown();
      console.log('Emulator shutdown complete');
      process.exit(0);
    });

    process.on('SIGTERM', async () => {
      console.log('\nShutting down emulator...');
      await emulator.shutdown();
      console.log('Emulator shutdown complete');
      process.exit(0);
    });

  } catch (error) {
    console.error('Failed to start emulator:', error);
    process.exit(1);
  }
}

// Export the new controller
export { createEmulator, EmulatorControllerImpl, validateConfig } from './EmulatorController';

// Only run main if this is the entry point and not in Electron
if (require.main === module && !process.versions.electron) {
  main().catch(error => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
}
