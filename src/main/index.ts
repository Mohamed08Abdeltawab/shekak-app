import { app, shell, BrowserWindow, ipcMain } from 'electron'
import { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'
import {
  initDatabase,
  getDatabase,
  getCustomersWithBalance,
  addCustomer,
  updateCustomer,
  deleteCustomer,
  getCustomerTransactions,
  addTransaction,
  deleteTransaction,
  getTodayStats,
  type NewTransactionInput
} from './db'

function createWindow(): void {
  // Create the browser window.
  const mainWindow = new BrowserWindow({
    width: 900,
    height: 670,
    show: false,
    autoHideMenuBar: true,
    ...(process.platform === 'linux' ? { icon } : {}),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  // HMR for renderer base on electron-vite cli.
  // Load the remote URL for development or the local html file for production.
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.whenReady().then(() => {
  // Initialize the SQLite database on startup
  initDatabase()

  // Set app user model id for windows
  electronApp.setAppUserModelId('com.electron')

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
      const db = getDatabase()
      const result = db.prepare('SELECT 1 as connected, datetime("now") as server_time').get()
      return { success: true, data: result }
    } catch (err) {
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

  ipcMain.handle('transactions:delete', (_event, id: number) => {
    return deleteTransaction(id)
  })

  ipcMain.handle('transactions:getTodaySummary', () => {
    return getTodayStats()
  })

  createWindow()

  app.on('activate', function () {
    // On macOS it's common to re-create a window in the app when the
    // dock icon is clicked and there are no other windows open.
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
