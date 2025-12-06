/**
 * Unit tests for PreferenceEngine
 */

import { PreferenceEngineImpl } from '../PreferenceEngine';
import { AppSuggestion } from '../../models';

describe('PreferenceEngine', () => {
  let engine: PreferenceEngineImpl;
  let mockApps: AppSuggestion[];

  beforeEach(() => {
    mockApps = [
      {
        packageName: 'com.example.game1',
        name: 'Game 1',
        category: 'Games',
        relevanceScore: 0,
        reason: ''
      },
      {
        packageName: 'com.example.game2',
        name: 'Game 2',
        category: 'Games',
        relevanceScore: 0,
        reason: ''
      },
      {
        packageName: 'com.example.productivity1',
        name: 'Productivity 1',
        category: 'Productivity',
        relevanceScore: 0,
        reason: ''
      },
      {
        packageName: 'com.example.social1',
        name: 'Social 1',
        category: 'Social',
        relevanceScore: 0,
        reason: ''
      }
    ];

    engine = new PreferenceEngineImpl(mockApps);
  });

  describe('trackUsage', () => {
    it('should track new application usage', () => {
      engine.trackUsage('com.test.app', 300, 'Games');
      
      const usageData = engine.getUsageData();
      const stats = usageData.get('com.test.app');
      
      expect(stats).toBeDefined();
      expect(stats?.packageName).toBe('com.test.app');
      expect(stats?.totalLaunchCount).toBe(1);
      expect(stats?.totalUsageTime).toBe(300);
      expect(stats?.category).toBe('Games');
      expect(stats?.averageSessionDuration).toBe(300);
    });

    it('should update existing application usage', () => {
      engine.trackUsage('com.test.app', 300, 'Games');
      engine.trackUsage('com.test.app', 500, 'Games');
      
      const usageData = engine.getUsageData();
      const stats = usageData.get('com.test.app');
      
      expect(stats?.totalLaunchCount).toBe(2);
      expect(stats?.totalUsageTime).toBe(800);
      expect(stats?.averageSessionDuration).toBe(400);
    });

    it('should track multiple applications', () => {
      engine.trackUsage('com.test.app1', 300, 'Games');
      engine.trackUsage('com.test.app2', 500, 'Productivity');
      
      const usageData = engine.getUsageData();
      
      expect(usageData.size).toBe(2);
      expect(usageData.get('com.test.app1')?.category).toBe('Games');
      expect(usageData.get('com.test.app2')?.category).toBe('Productivity');
    });
  });

  describe('analyzePreferences', () => {
    it('should return empty profile when no usage data', async () => {
      const profile = await engine.analyzePreferences();
      
      expect(profile.topCategories).toEqual([]);
      expect(profile.usagePatterns.size).toBe(0);
      expect(profile.preferenceVector).toEqual([]);
    });

    it('should identify top categories from usage', async () => {
      engine.trackUsage('com.game1', 300, 'Games');
      engine.trackUsage('com.game2', 400, 'Games');
      engine.trackUsage('com.prod1', 200, 'Productivity');
      
      const profile = await engine.analyzePreferences();
      
      expect(profile.topCategories[0]).toBe('Games');
      expect(profile.topCategories).toContain('Productivity');
    });

    it('should include usage patterns in profile', async () => {
      engine.trackUsage('com.game1', 300, 'Games');
      
      const profile = await engine.analyzePreferences();
      
      expect(profile.usagePatterns.size).toBe(1);
      expect(profile.usagePatterns.get('com.game1')).toBeDefined();
    });
  });

  describe('generateSuggestions', () => {
    it('should return empty array when no usage data', async () => {
      const suggestions = await engine.generateSuggestions(5);
      
      expect(suggestions).toEqual([]);
    });

    it('should suggest apps from frequently used categories', async () => {
      // Track usage in Games category
      engine.trackUsage('com.installed.game', 300, 'Games');
      engine.trackUsage('com.installed.game', 400, 'Games');
      
      const suggestions = await engine.generateSuggestions(5);
      
      // Should suggest games since that's the top category
      const gamesSuggestions = suggestions.filter(s => s.category === 'Games');
      expect(gamesSuggestions.length).toBeGreaterThan(0);
    });

    it('should not suggest already installed apps', async () => {
      engine.trackUsage('com.example.game1', 300, 'Games');
      
      const suggestions = await engine.generateSuggestions(5);
      
      // Should not suggest com.example.game1 since it's "installed"
      expect(suggestions.find(s => s.packageName === 'com.example.game1')).toBeUndefined();
    });

    it('should limit suggestions to requested count', async () => {
      engine.trackUsage('com.installed.game', 300, 'Games');
      
      const suggestions = await engine.generateSuggestions(2);
      
      expect(suggestions.length).toBeLessThanOrEqual(2);
    });

    it('should include relevance scores and reasons', async () => {
      engine.trackUsage('com.installed.game', 300, 'Games');
      
      const suggestions = await engine.generateSuggestions(5);
      
      if (suggestions.length > 0) {
        expect(suggestions[0].relevanceScore).toBeGreaterThan(0);
        expect(suggestions[0].reason).toBeTruthy();
      }
    });
  });

  describe('provideFeedback', () => {
    it('should record positive feedback', () => {
      engine.provideFeedback('com.example.game1', true);
      
      const feedback = engine.getFeedbackData();
      const appFeedback = feedback.get('com.example.game1');
      
      expect(appFeedback).toBeDefined();
      expect(appFeedback?.accepted).toBe(true);
      expect(appFeedback?.count).toBe(1);
    });

    it('should record negative feedback', () => {
      engine.provideFeedback('com.example.game1', false);
      
      const feedback = engine.getFeedbackData();
      const appFeedback = feedback.get('com.example.game1');
      
      expect(appFeedback?.accepted).toBe(false);
    });

    it('should increase category weight on positive feedback', async () => {
      // Track some usage to establish baseline
      engine.trackUsage('com.installed.game', 300, 'Games');
      
      // Get initial suggestions
      const before = await engine.generateSuggestions(5);
      const beforeScore = before.find(s => s.packageName === 'com.example.game1')?.relevanceScore || 0;
      
      // Provide positive feedback for a game
      engine.provideFeedback('com.example.game1', true);
      
      // Get suggestions again
      const after = await engine.generateSuggestions(5);
      const afterScore = after.find(s => s.packageName === 'com.example.game1')?.relevanceScore || 0;
      
      // Score should increase after positive feedback
      expect(afterScore).toBeGreaterThan(beforeScore);
    });

    it('should decrease category weight on negative feedback', async () => {
      // Track some usage to establish baseline
      engine.trackUsage('com.installed.game', 300, 'Games');
      
      // Get initial suggestions
      const before = await engine.generateSuggestions(5);
      const beforeScore = before.find(s => s.packageName === 'com.example.game1')?.relevanceScore || 0;
      
      // Provide negative feedback for a game
      engine.provideFeedback('com.example.game1', false);
      
      // Get suggestions again
      const after = await engine.generateSuggestions(5);
      const afterScore = after.find(s => s.packageName === 'com.example.game1')?.relevanceScore || 0;
      
      // Score should decrease after negative feedback
      expect(afterScore).toBeLessThan(beforeScore);
    });
  });

  describe('getRelevanceScore', () => {
    it('should return 0 for unknown package', () => {
      const score = engine.getRelevanceScore('com.unknown.app');
      
      expect(score).toBe(0);
    });

    it('should return score based on category usage', () => {
      engine.trackUsage('com.installed.game', 300, 'Games');
      
      const score = engine.getRelevanceScore('com.example.game1');
      
      expect(score).toBeGreaterThan(0);
    });

    it('should increase score after positive feedback', () => {
      engine.trackUsage('com.installed.game', 300, 'Games');
      
      const beforeScore = engine.getRelevanceScore('com.example.game1');
      engine.provideFeedback('com.example.game1', true);
      const afterScore = engine.getRelevanceScore('com.example.game1');
      
      expect(afterScore).toBeGreaterThan(beforeScore);
    });
  });

  describe('integration scenarios', () => {
    it('should handle complete usage and suggestion cycle', async () => {
      // User installs and uses games
      engine.trackUsage('com.installed.game1', 300, 'Games');
      engine.trackUsage('com.installed.game2', 400, 'Games');
      engine.trackUsage('com.installed.game1', 500, 'Games');
      
      // Generate suggestions
      const suggestions = await engine.generateSuggestions(3);
      
      // Should suggest more games
      expect(suggestions.length).toBeGreaterThan(0);
      expect(suggestions[0].category).toBe('Games');
      
      // User accepts a suggestion
      if (suggestions.length > 0) {
        engine.provideFeedback(suggestions[0].packageName, true);
        
        // Track usage of accepted suggestion
        engine.trackUsage(suggestions[0].packageName, 600, suggestions[0].category);
        
        // Generate new suggestions
        const newSuggestions = await engine.generateSuggestions(3);
        
        // Should continue suggesting from same category
        expect(newSuggestions.some(s => s.category === 'Games')).toBe(true);
      }
    });

    it('should adapt to changing preferences', async () => {
      // Initially use games
      engine.trackUsage('com.game1', 300, 'Games');
      engine.trackUsage('com.game2', 400, 'Games');
      
      const gameSuggestions = await engine.generateSuggestions(5);
      expect(gameSuggestions[0]?.category).toBe('Games');
      
      // Switch to productivity apps
      engine.trackUsage('com.prod1', 500, 'Productivity');
      engine.trackUsage('com.prod2', 600, 'Productivity');
      engine.trackUsage('com.prod3', 700, 'Productivity');
      
      const prodSuggestions = await engine.generateSuggestions(5);
      
      // Should now suggest productivity apps
      expect(prodSuggestions.some(s => s.category === 'Productivity')).toBe(true);
    });
  });
});
