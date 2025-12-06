/**
 * Tests for HomeScreenManager
 */

import { HomeScreenManager } from '../HomeScreenManager';
import { AppShortcut, Widget, Folder } from '../../models/HomeScreenLayout';

describe('HomeScreenManager', () => {
  let manager: HomeScreenManager;

  beforeEach(() => {
    manager = new HomeScreenManager({
      gridRows: 5,
      gridColumns: 4,
    });
  });

  describe('Initialization', () => {
    it('should initialize with one empty page', () => {
      const layout = manager.getLayout();
      expect(layout.pages).toHaveLength(1);
      expect(layout.pages[0].items).toHaveLength(0);
      expect(layout.currentPage).toBe(0);
      expect(layout.gridRows).toBe(5);
      expect(layout.gridColumns).toBe(4);
    });
  });

  describe('Page Management', () => {
    it('should add a new page', () => {
      const pageIndex = manager.addPage();
      expect(pageIndex).toBe(1);
      expect(manager.getPageCount()).toBe(2);
    });

    it('should navigate to next page', () => {
      manager.addPage();
      const result = manager.nextPage();
      expect(result).toBe(true);
      expect(manager.getCurrentPage()).toBe(1);
    });

    it('should not navigate beyond last page', () => {
      const result = manager.nextPage();
      expect(result).toBe(false);
      expect(manager.getCurrentPage()).toBe(0);
    });

    it('should navigate to previous page', () => {
      manager.addPage();
      manager.setCurrentPage(1);
      const result = manager.previousPage();
      expect(result).toBe(true);
      expect(manager.getCurrentPage()).toBe(0);
    });

    it('should not navigate before first page', () => {
      const result = manager.previousPage();
      expect(result).toBe(false);
      expect(manager.getCurrentPage()).toBe(0);
    });

    it('should set current page directly', () => {
      manager.addPage();
      manager.addPage();
      manager.setCurrentPage(2);
      expect(manager.getCurrentPage()).toBe(2);
    });

    it('should throw error for invalid page index', () => {
      expect(() => manager.setCurrentPage(5)).toThrow('Invalid page index');
    });

    it('should remove a page', () => {
      manager.addPage();
      manager.addPage();
      manager.removePage(1);
      expect(manager.getPageCount()).toBe(2);
    });

    it('should not remove the last page', () => {
      expect(() => manager.removePage(0)).toThrow('Cannot remove the last page');
    });

    it('should adjust current page when removing current page', () => {
      manager.addPage();
      manager.addPage();
      manager.setCurrentPage(2);
      manager.removePage(2);
      expect(manager.getCurrentPage()).toBe(1);
    });
  });

  describe('App Shortcut Management', () => {
    const appShortcut: AppShortcut = {
      packageName: 'com.example.app',
      label: 'Test App',
      iconPath: '/path/to/icon.png',
    };

    it('should add an app shortcut', () => {
      const itemId = manager.addAppShortcut(appShortcut, { row: 0, column: 0 });
      expect(itemId).toBeDefined();
      
      const item = manager.getItem(itemId);
      expect(item).not.toBeNull();
      expect(item?.type).toBe('app');
      expect(item?.position).toEqual({ row: 0, column: 0 });
      expect(item?.size).toEqual({ rows: 1, columns: 1 });
    });

    it('should add app shortcut to specific page', () => {
      manager.addPage();
      const itemId = manager.addAppShortcut(appShortcut, { row: 0, column: 0 }, 1);
      
      const items = manager.getPageItems(1);
      expect(items).toHaveLength(1);
      expect(items[0].id).toBe(itemId);
    });

    it('should throw error for invalid position', () => {
      expect(() => 
        manager.addAppShortcut(appShortcut, { row: 10, column: 10 })
      ).toThrow('Invalid position');
    });

    it('should throw error for occupied position', () => {
      manager.addAppShortcut(appShortcut, { row: 0, column: 0 });
      expect(() => 
        manager.addAppShortcut(appShortcut, { row: 0, column: 0 })
      ).toThrow('Position already occupied');
    });
  });

  describe('Widget Management', () => {
    const widget: Widget = {
      widgetId: 'widget_1',
      packageName: 'com.example.widget',
      className: 'WeatherWidget',
      label: 'Weather',
    };

    it('should add a widget with specified size', () => {
      const itemId = manager.addWidget(
        widget,
        { row: 0, column: 0 },
        { rows: 2, columns: 2 }
      );
      
      const item = manager.getItem(itemId);
      expect(item).not.toBeNull();
      expect(item?.type).toBe('widget');
      expect(item?.size).toEqual({ rows: 2, columns: 2 });
    });

    it('should prevent overlapping widgets', () => {
      manager.addWidget(widget, { row: 0, column: 0 }, { rows: 2, columns: 2 });
      
      expect(() => 
        manager.addWidget(widget, { row: 1, column: 1 }, { rows: 2, columns: 2 })
      ).toThrow('Insufficient space');
    });

    it('should allow adjacent widgets', () => {
      manager.addWidget(widget, { row: 0, column: 0 }, { rows: 2, columns: 2 });
      const itemId = manager.addWidget(widget, { row: 0, column: 2 }, { rows: 2, columns: 2 });
      
      expect(itemId).toBeDefined();
    });

    it('should throw error for widget exceeding grid bounds', () => {
      expect(() => 
        manager.addWidget(widget, { row: 4, column: 3 }, { rows: 2, columns: 2 })
      ).toThrow('Invalid position or size');
    });
  });

  describe('Folder Management', () => {
    const folder: Folder = {
      folderId: 'folder_1',
      label: 'Games',
      items: [],
    };

    it('should add a folder', () => {
      const itemId = manager.addFolder(folder, { row: 0, column: 0 });
      
      const item = manager.getItem(itemId);
      expect(item).not.toBeNull();
      expect(item?.type).toBe('folder');
      expect((item?.data as Folder).label).toBe('Games');
    });
  });

  describe('Item Removal - Requirement 2.2', () => {
    it('should remove an item and preserve remaining layout', () => {
      const id1 = manager.addAppShortcut(
        { packageName: 'app1', label: 'App 1', iconPath: '/icon1.png' },
        { row: 0, column: 0 }
      );
      const id2 = manager.addAppShortcut(
        { packageName: 'app2', label: 'App 2', iconPath: '/icon2.png' },
        { row: 0, column: 1 }
      );
      const id3 = manager.addAppShortcut(
        { packageName: 'app3', label: 'App 3', iconPath: '/icon3.png' },
        { row: 1, column: 0 }
      );

      // Remove middle item
      const removed = manager.removeItem(id2);
      expect(removed).toBe(true);

      // Check remaining items are unchanged
      const item1 = manager.getItem(id1);
      const item3 = manager.getItem(id3);
      
      expect(item1?.position).toEqual({ row: 0, column: 0 });
      expect(item3?.position).toEqual({ row: 1, column: 0 });
      expect(manager.getItem(id2)).toBeNull();
    });

    it('should return false when removing non-existent item', () => {
      const removed = manager.removeItem('non_existent_id');
      expect(removed).toBe(false);
    });
  });

  describe('Item Movement - Requirement 2.4', () => {
    it('should move an item to a new position', () => {
      const itemId = manager.addAppShortcut(
        { packageName: 'app1', label: 'App 1', iconPath: '/icon1.png' },
        { row: 0, column: 0 }
      );

      manager.moveItem(itemId, { row: 2, column: 2 });

      const item = manager.getItem(itemId);
      expect(item?.position).toEqual({ row: 2, column: 2 });
    });

    it('should move an item to a different page', () => {
      manager.addPage();
      const itemId = manager.addAppShortcut(
        { packageName: 'app1', label: 'App 1', iconPath: '/icon1.png' },
        { row: 0, column: 0 },
        0
      );

      manager.moveItem(itemId, { row: 1, column: 1 }, 1);

      const page0Items = manager.getPageItems(0);
      const page1Items = manager.getPageItems(1);
      
      expect(page0Items).toHaveLength(0);
      expect(page1Items).toHaveLength(1);
      expect(page1Items[0].position).toEqual({ row: 1, column: 1 });
    });

    it('should throw error when moving to occupied position', () => {
      const id1 = manager.addAppShortcut(
        { packageName: 'app1', label: 'App 1', iconPath: '/icon1.png' },
        { row: 0, column: 0 }
      );
      manager.addAppShortcut(
        { packageName: 'app2', label: 'App 2', iconPath: '/icon2.png' },
        { row: 1, column: 1 }
      );

      expect(() => manager.moveItem(id1, { row: 1, column: 1 })).toThrow('Position already occupied');
    });

    it('should throw error when moving non-existent item', () => {
      expect(() => manager.moveItem('non_existent', { row: 0, column: 0 })).toThrow('Item not found');
    });
  });

  describe('Serialization - Requirements 2.1, 2.5', () => {
    it('should serialize and deserialize layout', () => {
      // Add some items
      manager.addAppShortcut(
        { packageName: 'app1', label: 'App 1', iconPath: '/icon1.png' },
        { row: 0, column: 0 }
      );
      manager.addWidget(
        { widgetId: 'w1', packageName: 'widget', className: 'W', label: 'Widget' },
        { row: 1, column: 0 },
        { rows: 2, columns: 2 }
      );
      manager.addPage();

      const json = manager.serialize();
      expect(json).toBeDefined();

      // Create new manager and load
      const newManager = new HomeScreenManager({ gridRows: 5, gridColumns: 4 });
      newManager.loadFromJson(json);

      const originalLayout = manager.getLayout();
      const loadedLayout = newManager.getLayout();

      expect(loadedLayout.pages).toHaveLength(originalLayout.pages.length);
      expect(loadedLayout.pages[0].items).toHaveLength(originalLayout.pages[0].items.length);
      expect(loadedLayout.gridRows).toBe(originalLayout.gridRows);
      expect(loadedLayout.gridColumns).toBe(originalLayout.gridColumns);
    });

    it('should throw error for invalid JSON', () => {
      expect(() => manager.loadFromJson('{"invalid": true}')).toThrow('Invalid layout');
    });
  });

  describe('Reset', () => {
    it('should reset to empty layout', () => {
      manager.addAppShortcut(
        { packageName: 'app1', label: 'App 1', iconPath: '/icon1.png' },
        { row: 0, column: 0 }
      );
      manager.addPage();

      manager.reset();

      const layout = manager.getLayout();
      expect(layout.pages).toHaveLength(1);
      expect(layout.pages[0].items).toHaveLength(0);
      expect(layout.currentPage).toBe(0);
    });
  });

  describe('Grid Space Allocation - Requirement 2.3', () => {
    it('should correctly allocate grid space for widgets', () => {
      const widget: Widget = {
        widgetId: 'w1',
        packageName: 'com.example.widget',
        className: 'ClockWidget',
        label: 'Clock',
      };

      // Add a 2x2 widget
      manager.addWidget(widget, { row: 0, column: 0 }, { rows: 2, columns: 2 });

      // Try to add app at each occupied cell - should all fail
      const appShortcut: AppShortcut = {
        packageName: 'app',
        label: 'App',
        iconPath: '/icon.png',
      };

      expect(() => manager.addAppShortcut(appShortcut, { row: 0, column: 0 })).toThrow();
      expect(() => manager.addAppShortcut(appShortcut, { row: 0, column: 1 })).toThrow();
      expect(() => manager.addAppShortcut(appShortcut, { row: 1, column: 0 })).toThrow();
      expect(() => manager.addAppShortcut(appShortcut, { row: 1, column: 1 })).toThrow();

      // Adjacent cells should be available
      const id = manager.addAppShortcut(appShortcut, { row: 0, column: 2 });
      expect(id).toBeDefined();
    });
  });

  describe('Multi-page Configuration - Requirement 2.5', () => {
    it('should persist multi-page configuration', () => {
      // Create multi-page layout
      manager.addPage();
      manager.addPage();

      manager.addAppShortcut(
        { packageName: 'app1', label: 'App 1', iconPath: '/icon1.png' },
        { row: 0, column: 0 },
        0
      );
      manager.addAppShortcut(
        { packageName: 'app2', label: 'App 2', iconPath: '/icon2.png' },
        { row: 0, column: 0 },
        1
      );
      manager.addAppShortcut(
        { packageName: 'app3', label: 'App 3', iconPath: '/icon3.png' },
        { row: 0, column: 0 },
        2
      );

      manager.setCurrentPage(1);

      // Serialize and deserialize
      const json = manager.serialize();
      const newManager = new HomeScreenManager({ gridRows: 5, gridColumns: 4 });
      newManager.loadFromJson(json);

      // Verify all pages and items are preserved
      expect(newManager.getPageCount()).toBe(3);
      expect(newManager.getCurrentPage()).toBe(1);
      expect(newManager.getPageItems(0)).toHaveLength(1);
      expect(newManager.getPageItems(1)).toHaveLength(1);
      expect(newManager.getPageItems(2)).toHaveLength(1);
    });
  });
});
