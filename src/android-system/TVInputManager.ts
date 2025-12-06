/**
 * TV Input Manager - Handles Android TV input mapping and focus management
 * 
 * Requirements:
 * - 6.2: TV input mapping for keyboard to D-pad/select
 * - 6.3: Remote control input mapping
 * - 6.4: Leanback UI focus management
 * - 6.5: Input context switching between standard and TV modes
 */

import { KeyboardEvent, AndroidEvent } from '../host-integration/HostIntegration';

export type InputMode = 'standard' | 'tv';

export interface FocusableElement {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  focusable: boolean;
}

export interface FocusState {
  currentFocusId: string | null;
  focusableElements: FocusableElement[];
  focusHistory: string[];
}

export interface TVInputMapping {
  key: string;
  androidKeyCode: string;
  description: string;
}

/**
 * TVInputManager handles input mapping and focus management for Android TV applications
 */
export class TVInputManager {
  private currentMode: InputMode = 'standard';
  private focusState: FocusState = {
    currentFocusId: null,
    focusableElements: [],
    focusHistory: []
  };
  private appInputModes: Map<string, InputMode> = new Map();

  /**
   * Get the current input mode
   */
  getCurrentMode(): InputMode {
    return this.currentMode;
  }

  /**
   * Set the input mode
   * Validates: Requirements 6.5
   */
  setInputMode(mode: InputMode): void {
    this.currentMode = mode;
  }

  /**
   * Switch input context based on application type
   * Validates: Requirements 6.5
   */
  switchInputContext(packageName: string, isTVApp: boolean): void {
    const newMode: InputMode = isTVApp ? 'tv' : 'standard';
    
    // Store the mode for this app
    this.appInputModes.set(packageName, newMode);
    
    // Switch to the appropriate mode
    this.currentMode = newMode;
    
    // Reset focus state when switching modes
    if (newMode === 'tv') {
      this.resetFocusState();
    }
  }

  /**
   * Get the input mode for a specific application
   */
  getAppInputMode(packageName: string): InputMode {
    return this.appInputModes.get(packageName) || 'standard';
  }

  /**
   * Map keyboard input to Android TV D-pad events
   * Validates: Requirements 6.2, 6.3
   */
  mapTVInput(event: KeyboardEvent): AndroidEvent {
    if (this.currentMode === 'standard') {
      // In standard mode, use regular keyboard mapping
      return this.mapStandardKeyboard(event);
    }

    // TV mode: Map keyboard to D-pad and TV controls
    const tvKeyMap: { [key: string]: string } = {
      'ArrowUp': 'KEYCODE_DPAD_UP',
      'ArrowDown': 'KEYCODE_DPAD_DOWN',
      'ArrowLeft': 'KEYCODE_DPAD_LEFT',
      'ArrowRight': 'KEYCODE_DPAD_RIGHT',
      'Enter': 'KEYCODE_DPAD_CENTER',
      ' ': 'KEYCODE_DPAD_CENTER', // Space also acts as select
      'Escape': 'KEYCODE_BACK',
      'Backspace': 'KEYCODE_BACK',
      'Home': 'KEYCODE_HOME',
      'End': 'KEYCODE_MENU',
      'PageUp': 'KEYCODE_CHANNEL_UP',
      'PageDown': 'KEYCODE_CHANNEL_DOWN',
      'MediaPlayPause': 'KEYCODE_MEDIA_PLAY_PAUSE',
      'MediaPlay': 'KEYCODE_MEDIA_PLAY',
      'MediaPause': 'KEYCODE_MEDIA_PAUSE',
      'MediaStop': 'KEYCODE_MEDIA_STOP',
      'MediaTrackNext': 'KEYCODE_MEDIA_NEXT',
      'MediaTrackPrevious': 'KEYCODE_MEDIA_PREVIOUS',
      'AudioVolumeUp': 'KEYCODE_VOLUME_UP',
      'AudioVolumeDown': 'KEYCODE_VOLUME_DOWN',
      'AudioVolumeMute': 'KEYCODE_VOLUME_MUTE'
    };

    const androidKeyCode = tvKeyMap[event.key] || `KEYCODE_${event.key.toUpperCase()}`;

    return {
      type: 'KEY_EVENT',
      data: {
        keyCode: androidKeyCode,
        action: 'KEY_DOWN',
        metaState: {
          alt: event.altKey || false,
          ctrl: event.ctrlKey || false,
          shift: event.shiftKey || false,
          meta: event.metaKey || false
        },
        inputMode: 'tv'
      }
    };
  }

