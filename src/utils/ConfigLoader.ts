/**
 * Configuration loader utility
 */

import * as fs from 'fs';
import * as path from 'path';
import { EmulatorConfig } from '../models';

export class ConfigLoader {
  static loadConfig(configPath: string): EmulatorConfig {
    const configData = fs.readFileSync(configPath, 'utf-8');
    const config = JSON.parse(configData);
    
    // Convert date strings to Date objects
    config.createdAt = new Date(config.createdAt);
    config.lastModified = new Date(config.lastModified);
    
    return config as EmulatorConfig;
  }

  static saveConfig(config: EmulatorConfig, configPath: string): void {
    const configData = JSON.stringify(config, null, 2);
    fs.writeFileSync(configPath, configData, 'utf-8');
  }

  static getDefaultConfigPath(): string {
    return path.join(process.cwd(), 'config', 'emulator.config.json');
  }
}
