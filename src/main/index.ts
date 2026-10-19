import { app, shell, BrowserWindow, ipcMain, dialog } from 'electron'
import { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'
import {
  initDatabase,
  getCustomersWithBalance,
  addCustomer,
  updateCustomer,
  deleteCustomer,
  getCustomerTransactions,
  addTransaction,
  updateTransaction,
  deleteTransaction,
  getTodayStats,
  getDatabaseStatus,
  createDatabaseBackup,
  restoreDatabaseBackup,
  type NewTransactionInput,
  type UpdateTransactionInput
} from './db'
import { exportCustomerLedgerToPdf, printCustomerLedger, exportDataToCsv } from './export'
import {
  initDropboxService,
  connectDropbox,
  disconnectDropbox,
  getDropboxStatus,
  setDropboxSyncSettings,
  syncDatabaseToDropbox,
  restoreDatabaseFromDropbox,
  mergeDatabaseFromDropbox,
  checkDropboxConflict,
  handleAppBeforeQuit,
  type DropboxSyncSettings
} from './dropboxService'

let mainWindow: BrowserWindow | null = null

function createWindow(): void {
  // Create the browser window.
  const win = new BrowserWindow({
    width: 900,
    height: 670,
    show: false,
    autoHideMenuBar: true,
    icon,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false
    }
  })

  mainWindow = win

  win.on('ready-to-show', () => {
    win.show()
  })

  win.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  // HMR for renderer base on electron-vite cli.
  // Load the remote URL for development or the local html file for production.
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    win.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    win.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.whenReady().then(() => {
  // Initialize the SQLite database on startup
  initDatabase()

  // Initialize the Dropbox Cloud Backup & Synchronization service
  initDropboxService()

  // Set app user model id for windows
  electronApp.setAppUserModelId('com.shekak.app')

  // Default open or close DevTools by F12 in development
  // and ignore CommandOrControl + R in production.
  // see https://github.com/alex8088/electron-toolkit/tree/master/packages/utils
  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  // IPC test
  ipcMain.on('ping', () => console.log('pong'))

  // Database diagnostic status IPC
  ipcMain.handle('db:status', () => {
    try {
      const result = getDatabaseStatus()
      return { success: true, data: result }
    } catch (err) {
      return { success: false, error: (err as Error).message }
    }
  })

  // Open external URL safely via OS default browser / native apps (e.g. WhatsApp)
  ipcMain.handle('app:openExternal', async (_event, url: string) => {
    try {
      if (!url || typeof url !== 'string') {
        throw new Error('رابط غير صالح')
      }
      const parsed = new URL(url)
      if (
        parsed.protocol !== 'https:' &&
        parsed.protocol !== 'http:' &&
        parsed.protocol !== 'mailto:'
      ) {
        throw new Error('نوع الرابط غير مسموح به لأسباب أمنية')
      }
      await shell.openExternal(url)
      return { success: true }
    } catch (err) {
      console.error('Failed to open external URL:', err)
      return { success: false, error: (err as Error).message }
    }
  })

  // ==========================================
  // Customers IPC Handlers
  // ==========================================
  ipcMain.handle('customers:getAll', () => {
    return getCustomersWithBalance()
  })

  ipcMain.handle(
    'customers:add',
    (
      _event,
      nameOrData: string | { name: string; phone?: string; notes?: string },
      phone?: string,
      notes?: string
    ) => {
      if (typeof nameOrData === 'object' && nameOrData !== null) {
        return addCustomer(nameOrData.name, nameOrData.phone, nameOrData.notes)
      }
      return addCustomer(nameOrData, phone, notes)
    }
  )

  ipcMain.handle(
    'customers:update',
    (
      _event,
      idOrData: number | { id: number; name: string; phone?: string; notes?: string },
      name?: string,
      phone?: string,
      notes?: string
    ) => {
      if (typeof idOrData === 'object' && idOrData !== null) {
        return updateCustomer(idOrData.id, idOrData.name, idOrData.phone, idOrData.notes)
      }
      return updateCustomer(idOrData, name!, phone, notes)
    }
  )

  ipcMain.handle('customers:delete', (_event, id: number) => {
    return deleteCustomer(id)
  })

  // ==========================================
  // Transactions IPC Handlers
  // ==========================================
  ipcMain.handle('transactions:getByCustomer', (_event, customerId: number) => {
    return getCustomerTransactions(customerId)
  })

  ipcMain.handle('transactions:add', (_event, data: NewTransactionInput) => {
    return addTransaction(data)
  })

  ipcMain.handle(
    'transactions:update',
    (
      _event,
      idOrData: number | ({ id: number } & UpdateTransactionInput),
      data?: UpdateTransactionInput
    ) => {
      if (typeof idOrData === 'object' && idOrData !== null) {
        const { id, ...rest } = idOrData
        return updateTransaction(id, rest)
      }
      return updateTransaction(idOrData, data!)
    }
  )

  ipcMain.handle('transactions:delete', (_event, id: number) => {
    return deleteTransaction(id)
  })

  ipcMain.handle('transactions:getTodaySummary', () => {
    return getTodayStats()
  })

  // ==========================================
  // Backup & Restore IPC Handlers (Phase 4.2)
  // ==========================================
  ipcMain.handle('backup:create', async () => {
    try {
      const today = new Date().toISOString().split('T')[0]
      const defaultName = `shekak_backup_${today}.db`
      const win = mainWindow || BrowserWindow.getFocusedWindow()
      const { canceled, filePath } = await dialog.showSaveDialog(win!, {
        title: 'إنشاء نسخة احتياطية لقاعدة البيانات',
        defaultPath: defaultName,
        filters: [{ name: 'ملفات قاعدة بيانات SQLite (*.db)', extensions: ['db', 'sqlite'] }]
      })

      if (canceled || !filePath) {
        return { success: false, canceled: true }
      }

      await createDatabaseBackup(filePath)
      return { success: true, filePath }
    } catch (err) {
      console.error('Backup creation failed:', err)
      return { success: false, error: (err as Error).message || 'فشل في إنشاء النسخة الاحتياطية' }
    }
  })

  ipcMain.handle('backup:restore', async () => {
    try {
      const win = mainWindow || BrowserWindow.getFocusedWindow()
      const { canceled, filePaths } = await dialog.showOpenDialog(win!, {
        title: 'استعادة نسخة احتياطية لقاعدة البيانات',
        properties: ['openFile'],
        filters: [{ name: 'ملفات قاعدة بيانات SQLite (*.db)', extensions: ['db', 'sqlite'] }]
      })

      if (canceled || !filePaths || filePaths.length === 0) {
        return { success: false, canceled: true }
      }

      const selectedFile = filePaths[0]
      await restoreDatabaseBackup(selectedFile)

      // Notify all active renderer windows to reload UI state
      const allWindows = BrowserWindow.getAllWindows()
      for (const w of allWindows) {
        if (!w.isDestroyed()) {
          w.webContents.send('database:restored')
        }
      }

      return { success: true, filePath: selectedFile }
    } catch (err) {
      console.error('Backup restore failed:', err)
      return { success: false, error: (err as Error).message || 'فشل في استعادة النسخة الاحتياطية' }
    }
  })

  // ==========================================
  // Print & Export IPC Handlers (Phase 4.1)
  // ==========================================
  ipcMain.handle('export:pdf', async (_event, customerId: number) => {
    return exportCustomerLedgerToPdf(mainWindow, customerId)
  })

  ipcMain.handle('export:print', async (_event, customerId: number) => {
    return printCustomerLedger(mainWindow, customerId)
  })

  ipcMain.handle('export:csv', async (_event, data: any, defaultFilename?: string) => {
    return exportDataToCsv(mainWindow, data, defaultFilename)
  })

  // ==========================================
  // Dropbox Cloud Sync IPC Handlers
  // ==========================================
  ipcMain.handle('dropbox:connect', async () => {
    return connectDropbox(mainWindow)
  })

  ipcMain.handle('dropbox:disconnect', async () => {
    return disconnectDropbox()
  })

  ipcMain.handle('dropbox:getStatus', () => {
    return getDropboxStatus()
  })

  ipcMain.handle('dropbox:setSyncSettings', (_event, settings: DropboxSyncSettings) => {
    return setDropboxSyncSettings(settings)
  })

  ipcMain.handle('dropbox:syncNow', async () => {
    return syncDatabaseToDropbox()
  })

  ipcMain.handle('dropbox:restoreFromCloud', async () => {
    return restoreDatabaseFromDropbox(mainWindow)
  })

  ipcMain.handle('dropbox:mergeFromCloud', async () => {
    return mergeDatabaseFromDropbox(mainWindow)
  })

  ipcMain.handle('dropbox:checkConflict', async () => {
    return checkDropboxConflict()
  })

  createWindow()

  app.on('activate', function () {
    // On macOS it's common to re-create a window in the app when the
    // dock icon is clicked and there are no other windows open.
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

// Lifecycle hook: background backup sync on app close if auto-sync is enabled
app.on('before-quit', (e) => {
  handleAppBeforeQuit(e)
})

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