  /**
   * Map standard keyboard input (non-TV mode)
   */
  private mapStandardKeyboard(event: KeyboardEvent): AndroidEvent {
    const standardKeyMap: { [key: string]: string } = {
      'Enter': 'KEYCODE_ENTER',
      'Escape': 'KEYCODE_BACK',
      'Backspace': 'KEYCODE_DEL',
      'ArrowUp': 'KEYCODE_DPAD_UP',
      'ArrowDown': 'KEYCODE_DPAD_DOWN',
      'ArrowLeft': 'KEYCODE_DPAD_LEFT',
      'ArrowRight': 'KEYCODE_DPAD_RIGHT',
      ' ': 'KEYCODE_SPACE',
      'Home': 'KEYCODE_HOME'
    };

    const androidKeyCode = standardKeyMap[event.key] || `KEYCODE_${event.key.toUpperCase()}`;

    return {
      type: 'KEY_EVENT',
      data: {
        keyCode: androidKeyCode,
        action: 'KEY_DOWN',
        metaState: {
          alt: event.altKey || false,
          ctrl: event.ctrlKey || false,
          shift: event.shiftKey || false,
          meta: event.metaKey || false
        },
        inputMode: 'standard'
      }
    };
  }

  /**
   * Get all available TV input mappings
   */
  getTVInputMappings(): TVInputMapping[] {
    return [
      { key: 'ArrowUp', androidKeyCode: 'KEYCODE_DPAD_UP', description: 'Navigate up' },
      { key: 'ArrowDown', androidKeyCode: 'KEYCODE_DPAD_DOWN', description: 'Navigate down' },
      { key: 'ArrowLeft', androidKeyCode: 'KEYCODE_DPAD_LEFT', description: 'Navigate left' },
      { key: 'ArrowRight', androidKeyCode: 'KEYCODE_DPAD_RIGHT', description: 'Navigate right' },
      { key: 'Enter', androidKeyCode: 'KEYCODE_DPAD_CENTER', description: 'Select/OK' },
      { key: 'Space', androidKeyCode: 'KEYCODE_DPAD_CENTER', description: 'Select/OK' },
      { key: 'Escape', androidKeyCode: 'KEYCODE_BACK', description: 'Back' },
      { key: 'Backspace', androidKeyCode: 'KEYCODE_BACK', description: 'Back' },
      { key: 'Home', androidKeyCode: 'KEYCODE_HOME', description: 'Home' },
      { key: 'End', androidKeyCode: 'KEYCODE_MENU', description: 'Menu' },
      { key: 'PageUp', androidKeyCode: 'KEYCODE_CHANNEL_UP', description: 'Channel up' },
      { key: 'PageDown', androidKeyCode: 'KEYCODE_CHANNEL_DOWN', description: 'Channel down' }
    ];
  }

  /**
   * Register focusable elements for leanback UI
   * Validates: Requirements 6.4
   */
  registerFocusableElements(elements: FocusableElement[]): void {
    this.focusState.focusableElements = elements.filter(el => el.focusable);
    
    // If no element is currently focused and we have focusable elements, focus the first one
    if (!this.focusState.currentFocusId && this.focusState.focusableElements.length > 0) {
      this.focusElement(this.focusState.focusableElements[0].id);
    }
  }

  /**
   * Focus a specific element
   */
  focusElement(elementId: string): boolean {
    const element = this.focusState.focusableElements.find(el => el.id === elementId);
    
    if (!element || !element.focusable) {
      return false;
    }

    // Add current focus to history
    if (this.focusState.currentFocusId) {
      this.focusState.focusHistory.push(this.focusState.currentFocusId);
      
      // Limit history size
      if (this.focusState.focusHistory.length > 50) {
        this.focusState.focusHistory.shift();
      }
    }

    this.focusState.currentFocusId = elementId;
    return true;
  }

