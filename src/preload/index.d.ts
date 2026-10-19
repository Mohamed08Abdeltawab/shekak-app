import { ElectronAPI } from '@electron-toolkit/preload'

export interface Customer {
  id: number
  name: string
  phone: string | null
  notes: string | null
  created_at: string
}

export interface CustomerWithBalance extends Customer {
  total_debt: number
}

export type TransactionType = 'debt' | 'payment'

export interface Transaction {
  id: number
  customer_id: number
  type: TransactionType
  amount: number
  item_name: string | null
  date: string
  notes: string | null
  created_at: string
}

export interface NewTransactionInput {
  customerId: number
  type: TransactionType
  amount: number
  itemName?: string
  date: string
  notes?: string
}

export interface UpdateTransactionInput {
  type: TransactionType
  amount: number
  itemName?: string
  date: string
  notes?: string
}

export interface TodayStats {
  operationsCount: number
  totalDebt: number
  totalPayment: number
  netFlow: number
}

export interface ExportResult {
  success: boolean
  canceled?: boolean
  filePath?: string
  error?: string
}

export interface PrintResult {
  success: boolean
  error?: string
}

export interface BackupResult {
  success: boolean
  canceled?: boolean
  filePath?: string
  error?: string
}

export interface DropboxSyncSettings {
  autoSync: boolean
  syncIntervalMinutes?: number
}

export interface DropboxStatus {
  isConnected: boolean
  accountName?: string | null
  accountEmail?: string | null
  accountId?: string | null
  lastSyncTimestamp?: string | null
  lastSyncStatus?: 'success' | 'failed' | null
  lastSyncError?: string | null
  settings: DropboxSyncSettings
  isSyncing: boolean
}

export interface LocalDataSummary {
  filePath: string
  size: number
  lastModified: string
  customersCount: number
  transactionsCount: number
}

export interface CloudDataSummary {
  serverModified: string
  clientModified?: string
  size: number
  rev?: string
}

export interface ConflictDetails {
  local: LocalDataSummary
  cloud: CloudDataSummary
}

export interface DropboxAuthResult {
  success: boolean
  accountName?: string | null
  accountEmail?: string | null
  conflictDetected?: boolean
  conflictDetails?: ConflictDetails | null
  error?: string
}

export interface DropboxSyncResult {
  success: boolean
  timestamp?: string
  error?: string
}

export interface DropboxRestoreResult {
  success: boolean
  timestamp?: string
  error?: string
}

export interface MergeStats {
  customersAdded: number
  customersMatched: number
  transactionsAdded: number
}

export interface DropboxMergeResult {
  success: boolean
  stats?: MergeStats
  timestamp?: string
  error?: string
}

export interface DropboxConflictCheckResult {
  hasConflict: boolean
  details?: ConflictDetails | null
  error?: string
}

export interface ShekakAPI {
  checkDbStatus: () => Promise<{ success: boolean; data?: unknown; error?: string }>

  // Customer Operations
  getCustomers: () => Promise<CustomerWithBalance[]>
  getCustomersWithBalance: () => Promise<CustomerWithBalance[]>
  addCustomer: (name: string, phone?: string, notes?: string) => Promise<Customer>
  updateCustomer: (id: number, name: string, phone?: string, notes?: string) => Promise<Customer>
  deleteCustomer: (id: number) => Promise<boolean>

  // Transaction Operations
  getCustomerTransactions: (customerId: number) => Promise<Transaction[]>
  addTransaction: (data: NewTransactionInput) => Promise<Transaction>
  updateTransaction: (id: number, data: UpdateTransactionInput) => Promise<Transaction>
  deleteTransaction: (id: number) => Promise<boolean>
  getTodaySummary: () => Promise<TodayStats>

  // Backup & Restore Operations (Phase 4.2)
  createBackup: () => Promise<BackupResult>
  restoreBackup: () => Promise<BackupResult>

  // Print & Export Operations (Phase 4.1)
  exportLedgerPDF: (customerId: number) => Promise<ExportResult>
  printLedger: (customerId: number) => Promise<PrintResult>
  exportToCSV: (data: any, defaultFilename?: string) => Promise<ExportResult>

  // External Link Handling (e.g. WhatsApp, Browser)
  openExternal: (url: string) => Promise<{ success: boolean; error?: string }>

  // Nested namespace helpers
  customers: {
    getAll: () => Promise<CustomerWithBalance[]>
    add: (name: string, phone?: string, notes?: string) => Promise<Customer>
    update: (id: number, name: string, phone?: string, notes?: string) => Promise<Customer>
    delete: (id: number) => Promise<boolean>
  }
  transactions: {
    getByCustomer: (customerId: number) => Promise<Transaction[]>
    add: (data: NewTransactionInput) => Promise<Transaction>
    update: (id: number, data: UpdateTransactionInput) => Promise<Transaction>
    delete: (id: number) => Promise<boolean>
    getTodaySummary: () => Promise<TodayStats>
  }
  backup: {
    create: () => Promise<BackupResult>
    restore: () => Promise<BackupResult>
  }
  export: {
    pdf: (customerId: number) => Promise<ExportResult>
    print: (customerId: number) => Promise<PrintResult>
    csv: (data: any, defaultFilename?: string) => Promise<ExportResult>
  }
  dropbox: {
    connect: () => Promise<DropboxAuthResult>
    disconnect: () => Promise<boolean>
    getStatus: () => Promise<DropboxStatus>
    setSyncSettings: (settings: DropboxSyncSettings) => Promise<DropboxStatus>
    syncNow: () => Promise<DropboxSyncResult>
    restoreFromCloud: () => Promise<DropboxRestoreResult>
    mergeFromCloud: () => Promise<DropboxMergeResult>
    checkConflict: () => Promise<DropboxConflictCheckResult>
  }
  onDatabaseRestored: (callback: () => void) => () => void
}

declare global {
  interface Window {
    electron: ElectronAPI
    api: ShekakAPI
  }
}
