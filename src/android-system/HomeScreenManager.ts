/**
 * Home Screen Manager
 * 
 * Manages the Android home screen layout with grid-based positioning,
 * icon/widget management, multi-page support, and persistence.
 * 
 * Requirements: 2.1, 2.2, 2.3, 2.4, 2.5
 */

import {
  HomeScreenLayout,
  HomeScreenPage,
  HomeScreenItem,
  GridPosition,
  GridSize,
  AppShortcut,
  Widget,
  Folder,
} from '../models/HomeScreenLayout';
import {
  serializeHomeScreenLayout,
  deserializeHomeScreenLayout,
} from '../models/serialization';

export interface HomeScreenManagerConfig {
  gridRows: number;
  gridColumns: number;
  persistencePath?: string;
}

export class HomeScreenManager {
  private layout: HomeScreenLayout;
  private persistencePath: string | null;

  constructor(config: HomeScreenManagerConfig) {
    this.layout = {
      pages: [this.createEmptyPage(0)],
      currentPage: 0,
      gridRows: config.gridRows,
      gridColumns: config.gridColumns,
    };
    this.persistencePath = config.persistencePath || null;
  }

  /**
   * Get the current home screen layout
   */
  getLayout(): HomeScreenLayout {
    return JSON.parse(JSON.stringify(this.layout)); // Deep copy
  }

  /**
   * Get the current page index
   */
  getCurrentPage(): number {
    return this.layout.currentPage;
  }

  /**
   * Set the current page
   */
  setCurrentPage(pageIndex: number): void {
    if (pageIndex < 0 || pageIndex >= this.layout.pages.length) {
      throw new Error(`Invalid page index: ${pageIndex}`);
    }
    this.layout.currentPage = pageIndex;
    this.persist();
  }

  /**
   * Navigate to the next page (swipe right)
   */
  nextPage(): boolean {
    if (this.layout.currentPage < this.layout.pages.length - 1) {
      this.layout.currentPage++;
      this.persist();
      return true;
    }
    return false;
  }

  /**
   * Navigate to the previous page (swipe left)
   */
  previousPage(): boolean {
    if (this.layout.currentPage > 0) {
      this.layout.currentPage--;
      this.persist();
      return true;
    }
    return false;
  }

  /**
   * Add a new page to the home screen
   */
  addPage(): number {
    const newPageIndex = this.layout.pages.length;
    this.layout.pages.push(this.createEmptyPage(newPageIndex));
    this.persist();
    return newPageIndex;
  }

  /**
   * Remove a page from the home screen
   */
  removePage(pageIndex: number): void {
    if (this.layout.pages.length <= 1) {
      throw new Error('Cannot remove the last page');
    }
    if (pageIndex < 0 || pageIndex >= this.layout.pages.length) {
      throw new Error(`Invalid page index: ${pageIndex}`);
    }

    this.layout.pages.splice(pageIndex, 1);
    
    // Re-index remaining pages
    this.layout.pages.forEach((page, index) => {
      page.pageIndex = index;
    });

    // Adjust current page if necessary
    if (this.layout.currentPage >= this.layout.pages.length) {
      this.layout.currentPage = this.layout.pages.length - 1;
    }

    this.persist();
  }

  /**
   * Add an app shortcut to the home screen
   */
  addAppShortcut(
    appShortcut: AppShortcut,
    position: GridPosition,
    pageIndex?: number
  ): string {
    const targetPage = pageIndex ?? this.layout.currentPage;
    
    if (!this.isPositionValid(position, { rows: 1, columns: 1 })) {
      throw new Error(`Invalid position: row ${position.row}, column ${position.column}`);
    }

    if (!this.isSpaceAvailable(targetPage, position, { rows: 1, columns: 1 })) {
      throw new Error(`Position already occupied: row ${position.row}, column ${position.column}`);
    }

    const item: HomeScreenItem = {
      id: this.generateItemId(),
      type: 'app',
      position,
      size: { rows: 1, columns: 1 },
      data: appShortcut,
    };

    this.layout.pages[targetPage].items.push(item);
    this.persist();
    
    return item.id;
  }

  /**
   * Add a widget to the home screen
   */
  addWidget(
    widget: Widget,
    position: GridPosition,
    size: GridSize,
    pageIndex?: number
  ): string {
    const targetPage = pageIndex ?? this.layout.currentPage;
    
    if (!this.isPositionValid(position, size)) {
      throw new Error(`Invalid position or size: row ${position.row}, column ${position.column}, size ${size.rows}x${size.columns}`);
    }

    if (!this.isSpaceAvailable(targetPage, position, size)) {
      throw new Error(`Insufficient space for widget at row ${position.row}, column ${position.column}`);
    }

    const item: HomeScreenItem = {
      id: this.generateItemId(),
      type: 'widget',
      position,
      size,
      data: widget,
    };

    this.layout.pages[targetPage].items.push(item);
    this.persist();
    
    return item.id;
  }

  /**
   * Add a folder to the home screen
   */
  addFolder(
    folder: Folder,
    position: GridPosition,
    pageIndex?: number
  ): string {
    const targetPage = pageIndex ?? this.layout.currentPage;
    
    if (!this.isPositionValid(position, { rows: 1, columns: 1 })) {
      throw new Error(`Invalid position: row ${position.row}, column ${position.column}`);
    }

    if (!this.isSpaceAvailable(targetPage, position, { rows: 1, columns: 1 })) {
      throw new Error(`Position already occupied: row ${position.row}, column ${position.column}`);
    }

    const item: HomeScreenItem = {
      id: this.generateItemId(),
      type: 'folder',
      position,
      size: { rows: 1, columns: 1 },
      data: folder,
    };

    this.layout.pages[targetPage].items.push(item);
    this.persist();
    
    return item.id;
  }

