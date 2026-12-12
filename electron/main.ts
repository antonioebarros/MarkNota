import { app, BrowserWindow, dialog, ipcMain, shell, type IpcMainInvokeEvent } from 'electron';
import { execFile } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { constants } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import pkg from '../package.json';

if (process.platform === 'linux') {
  app.commandLine.appendSwitch('enable-transparent-visuals');
}

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

type LocaleCode = 'pt' | 'en' | 'zh';
type SpellcheckMode = 'pt-en' | 'pt' | 'en' | 'off';

interface DialogStrings {
  openTitle: string;
  filterMdAndText: string;
  filterMd: string;
  filterText: string;
  filterAll: string;
  saveTitle: string;
  saveAsTitle: string;
  defaultFileName: string;
  unsavedQuestion: (name: string) => string;
  btnSave: string;
  btnDontSave: string;
  btnCancel: string;
  sandboxRequired: string;
}

const DIALOG_STRINGS: Record<LocaleCode, DialogStrings> = {
  pt: {
    openTitle: 'Abrir arquivo',
    filterMdAndText: 'Markdown e Texto',
    filterMd: 'Markdown (*.md)',
    filterText: 'Texto simples (*.txt)',
    filterAll: 'Todos os arquivos',
    saveTitle: 'Salvar arquivo',
    saveAsTitle: 'Salvar como',
    defaultFileName: 'sem-titulo.md',
    unsavedQuestion: (name) => `Deseja salvar as alterações em "${name}"?`,
    btnSave: 'Salvar',
    btnDontSave: 'Não salvar',
    btnCancel: 'Cancelar',
    sandboxRequired: 'O MarkNota precisa do isolamento do Chromium. No Linux, use um pacote .deb ou um sistema que permita executar o AppImage com o isolamento ativo.'
  },
  en: {
    openTitle: 'Open file',
    filterMdAndText: 'Markdown and Text',
    filterMd: 'Markdown (*.md)',
    filterText: 'Plain text (*.txt)',
    filterAll: 'All files',
    saveTitle: 'Save file',
    saveAsTitle: 'Save as',
    defaultFileName: 'untitled.md',
    unsavedQuestion: (name) => `Do you want to save changes to "${name}"?`,
    btnSave: 'Save',
    btnDontSave: "Don't save",
    btnCancel: 'Cancel',
    sandboxRequired: 'MarkNota requires Chromium sandboxing. On Linux, use the .deb package or run the AppImage on a system that supports sandboxing.'
  },
  zh: {
    openTitle: '打开文件',
    filterMdAndText: 'Markdown 与文本',
    filterMd: 'Markdown (*.md)',
    filterText: '纯文本 (*.txt)',
    filterAll: '所有文件',
    saveTitle: '保存文件',
    saveAsTitle: '另存为',
    defaultFileName: '无标题.md',
    unsavedQuestion: (name) => `是否保存对“${name}”的更改？`,
    btnSave: '保存',
    btnDontSave: '不保存',
    btnCancel: '取消',
    sandboxRequired: 'MarkNota 需要启用 Chromium 沙箱。在 Linux 上，请使用 .deb 软件包，或在支持沙箱的系统上运行 AppImage。'
  }
};

const editorPage = path.join(__dirname, '../dist/index.html');
const devPage = !app.isPackaged && process.env.VITE_DEV_SERVER_URL;
const editorUrl = new URL(devPage || pathToFileURL(editorPage).href);
editorUrl.hash = '';
const authorizedFiles = new Map<string, string>();
const pendingWrites = new Set<string>();
let closePending = false;
let closeApproved = false;

let mainWindow: BrowserWindow | null = null;
let blurEnabled = true;
let currentLocale: LocaleCode = 'pt';

function detectInitialLocale(): LocaleCode {
  try {
    const raw = (app.getLocale() || 'pt').toLowerCase();
    if (raw.startsWith('zh')) return 'zh';
    if (raw.startsWith('en')) return 'en';
    if (raw.startsWith('pt')) return 'pt';
    return 'en';
  } catch {
    return 'pt';
  }
}

/**
 * Copia os dicionários Hunspell locais (pt-BR e en-US) embutidos em assets/dictionaries
 * para a pasta Dictionaries do Electron caso ainda não existam, garantindo corretor 100% offline.
 */
