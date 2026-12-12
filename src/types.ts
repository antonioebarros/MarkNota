import type { LanguageSetting, SpellcheckMode } from './i18n';

export interface TabDocument {
  id: string;
  title: string;
  filePath: string | null;
  content: string;
  savedContent: string;
  dirty: boolean;
  isUntitled?: boolean;
  untitledIndex?: number;
}

export type ThemeId = 'dark' | 'nyx' | 'calma-grafite' | 'light';

export interface AppSettings {
  theme: ThemeId;
  opacity: number;
  blur: boolean;
  centered: boolean;
  fontFamily: string;
  fontSize: number;
  lineHeight: number;
  zoom: number;
  showStatusBar: boolean;
  language: LanguageSetting;
  spellcheck: SpellcheckMode;
  fontV2?: boolean;
}

export interface OpenedFile {
  filePath: string;
  name: string;
  content: string;
}

export interface SavedFile {
  filePath: string;
  name: string;
}

export interface AppInfo {
  name: string;
  version: string;
  author: string;
  repository: string;
  platform: string;
  electron: string;
  systemLocale: string;
}

export interface ContextMenuData {
  x: number;
  y: number;
  misspelledWord: string;
  suggestions: string[];
  isEditable: boolean;
  selectionText: string;
}

declare global {
  interface Window {
    markNotaAPI: {
      minimizeWindow: () => Promise<void>;
      maximizeWindow: () => Promise<boolean>;
      closeWindow: () => Promise<void>;
      finishClose: (approved: boolean) => Promise<void>;
      onConfirmClose: (callback: () => void) => void;
      isMaximized: () => Promise<boolean>;
      setBlur: (enabled: boolean) => Promise<boolean>;
      setLocale: (locale: 'pt' | 'en' | 'zh') => Promise<string>;
      setSpellcheck: (mode: SpellcheckMode) => Promise<boolean>;
      replaceMisspelling: (word: string) => Promise<void>;
      addWordToDictionary: (word: string) => Promise<boolean>;
      onContextMenu: (callback: (data: ContextMenuData) => void) => () => void;
      onMaximizedChanged: (callback: (isMaximized: boolean) => void) => () => void;
      openFiles: () => Promise<OpenedFile[] | null>;
      getInitialFiles: () => Promise<OpenedFile[]>;
      onDropFiles: (callback: (files: OpenedFile[]) => void) => void;
      saveFile: (payload: { filePath: string | null; defaultName: string; content: string }) => Promise<SavedFile | null>;
      saveFileAs: (payload: { defaultName: string; content: string }) => Promise<SavedFile | null>;
      confirmUnsaved: (fileName: string) => Promise<'save' | 'discard' | 'cancel'>;
      runEditAction: (action: 'copy' | 'cut' | 'paste' | 'selectAll' | 'undo' | 'redo') => Promise<void>;
      getAppInfo: () => Promise<AppInfo>;
      listSystemFonts: () => Promise<string[]>;
      openExternal: (url: string) => Promise<void>;
    };
  }
}
