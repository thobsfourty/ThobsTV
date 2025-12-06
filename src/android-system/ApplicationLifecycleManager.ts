/**
 * Application Lifecycle Manager - Manages application lifecycle and memory
 * 
 * Handles:
 * - Application launch, pause, resume, stop
 * - Multi-app memory management with foreground priority
 * - Application state preservation during switches
 * - Recent apps list with all running/suspended apps
 * - LRU-based background app termination
 */

/**
 * Application lifecycle states
 */
export enum AppLifecycleState {
  NOT_RUNNING = 'NOT_RUNNING',
  LAUNCHING = 'LAUNCHING',
  RUNNING = 'RUNNING',
  PAUSED = 'PAUSED',
  STOPPED = 'STOPPED',
  TERMINATED = 'TERMINATED'
}

/**
 * Application instance with lifecycle state
 */
export interface AppInstance {
  packageName: string;
  instanceId: string;
  state: AppLifecycleState;
  launchTime: Date;
  lastActiveTime: Date;
  memoryUsageMB: number;
  savedState?: any;
  isForeground: boolean;
}

/**
 * Memory allocation configuration
 */
export interface MemoryConfig {
  totalMemoryMB: number;
  foregroundPriorityMultiplier: number;
  minAppMemoryMB: number;
  maxAppMemoryMB: number;
}

/**
 * Recent app entry for the recent apps list
 */
export interface RecentApp {
  packageName: string;
  instanceId: string;
  state: AppLifecycleState;
  thumbnail?: string;
  lastActiveTime: Date;
}

export interface ApplicationLifecycleManager {
  launch(packageName: string): Promise<string>;
  pause(instanceId: string): Promise<void>;
  resume(instanceId: string): Promise<void>;
  stop(instanceId: string): Promise<void>;
  switchToApp(instanceId: string): Promise<void>;
  getRunningApps(): AppInstance[];
  getRecentApps(): RecentApp[];
  getForegroundApp(): AppInstance | null;
  getMemoryUsage(): { used: number; available: number; total: number };
}

export class ApplicationLifecycleManagerImpl implements ApplicationLifecycleManager {
  private apps: Map<string, AppInstance> = new Map();
  private foregroundAppId: string | null = null;
  private memoryConfig: MemoryConfig;
  private nextInstanceId: number = 1;

  constructor(memoryConfig?: Partial<MemoryConfig>) {
    this.memoryConfig = {
      totalMemoryMB: memoryConfig?.totalMemoryMB || 2048,
      foregroundPriorityMultiplier: memoryConfig?.foregroundPriorityMultiplier || 2.0,
      minAppMemoryMB: memoryConfig?.minAppMemoryMB || 64,
      maxAppMemoryMB: memoryConfig?.maxAppMemoryMB || 512,
    };
  }

  /**
   * Launch a new application instance
   */
  async launch(packageName: string): Promise<string> {
    const instanceId = `${packageName}-${this.nextInstanceId++}`;
    const now = new Date();

    // Check if we need to free memory
    await this.ensureMemoryAvailable(this.memoryConfig.minAppMemoryMB);

    // Create new app instance
    const appInstance: AppInstance = {
      packageName,
      instanceId,
      state: AppLifecycleState.LAUNCHING,
      launchTime: now,
      lastActiveTime: now,
      memoryUsageMB: this.memoryConfig.minAppMemoryMB,
      isForeground: false,
    };

    this.apps.set(instanceId, appInstance);

    // Simulate launch process
    await this.simulateLaunch(instanceId);

    // Set as foreground app
    await this.setForegroundApp(instanceId);

    // Update state to running
    appInstance.state = AppLifecycleState.RUNNING;

    return instanceId;
  }

  /**
   * Pause an application (move to background)
   */
  async pause(instanceId: string): Promise<void> {
    const app = this.apps.get(instanceId);
    
    if (!app) {
      throw new Error(`Application instance not found: ${instanceId}`);
    }

    if (app.state !== AppLifecycleState.RUNNING) {
      throw new Error(`Cannot pause app in state: ${app.state}`);
    }

    // Save application state
    app.savedState = await this.captureAppState(instanceId);
    
    // Update state
    app.state = AppLifecycleState.PAUSED;
    app.isForeground = false;
    
    // Reduce memory allocation for background app
    app.memoryUsageMB = Math.max(
      this.memoryConfig.minAppMemoryMB,
      app.memoryUsageMB / this.memoryConfig.foregroundPriorityMultiplier
    );

    // Clear foreground if this was the foreground app
    if (this.foregroundAppId === instanceId) {
      this.foregroundAppId = null;
    }
  }

