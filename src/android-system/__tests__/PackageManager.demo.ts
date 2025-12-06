/**
 * Demo: PackageManager Usage Examples
 * 
 * This file demonstrates how to use the PackageManager to:
 * - Install APK packages
 * - Verify APK signatures
 * - Detect Android TV apps
 * - Update packages
 * - Uninstall packages
 * - Persist package registry
 */

import { PackageManagerImpl } from '../PackageManager';
import * as fs from 'fs';
import * as path from 'path';
import { promisify } from 'util';

const writeFile = promisify(fs.writeFile);
const mkdir = promisify(fs.mkdir);

async function demo() {
  console.log('=== PackageManager Demo ===\n');

  // Initialize PackageManager with a data directory
  const dataDir = './demo-data/packages';
  const packageManager = new PackageManagerImpl(dataDir);
  
  // Wait for initialization
  await new Promise(resolve => setTimeout(resolve, 100));

  console.log('1. Creating mock APK files...');
  
  // Create demo directory
  const demoDir = './demo-data/apks';
  await mkdir(demoDir, { recursive: true });

  // Helper to create mock APK
  async function createMockAPK(
    packageName: string,
    versionName: string,
    versionCode: number,
    isTVApp: boolean = false
  ): Promise<string> {
    const filename = `${packageName}-${versionName}-${versionCode}.apk`;
    const apkPath = path.join(demoDir, filename);

    // Create a mock APK with ZIP signature and metadata
    const zipHeader = Buffer.from([0x50, 0x4B, 0x03, 0x04]); // PK\x03\x04
    
    let content = 'META-INF/CERT.RSA\n';
    content += 'AndroidManifest.xml\n';
    content += `package="${packageName}"\n`;
    content += `versionName="${versionName}"\n`;
    content += `versionCode="${versionCode}"\n`;
    content += 'android.permission.INTERNET\n';
    
    if (isTVApp) {
      content += 'android.intent.category.LEANBACK_LAUNCHER\n';
      content += 'android.software.leanback\n';
    }

    const contentBuffer = Buffer.from(content, 'utf-8');
    const apkData = Buffer.concat([zipHeader, contentBuffer]);

    await writeFile(apkPath, apkData);
    return apkPath;
  }

  // Create sample APKs
  const standardAppPath = await createMockAPK('com.example.app', '1.0.0', 1, false);
  const tvAppPath = await createMockAPK('com.example.tvapp', '1.0.0', 1, true);
  const updateAppPath = await createMockAPK('com.example.app', '2.0.0', 2, false);

  console.log('   ✓ Created standard app APK');
  console.log('   ✓ Created TV app APK');
  console.log('   ✓ Created update APK\n');

  // 2. Verify signatures
  console.log('2. Verifying APK signatures...');
  const isStandardValid = await packageManager.verifySignature(standardAppPath);
  const isTVValid = await packageManager.verifySignature(tvAppPath);
  console.log(`   Standard app signature valid: ${isStandardValid}`);
  console.log(`   TV app signature valid: ${isTVValid}\n`);

  // 3. Install packages
  console.log('3. Installing packages...');
  
  const installResult1 = await packageManager.installPackage(standardAppPath);
  console.log(`   Standard app: ${installResult1.success ? '✓ Installed' : '✗ Failed'}`);
  if (!installResult1.success) {
    console.log(`      Error: ${installResult1.errorMessage}`);
  }

  const installResult2 = await packageManager.installPackage(tvAppPath);
  console.log(`   TV app: ${installResult2.success ? '✓ Installed' : '✗ Failed'}`);
  if (!installResult2.success) {
    console.log(`      Error: ${installResult2.errorMessage}`);
  }
  console.log();

  // 4. List installed packages
  console.log('4. Listing installed packages...');
  let packages = await packageManager.getInstalledPackages();
  console.log(`   Total packages: ${packages.length}`);
  packages.forEach(pkg => {
    console.log(`   - ${pkg.packageName} v${pkg.versionName} (${pkg.isTVApp ? 'TV App' : 'Standard App'})`);
    console.log(`     Installed: ${pkg.installTime.toISOString()}`);
    console.log(`     Permissions: ${pkg.permissions.join(', ')}`);
  });
  console.log();

  // 5. Update a package
  console.log('5. Updating package...');
  try {
    await packageManager.updatePackage('com.example.app', updateAppPath);
    console.log('   ✓ Package updated successfully');
    
    packages = await packageManager.getInstalledPackages();
    const updated = packages.find(p => p.packageName === 'com.example.app');
    if (updated) {
      console.log(`   New version: ${updated.versionName} (code: ${updated.versionCode})`);
      console.log(`   Install time preserved: ${updated.installTime.toISOString()}`);
      console.log(`   Update time: ${updated.updateTime.toISOString()}`);
    }
  } catch (error) {
    console.log(`   ✗ Update failed: ${error}`);
  }
  console.log();

  // 6. Attempt to install duplicate
  console.log('6. Attempting to install duplicate package...');
  const duplicateResult = await packageManager.installPackage(standardAppPath);
  console.log(`   Result: ${duplicateResult.success ? '✓ Installed' : '✗ Rejected'}`);
  if (!duplicateResult.success) {
    console.log(`   Expected error: ${duplicateResult.errorMessage}`);
  }
  console.log();

  // 7. Uninstall a package
  console.log('7. Uninstalling package...');
  try {
    await packageManager.uninstallPackage('com.example.tvapp');
    console.log('   ✓ Package uninstalled successfully');
    
    packages = await packageManager.getInstalledPackages();
    console.log(`   Remaining packages: ${packages.length}`);
  } catch (error) {
    console.log(`   ✗ Uninstall failed: ${error}`);
  }
  console.log();

  // 8. Demonstrate persistence
  console.log('8. Testing persistence...');
  console.log('   Creating new PackageManager instance with same data directory...');
  const newPackageManager = new PackageManagerImpl(dataDir);
  await new Promise(resolve => setTimeout(resolve, 100));
  
  const persistedPackages = await newPackageManager.getInstalledPackages();
  console.log(`   ✓ Loaded ${persistedPackages.length} package(s) from registry`);
  persistedPackages.forEach(pkg => {
    console.log(`   - ${pkg.packageName} v${pkg.versionName}`);
  });
  console.log();

  console.log('=== Demo Complete ===');
  console.log('\nKey Features Demonstrated:');
  console.log('✓ APK signature verification');
  console.log('✓ Package installation with metadata extraction');
  console.log('✓ Android TV app detection');
  console.log('✓ Package updates with version validation');
  console.log('✓ Package uninstallation');
  console.log('✓ Registry persistence across instances');
  console.log('✓ Duplicate installation prevention');
}

// Run demo if executed directly
if (require.main === module) {
  demo().catch(console.error);
}

export { demo };
