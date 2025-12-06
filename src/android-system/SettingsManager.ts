/**
 * Settings Manager - Handles Android system settings
 * Requirements: 3.1, 3.2, 3.3, 3.4, 3.5
 */

import * as fs from 'fs';
import * as path from 'path';

/**
 * Settings categories
 */
export enum SettingsCategory {
  DISPLAY = 'display',
  NETWORK = 'network',
  STORAGE = 'storage',
  APPLICATIONS = 'applications',
  SYSTEM = 'system'
}

/**
 * Display settings
 */
export interface DisplaySettings {
  brightness: number; // 0-100
  screenTimeout: number; // seconds
  orientation: 'portrait' | 'landscape' | 'auto';
  fontSize: 'small' | 'medium' | 'large' | 'extra-large';
  darkMode: boolean;
}

/**
 * Network settings
 */
export interface NetworkSettings {
  wifiEnabled: boolean;
  mobileDataEnabled: boolean;
  airplaneMode: boolean;
  networkAdapter: string;
  proxyHost?: string;
  proxyPort?: number;
}

/**
 * Storage settings
 */
export interface StorageSettings {
  totalStorageMB: number;
  usedStorageMB: number;
  availableStorageMB: number;
  sdCardEnabled: boolean;
  sdCardSizeMB: number;
}

/**
 * Application settings
 */
export interface ApplicationSettings {
  unknownSourcesEnabled: boolean;
  autoUpdateEnabled: boolean;
  notificationsEnabled: boolean;
  backgroundDataEnabled: boolean;
}

/**
 * Settings snapshot for export/import
 */
export interface SettingsSnapshot {
  settings: Map<string, any>;
  timestamp: Date;
}

/**
 * Serializable settings snapshot
 */
export interface SerializableSettingsSnapshot {
  settings: Record<string, any>;
  timestamp: string;
}

/**
 * Validation error
 */
export class SettingsValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SettingsValidationError';
  }
}

/**
 * Settings Manager interface
 */
export interface SettingsManager {
  getSetting(key: string): Promise<any>;
  setSetting(key: string, value: any): Promise<void>;
  resetToDefaults(): Promise<void>;
  exportSettings(): Promise<SettingsSnapshot>;
  importSettings(snapshot: SettingsSnapshot): Promise<void>;
  getCategory(category: SettingsCategory): Promise<any>;
  setCategory(category: SettingsCategory, settings: any): Promise<void>;
  validateDisplaySettings(settings: DisplaySettings): boolean;
  validateNetworkSettings(settings: NetworkSettings): boolean;
  validateStorageSettings(settings: StorageSettings, availableHostStorageMB: number): boolean;
}

/**
 * Default settings values
 */
const DEFAULT_SETTINGS: Map<string, any> = new Map([
  // Display settings
  ['display.brightness', 75],
  ['display.screenTimeout', 300],
  ['display.orientation', 'auto'],
  ['display.fontSize', 'medium'],
  ['display.darkMode', false],
  
  // Network settings
  ['network.wifiEnabled', true],
  ['network.mobileDataEnabled', false],
  ['network.airplaneMode', false],
  ['network.networkAdapter', 'default'],
  
  // Storage settings
  ['storage.totalStorageMB', 8192],
  ['storage.usedStorageMB', 0],
  ['storage.availableStorageMB', 8192],
  ['storage.sdCardEnabled', false],
  ['storage.sdCardSizeMB', 0],
  
  // Application settings
  ['applications.unknownSourcesEnabled', false],
  ['applications.autoUpdateEnabled', true],
  ['applications.notificationsEnabled', true],
  ['applications.backgroundDataEnabled', true],
  
  // System settings
  ['system.language', 'en-US'],
  ['system.timezone', 'UTC'],
  ['system.dateFormat', 'MM/DD/YYYY'],
  ['system.timeFormat', '12h']
]);

/**
 * Settings Manager implementation
 */
export class SettingsManagerImpl implements SettingsManager {
  private settings: Map<string, any> = new Map();
  private defaults: Map<string, any> = new Map();
  private persistencePath: string;
  private persistenceEnabled: boolean;

  constructor(persistencePath?: string) {
    // Initialize with default settings
    this.defaults = new Map(DEFAULT_SETTINGS);
    this.settings = new Map(this.defaults);
    
    // Set up persistence
    this.persistencePath = persistencePath || path.join(process.cwd(), 'data', 'settings.json');
    this.persistenceEnabled = !!persistencePath;
    
    // Load persisted settings if available
    if (this.persistenceEnabled) {
      this.loadSettings().catch(() => {
        // If loading fails, use defaults
      });
    }
  }

  /**
   * Get a single setting value
   * Requirement 3.1: Display all configurable settings
   */
  async getSetting(key: string): Promise<any> {
    return this.settings.get(key);
  }

  /**
   * Set a single setting value
   * Requirement 3.2: Apply changes immediately and persist across sessions
   */
  async setSetting(key: string, value: any): Promise<void> {
    this.settings.set(key, value);
    
    if (this.persistenceEnabled) {
      await this.persistSettings();
    }
  }

  /**
   * Reset all settings to factory defaults
   * Requirement 3.5: Restore all configuration values to factory defaults
   */
  async resetToDefaults(): Promise<void> {
    this.settings = new Map(this.defaults);
    
    if (this.persistenceEnabled) {
      await this.persistSettings();
    }
  }

  /**
   * Export settings snapshot
   */
  async exportSettings(): Promise<SettingsSnapshot> {
    return {
      settings: new Map(this.settings),
      timestamp: new Date()
    };
  }