  /**
   * Resume a paused application
   */
  async resume(instanceId: string): Promise<void> {
    const app = this.apps.get(instanceId);
    
    if (!app) {
      throw new Error(`Application instance not found: ${instanceId}`);
    }

    if (app.state !== AppLifecycleState.PAUSED) {
      throw new Error(`Cannot resume app in state: ${app.state}`);
    }

    // Check if we need to free memory
    const requiredMemory = this.memoryConfig.minAppMemoryMB * this.memoryConfig.foregroundPriorityMultiplier;
    await this.ensureMemoryAvailable(requiredMemory);

    // Restore application state
    if (app.savedState) {
      await this.restoreAppState(instanceId, app.savedState);
    }

    // Update state
    app.state = AppLifecycleState.RUNNING;
    app.lastActiveTime = new Date();
    
    // Increase memory allocation for foreground app
    app.memoryUsageMB = Math.min(
      this.memoryConfig.maxAppMemoryMB,
      app.memoryUsageMB * this.memoryConfig.foregroundPriorityMultiplier
    );

    // Set as foreground app
    await this.setForegroundApp(instanceId);
  }

  /**
   * Stop an application
   */
  async stop(instanceId: string): Promise<void> {
    const app = this.apps.get(instanceId);
    
    if (!app) {
      throw new Error(`Application instance not found: ${instanceId}`);
    }

    // Save state if running or paused
    if (app.state === AppLifecycleState.RUNNING || app.state === AppLifecycleState.PAUSED) {
      app.savedState = await this.captureAppState(instanceId);
    }

    // Update state
    app.state = AppLifecycleState.STOPPED;
    app.isForeground = false;
    app.memoryUsageMB = 0;

    // Clear foreground if this was the foreground app
    if (this.foregroundAppId === instanceId) {
      this.foregroundAppId = null;
    }

    // Keep in recent apps list but mark as stopped
  }

  /**
   * Switch to a different application
   */
  async switchToApp(instanceId: string): Promise<void> {
    const targetApp = this.apps.get(instanceId);
    
    if (!targetApp) {
      throw new Error(`Application instance not found: ${instanceId}`);
    }

    // Pause current foreground app if exists
    if (this.foregroundAppId && this.foregroundAppId !== instanceId) {
      const currentApp = this.apps.get(this.foregroundAppId);
      if (currentApp && currentApp.state === AppLifecycleState.RUNNING) {
        await this.pause(this.foregroundAppId);
      }
    }

    // Resume target app if paused, or just set as foreground if already running
    if (targetApp.state === AppLifecycleState.PAUSED) {
      await this.resume(instanceId);
    } else if (targetApp.state === AppLifecycleState.RUNNING) {
      await this.setForegroundApp(instanceId);
    } else if (targetApp.state === AppLifecycleState.STOPPED) {
      // Restart the app
      await this.resume(instanceId);
    } else {
      throw new Error(`Cannot switch to app in state: ${targetApp.state}`);
    }
  }

  /**
   * Get all running applications (including paused)
   */
  getRunningApps(): AppInstance[] {
    return Array.from(this.apps.values()).filter(
      app => app.state === AppLifecycleState.RUNNING || 
             app.state === AppLifecycleState.PAUSED
    );
  }

  /**
   * Get recent apps list (all running and suspended apps)
   */
  getRecentApps(): RecentApp[] {
    return Array.from(this.apps.values())
      .filter(app => 
        app.state === AppLifecycleState.RUNNING || 
        app.state === AppLifecycleState.PAUSED ||
        app.state === AppLifecycleState.STOPPED
      )
      .sort((a, b) => b.lastActiveTime.getTime() - a.lastActiveTime.getTime())
      .map(app => ({
        packageName: app.packageName,
        instanceId: app.instanceId,
        state: app.state,
        lastActiveTime: app.lastActiveTime,
        thumbnail: undefined // Would be generated from app screenshot
      }));
  }

  /**
   * Get the current foreground application
   */
  getForegroundApp(): AppInstance | null {
    if (!this.foregroundAppId) {
      return null;
    }
    return this.apps.get(this.foregroundAppId) || null;
  }

