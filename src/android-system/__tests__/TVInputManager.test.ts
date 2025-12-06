/**
 * Unit tests for TVInputManager
 */

import { TVInputManager, FocusableElement } from '../TVInputManager';
import { KeyboardEvent } from '../../host-integration/HostIntegration';

describe('TVInputManager', () => {
  let manager: TVInputManager;

  beforeEach(() => {
    manager = new TVInputManager();
  });

  describe('Input Mode Management', () => {
    test('should start in standard mode', () => {
      expect(manager.getCurrentMode()).toBe('standard');
    });

    test('should switch to TV mode', () => {
      manager.setInputMode('tv');
      expect(manager.getCurrentMode()).toBe('tv');
    });

    test('should switch back to standard mode', () => {
      manager.setInputMode('tv');
      manager.setInputMode('standard');
      expect(manager.getCurrentMode()).toBe('standard');
    });
  });

  describe('Input Context Switching - Requirement 6.5', () => {
    test('should switch to TV mode for TV apps', () => {
      manager.switchInputContext('com.example.tvapp', true);
      expect(manager.getCurrentMode()).toBe('tv');
      expect(manager.getAppInputMode('com.example.tvapp')).toBe('tv');
    });

    test('should switch to standard mode for non-TV apps', () => {
      manager.switchInputContext('com.example.app', false);
      expect(manager.getCurrentMode()).toBe('standard');
      expect(manager.getAppInputMode('com.example.app')).toBe('standard');
    });

    test('should maintain separate input modes for different apps', () => {
      manager.switchInputContext('com.example.tvapp', true);
      manager.switchInputContext('com.example.app', false);
      
      expect(manager.getAppInputMode('com.example.tvapp')).toBe('tv');
      expect(manager.getAppInputMode('com.example.app')).toBe('standard');
    });

    test('should reset focus state when switching to TV mode', () => {
      const elements: FocusableElement[] = [
        { id: 'elem1', x: 0, y: 0, width: 100, height: 50, focusable: true }
      ];
      manager.registerFocusableElements(elements);
      manager.focusElement('elem1');
      
      manager.switchInputContext('com.example.tvapp', true);
      
      const focusState = manager.getFocusState();
      expect(focusState.currentFocusId).toBeNull();
      expect(focusState.focusableElements).toHaveLength(0);
    });

    test('should return standard mode for unknown apps', () => {
      expect(manager.getAppInputMode('com.unknown.app')).toBe('standard');
    });
  });

  describe('TV Input Mapping - Requirements 6.2, 6.3', () => {
    beforeEach(() => {
      manager.setInputMode('tv');
    });

    test('should map arrow up to DPAD_UP', () => {
      const event: KeyboardEvent = { key: 'ArrowUp', code: 'ArrowUp' };
      const androidEvent = manager.mapTVInput(event);
      
      expect(androidEvent.type).toBe('KEY_EVENT');
      expect(androidEvent.data.keyCode).toBe('KEYCODE_DPAD_UP');
      expect(androidEvent.data.inputMode).toBe('tv');
    });

    test('should map arrow down to DPAD_DOWN', () => {
      const event: KeyboardEvent = { key: 'ArrowDown', code: 'ArrowDown' };
      const androidEvent = manager.mapTVInput(event);
      
      expect(androidEvent.data.keyCode).toBe('KEYCODE_DPAD_DOWN');
    });

    test('should map arrow left to DPAD_LEFT', () => {
      const event: KeyboardEvent = { key: 'ArrowLeft', code: 'ArrowLeft' };
      const androidEvent = manager.mapTVInput(event);
      
      expect(androidEvent.data.keyCode).toBe('KEYCODE_DPAD_LEFT');
    });

    test('should map arrow right to DPAD_RIGHT', () => {
      const event: KeyboardEvent = { key: 'ArrowRight', code: 'ArrowRight' };
      const androidEvent = manager.mapTVInput(event);
      
      expect(androidEvent.data.keyCode).toBe('KEYCODE_DPAD_RIGHT');
    });

    test('should map Enter to DPAD_CENTER', () => {
      const event: KeyboardEvent = { key: 'Enter', code: 'Enter' };
      const androidEvent = manager.mapTVInput(event);
      
      expect(androidEvent.data.keyCode).toBe('KEYCODE_DPAD_CENTER');
    });

    test('should map Space to DPAD_CENTER', () => {
      const event: KeyboardEvent = { key: ' ', code: 'Space' };
      const androidEvent = manager.mapTVInput(event);
      
      expect(androidEvent.data.keyCode).toBe('KEYCODE_DPAD_CENTER');
    });

    test('should map Escape to BACK', () => {
      const event: KeyboardEvent = { key: 'Escape', code: 'Escape' };
      const androidEvent = manager.mapTVInput(event);
      
      expect(androidEvent.data.keyCode).toBe('KEYCODE_BACK');
    });

    test('should map Backspace to BACK', () => {
      const event: KeyboardEvent = { key: 'Backspace', code: 'Backspace' };
      const androidEvent = manager.mapTVInput(event);
      
      expect(androidEvent.data.keyCode).toBe('KEYCODE_BACK');
    });

    test('should map Home to HOME', () => {
      const event: KeyboardEvent = { key: 'Home', code: 'Home' };
      const androidEvent = manager.mapTVInput(event);
      
      expect(androidEvent.data.keyCode).toBe('KEYCODE_HOME');
    });

    test('should map End to MENU', () => {
      const event: KeyboardEvent = { key: 'End', code: 'End' };
      const androidEvent = manager.mapTVInput(event);
      
      expect(androidEvent.data.keyCode).toBe('KEYCODE_MENU');
    });

    test('should map PageUp to CHANNEL_UP', () => {
      const event: KeyboardEvent = { key: 'PageUp', code: 'PageUp' };
      const androidEvent = manager.mapTVInput(event);
      
      expect(androidEvent.data.keyCode).toBe('KEYCODE_CHANNEL_UP');
    });

    test('should map PageDown to CHANNEL_DOWN', () => {
      const event: KeyboardEvent = { key: 'PageDown', code: 'PageDown' };
      const androidEvent = manager.mapTVInput(event);
      
      expect(androidEvent.data.keyCode).toBe('KEYCODE_CHANNEL_DOWN');
    });

    test('should preserve meta keys in mapping', () => {
      const event: KeyboardEvent = {
        key: 'ArrowUp',
        code: 'ArrowUp',
        altKey: true,
        ctrlKey: true,
        shiftKey: true,
        metaKey: true
      };
      const androidEvent = manager.mapTVInput(event);
      
      expect(androidEvent.data.metaState.alt).toBe(true);
      expect(androidEvent.data.metaState.ctrl).toBe(true);
      expect(androidEvent.data.metaState.shift).toBe(true);
      expect(androidEvent.data.metaState.meta).toBe(true);
    });

    test('should use standard mapping in standard mode', () => {
      manager.setInputMode('standard');
      const event: KeyboardEvent = { key: 'Enter', code: 'Enter' };
      const androidEvent = manager.mapTVInput(event);
      
      expect(androidEvent.data.keyCode).toBe('KEYCODE_ENTER');
      expect(androidEvent.data.inputMode).toBe('standard');
    });
  });

  describe('TV Input Mappings List', () => {
    test('should return all TV input mappings', () => {
      const mappings = manager.getTVInputMappings();
      
      expect(mappings.length).toBeGreaterThan(0);
      expect(mappings).toContainEqual({
        key: 'ArrowUp',
        androidKeyCode: 'KEYCODE_DPAD_UP',
        description: 'Navigate up'
      });
      expect(mappings).toContainEqual({
        key: 'Enter',
        androidKeyCode: 'KEYCODE_DPAD_CENTER',
        description: 'Select/OK'
      });
    });
  });

  describe('Focus Management - Requirement 6.4', () => {
    const createElements = (): FocusableElement[] => [
      { id: 'elem1', x: 0, y: 0, width: 100, height: 50, focusable: true },
      { id: 'elem2', x: 150, y: 0, width: 100, height: 50, focusable: true },
      { id: 'elem3', x: 0, y: 100, width: 100, height: 50, focusable: true },
      { id: 'elem4', x: 150, y: 100, width: 100, height: 50, focusable: true },
      { id: 'elem5', x: 0, y: 200, width: 100, height: 50, focusable: false }
    ];

    test('should register focusable elements', () => {
      const elements = createElements();
      manager.registerFocusableElements(elements);
      
      const focusState = manager.getFocusState();
      expect(focusState.focusableElements).toHaveLength(4); // elem5 is not focusable
    });

    test('should auto-focus first element when registering', () => {
      const elements = createElements();
      manager.registerFocusableElements(elements);
      
      const focusState = manager.getFocusState();
      expect(focusState.currentFocusId).toBe('elem1');
    });

    test('should focus a specific element', () => {
      const elements = createElements();
      manager.registerFocusableElements(elements);
      
      const result = manager.focusElement('elem2');
      
      expect(result).toBe(true);
      expect(manager.getCurrentFocus()?.id).toBe('elem2');
    });

    test('should not focus non-focusable element', () => {
      const elements = createElements();
      manager.registerFocusableElements(elements);
      
      const result = manager.focusElement('elem5');
      
      expect(result).toBe(false);
    });

    test('should not focus non-existent element', () => {
      const elements = createElements();
      manager.registerFocusableElements(elements);
      
      const result = manager.focusElement('nonexistent');
      
      expect(result).toBe(false);
    });

    test('should maintain focus history', () => {
      const elements = createElements();
      manager.registerFocusableElements(elements);
      
      manager.focusElement('elem2');
      manager.focusElement('elem3');
      
      const focusState = manager.getFocusState();
      expect(focusState.focusHistory).toContain('elem1');
      expect(focusState.focusHistory).toContain('elem2');
    });

    test('should move focus right', () => {
      const elements = createElements();
      manager.registerFocusableElements(elements);
      manager.focusElement('elem1');
      
      const result = manager.moveFocus('right');
      
      expect(result).toBe(true);
      expect(manager.getCurrentFocus()?.id).toBe('elem2');
    });

    test('should move focus left', () => {
      const elements = createElements();
      manager.registerFocusableElements(elements);
      manager.focusElement('elem2');
      
      const result = manager.moveFocus('left');
      
      expect(result).toBe(true);
      expect(manager.getCurrentFocus()?.id).toBe('elem1');
    });

    test('should move focus down', () => {
      const elements = createElements();
      manager.registerFocusableElements(elements);
      manager.focusElement('elem1');
      
      const result = manager.moveFocus('down');
      
      expect(result).toBe(true);
      expect(manager.getCurrentFocus()?.id).toBe('elem3');
    });

    test('should move focus up', () => {
      const elements = createElements();
      manager.registerFocusableElements(elements);
      manager.focusElement('elem3');
      
      const result = manager.moveFocus('up');
      
      expect(result).toBe(true);
      expect(manager.getCurrentFocus()?.id).toBe('elem1');
    });

    test('should not move focus when no element in direction', () => {
      const elements = createElements();
      manager.registerFocusableElements(elements);
      manager.focusElement('elem1');
      
      const result = manager.moveFocus('up');
      
      expect(result).toBe(false);
      expect(manager.getCurrentFocus()?.id).toBe('elem1');
    });

    test('should handle D-pad navigation', () => {
      const elements = createElements();
      manager.registerFocusableElements(elements);
      manager.focusElement('elem1');
      
      const result = manager.handleDPadNavigation('KEYCODE_DPAD_RIGHT');
      
      expect(result).toBe(true);
      expect(manager.getCurrentFocus()?.id).toBe('elem2');
    });

    test('should handle select button', () => {
      const elements = createElements();
      manager.registerFocusableElements(elements);
      manager.focusElement('elem2');
      
      const selected = manager.handleSelectButton();
      
      expect(selected).not.toBeNull();
      expect(selected?.id).toBe('elem2');
    });

    test('should go back to previous focus', () => {
      const elements = createElements();
      manager.registerFocusableElements(elements);
      manager.focusElement('elem2');
      manager.focusElement('elem3');
      
      const result = manager.focusPrevious();
      
      expect(result).toBe(true);
      expect(manager.getCurrentFocus()?.id).toBe('elem2');
    });

    test('should not go back when no history', () => {
      const elements = createElements();
      manager.registerFocusableElements(elements);
      
      const result = manager.focusPrevious();
      
      expect(result).toBe(false);
    });

    test('should reset focus state', () => {
      const elements = createElements();
      manager.registerFocusableElements(elements);
      manager.focusElement('elem2');
      
      manager.resetFocusState();
      
      const focusState = manager.getFocusState();
      expect(focusState.currentFocusId).toBeNull();
      expect(focusState.focusableElements).toHaveLength(0);
      expect(focusState.focusHistory).toHaveLength(0);
    });
  });

  describe('Clear Input Contexts', () => {
    test('should clear all input contexts', () => {
      manager.switchInputContext('com.example.tvapp', true);
      manager.switchInputContext('com.example.app', false);
      
      manager.clearInputContexts();
      
      expect(manager.getCurrentMode()).toBe('standard');
      expect(manager.getAppInputMode('com.example.tvapp')).toBe('standard');
      expect(manager.getAppInputMode('com.example.app')).toBe('standard');
    });
  });
});