  /**
   * Move focus in a direction (for D-pad navigation)
   * Validates: Requirements 6.4
   */
  moveFocus(direction: 'up' | 'down' | 'left' | 'right'): boolean {
    if (!this.focusState.currentFocusId || this.focusState.focusableElements.length === 0) {
      return false;
    }

    const currentElement = this.focusState.focusableElements.find(
      el => el.id === this.focusState.currentFocusId
    );

    if (!currentElement) {
      return false;
    }

    // Find the best candidate in the specified direction
    const candidate = this.findBestFocusCandidate(currentElement, direction);

    if (candidate) {
      return this.focusElement(candidate.id);
    }

    return false;
  }

  /**
   * Find the best focus candidate in a given direction
   */
  private findBestFocusCandidate(
    current: FocusableElement,
    direction: 'up' | 'down' | 'left' | 'right'
  ): FocusableElement | null {
    const candidates = this.focusState.focusableElements.filter(el => {
      if (el.id === current.id || !el.focusable) {
        return false;
      }

      // Check if element is in the correct direction
      switch (direction) {
        case 'up':
          return el.y < current.y;
        case 'down':
          return el.y > current.y;
        case 'left':
          return el.x < current.x;
        case 'right':
          return el.x > current.x;
        default:
          return false;
      }
    });

    if (candidates.length === 0) {
      return null;
    }

    // Find the closest candidate
    const currentCenterX = current.x + current.width / 2;
    const currentCenterY = current.y + current.height / 2;

    let bestCandidate = candidates[0];
    let bestDistance = this.calculateDistance(
      currentCenterX,
      currentCenterY,
      bestCandidate.x + bestCandidate.width / 2,
      bestCandidate.y + bestCandidate.height / 2
    );

    for (let i = 1; i < candidates.length; i++) {
      const candidate = candidates[i];
      const candidateCenterX = candidate.x + candidate.width / 2;
      const candidateCenterY = candidate.y + candidate.height / 2;
      const distance = this.calculateDistance(
        currentCenterX,
        currentCenterY,
        candidateCenterX,
        candidateCenterY
      );

      if (distance < bestDistance) {
        bestCandidate = candidate;
        bestDistance = distance;
      }
    }

    return bestCandidate;
  }

  /**
   * Calculate distance between two points
   */
  private calculateDistance(x1: number, y1: number, x2: number, y2: number): number {
    return Math.sqrt(Math.pow(x2 - x1, 2) + Math.pow(y2 - y1, 2));
  }

  /**
   * Get the currently focused element
   */
  getCurrentFocus(): FocusableElement | null {
    if (!this.focusState.currentFocusId) {
      return null;
    }

    return this.focusState.focusableElements.find(
      el => el.id === this.focusState.currentFocusId
    ) || null;
  }

  /**
   * Get the focus state
   */
  getFocusState(): FocusState {
    return { ...this.focusState };
  }

  /**
   * Reset focus state
   */
  resetFocusState(): void {
    this.focusState = {
      currentFocusId: null,
      focusableElements: [],
      focusHistory: []
    };
  }

  /**
   * Handle D-pad navigation event
   * Validates: Requirements 6.2, 6.3, 6.4
   */
  handleDPadNavigation(keyCode: string): boolean {
    const directionMap: { [key: string]: 'up' | 'down' | 'left' | 'right' } = {
      'KEYCODE_DPAD_UP': 'up',
      'KEYCODE_DPAD_DOWN': 'down',
      'KEYCODE_DPAD_LEFT': 'left',
      'KEYCODE_DPAD_RIGHT': 'right'
    };

    const direction = directionMap[keyCode];
    if (direction) {
      return this.moveFocus(direction);
    }

    return false;
  }

  /**
   * Handle select/center button press
   */
  handleSelectButton(): FocusableElement | null {
    return this.getCurrentFocus();
  }

  /**
   * Go back to previous focus
   */
  focusPrevious(): boolean {
    if (this.focusState.focusHistory.length === 0) {
      return false;
    }

    const previousId = this.focusState.focusHistory.pop();
    if (previousId) {
      this.focusState.currentFocusId = previousId;
      return true;
    }

    return false;
  }

  /**
   * Clear all input context mappings
   */
  clearInputContexts(): void {
    this.appInputModes.clear();
    this.currentMode = 'standard';
    this.resetFocusState();
  }
}
