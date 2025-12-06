/**
 * Preference Engine - Analyzes usage patterns and generates suggestions
 */

import { UserProfile, AppSuggestion, UsageStats } from '../models';

export interface PreferenceEngine {
  trackUsage(packageName: string, duration: number, category: string): void;
  analyzePreferences(): Promise<UserProfile>;
  generateSuggestions(count: number): Promise<AppSuggestion[]>;
  provideFeedback(packageName: string, accepted: boolean): void;
  getRelevanceScore(packageName: string): number;
}

export class PreferenceEngineImpl implements PreferenceEngine {
  private usageData: Map<string, UsageStats> = new Map();
  private feedbackData: Map<string, { accepted: boolean; count: number }> = new Map();
  private categoryWeights: Map<string, number> = new Map();
  private availableApps: AppSuggestion[] = [];

  constructor(availableApps: AppSuggestion[] = []) {
    this.availableApps = availableApps;
  }

  /**
   * Track application usage
   * Requirements: 4.1 - Track usage frequency, duration, and categories
   */
  trackUsage(packageName: string, duration: number, category: string): void {
    const existing = this.usageData.get(packageName);
    
    if (existing) {
      // Update existing usage stats
      const newLaunchCount = existing.totalLaunchCount + 1;
      const newTotalTime = existing.totalUsageTime + duration;
      
      this.usageData.set(packageName, {
        packageName,
        totalLaunchCount: newLaunchCount,
        totalUsageTime: newTotalTime,
        lastUsedTime: new Date(),
        category,
        averageSessionDuration: newTotalTime / newLaunchCount
      });
    } else {
      // Create new usage stats
      this.usageData.set(packageName, {
        packageName,
        totalLaunchCount: 1,
        totalUsageTime: duration,
        lastUsedTime: new Date(),
        category,
        averageSessionDuration: duration
      });
    }

    // Update category weights for preference learning
    this.updateCategoryWeight(category, 1);
  }

  /**
   * Analyze user preferences from usage patterns
   * Requirements: 4.1 - Generate user profile from usage patterns
   */
  async analyzePreferences(): Promise<UserProfile> {
    // Calculate category frequencies
    const categoryFrequency = new Map<string, number>();
    
    for (const stats of this.usageData.values()) {
      const current = categoryFrequency.get(stats.category) || 0;
      categoryFrequency.set(stats.category, current + stats.totalLaunchCount);
    }

    // Sort categories by frequency
    const sortedCategories = Array.from(categoryFrequency.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([category]) => category);

    // Generate preference vector (normalized category weights)
    const preferenceVector = this.generatePreferenceVector(sortedCategories);

    return {
      topCategories: sortedCategories,
      usagePatterns: new Map(this.usageData),
      preferenceVector
    };
  }

  /**
   * Generate application suggestions based on user preferences
   * Requirements: 4.3 - Present applications from same categories as frequently used apps
   */
  async generateSuggestions(count: number): Promise<AppSuggestion[]> {
    const profile = await this.analyzePreferences();
    
    if (profile.topCategories.length === 0) {
      return [];
    }

    // Filter out already installed apps
    const installedPackages = new Set(this.usageData.keys());
    const candidateApps = this.availableApps.filter(
      app => !installedPackages.has(app.packageName)
    );

    // Calculate relevance scores for each candidate
    const scoredApps = candidateApps.map(app => {
      const relevanceScore = this.calculateRelevanceScore(app, profile);
      return {
        ...app,
        relevanceScore,
        reason: this.generateReason(app, profile)
      };
    });

    // Sort by relevance score and return top N
    return scoredApps
      .sort((a, b) => b.relevanceScore - a.relevanceScore)
      .slice(0, count);
  }

  /**
   * Provide feedback on suggestions
   * Requirements: 4.4 - Dismissal reduces similar suggestions
   * Requirements: 4.5 - Installation reinforces preferences
   */
  provideFeedback(packageName: string, accepted: boolean): void {
    const existing = this.feedbackData.get(packageName);
    
    if (existing) {
      this.feedbackData.set(packageName, {
        accepted,
        count: existing.count + 1
      });
    } else {
      this.feedbackData.set(packageName, {
        accepted,
        count: 1
      });
    }

    // Find the app to get its category
    const app = this.availableApps.find(a => a.packageName === packageName);
    if (app) {
      // Adjust category weight based on feedback
      const adjustment = accepted ? 2 : -1;
      this.updateCategoryWeight(app.category, adjustment);
    }
  }

  /**
   * Get relevance score for a specific package
   */
  getRelevanceScore(packageName: string): number {
    const app = this.availableApps.find(a => a.packageName === packageName);
    if (!app) {
      return 0;
    }

    // Get category weight
    const categoryWeight = this.categoryWeights.get(app.category) || 0;
    
    // Check feedback history
    const feedback = this.feedbackData.get(packageName);
    const feedbackModifier = feedback 
      ? (feedback.accepted ? 1.5 : 0.5)
      : 1.0;

    return categoryWeight * feedbackModifier;
  }

  /**
   * Calculate relevance score for an app based on user profile
   */
  private calculateRelevanceScore(app: AppSuggestion, profile: UserProfile): number {
    // Base score from category ranking
    const categoryIndex = profile.topCategories.indexOf(app.category);
    let score = 0;

    if (categoryIndex !== -1) {
      // Higher score for top categories (inverse of index)
      score = (profile.topCategories.length - categoryIndex) / profile.topCategories.length;
    }

    // Apply category weight
    const categoryWeight = this.categoryWeights.get(app.category) || 0;
    score *= (1 + categoryWeight / 10);

    // Apply feedback modifier
    const feedback = this.feedbackData.get(app.packageName);
    if (feedback) {
      score *= feedback.accepted ? 1.5 : 0.3;
    }

    return Math.max(0, Math.min(1, score)); // Normalize to [0, 1]
  }

  /**
   * Generate reason for suggestion
   */
  private generateReason(app: AppSuggestion, profile: UserProfile): string {
    const categoryIndex = profile.topCategories.indexOf(app.category);
    
    if (categoryIndex === 0) {
      return `Based on your frequent use of ${app.category} apps`;
    } else if (categoryIndex > 0) {
      return `You might like this ${app.category} app`;
    }
    
    return `Popular in ${app.category}`;
  }

  /**
   * Update category weight for preference learning
   */
  private updateCategoryWeight(category: string, adjustment: number): void {
    const current = this.categoryWeights.get(category) || 0;
    this.categoryWeights.set(category, current + adjustment);
  }

  /**
   * Generate preference vector from categories
   */
  private generatePreferenceVector(categories: string[]): number[] {
    if (categories.length === 0) {
      return [];
    }

    // Create a normalized vector based on category weights
    const weights = categories.map(cat => this.categoryWeights.get(cat) || 0);
    const maxWeight = Math.max(...weights, 1);
    
    return weights.map(w => w / maxWeight);
  }

  /**
   * Set available apps for suggestions
   */
  setAvailableApps(apps: AppSuggestion[]): void {
    this.availableApps = apps;
  }

  /**
   * Get current usage data (for testing/debugging)
   */
  getUsageData(): Map<string, UsageStats> {
    return new Map(this.usageData);
  }

  /**
   * Get feedback data (for testing/debugging)
   */
  getFeedbackData(): Map<string, { accepted: boolean; count: number }> {
    return new Map(this.feedbackData);
  }

  /**
   * Clear all data (for testing)
   */
  clear(): void {
    this.usageData.clear();
    this.feedbackData.clear();
    this.categoryWeights.clear();
  }
}