  /**
   * Import settings from snapshot
   */
  async importSettings(snapshot: SettingsSnapshot): Promise<void> {
    this.settings = new Map(snapshot.settings);
    
    if (this.persistenceEnabled) {
      await this.persistSettings();
    }
  }

  /**
   * Get all settings for a category
   * Requirement 3.1: Display settings by category
   */
  async getCategory(category: SettingsCategory): Promise<any> {
    const categorySettings: any = {};
    const prefix = `${category}.`;
    
    for (const [key, value] of this.settings.entries()) {
      if (key.startsWith(prefix)) {
        const settingName = key.substring(prefix.length);
        categorySettings[settingName] = value;
      }
    }
    
    return categorySettings;
  }

  /**
   * Set all settings for a category
   * Requirement 3.2: Apply changes immediately
   */
  async setCategory(category: SettingsCategory, settings: any): Promise<void> {
    // Validate settings based on category
    switch (category) {
      case SettingsCategory.DISPLAY:
        if (!this.validateDisplaySettings(settings)) {
          throw new SettingsValidationError('Invalid display settings');
        }
        break;
      case SettingsCategory.NETWORK:
        if (!this.validateNetworkSettings(settings)) {
          throw new SettingsValidationError('Invalid network settings');
        }
        break;
      case SettingsCategory.STORAGE:
        // For storage validation, we need host storage info
        // This is a simplified check
        if (!this.validateStorageSettings(settings, Infinity)) {
          throw new SettingsValidationError('Invalid storage settings');
        }
        break;
    }
    
    // Apply settings
    const prefix = `${category}.`;
    for (const [key, value] of Object.entries(settings)) {
      await this.setSetting(`${prefix}${key}`, value);
    }
  }

  /**
   * Validate display settings
   * Requirement 3.2: Validate display configurations
   */
  validateDisplaySettings(settings: DisplaySettings): boolean {
    if (settings.brightness < 0 || settings.brightness > 100) {
      return false;
    }
    
    if (settings.screenTimeout < 0) {
      return false;
    }
    
    if (!['portrait', 'landscape', 'auto'].includes(settings.orientation)) {
      return false;
    }
    
    if (!['small', 'medium', 'large', 'extra-large'].includes(settings.fontSize)) {
      return false;
    }
    
    if (typeof settings.darkMode !== 'boolean') {
      return false;
    }
    
    return true;
  }

  /**
   * Validate network settings
   * Requirement 3.3: Validate network configurations
   */
  validateNetworkSettings(settings: NetworkSettings): boolean {
    if (typeof settings.wifiEnabled !== 'boolean') {
      return false;
    }
    
    if (typeof settings.mobileDataEnabled !== 'boolean') {
      return false;
    }
    
    if (typeof settings.airplaneMode !== 'boolean') {
      return false;
    }
    
    if (typeof settings.networkAdapter !== 'string' || settings.networkAdapter.length === 0) {
      return false;
    }
    
    // Validate proxy settings if provided
    if (settings.proxyHost !== undefined) {
      if (typeof settings.proxyHost !== 'string' || settings.proxyHost.length === 0) {
        return false;
      }
    }
    
    if (settings.proxyPort !== undefined) {
      if (typeof settings.proxyPort !== 'number' || settings.proxyPort < 1 || settings.proxyPort > 65535) {
        return false;
      }
    }
    
    return true;
  }

  /**
   * Validate storage settings
   * Requirement 3.4: Validate available host storage and apply allocation
   */
  validateStorageSettings(settings: StorageSettings, availableHostStorageMB: number): boolean {
    if (settings.totalStorageMB < 0) {
      return false;
    }
    
    if (settings.usedStorageMB < 0 || settings.usedStorageMB > settings.totalStorageMB) {
      return false;
    }
    
    if (settings.availableStorageMB < 0 || settings.availableStorageMB > settings.totalStorageMB) {
      return false;
    }
    
    // Check if requested storage exceeds available host storage
    const totalRequested = settings.totalStorageMB + (settings.sdCardEnabled ? settings.sdCardSizeMB : 0);
    if (totalRequested > availableHostStorageMB) {
      return false;
    }
    
    if (typeof settings.sdCardEnabled !== 'boolean') {
      return false;
    }
    
    if (settings.sdCardSizeMB < 0) {
      return false;
    }
    
    return true;
  }

  /**
   * Persist settings to disk
   * Requirement 3.2: Persist settings across sessions
   */
  private async persistSettings(): Promise<void> {
    if (!this.persistenceEnabled) {
      return;
    }

    try {
      // Convert Map to object for JSON serialization
      const settingsObj: Record<string, any> = {};
      this.settings.forEach((value, key) => {
        settingsObj[key] = value;
      });

      const snapshot: SerializableSettingsSnapshot = {
        settings: settingsObj,
        timestamp: new Date().toISOString()
      };

      // Ensure directory exists
      const dir = path.dirname(this.persistencePath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      // Write to file
      fs.writeFileSync(this.persistencePath, JSON.stringify(snapshot, null, 2), 'utf-8');
    } catch (error) {
      throw new Error(`Failed to persist settings: ${error}`);
    }
  }

  /**
   * Load settings from disk
   * Requirement 3.2: Persist settings across sessions
   */
  private async loadSettings(): Promise<void> {
    if (!this.persistenceEnabled) {
      return;
    }

    try {
      if (!fs.existsSync(this.persistencePath)) {
        return;
      }

      const data = fs.readFileSync(this.persistencePath, 'utf-8');
      const snapshot: SerializableSettingsSnapshot = JSON.parse(data);

      // Convert object back to Map
      this.settings = new Map(Object.entries(snapshot.settings));
    } catch (error) {
      throw new Error(`Failed to load settings: ${error}`);
    }
  }
}
