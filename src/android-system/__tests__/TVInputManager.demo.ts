/**
 * Demo: TVInputManager - Android TV Support
 * 
 * This demo shows how the TVInputManager handles:
 * - TV input mapping (keyboard to D-pad)
 * - Input context switching between standard and TV modes
 * - Leanback UI focus management
 * - TV-specific navigation handling
 * 
 * Requirements: 6.2, 6.3, 6.4, 6.5
 */

import { TVInputManager, FocusableElement } from '../TVInputManager';
import { KeyboardEvent } from '../../host-integration/HostIntegration';

console.log('=== Android TV Support Demo ===\n');

// Create TV Input Manager
const tvManager = new TVInputManager();

// Demo 1: Input Context Switching (Requirement 6.5)
console.log('--- Demo 1: Input Context Switching ---');
console.log('Initial mode:', tvManager.getCurrentMode()); // 'standard'

// Launch a TV app
tvManager.switchInputContext('com.netflix.tv', true);
console.log('After launching Netflix TV app:', tvManager.getCurrentMode()); // 'tv'

// Switch to a standard app
tvManager.switchInputContext('com.example.notes', false);
console.log('After switching to Notes app:', tvManager.getCurrentMode()); // 'standard'

// Switch back to TV app
tvManager.switchInputContext('com.netflix.tv', true);
console.log('Back to Netflix TV app:', tvManager.getCurrentMode()); // 'tv'
console.log();

// Demo 2: TV Input Mapping (Requirements 6.2, 6.3)
console.log('--- Demo 2: TV Input Mapping ---');
tvManager.setInputMode('tv');

const arrowUpEvent: KeyboardEvent = { key: 'ArrowUp', code: 'ArrowUp' };
const enterEvent: KeyboardEvent = { key: 'Enter', code: 'Enter' };
const escapeEvent: KeyboardEvent = { key: 'Escape', code: 'Escape' };

const mappedUp = tvManager.mapTVInput(arrowUpEvent);
console.log('ArrowUp maps to:', mappedUp.data.keyCode); // 'KEYCODE_DPAD_UP'

const mappedEnter = tvManager.mapTVInput(enterEvent);
console.log('Enter maps to:', mappedEnter.data.keyCode); // 'KEYCODE_DPAD_CENTER'

const mappedEscape = tvManager.mapTVInput(escapeEvent);
console.log('Escape maps to:', mappedEscape.data.keyCode); // 'KEYCODE_BACK'

console.log('\nAll TV input mappings:');
const mappings = tvManager.getTVInputMappings();
mappings.slice(0, 5).forEach(mapping => {
  console.log(`  ${mapping.key} -> ${mapping.androidKeyCode} (${mapping.description})`);
});
console.log();

// Demo 3: Leanback UI Focus Management (Requirement 6.4)
console.log('--- Demo 3: Leanback UI Focus Management ---');

// Create a grid of focusable elements (like a TV app menu)
const menuElements: FocusableElement[] = [
  { id: 'home', x: 0, y: 0, width: 200, height: 100, focusable: true },
  { id: 'movies', x: 250, y: 0, width: 200, height: 100, focusable: true },
  { id: 'shows', x: 500, y: 0, width: 200, height: 100, focusable: true },
  { id: 'search', x: 0, y: 150, width: 200, height: 100, focusable: true },
  { id: 'settings', x: 250, y: 150, width: 200, height: 100, focusable: true },
  { id: 'profile', x: 500, y: 150, width: 200, height: 100, focusable: true }
];

tvManager.registerFocusableElements(menuElements);
console.log('Registered 6 focusable menu items');

const initialFocus = tvManager.getCurrentFocus();
console.log('Initial focus:', initialFocus?.id); // 'home'

// Navigate right
tvManager.moveFocus('right');
console.log('After moving right:', tvManager.getCurrentFocus()?.id); // 'movies'

// Navigate right again
tvManager.moveFocus('right');
console.log('After moving right again:', tvManager.getCurrentFocus()?.id); // 'shows'

// Navigate down
tvManager.moveFocus('down');
console.log('After moving down:', tvManager.getCurrentFocus()?.id); // 'profile'

// Navigate left
tvManager.moveFocus('left');
console.log('After moving left:', tvManager.getCurrentFocus()?.id); // 'settings'

// Navigate up
tvManager.moveFocus('up');
console.log('After moving up:', tvManager.getCurrentFocus()?.id); // 'movies'

console.log();

// Demo 4: D-pad Navigation (Requirements 6.2, 6.3, 6.4)
console.log('--- Demo 4: D-pad Navigation ---');

// Reset to home
tvManager.focusElement('home');
console.log('Reset to home:', tvManager.getCurrentFocus()?.id);

// Use D-pad key codes
tvManager.handleDPadNavigation('KEYCODE_DPAD_RIGHT');
console.log('DPAD_RIGHT:', tvManager.getCurrentFocus()?.id); // 'movies'

tvManager.handleDPadNavigation('KEYCODE_DPAD_DOWN');
console.log('DPAD_DOWN:', tvManager.getCurrentFocus()?.id); // 'settings'

tvManager.handleDPadNavigation('KEYCODE_DPAD_RIGHT');
console.log('DPAD_RIGHT:', tvManager.getCurrentFocus()?.id); // 'profile'

// Select current item
const selected = tvManager.handleSelectButton();
console.log('Selected item:', selected?.id); // 'profile'

console.log();

// Demo 5: Focus History
console.log('--- Demo 5: Focus History ---');

tvManager.focusElement('home');
console.log('Focus: home');

tvManager.focusElement('movies');
console.log('Focus: movies');

tvManager.focusElement('shows');
console.log('Focus: shows');

const focusState = tvManager.getFocusState();
console.log('Focus history:', focusState.focusHistory); // ['home', 'movies']

// Go back
tvManager.focusPrevious();
console.log('After going back:', tvManager.getCurrentFocus()?.id); // 'movies'

tvManager.focusPrevious();
console.log('After going back again:', tvManager.getCurrentFocus()?.id); // 'home'

console.log();

// Demo 6: Multi-App Input Context Management
console.log('--- Demo 6: Multi-App Input Context Management ---');

// Register multiple apps with different input modes
tvManager.switchInputContext('com.netflix.tv', true);
tvManager.switchInputContext('com.youtube.tv', true);
tvManager.switchInputContext('com.chrome.browser', false);
tvManager.switchInputContext('com.gmail.app', false);

console.log('Netflix input mode:', tvManager.getAppInputMode('com.netflix.tv')); // 'tv'
console.log('YouTube input mode:', tvManager.getAppInputMode('com.youtube.tv')); // 'tv'
console.log('Chrome input mode:', tvManager.getAppInputMode('com.chrome.browser')); // 'standard'
console.log('Gmail input mode:', tvManager.getAppInputMode('com.gmail.app')); // 'standard'

console.log('\n=== Demo Complete ===');
console.log('\nKey Features Demonstrated:');
console.log('✓ Input context switching between standard and TV modes (Req 6.5)');
console.log('✓ Keyboard to D-pad input mapping (Req 6.2, 6.3)');
console.log('✓ Leanback UI focus management (Req 6.4)');
console.log('✓ TV-specific navigation handling (Req 6.2, 6.3, 6.4)');
console.log('✓ Separate input contexts for different app types (Req 6.5)');
