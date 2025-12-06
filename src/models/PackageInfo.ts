/**
 * Data models for Android package management
 */

export interface PackageInfo {
  packageName: string;
  versionName: string;
  versionCode: number;
  installLocation: string;
  installTime: Date;
  updateTime: Date;
  permissions: string[];
  isSystemApp: boolean;
  isTVApp: boolean;
}

export interface InstallResult {
  success: boolean;
  packageName: string;
  errorMessage?: string;
  installTime: Date;
}

export interface AppDetails {
  packageName: string;
  name: string;
  description: string;
  version: string;
  size: number;
  rating: number;
  screenshots: string[];
}

export interface UpdateInfo {
  packageName: string;
  currentVersion: string;
  availableVersion: string;
  updateSize: number;
}
