import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'
import type { NewTransactionInput, UpdateTransactionInput, DropboxSyncSettings } from './index.d'

// Custom APIs for renderer
const api = {
  checkDbStatus: (): Promise<{ success: boolean; data?: unknown; error?: string }> =>
    ipcRenderer.invoke('db:status'),

  // Customer Operations
  getCustomers: () => ipcRenderer.invoke('customers:getAll'),
  getCustomersWithBalance: () => ipcRenderer.invoke('customers:getAll'),
  addCustomer: (name: string, phone?: string, notes?: string) =>
    ipcRenderer.invoke('customers:add', name, phone, notes),
  updateCustomer: (id: number, name: string, phone?: string, notes?: string) =>
    ipcRenderer.invoke('customers:update', id, name, phone, notes),
  deleteCustomer: (id: number) => ipcRenderer.invoke('customers:delete', id),

  // Transaction Operations
  getCustomerTransactions: (customerId: number) =>
    ipcRenderer.invoke('transactions:getByCustomer', customerId),
  addTransaction: (data: NewTransactionInput) => ipcRenderer.invoke('transactions:add', data),
  updateTransaction: (id: number, data: UpdateTransactionInput) =>
    ipcRenderer.invoke('transactions:update', id, data),
  deleteTransaction: (id: number) => ipcRenderer.invoke('transactions:delete', id),
  getTodaySummary: () => ipcRenderer.invoke('transactions:getTodaySummary'),

  // Backup & Restore Operations (Phase 4.2)
  createBackup: () => ipcRenderer.invoke('backup:create'),
  restoreBackup: () => ipcRenderer.invoke('backup:restore'),

  // Print & Export Operations (Phase 4.1)
  exportLedgerPDF: (customerId: number) => ipcRenderer.invoke('export:pdf', customerId),
  printLedger: (customerId: number) => ipcRenderer.invoke('export:print', customerId),
  exportToCSV: (data: any, defaultFilename?: string) =>
    ipcRenderer.invoke('export:csv', data, defaultFilename),

  // External Link Handling (e.g. WhatsApp, Browser)
  openExternal: (url: string) => ipcRenderer.invoke('app:openExternal', url),

  // Namespace helpers
  customers: {
    getAll: () => ipcRenderer.invoke('customers:getAll'),
    add: (name: string, phone?: string, notes?: string) =>
      ipcRenderer.invoke('customers:add', name, phone, notes),
    update: (id: number, name: string, phone?: string, notes?: string) =>
      ipcRenderer.invoke('customers:update', id, name, phone, notes),
    delete: (id: number) => ipcRenderer.invoke('customers:delete', id)
  },
  transactions: {
    getByCustomer: (customerId: number) =>
      ipcRenderer.invoke('transactions:getByCustomer', customerId),
    add: (data: NewTransactionInput) => ipcRenderer.invoke('transactions:add', data),
    update: (id: number, data: UpdateTransactionInput) =>
      ipcRenderer.invoke('transactions:update', id, data),
    delete: (id: number) => ipcRenderer.invoke('transactions:delete', id),
    getTodaySummary: () => ipcRenderer.invoke('transactions:getTodaySummary')
  },
  backup: {
    create: () => ipcRenderer.invoke('backup:create'),
    restore: () => ipcRenderer.invoke('backup:restore')
  },
  export: {
    pdf: (customerId: number) => ipcRenderer.invoke('export:pdf', customerId),
    print: (customerId: number) => ipcRenderer.invoke('export:print', customerId),
    csv: (data: any, defaultFilename?: string) =>
      ipcRenderer.invoke('export:csv', data, defaultFilename)
  },
  dropbox: {
    connect: () => ipcRenderer.invoke('dropbox:connect'),
    disconnect: () => ipcRenderer.invoke('dropbox:disconnect'),
    getStatus: () => ipcRenderer.invoke('dropbox:getStatus'),
    setSyncSettings: (settings: DropboxSyncSettings) =>
      ipcRenderer.invoke('dropbox:setSyncSettings', settings),
    syncNow: () => ipcRenderer.invoke('dropbox:syncNow'),
    restoreFromCloud: () => ipcRenderer.invoke('dropbox:restoreFromCloud'),
    mergeFromCloud: () => ipcRenderer.invoke('dropbox:mergeFromCloud'),
    checkConflict: () => ipcRenderer.invoke('dropbox:checkConflict')
  },
  onDatabaseRestored: (callback: () => void) => {
    const subscription = (): void => callback()
    ipcRenderer.on('database:restored', subscription)
    return () => {
      ipcRenderer.removeListener('database:restored', subscription)
    }
  }
}

// Use `contextBridge` APIs to expose Electron APIs to
// renderer only if context isolation is enabled, otherwise
// just add to the DOM global.
if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore (define in dts)
  window.electron = electronAPI
  // @ts-ignore (define in dts)
  window.api = api
}