  /**
   * Remove an item from the home screen
   * Requirement 2.2: Icon removal preserves remaining layout
   */
  removeItem(itemId: string): boolean {
    for (const page of this.layout.pages) {
      const itemIndex = page.items.findIndex(item => item.id === itemId);
      if (itemIndex !== -1) {
        page.items.splice(itemIndex, 1);
        this.persist();
        return true;
      }
    }
    return false;
  }

  /**
   * Move an item to a new position
   * Requirement 2.4: Home screen rearrangement updates positions
   */
  moveItem(
    itemId: string,
    newPosition: GridPosition,
    newPageIndex?: number
  ): void {
    // Find the item
    let item: HomeScreenItem | null = null;
    let currentPageIndex = -1;

    for (let i = 0; i < this.layout.pages.length; i++) {
      const foundItem = this.layout.pages[i].items.find(it => it.id === itemId);
      if (foundItem) {
        item = foundItem;
        currentPageIndex = i;
        break;
      }
    }

    if (!item) {
      throw new Error(`Item not found: ${itemId}`);
    }

    const targetPageIndex = newPageIndex ?? currentPageIndex;

    if (!this.isPositionValid(newPosition, item.size)) {
      throw new Error(`Invalid position: row ${newPosition.row}, column ${newPosition.column}`);
    }

    // Check if space is available (excluding the item itself)
    if (!this.isSpaceAvailable(targetPageIndex, newPosition, item.size, itemId)) {
      throw new Error(`Position already occupied: row ${newPosition.row}, column ${newPosition.column}`);
    }

    // Remove from current page
    this.layout.pages[currentPageIndex].items = this.layout.pages[currentPageIndex].items.filter(
      it => it.id !== itemId
    );

    // Update position and add to target page
    item.position = newPosition;
    this.layout.pages[targetPageIndex].items.push(item);

    this.persist();
  }

  /**
   * Get an item by ID
   */
  getItem(itemId: string): HomeScreenItem | null {
    for (const page of this.layout.pages) {
      const item = page.items.find(it => it.id === itemId);
      if (item) {
        return JSON.parse(JSON.stringify(item)); // Deep copy
      }
    }
    return null;
  }

  /**
   * Get all items on a specific page
   */
  getPageItems(pageIndex: number): HomeScreenItem[] {
    if (pageIndex < 0 || pageIndex >= this.layout.pages.length) {
      throw new Error(`Invalid page index: ${pageIndex}`);
    }
    return JSON.parse(JSON.stringify(this.layout.pages[pageIndex].items)); // Deep copy
  }

  /**
   * Get the number of pages
   */
  getPageCount(): number {
    return this.layout.pages.length;
  }

  /**
   * Serialize the layout to JSON
   */
  serialize(): string {
    return serializeHomeScreenLayout(this.layout);
  }

  /**
   * Load layout from JSON
   */
  loadFromJson(json: string): void {
    const loadedLayout = deserializeHomeScreenLayout(json);
    
    // Validate the loaded layout
    if (!loadedLayout.pages || loadedLayout.pages.length === 0) {
      throw new Error('Invalid layout: must have at least one page');
    }

    this.layout = loadedLayout;
  }

  /**
   * Reset to default empty layout
   */
  reset(): void {
    this.layout = {
      pages: [this.createEmptyPage(0)],
      currentPage: 0,
      gridRows: this.layout.gridRows,
      gridColumns: this.layout.gridColumns,
    };
    this.persist();
  }

  /**
   * Check if a position and size are valid within the grid
   */
  private isPositionValid(position: GridPosition, size: GridSize): boolean {
    return (
      position.row >= 0 &&
      position.column >= 0 &&
      position.row + size.rows <= this.layout.gridRows &&
      position.column + size.columns <= this.layout.gridColumns
    );
  }

  /**
   * Check if space is available at a position
   * Requirement 2.3: Widget grid allocation
   */
  private isSpaceAvailable(
    pageIndex: number,
    position: GridPosition,
    size: GridSize,
    excludeItemId?: string
  ): boolean {
    const page = this.layout.pages[pageIndex];

    // Check each cell that the new item would occupy
    for (let row = position.row; row < position.row + size.rows; row++) {
      for (let col = position.column; col < position.column + size.columns; col++) {
        // Check if any existing item occupies this cell
        for (const item of page.items) {
          if (excludeItemId && item.id === excludeItemId) {
            continue; // Skip the item being moved
          }

          const itemEndRow = item.position.row + item.size.rows;
          const itemEndCol = item.position.column + item.size.columns;

          if (
            row >= item.position.row &&
            row < itemEndRow &&
            col >= item.position.column &&
            col < itemEndCol
          ) {
            return false; // Cell is occupied
          }
        }
      }
    }

    return true;
  }

  /**
   * Create an empty page
   */
  private createEmptyPage(pageIndex: number): HomeScreenPage {
    return {
      pageIndex,
      items: [],
    };
  }

  /**
   * Generate a unique item ID
   */
  private generateItemId(): string {
    return `item_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
  }

  /**
   * Persist the layout (stub for now, would write to file system)
   */
  private persist(): void {
    // In a real implementation, this would write to the file system
    // For now, it's a no-op that can be extended later
    if (this.persistencePath) {
      // Would write to file: fs.writeFileSync(this.persistencePath, this.serialize());
    }
  }
}
