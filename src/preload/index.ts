import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'
import type { NewTransactionInput } from './index.d'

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
  deleteTransaction: (id: number) => ipcRenderer.invoke('transactions:delete', id),
  getTodaySummary: () => ipcRenderer.invoke('transactions:getTodaySummary'),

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
    delete: (id: number) => ipcRenderer.invoke('transactions:delete', id),
    getTodaySummary: () => ipcRenderer.invoke('transactions:getTodaySummary')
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