async function ensureLocalDictionaries(): Promise<void> {
  if (process.platform === 'win32') return; // Windows usa a API nativa de spellcheck do sistema
  try {
    const srcDir = path.join(__dirname, '../assets/dictionaries');
    const destDir = path.join(app.getPath('userData'), 'Dictionaries');
    await fs.mkdir(destDir, { recursive: true });
    const files = ['pt-BR-3-0.bdic', 'en-US-10-1.bdic'];
    for (const file of files) {
      const destFile = path.join(destDir, file);
      try {
        await fs.access(destFile);
      } catch {
        const srcFile = path.join(srcDir, file);
        await fs.copyFile(srcFile, destFile);
      }
    }
  } catch {
    // Ignore errors if bundled dictionaries are unavailable
  }
}

function applySpellcheckToWindow(win: BrowserWindow, mode: SpellcheckMode): void {
  try {
    const ses = win.webContents.session;
    if (mode === 'off') {
      ses.setSpellCheckerEnabled(false);
      return;
    }
    ses.setSpellCheckerEnabled(true);
    const langs =
      mode === 'pt' ? ['pt-BR'] : mode === 'en' ? ['en-US'] : ['pt-BR', 'en-US'];
    ses.setSpellCheckerLanguages(langs);
  } catch {
    // Ignore
  }
}

function applySystemBlur(win: BrowserWindow, enable: boolean): void {
  if (process.platform === 'win32') {
    try {
      win.setBackgroundMaterial(enable ? 'acrylic' : 'none');
    } catch {
      try {
        win.setBackgroundMaterial(enable ? 'mica' : 'none');
      } catch {
        // Ignore on older Windows builds
      }
    }
    return;
  }

  if (process.platform !== 'linux') return;
  try {
    const handle = win.getNativeWindowHandle();
    if (!handle || handle.length < 4) return;
    const xid = handle.readUInt32LE(0);
    if (!xid) return;

    const args = enable
      ? ['-id', String(xid), '-f', '_KDE_NET_WM_BLUR_BEHIND_REGION', '32c', '-set', '_KDE_NET_WM_BLUR_BEHIND_REGION', '0']
      : ['-id', String(xid), '-remove', '_KDE_NET_WM_BLUR_BEHIND_REGION'];

    execFile('xprop', args, () => {
      // Ignore errors on non-X11 or non-KWin environments
    });
  } catch {
    // Ignore
  }
}

function isAllowedAppUrl(targetUrl: string): boolean {
  try {
    const url = new URL(targetUrl);
    url.hash = '';
    return url.href === editorUrl.href;
  } catch {
    return false;
  }
}

function handle(channel: string, listener: (event: IpcMainInvokeEvent, ...args: unknown[]) => unknown): void {
  ipcMain.handle(channel, (event, ...args: unknown[]) => {
    const sender = event.senderFrame;
    if (!mainWindow || event.sender !== mainWindow.webContents ||
        !sender || sender !== event.sender.mainFrame || !isAllowedAppUrl(sender.url)) {
      throw new Error('IPC sender rejected');
    }
    return listener(event, ...args);
  });
}

function createWindow(): void {
  const isWin = process.platform === 'win32';
  const iconFile = isWin ? '../assets/icon.ico' : '../assets/icon-256.png';

  mainWindow = new BrowserWindow({
    width: 980,
    height: 680,
    minWidth: 520,
    minHeight: 380,
    title: 'MarkNota',
    icon: path.join(__dirname, iconFile),
    frame: false,
    transparent: true,
    backgroundColor: '#00000000',
    ...(isWin ? { backgroundMaterial: 'acrylic' as const } : {}),
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      spellcheck: true
    }
  });

  applySpellcheckToWindow(mainWindow, 'pt-en');

  // Security: block opening new Electron windows or navigating away from app
  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (!isAllowedAppUrl(url)) event.preventDefault();
  });
  mainWindow.webContents.on('will-redirect', (event, url) => {
    if (!isAllowedAppUrl(url)) event.preventDefault();
  });

  // Envia sugestões de correção ortográfica e estado para o menu de contexto em vidro fosco
  mainWindow.webContents.on('context-menu', (_event, params) => {
    mainWindow?.webContents.send('window:context-menu', {
      x: params.x,
      y: params.y,
      misspelledWord: params.misspelledWord || '',
      suggestions: (params.dictionarySuggestions || []).slice(0, 5),
      isEditable: params.isEditable,
      selectionText: params.selectionText || ''
    });
  });

  mainWindow.once('ready-to-show', () => {
    if (!mainWindow) return;
    mainWindow.show();
    applySystemBlur(mainWindow, blurEnabled);
  });

  mainWindow.on('maximize', () => {
    mainWindow?.webContents.send('window:maximized-changed', true);
  });

  mainWindow.on('unmaximize', () => {
    mainWindow?.webContents.send('window:maximized-changed', false);
  });

  mainWindow.on('close', (event) => {
    if (closeApproved || mainWindow?.webContents.isCrashed()) return;
    event.preventDefault();
    if (closePending) return;
    closePending = true;
    mainWindow?.webContents.send('window:confirm-close');
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
    authorizedFiles.clear();
    closePending = false;
    closeApproved = false;
  });

  if (devPage) {
    void mainWindow.loadURL(editorUrl.href);
  } else {
    void mainWindow.loadFile(editorPage);
  }
}