  /**
   * Get memory usage statistics
   */
  getMemoryUsage(): { used: number; available: number; total: number } {
    const used = Array.from(this.apps.values())
      .reduce((sum, app) => sum + app.memoryUsageMB, 0);
    
    return {
      used,
      available: this.memoryConfig.totalMemoryMB - used,
      total: this.memoryConfig.totalMemoryMB
    };
  }

  /**
   * Ensure sufficient memory is available, terminating background apps if needed
   */
  private async ensureMemoryAvailable(requiredMB: number): Promise<void> {
    const memoryUsage = this.getMemoryUsage();
    
    if (memoryUsage.available >= requiredMB) {
      return; // Sufficient memory available
    }

    // Calculate how much memory we need to free
    const memoryToFree = requiredMB - memoryUsage.available;

    // Get background apps sorted by LRU (least recently used first)
    const backgroundApps = Array.from(this.apps.values())
      .filter(app => 
        !app.isForeground && 
        (app.state === AppLifecycleState.RUNNING || app.state === AppLifecycleState.PAUSED)
      )
      .sort((a, b) => a.lastActiveTime.getTime() - b.lastActiveTime.getTime());

    // Terminate apps until we have enough memory
    let freedMemory = 0;
    for (const app of backgroundApps) {
      if (freedMemory >= memoryToFree) {
        break;
      }

      await this.terminateApp(app.instanceId);
      freedMemory += app.memoryUsageMB;
    }

    // If still not enough memory, throw error
    const finalMemoryUsage = this.getMemoryUsage();
    if (finalMemoryUsage.available < requiredMB) {
      throw new Error(`Insufficient memory: required ${requiredMB}MB, available ${finalMemoryUsage.available}MB`);
    }
  }

  /**
   * Terminate an application and free its resources
   */
  private async terminateApp(instanceId: string): Promise<void> {
    const app = this.apps.get(instanceId);
    
    if (!app) {
      return;
    }

    // Save state before termination
    if (app.state === AppLifecycleState.RUNNING || app.state === AppLifecycleState.PAUSED) {
      app.savedState = await this.captureAppState(instanceId);
    }

    // Update state
    app.state = AppLifecycleState.TERMINATED;
    app.isForeground = false;
    app.memoryUsageMB = 0;

    // Clear foreground if this was the foreground app
    if (this.foregroundAppId === instanceId) {
      this.foregroundAppId = null;
    }
  }

  /**
   * Set an app as the foreground app
   */
  private async setForegroundApp(instanceId: string): Promise<void> {
    const app = this.apps.get(instanceId);
    
    if (!app) {
      throw new Error(`Application instance not found: ${instanceId}`);
    }

    // Clear previous foreground app
    if (this.foregroundAppId) {
      const prevApp = this.apps.get(this.foregroundAppId);
      if (prevApp) {
        prevApp.isForeground = false;
      }
    }

    // Set new foreground app
    this.foregroundAppId = instanceId;
    app.isForeground = true;
    app.lastActiveTime = new Date();

    // Allocate more memory to foreground app
    app.memoryUsageMB = Math.min(
      this.memoryConfig.maxAppMemoryMB,
      app.memoryUsageMB * this.memoryConfig.foregroundPriorityMultiplier
    );
  }

  /**
   * Simulate application launch process
   */
  private async simulateLaunch(_instanceId: string): Promise<void> {
    // In a real implementation, this would:
    // 1. Load the APK
    // 2. Initialize the application process
    // 3. Create the activity stack
    // 4. Render the initial UI
    
    // For now, just simulate a delay
    return Promise.resolve();
  }

  /**
   * Capture application state for preservation
   */
  private async captureAppState(_instanceId: string): Promise<any> {
    const app = this.apps.get(_instanceId);
    
    if (!app) {
      return null;
    }

    // In a real implementation, this would:
    // 1. Call onSaveInstanceState on all activities
    // 2. Serialize the activity stack
    // 3. Save UI state
    // 4. Capture any pending intents
    
    return {
      packageName: app.packageName,
      instanceId: app.instanceId,
      captureTime: new Date(),
      activityStack: [], // Would contain actual activity state
      uiState: {}, // Would contain UI component state
    };
  }

  /**
   * Restore application state
   */
  private async restoreAppState(_instanceId: string, _savedState: any): Promise<void> {
    // In a real implementation, this would:
    // 1. Restore the activity stack
    // 2. Call onRestoreInstanceState on all activities
    // 3. Restore UI state
    // 4. Resume any pending intents
    
    // For now, just simulate a delay
    return Promise.resolve();
  }
}
