/**
 * Data models for usage tracking and preference engine
 */

export interface UsageStats {
  packageName: string;
  totalLaunchCount: number;
  totalUsageTime: number;
  lastUsedTime: Date;
  category: string;
  averageSessionDuration: number;
}

export interface UserProfile {
  topCategories: string[];
  usagePatterns: Map<string, UsageStats>;
  preferenceVector: number[];
}

export interface AppSuggestion {
  packageName: string;
  name: string;
  category: string;
  relevanceScore: number;
  reason: string;
}