app.whenReady().then(async () => {
  currentLocale = detectInitialLocale();
  if (app.isPackaged && app.commandLine.hasSwitch('no-sandbox')) {
    dialog.showErrorBox('MarkNota', DIALOG_STRINGS[currentLocale].sandboxRequired);
    app.quit();
    return;
  }
  await ensureLocalDictionaries();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// Window controls
handle('window:minimize', () => mainWindow?.minimize());
handle('window:maximize', () => {
  if (!mainWindow) return false;
  if (mainWindow.isMaximized()) {
    mainWindow.unmaximize();
    return false;
  } else {
    mainWindow.maximize();
    return true;
  }
});
handle('window:close', () => mainWindow?.close());
handle('window:finishClose', (_event, approved) => {
  if (!closePending) return;
  closePending = false;
  if (approved !== true) return;
  closeApproved = true;
  mainWindow?.close();
});
handle('window:isMaximized', () => mainWindow?.isMaximized() ?? false);

handle('window:setBlur', (_event, enabled: unknown) => {
  blurEnabled = Boolean(enabled);
  if (mainWindow) {
    applySystemBlur(mainWindow, blurEnabled);
  }
  return blurEnabled;
});

handle('app:setLocale', (_event, locale: unknown) => {
  if (locale === 'pt' || locale === 'en' || locale === 'zh') {
    currentLocale = locale;
  }
  return currentLocale;
});

handle('spell:setMode', (_event, mode: unknown) => {
  if (mode === 'pt-en' || mode === 'pt' || mode === 'en' || mode === 'off') {
    if (mainWindow) {
      applySpellcheckToWindow(mainWindow, mode);
    }
    return true;
  }
  return false;
});

handle('spell:replace', (_event, word: unknown) => {
  if (mainWindow && typeof word === 'string' && word.trim()) {
    mainWindow.webContents.replaceMisspelling(word);
  }
});

handle('spell:addWord', (_event, word: unknown) => {
  if (mainWindow && typeof word === 'string' && word.trim()) {
    return mainWindow.webContents.session.addWordToSpellCheckerDictionary(word.trim());
  }
  return false;
});

type FileIssue = 'notFile' | 'missing' | 'permission' | 'tooLarge' | 'invalidText' |
  'changed' | 'readFailed' | 'writeFailed';

const FILE_MESSAGES: Record<LocaleCode, Record<FileIssue, string>> = {
  pt: {
    notFile: 'O caminho selecionado não é um arquivo.',
    missing: 'O arquivo ou a pasta não existe.',
    permission: 'Permissão negada.',
    tooLarge: 'O arquivo excede o limite de 10 MB.',
    invalidText: 'O arquivo não contém texto UTF-8 válido.',
    changed: 'O arquivo mudou durante o salvamento. Confira o original e tente novamente.',
    readFailed: 'Não foi possível abrir o arquivo.',
    writeFailed: 'Não foi possível salvar o arquivo.'
  },
  en: {
    notFile: 'The selected path is not a file.',
    missing: 'The file or folder does not exist.',
    permission: 'Permission denied.',
    tooLarge: 'The file exceeds the 10 MB limit.',
    invalidText: 'The file does not contain valid UTF-8 text.',
    changed: 'The file changed while saving. Check the original and try again.',
    readFailed: 'Could not open the file.',
    writeFailed: 'Could not save the file.'
  },
  zh: {
    notFile: '所选路径不是文件。',
    missing: '文件或文件夹不存在。',
    permission: '权限不足。',
    tooLarge: '文件超过 10 MB 的限制。',
    invalidText: '文件未包含有效的 UTF-8 文本。',
    changed: '文件在保存期间发生了变化。请检查原文件后重试。',
    readFailed: '无法打开文件。',
    writeFailed: '无法保存文件。'
  }
};

class FileError extends Error {
  constructor(readonly issue: FileIssue) {
    super(issue);
  }
}

function fileIssue(error: unknown, fallback: FileIssue): FileIssue {
  if (error instanceof FileError) return error.issue;
  switch ((error as NodeJS.ErrnoException | undefined)?.code) {
    case 'ENOENT': return 'missing';
    case 'EACCES':
    case 'EPERM': return 'permission';
    default: return fallback;
  }
}

async function showFileErrors(message: FileIssue, details: string[]): Promise<void> {
  if (!mainWindow || details.length === 0) return;
  await dialog.showMessageBox(mainWindow, {
    type: 'error',
    title: 'MarkNota',
    message: FILE_MESSAGES[currentLocale][message],
    detail: details.join('\n')
  });
}

async function readSafeTextFile(filePath: string) {
  const resolved = path.resolve(filePath);
  const canonical = await fs.realpath(resolved);
  if (!(await fs.stat(canonical)).isFile()) throw new FileError('notFile');

  const flags = constants.O_RDONLY | (process.platform === 'win32'
    ? 0 : constants.O_NONBLOCK | constants.O_NOFOLLOW);
  const file = await fs.open(canonical, flags);
  try {
    const stat = await file.stat();
    if (!stat.isFile()) throw new FileError('notFile');
    if (stat.size > MAX_FILE_SIZE_BYTES) throw new FileError('tooLarge');

    const chunks: Buffer[] = [];
    let size = 0;
    while (size <= MAX_FILE_SIZE_BYTES) {
      const chunk = Buffer.allocUnsafe(Math.min(64 * 1024, MAX_FILE_SIZE_BYTES + 1 - size));
      const { bytesRead } = await file.read(chunk, 0, chunk.length, null);
      if (bytesRead === 0) break;
      chunks.push(chunk.subarray(0, bytesRead));
      size += bytesRead;
    }
    if (size > MAX_FILE_SIZE_BYTES) throw new FileError('tooLarge');

    let content: string;
    try {
      content = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(Buffer.concat(chunks, size));
    } catch {
      throw new FileError('invalidText');
    }
    if (content.includes('\0')) throw new FileError('invalidText');

    authorizedFiles.set(resolved, canonical);
    return { filePath: resolved, name: path.basename(resolved), content };
  } finally {
    await file.close();
  }
}

async function openSelectedFiles(paths: string[]) {
  const opened = [];
  const errors = [];
  const messages = FILE_MESSAGES[currentLocale];
  for (const selection of paths) {
    let filePath = selection;
    try {
      if (/^file:/i.test(selection)) filePath = fileURLToPath(selection);
      opened.push(await readSafeTextFile(filePath));
    } catch (error) {
      const reason = messages[fileIssue(error, 'readFailed')];
      errors.push(`${path.basename(filePath)} — ${reason}`);
    }
  }
  if (errors.length) void showFileErrors('readFailed', errors).catch(() => {});
  return opened;
}

async function resolveSaveTarget(filePath: string): Promise<string> {
  try {
    return await fs.realpath(filePath);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    const entry = await fs.lstat(filePath).catch((failure: NodeJS.ErrnoException) => {
      if (failure.code !== 'ENOENT') throw failure;
    });
    if (entry) throw error;
    return path.join(await fs.realpath(path.dirname(filePath)), path.basename(filePath));
  }
}

async function writeFileAtomically(target: string, content: string): Promise<void> {
  const stat = await fs.lstat(target).catch((error: NodeJS.ErrnoException) => {
    if (error.code !== 'ENOENT') throw error;
  });
  if (stat && !stat.isFile()) throw new FileError('notFile');
  if (stat) await fs.access(target, constants.W_OK);

  const temporary = path.join(path.dirname(target), `.marknota-${randomUUID()}.tmp`);
  const file = await fs.open(temporary, 'wx', 0o600);
  try {
    try {
      await file.writeFile(content, 'utf-8');
      if (stat && process.platform !== 'win32') {
        const temporaryStat = await file.stat();
        if (stat.uid !== temporaryStat.uid || stat.gid !== temporaryStat.gid) {
          await file.chown(stat.uid, stat.gid);
        }
        await file.chmod(stat.mode & 0o777);
      }
      await file.sync();
    } finally {
      await file.close();
    }

    const latest = await fs.lstat(target).catch((error: NodeJS.ErrnoException) => {
      if (error.code !== 'ENOENT') throw error;
    });
    if (latest?.dev !== stat?.dev || latest?.ino !== stat?.ino ||
        latest?.ctimeMs !== stat?.ctimeMs || latest?.size !== stat?.size) {
      throw new FileError('changed');
    }
    await fs.rename(temporary, target);
  } finally {
    await fs.rm(temporary, { force: true });
  }
}

// Última pasta usada em Abrir/Salvar (apenas durante a sessão)
let lastUsedDir: string | null = null;

function rememberDir(filePath: string): void {
  lastUsedDir = path.dirname(filePath);
}

async function dirExists(dir: string): Promise<boolean> {
  try {
    return (await fs.stat(dir)).isDirectory();
  } catch {
    return false;
  }
}

/** Pasta padrão: última usada → Documentos → home. */
async function getDefaultDir(): Promise<string> {
  if (lastUsedDir && (await dirExists(lastUsedDir))) return lastUsedDir;
  try {
    const docs = app.getPath('documents');
    if (await dirExists(docs)) return docs;
  } catch {
    // Ignore
  }
  return app.getPath('home');
}

async function getDefaultSavePath(fileName: string): Promise<string> {
  return path.join(await getDefaultDir(), path.basename(fileName));
}

// File operations
handle('file:open', async () => {
  if (!mainWindow) return null;
  const s = DIALOG_STRINGS[currentLocale];
  const result = await dialog.showOpenDialog(mainWindow, {
    title: s.openTitle,
    defaultPath: await getDefaultDir(),
    properties: ['openFile', 'multiSelections'],
    filters: [
      { name: s.filterMdAndText, extensions: ['md', 'markdown', 'txt'] },
      { name: s.filterMd, extensions: ['md', 'markdown'] },
      { name: s.filterText, extensions: ['txt'] },
      { name: s.filterAll, extensions: ['*'] }
    ]
  });

  if (result.canceled || result.filePaths.length === 0) return null;
  rememberDir(result.filePaths[0]);

  return openSelectedFiles(result.filePaths);
});

// The isolated preload sends these paths only for a trusted OS drop event.
handle('file:drop', async (_event, paths) => {
  if (!Array.isArray(paths) || !paths.every((item) => typeof item === 'string' && path.isAbsolute(item))) {
    return [];
  }
  return openSelectedFiles(paths);
});

const initialPaths = process.argv.slice(app.isPackaged ? 1 : 2).filter((arg) => arg && !arg.startsWith('-'));
handle('app:getInitialFiles', () => openSelectedFiles(initialPaths.splice(0)));

async function saveDocument(payload: unknown, forceSaveAs: boolean) {
  if (!mainWindow || typeof payload !== 'object' || payload === null) return null;
  const data = payload as { filePath?: unknown; defaultName?: unknown; content?: unknown };
  if (typeof data.content !== 'string') throw new Error('Invalid document content');

  const s = DIALOG_STRINGS[currentLocale];
  const existingPath = !forceSaveAs && typeof data.filePath === 'string' ? data.filePath : null;
  let filePath = existingPath;
  if (!filePath) {
    const defaultName = typeof data.defaultName === 'string' && data.defaultName.trim()
      ? data.defaultName : s.defaultFileName;
    const result = await dialog.showSaveDialog(mainWindow, {
      title: forceSaveAs ? s.saveAsTitle : s.saveTitle,
      defaultPath: await getDefaultSavePath(defaultName),
      filters: [
        { name: s.filterMd, extensions: ['md'] },
        { name: s.filterText, extensions: ['txt'] },
        { name: s.filterAll, extensions: ['*'] }
      ]
    });
    if (result.canceled || !result.filePath) return null;
    filePath = result.filePath;
  }

  try {
    const authorizedTarget = existingPath ? authorizedFiles.get(existingPath) : undefined;
    if (existingPath && !authorizedTarget) throw new FileError('writeFailed');
    if (Buffer.byteLength(data.content, 'utf-8') > MAX_FILE_SIZE_BYTES) throw new FileError('tooLarge');

    const target = await resolveSaveTarget(filePath);
    if ((authorizedTarget && target !== authorizedTarget) || pendingWrites.has(target)) {
      throw new FileError('writeFailed');
    }

    pendingWrites.add(target);
    try {
      await writeFileAtomically(target, data.content);
    } finally {
      pendingWrites.delete(target);
    }
    authorizedFiles.set(filePath, target);
    rememberDir(filePath);
    return { filePath, name: path.basename(filePath) };
  } catch (error) {
    const issue = fileIssue(error, 'writeFailed');
    const reason = issue === 'writeFailed' ? '' : FILE_MESSAGES[currentLocale][issue];
    await showFileErrors('writeFailed', [path.basename(filePath), reason].filter(Boolean));
    return null;
  }
}

handle('file:save', (_event, payload) => saveDocument(payload, false));
handle('file:saveAs', (_event, payload) => saveDocument(payload, true));

handle('dialog:confirmUnsaved', async (_event, fileName: unknown) => {
  if (!mainWindow) return 'cancel';
  const s = DIALOG_STRINGS[currentLocale];
  const safeName = typeof fileName === 'string' && fileName.trim() ? fileName : s.defaultFileName;
  const result = await dialog.showMessageBox(mainWindow, {
    type: 'question',
    title: 'MarkNota',
    message: s.unsavedQuestion(safeName),
    buttons: [s.btnSave, s.btnDontSave, s.btnCancel],
    defaultId: 0,
    cancelId: 2
  });
  if (result.response === 0) return 'save';
  if (result.response === 1) return 'discard';
  return 'cancel';
});

handle('fonts:list', async () => {
  if (process.platform === 'win32') {
    return new Promise<string[]>((resolve) => {
      execFile(
        'powershell.exe',
        [
          '-NoProfile',
          '-NonInteractive',
          '-Command',
          '[Console]::OutputEncoding = [System.Text.Encoding]::UTF8; Add-Type -AssemblyName System.Drawing; (New-Object System.Drawing.Text.InstalledFontCollection).Families.Name'
        ],
        { maxBuffer: 4 * 1024 * 1024 },
        (err, stdout) => {
          if (err || !stdout) {
            resolve([]);
            return;
          }
          const set = new Set<string>();
          for (const line of stdout.split(/\r?\n/)) {
            const name = line.trim();
            if (name && !name.startsWith('@')) {
              set.add(name);
            }
          }
          resolve(Array.from(set).sort((a, b) => a.localeCompare(b)));
        }
      );
    });
  }

  if (process.platform !== 'linux') {
    return [];
  }
  return new Promise<string[]>((resolve) => {
    execFile('fc-list', [':', 'family'], { maxBuffer: 4 * 1024 * 1024 }, (err, stdout) => {
      if (err || !stdout) {
        resolve([]);
        return;
      }
      const set = new Set<string>();
      for (const line of stdout.split('\n')) {
        for (const part of line.split(',')) {
          const name = part.trim();
          if (name && !name.startsWith('.')) {
            set.add(name);
          }
        }
      }
      resolve(Array.from(set).sort((a, b) => a.localeCompare(b)));
    });
  });
});

// Ações de edição nativas (usadas pelo menu de contexto). Passam pelos
// handlers do editor, então copiar/colar respeita o Markdown.
const EDIT_ACTIONS = ['copy', 'cut', 'paste', 'selectAll', 'undo', 'redo'] as const;
type EditAction = (typeof EDIT_ACTIONS)[number];
handle('edit:run', (_event, action: unknown) => {
  if (!mainWindow || !EDIT_ACTIONS.includes(action as EditAction)) return;
  const wc = mainWindow.webContents;
  switch (action as EditAction) {
    case 'copy': wc.copy(); break;
    case 'cut': wc.cut(); break;
    case 'paste': wc.paste(); break;
    case 'selectAll': wc.selectAll(); break;
    case 'undo': wc.undo(); break;
    case 'redo': wc.redo(); break;
  }
});

handle('app:getInfo', () => ({
  name: 'MarkNota',
  version: pkg.version,
  author: 'antonioebarros',
  repository: 'https://github.com/antonioebarros/MarkNota',
  platform: process.platform,
  electron: process.versions.electron,
  systemLocale: app.getLocale()
}));

handle('shell:openExternal', (_event, url: unknown) => {
  if (typeof url !== 'string') return;
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return shell.openExternal(parsed.toString());
    }
  } catch {
    // Ignore invalid URLs
  }
});
