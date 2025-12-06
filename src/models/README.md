# Data Models and Serialization

This directory contains all core data models for the Android Emulator and their JSON serialization/deserialization utilities.

## Data Models

### EmulatorConfig
Complete configuration for an emulator instance including device profile, hardware settings, and network configuration.

**Fields:**
- `id`: Unique identifier
- `name`: Display name
- `androidVersion`: Android OS version (e.g., "13.0")
- `apiLevel`: Android API level (e.g., 33)
- `deviceProfile`: Device characteristics (screen, DPI, TV mode)
- `hardware`: CPU, memory, storage, GPU settings
- `network`: Network configuration
- `createdAt`: Creation timestamp
- `lastModified`: Last modification timestamp

### DeviceProfile
Physical device characteristics.

**Fields:**
- `name`: Device name (e.g., "Pixel 6")
- `screenWidth`: Screen width in pixels
- `screenHeight`: Screen height in pixels
- `dpi`: Screen density
- `isTV`: Whether this is an Android TV device
- `hasPhysicalKeyboard`: Keyboard availability

### HardwareConfig
Virtual hardware resource allocation.

**Fields:**
- `cpuCores`: Number of CPU cores
- `memoryMB`: RAM in megabytes
- `storageMB`: Storage in megabytes
- `gpuEnabled`: GPU acceleration enabled
- `gpuMode`: GPU mode ('auto' | 'host' | 'software')

### PackageInfo
Information about an installed Android package.

**Fields:**
- `packageName`: Unique package identifier
- `versionName`: Human-readable version
- `versionCode`: Numeric version code
- `installLocation`: Installation path
- `installTime`: Installation timestamp
- `updateTime`: Last update timestamp
- `permissions`: Required permissions array
- `isSystemApp`: System app flag
- `isTVApp`: Android TV app flag

### InstallResult
Result of a package installation operation.

**Fields:**
- `success`: Installation success flag
- `packageName`: Package identifier
- `errorMessage`: Error description (if failed)
- `installTime`: Installation timestamp

### HomeScreenLayout
Complete home screen configuration with multiple pages.

**Fields:**
- `pages`: Array of home screen pages
- `currentPage`: Active page index
- `gridRows`: Number of grid rows
- `gridColumns`: Number of grid columns

### HomeScreenPage
Single page of the home screen.

**Fields:**
- `pageIndex`: Page number
- `items`: Array of items on this page

### HomeScreenItem
Individual item on the home screen (app, widget, or folder).

**Fields:**
- `id`: Unique item identifier
- `type`: Item type ('app' | 'widget' | 'folder')
- `position`: Grid position
- `size`: Grid size
- `data`: Item-specific data (AppShortcut | Widget | Folder)

### UsageStats
Application usage statistics for preference tracking.

**Fields:**
- `packageName`: Package identifier
- `totalLaunchCount`: Total number of launches
- `totalUsageTime`: Total usage time in milliseconds
- `lastUsedTime`: Last usage timestamp
- `category`: App category
- `averageSessionDuration`: Average session length in milliseconds

### UserProfile
User preference profile based on usage patterns.

**Fields:**
- `topCategories`: Most used categories
- `usagePatterns`: Map of package name to usage stats
- `preferenceVector`: Numerical preference representation

### AppSuggestion
Application suggestion based on user preferences.

**Fields:**
- `packageName`: Suggested package identifier
- `name`: App name
- `category`: App category
- `relevanceScore`: Relevance score (0-1)
- `reason`: Explanation for suggestion

## Serialization

All data models support JSON serialization and deserialization. Date objects are automatically converted to ISO 8601 strings during serialization and restored during deserialization.

### Usage Examples

#### EmulatorConfig
```typescript
import { EmulatorConfig, serializeEmulatorConfig, deserializeEmulatorConfig } from './models';

const config: EmulatorConfig = {
  id: 'emulator-1',
  name: 'My Emulator',
  // ... other fields
  createdAt: new Date(),
  lastModified: new Date(),
};

// Serialize to JSON string
const json = serializeEmulatorConfig(config);

// Deserialize back to object
const restored = deserializeEmulatorConfig(json);
// restored.createdAt is a Date object
```

#### PackageInfo
```typescript
import { PackageInfo, serializePackageInfo, deserializePackageInfo } from './models';

const pkg: PackageInfo = {
  packageName: 'com.example.app',
  versionName: '1.0.0',
  // ... other fields
  installTime: new Date(),
  updateTime: new Date(),
};

const json = serializePackageInfo(pkg);
const restored = deserializePackageInfo(json);
```

#### HomeScreenLayout
```typescript
import { HomeScreenLayout, serializeHomeScreenLayout, deserializeHomeScreenLayout } from './models';

const layout: HomeScreenLayout = {
  pages: [/* ... */],
  currentPage: 0,
  gridRows: 5,
  gridColumns: 4,
};

const json = serializeHomeScreenLayout(layout);
const restored = deserializeHomeScreenLayout(json);
```

#### UserProfile
```typescript
import { UserProfile, UsageStats, serializeUserProfile, deserializeUserProfile } from './models';

const usagePatterns = new Map<string, UsageStats>();
usagePatterns.set('com.example.app', {
  packageName: 'com.example.app',
  totalLaunchCount: 10,
  totalUsageTime: 1000000,
  lastUsedTime: new Date(),
  category: 'productivity',
  averageSessionDuration: 100000,
});

const profile: UserProfile = {
  topCategories: ['productivity'],
  usagePatterns,
  preferenceVector: [0.6, 0.3, 0.1],
};

const json = serializeUserProfile(profile);
const restored = deserializeUserProfile(json);
// restored.usagePatterns is a Map with Date objects
```

### Batch Operations

For arrays of data:

```typescript
import { 
  serializePackageInfoArray, 
  deserializePackageInfoArray,
  serializeAppSuggestionArray,
  deserializeAppSuggestionArray,
} from './models';

// Serialize/deserialize arrays
const packages: PackageInfo[] = [/* ... */];
const json = serializePackageInfoArray(packages);
const restored = deserializePackageInfoArray(json);

const suggestions: AppSuggestion[] = [/* ... */];
const suggestionsJson = serializeAppSuggestionArray(suggestions);
const restoredSuggestions = deserializeAppSuggestionArray(suggestionsJson);
```

## Implementation Notes

### Date Handling
All Date objects are serialized to ISO 8601 strings and automatically restored during deserialization. This ensures proper round-trip serialization.

### Map Handling
The `UserProfile.usagePatterns` Map is converted to a plain object during serialization and restored to a Map during deserialization.

### Type Safety
All serialization functions maintain full TypeScript type safety. The serialized format uses intermediate types (e.g., `SerializableEmulatorConfig`) that represent the JSON structure with Date fields as strings.

### Error Handling
Deserialization functions will throw errors if:
- JSON is malformed
- Required fields are missing
- Date strings are invalid

Always wrap deserialization calls in try-catch blocks when handling untrusted input.

## Testing

Unit tests are provided in `__tests__/serialization.test.ts` covering:
- Round-trip serialization for all data models
- Date preservation
- Map preservation
- Array serialization
- Error cases

Run tests with:
```bash
npm test
```

## Requirements Validation

This implementation satisfies the following requirements:
- **Requirement 1.3**: EmulatorConfig with resource allocation
- **Requirement 2.1**: HomeScreenLayout with icon persistence
- **Requirement 2.5**: Multi-page home screen configuration
- **Requirement 4.1**: UsageStats for tracking application usage
