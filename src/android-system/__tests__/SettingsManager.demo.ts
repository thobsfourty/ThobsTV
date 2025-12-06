/**
 * Demo script for SettingsManager
 * This demonstrates the functionality without running tests
 */

import {
  SettingsManagerImpl,
  SettingsCategory,
  DisplaySettings,
  NetworkSettings,
  StorageSettings,
} from '../SettingsManager';
import * as path from 'path';

async function demo() {
  console.log('=== SettingsManager Demo ===\n');

  // Create settings manager with persistence
  const settingsPath = path.join(__dirname, 'demo-settings.json');
  const manager = new SettingsManagerImpl(settingsPath);

  // 1. Get default settings
  console.log('1. Default brightness:', await manager.getSetting('display.brightness'));
  console.log('   Default wifi:', await manager.getSetting('network.wifiEnabled'));

  // 2. Set individual settings
  console.log('\n2. Setting brightness to 90...');
  await manager.setSetting('display.brightness', 90);
  console.log('   New brightness:', await manager.getSetting('display.brightness'));

  // 3. Get category settings
  console.log('\n3. Display category settings:');
  const displaySettings = await manager.getCategory(SettingsCategory.DISPLAY);
  console.log('   ', JSON.stringify(displaySettings, null, 2));

  // 4. Set category settings
  console.log('\n4. Updating display settings...');
  const newDisplaySettings: DisplaySettings = {
    brightness: 60,
    screenTimeout: 600,
    orientation: 'landscape',
    fontSize: 'large',
    darkMode: true,
  };
  await manager.setCategory(SettingsCategory.DISPLAY, newDisplaySettings);
  console.log('   Updated brightness:', await manager.getSetting('display.brightness'));
  console.log('   Updated orientation:', await manager.getSetting('display.orientation'));

  // 5. Validate settings
  console.log('\n5. Validating settings...');
  const validDisplay: DisplaySettings = {
    brightness: 75,
    screenTimeout: 300,
    orientation: 'auto',
    fontSize: 'medium',
    darkMode: false,
  };
  console.log('   Valid display settings:', manager.validateDisplaySettings(validDisplay));

  const invalidDisplay: DisplaySettings = {
    brightness: 150, // Invalid: > 100
    screenTimeout: 300,
    orientation: 'auto',
    fontSize: 'medium',
    darkMode: false,
  };
  console.log('   Invalid display settings:', manager.validateDisplaySettings(invalidDisplay));

  // 6. Network settings validation
  console.log('\n6. Network settings validation...');
  const validNetwork: NetworkSettings = {
    wifiEnabled: true,
    mobileDataEnabled: false,
    airplaneMode: false,
    networkAdapter: 'default',
    proxyHost: 'proxy.example.com',
    proxyPort: 8080,
  };
  console.log('   Valid network settings:', manager.validateNetworkSettings(validNetwork));

  // 7. Storage settings validation
  console.log('\n7. Storage settings validation...');
  const validStorage: StorageSettings = {
    totalStorageMB: 8192,
    usedStorageMB: 2048,
    availableStorageMB: 6144,
    sdCardEnabled: true,
    sdCardSizeMB: 4096,
  };
  console.log('   Valid storage (15GB host):', manager.validateStorageSettings(validStorage, 15000));
  console.log('   Valid storage (10GB host):', manager.validateStorageSettings(validStorage, 10000));

  // 8. Export settings
  console.log('\n8. Exporting settings...');
  const snapshot = await manager.exportSettings();
  console.log('   Snapshot timestamp:', snapshot.timestamp);
  console.log('   Snapshot has', snapshot.settings.size, 'settings');

  // 9. Reset to defaults
  console.log('\n9. Resetting to defaults...');
  await manager.resetToDefaults();
  console.log('   Brightness after reset:', await manager.getSetting('display.brightness'));
  console.log('   Orientation after reset:', await manager.getSetting('display.orientation'));

  // 10. Import settings
  console.log('\n10. Importing previous snapshot...');
  await manager.importSettings(snapshot);
  console.log('    Brightness after import:', await manager.getSetting('display.brightness'));
  console.log('    Orientation after import:', await manager.getSetting('display.orientation'));

  // 11. Test persistence
  console.log('\n11. Testing persistence...');
  await manager.setSetting('display.brightness', 85);
  console.log('    Set brightness to 85');
  
  const newManager = new SettingsManagerImpl(settingsPath);
  console.log('    New manager instance brightness:', await newManager.getSetting('display.brightness'));

  console.log('\n=== Demo Complete ===');
}

// Run demo if executed directly
if (require.main === module) {
  demo().catch(console.error);
}

export { demo };
