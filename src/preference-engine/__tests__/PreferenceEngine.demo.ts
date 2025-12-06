/**
 * Demo script for PreferenceEngine
 * This demonstrates the usage tracking and suggestion generation capabilities
 */

import { PreferenceEngineImpl } from '../PreferenceEngine';
import { AppSuggestion } from '../../models';

async function runDemo() {
  console.log('=== PreferenceEngine Demo ===\n');

  // Create mock available apps
  const availableApps: AppSuggestion[] = [
    {
      packageName: 'com.example.game1',
      name: 'Racing Game',
      category: 'Games',
      relevanceScore: 0,
      reason: ''
    },
    {
      packageName: 'com.example.game2',
      name: 'Puzzle Game',
      category: 'Games',
      relevanceScore: 0,
      reason: ''
    },
    {
      packageName: 'com.example.game3',
      name: 'Strategy Game',
      category: 'Games',
      relevanceScore: 0,
      reason: ''
    },
    {
      packageName: 'com.example.productivity1',
      name: 'Task Manager',
      category: 'Productivity',
      relevanceScore: 0,
      reason: ''
    },
    {
      packageName: 'com.example.productivity2',
      name: 'Note Taking',
      category: 'Productivity',
      relevanceScore: 0,
      reason: ''
    },
    {
      packageName: 'com.example.social1',
      name: 'Social Network',
      category: 'Social',
      relevanceScore: 0,
      reason: ''
    },
    {
      packageName: 'com.example.entertainment1',
      name: 'Video Player',
      category: 'Entertainment',
      relevanceScore: 0,
      reason: ''
    }
  ];

  const engine = new PreferenceEngineImpl(availableApps);

  // Scenario 1: User primarily uses games
  console.log('Scenario 1: User installs and uses games');
  console.log('-------------------------------------------');
  
  engine.trackUsage('com.installed.game1', 600, 'Games');
  engine.trackUsage('com.installed.game2', 800, 'Games');
  engine.trackUsage('com.installed.game1', 450, 'Games');
  engine.trackUsage('com.installed.game2', 700, 'Games');
  
  console.log('\nUsage tracked for 2 games with multiple sessions');
  
  const profile1 = await engine.analyzePreferences();
  console.log('\nUser Profile:');
  console.log('  Top Categories:', profile1.topCategories);
  console.log('  Total Apps Tracked:', profile1.usagePatterns.size);
  
  const suggestions1 = await engine.generateSuggestions(3);
  console.log('\nTop 3 Suggestions:');
  suggestions1.forEach((s, i) => {
    console.log(`  ${i + 1}. ${s.name} (${s.category})`);
    console.log(`     Relevance: ${s.relevanceScore.toFixed(2)}`);
    console.log(`     Reason: ${s.reason}`);
  });

  // Scenario 2: User provides feedback
  console.log('\n\nScenario 2: User accepts a suggestion');
  console.log('-------------------------------------------');
  
  if (suggestions1.length > 0) {
    const acceptedApp = suggestions1[0];
    console.log(`\nUser accepts: ${acceptedApp.name}`);
    engine.provideFeedback(acceptedApp.packageName, true);
    engine.trackUsage(acceptedApp.packageName, 900, acceptedApp.category);
    
    const suggestions2 = await engine.generateSuggestions(3);
    console.log('\nUpdated Top 3 Suggestions:');
    suggestions2.forEach((s, i) => {
      console.log(`  ${i + 1}. ${s.name} (${s.category})`);
      console.log(`     Relevance: ${s.relevanceScore.toFixed(2)}`);
    });
  }

  // Scenario 3: User dismisses a suggestion
  console.log('\n\nScenario 3: User dismisses a suggestion');
  console.log('-------------------------------------------');
  
  const suggestions3 = await engine.generateSuggestions(5);
  if (suggestions3.length > 1) {
    const dismissedApp = suggestions3[1];
    console.log(`\nUser dismisses: ${dismissedApp.name}`);
    engine.provideFeedback(dismissedApp.packageName, false);
    
    const suggestions4 = await engine.generateSuggestions(5);
    console.log('\nUpdated Suggestions (dismissed app should have lower score):');
    suggestions4.forEach((s, i) => {
      const marker = s.packageName === dismissedApp.packageName ? ' [DISMISSED]' : '';
      console.log(`  ${i + 1}. ${s.name} - Score: ${s.relevanceScore.toFixed(2)}${marker}`);
    });
  }

  // Scenario 4: User changes preferences
  console.log('\n\nScenario 4: User shifts to productivity apps');
  console.log('-------------------------------------------');
  
  engine.trackUsage('com.installed.productivity1', 1200, 'Productivity');
  engine.trackUsage('com.installed.productivity2', 1500, 'Productivity');
  engine.trackUsage('com.installed.productivity1', 1000, 'Productivity');
  engine.trackUsage('com.installed.productivity2', 1300, 'Productivity');
  engine.trackUsage('com.installed.productivity1', 900, 'Productivity');
  
  console.log('\nUser heavily uses productivity apps');
  
  const profile2 = await engine.analyzePreferences();
  console.log('\nUpdated User Profile:');
  console.log('  Top Categories:', profile2.topCategories);
  
  const suggestions5 = await engine.generateSuggestions(5);
  console.log('\nTop 5 Suggestions (should now favor productivity):');
  suggestions5.forEach((s, i) => {
    console.log(`  ${i + 1}. ${s.name} (${s.category})`);
    console.log(`     Relevance: ${s.relevanceScore.toFixed(2)}`);
  });

  // Scenario 5: Relevance scores
  console.log('\n\nScenario 5: Individual relevance scores');
  console.log('-------------------------------------------');
  
  console.log('\nRelevance scores for specific apps:');
  availableApps.slice(0, 5).forEach(app => {
    const score = engine.getRelevanceScore(app.packageName);
    console.log(`  ${app.name}: ${score.toFixed(2)}`);
  });

  console.log('\n=== Demo Complete ===');
}

// Run the demo if this file is executed directly
if (require.main === module) {
  runDemo().catch(console.error);
}

export { runDemo };
