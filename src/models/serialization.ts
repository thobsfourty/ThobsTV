/**
 * JSON serialization and deserialization utilities for all data models
 */

import {
  EmulatorConfig,
  DeviceProfile,
  HardwareConfig,
  NetworkConfig,
} from './EmulatorConfig';
import {
  HomeScreenLayout,
  HomeScreenPage,
  HomeScreenItem,
} from './HomeScreenLayout';
import {
  PackageInfo,
  InstallResult,
} from './PackageInfo';
import {
  UsageStats,
  UserProfile,
  AppSuggestion,
} from './UsageStats';

/**
 * Serializable versions of data models (with Date as string)
 */
export interface SerializableEmulatorConfig extends Omit<EmulatorConfig, 'createdAt' | 'lastModified'> {
  createdAt: string;
  lastModified: string;
}

export interface SerializablePackageInfo extends Omit<PackageInfo, 'installTime' | 'updateTime'> {
  installTime: string;
  updateTime: string;
}

export interface SerializableInstallResult extends Omit<InstallResult, 'installTime'> {
  installTime: string;
}

export interface SerializableUsageStats extends Omit<UsageStats, 'lastUsedTime'> {
  lastUsedTime: string;
}

export interface SerializableUserProfile extends Omit<UserProfile, 'usagePatterns'> {
  usagePatterns: Record<string, SerializableUsageStats>;
}

/**
 * EmulatorConfig serialization
 */
export function serializeEmulatorConfig(config: EmulatorConfig): string {
  const serializable: SerializableEmulatorConfig = {
    ...config,
    createdAt: config.createdAt.toISOString(),
    lastModified: config.lastModified.toISOString(),
  };
  return JSON.stringify(serializable, null, 2);
}

export function deserializeEmulatorConfig(json: string): EmulatorConfig {
  const parsed: SerializableEmulatorConfig = JSON.parse(json);
  return {
    ...parsed,
    createdAt: new Date(parsed.createdAt),
    lastModified: new Date(parsed.lastModified),
  };
}

/**
 * HomeScreenLayout serialization
 */
export function serializeHomeScreenLayout(layout: HomeScreenLayout): string {
  return JSON.stringify(layout, null, 2);
}

export function deserializeHomeScreenLayout(json: string): HomeScreenLayout {
  return JSON.parse(json);
}

/**
 * PackageInfo serialization
 */
export function serializePackageInfo(packageInfo: PackageInfo): string {
  const serializable: SerializablePackageInfo = {
    ...packageInfo,
    installTime: packageInfo.installTime.toISOString(),
    updateTime: packageInfo.updateTime.toISOString(),
  };
  return JSON.stringify(serializable, null, 2);
}

export function deserializePackageInfo(json: string): PackageInfo {
  const parsed: SerializablePackageInfo = JSON.parse(json);
  return {
    ...parsed,
    installTime: new Date(parsed.installTime),
    updateTime: new Date(parsed.updateTime),
  };
}

/**
 * InstallResult serialization
 */
export function serializeInstallResult(result: InstallResult): string {
  const serializable: SerializableInstallResult = {
    ...result,
    installTime: result.installTime.toISOString(),
  };
  return JSON.stringify(serializable, null, 2);
}

export function deserializeInstallResult(json: string): InstallResult {
  const parsed: SerializableInstallResult = JSON.parse(json);
  return {
    ...parsed,
    installTime: new Date(parsed.installTime),
  };
}

/**
 * UsageStats serialization
 */
export function serializeUsageStats(stats: UsageStats): string {
  const serializable: SerializableUsageStats = {
    ...stats,
    lastUsedTime: stats.lastUsedTime.toISOString(),
  };
  return JSON.stringify(serializable, null, 2);
}

export function deserializeUsageStats(json: string): UsageStats {
  const parsed: SerializableUsageStats = JSON.parse(json);
  return {
    ...parsed,
    lastUsedTime: new Date(parsed.lastUsedTime),
  };
}

/**
 * UserProfile serialization
 */
export function serializeUserProfile(profile: UserProfile): string {
  const usagePatternsObj: Record<string, SerializableUsageStats> = {};
  profile.usagePatterns.forEach((stats, key) => {
    usagePatternsObj[key] = {
      ...stats,
      lastUsedTime: stats.lastUsedTime.toISOString(),
    };
  });

  const serializable: SerializableUserProfile = {
    topCategories: profile.topCategories,
    usagePatterns: usagePatternsObj,
    preferenceVector: profile.preferenceVector,
  };

  return JSON.stringify(serializable, null, 2);
}

export function deserializeUserProfile(json: string): UserProfile {
  const parsed: SerializableUserProfile = JSON.parse(json);
  
  const usagePatternsMap = new Map<string, UsageStats>();
  Object.entries(parsed.usagePatterns).forEach(([key, stats]) => {
    usagePatternsMap.set(key, {
      ...stats,
      lastUsedTime: new Date(stats.lastUsedTime),
    });
  });

  return {
    topCategories: parsed.topCategories,
    usagePatterns: usagePatternsMap,
    preferenceVector: parsed.preferenceVector,
  };
}

/**
 * AppSuggestion serialization (no Date fields, simple JSON)
 */
export function serializeAppSuggestion(suggestion: AppSuggestion): string {
  return JSON.stringify(suggestion, null, 2);
}

export function deserializeAppSuggestion(json: string): AppSuggestion {
  return JSON.parse(json);
}

/**
 * Batch serialization utilities
 */
export function serializePackageInfoArray(packages: PackageInfo[]): string {
  const serializable = packages.map(pkg => ({
    ...pkg,
    installTime: pkg.installTime.toISOString(),
    updateTime: pkg.updateTime.toISOString(),
  }));
  return JSON.stringify(serializable, null, 2);
}

export function deserializePackageInfoArray(json: string): PackageInfo[] {
  const parsed: SerializablePackageInfo[] = JSON.parse(json);
  return parsed.map(pkg => ({
    ...pkg,
    installTime: new Date(pkg.installTime),
    updateTime: new Date(pkg.updateTime),
  }));
}

export function serializeAppSuggestionArray(suggestions: AppSuggestion[]): string {
  return JSON.stringify(suggestions, null, 2);
}

export function deserializeAppSuggestionArray(json: string): AppSuggestion[] {
  return JSON.parse(json);
}
