/**
 * Data models for home screen layout management
 */

export interface HomeScreenLayout {
  pages: HomeScreenPage[];
  currentPage: number;
  gridRows: number;
  gridColumns: number;
}

export interface HomeScreenPage {
  pageIndex: number;
  items: HomeScreenItem[];
}

export interface HomeScreenItem {
  id: string;
  type: 'app' | 'widget' | 'folder';
  position: GridPosition;
  size: GridSize;
  data: AppShortcut | Widget | Folder;
}

export interface GridPosition {
  row: number;
  column: number;
}

export interface GridSize {
  rows: number;
  columns: number;
}

export interface AppShortcut {
  packageName: string;
  label: string;
  iconPath: string;
}

export interface Widget {
  widgetId: string;
  packageName: string;
  className: string;
  label: string;
}

export interface Folder {
  folderId: string;
  label: string;
  items: AppShortcut[];
}
