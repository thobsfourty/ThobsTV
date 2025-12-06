/**
 * Demo script for PlayStoreClient
 * 
 * This demonstrates the complete Play Store integration workflow:
 * 1. Authentication with Google services
 * 2. Searching for applications
 * 3. Retrieving app details
 * 4. Downloading APKs with progress tracking
 * 5. Verifying APK signatures
 * 6. Checking for updates
 */

import { PlayStoreClientImpl, GoogleCredentials, ProgressCallback } from '../PlayStoreClient';
import { PackageInfo } from '../../models';

async function demoPlayStoreClient() {
  console.log('=== Play Store Client Demo ===\n');

  // Initialize the client
  const client = new PlayStoreClientImpl('./demo-cache/downloads');
  console.log('✓ PlayStoreClient initialized\n');

  // Step 1: Authenticate with Google services (Requirement 5.1)
  console.log('Step 1: Authenticating with Google services...');
  const credentials: GoogleCredentials = {
    email: 'demo@example.com',
    token: 'demo-auth-token-12345'
  };

  try {
    await client.authenticate(credentials);
    console.log('✓ Authentication successful');
    console.log(`  Authenticated as: ${credentials.email}\n`);
  } catch (error) {
    console.error('✗ Authentication failed:', error);
    return;
  }

  // Step 2: Search for applications (Requirement 5.2)
  console.log('Step 2: Searching for applications...');
  const searchQuery = 'productivity';
  const searchResults = await client.search(searchQuery);
  console.log(`✓ Found ${searchResults.length} results for "${searchQuery}"`);
  searchResults.forEach((result, index) => {
    console.log(`  ${index + 1}. ${result.name}`);
    console.log(`     Package: ${result.packageName}`);
    console.log(`     Developer: ${result.developer}`);
    console.log(`     Rating: ${result.rating}/5.0`);
  });
  console.log();

  // Step 3: Get detailed information about an app (Requirement 5.2)
  console.log('Step 3: Retrieving app details...');
  const packageName = searchResults[0].packageName;
  const appDetails = await client.getAppDetails(packageName);
  console.log(`✓ Retrieved details for ${appDetails.name}`);
  console.log(`  Package: ${appDetails.packageName}`);
  console.log(`  Version: ${appDetails.version}`);
  console.log(`  Size: ${(appDetails.size / (1024 * 1024)).toFixed(2)} MB`);
  console.log(`  Rating: ${appDetails.rating}/5.0`);
  console.log(`  Description: ${appDetails.description.substring(0, 100)}...`);
  console.log(`  Screenshots: ${appDetails.screenshots.length} available\n`);

  // Step 4: Download APK with progress tracking (Requirement 5.3)
  console.log('Step 4: Downloading APK...');
  const progressCallback: ProgressCallback = (downloaded, total) => {
    const percentage = ((downloaded / total) * 100).toFixed(1);
    const downloadedMB = (downloaded / (1024 * 1024)).toFixed(2);
    const totalMB = (total / (1024 * 1024)).toFixed(2);
    process.stdout.write(`\r  Progress: ${percentage}% (${downloadedMB}/${totalMB} MB)`);
  };

  const apkPath = await client.downloadApp(packageName, progressCallback);
  console.log('\n✓ Download complete');
  console.log(`  APK saved to: ${apkPath}\n`);

  // Step 5: Verify APK signature (Requirement 5.3)
  console.log('Step 5: Verifying APK signature...');
  const isValid = await client.verifyApkSignature(apkPath);
  if (isValid) {
    console.log('✓ APK signature verified successfully\n');
  } else {
    console.log('✗ APK signature verification failed\n');
    return;
  }

  // Step 6: Register some installed packages for update checking
  console.log('Step 6: Registering installed packages...');
  const installedPackages: PackageInfo[] = [
    {
      packageName: 'com.example.app1',
      versionName: '1.0.0',
      versionCode: 1,
      installLocation: '/data/app/com.example.app1',
      installTime: new Date(),
      updateTime: new Date(),
      permissions: ['android.permission.INTERNET'],
      isSystemApp: false,
      isTVApp: false
    },
    {
      packageName: 'com.example.app2',
      versionName: '2.5.0',
      versionCode: 25,
      installLocation: '/data/app/com.example.app2',
      installTime: new Date(),
      updateTime: new Date(),
      permissions: ['android.permission.CAMERA'],
      isSystemApp: false,
      isTVApp: false
    }
  ];

  installedPackages.forEach(pkg => {
    client.registerInstalledPackage(pkg);
    console.log(`  ✓ Registered ${pkg.packageName} v${pkg.versionName}`);
  });
  console.log();

  // Step 7: Check for updates (Requirement 5.5)
  console.log('Step 7: Checking for updates...');
  const updates = await client.checkUpdates();
  if (updates.length > 0) {
    console.log(`✓ Found ${updates.length} update(s) available:`);
    updates.forEach((update, index) => {
      console.log(`  ${index + 1}. ${update.packageName}`);
      console.log(`     Current: ${update.currentVersion} → Available: ${update.availableVersion}`);
      console.log(`     Update size: ${(update.updateSize / (1024 * 1024)).toFixed(2)} MB`);
    });
  } else {
    console.log('✓ All applications are up to date');
  }
  console.log();

  // Summary
  console.log('=== Demo Complete ===');
  console.log('The PlayStoreClient successfully demonstrated:');
  console.log('  ✓ Google authentication (Requirement 5.1)');
  console.log('  ✓ App search and details retrieval (Requirement 5.2)');
  console.log('  ✓ APK download with progress tracking (Requirement 5.3)');
  console.log('  ✓ APK signature verification (Requirement 5.3)');
  console.log('  ✓ Update checking mechanism (Requirement 5.5)');
}

// Run the demo
if (require.main === module) {
  demoPlayStoreClient().catch(console.error);
}

export { demoPlayStoreClient };
