import Database from 'better-sqlite3'
import { app } from 'electron'
import { join } from 'path'
import fs from 'fs'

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

let db: Database.Database | null = null

export function getDbFilePath(): string {
  return join(app.getPath('userData'), 'shekak.db')
}

export function closeDatabase(): void {
  if (db) {
    try {
      db.close()
    } catch (e) {
      console.error('Error closing database:', e)
    } finally {
      db = null
    }
  }
}

export async function createDatabaseBackup(destinationPath: string): Promise<void> {
  const database = getDatabase()
  database.pragma('wal_checkpoint(TRUNCATE)')
  await database.backup(destinationPath)
}

export async function restoreDatabaseBackup(sourcePath: string): Promise<void> {
  // 1. Verify that sourcePath is a valid SQLite DB and contains our schema
  let testDb: Database.Database | null = null
  try {
    testDb = new Database(sourcePath, { readonly: true })
    const table = testDb
      .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='customers'")
      .get()
    if (!table) {
      throw new Error(
        'الملف المحدد لا يحتوي على جدول العملاء (customers). يرجى اختيار ملف نسخة احتياطية صالح لتطبيق دفتر الشكك.'
      )
    }
  } catch (err) {
    throw new Error(`الملف المحدد غير صالح: ${(err as Error).message}`)
  } finally {
    if (testDb) {
      testDb.close()
    }
  }

  // 2. Safely close current database
  closeDatabase()

  // 3. Clean up existing WAL and SHM files
  const dbPath = getDbFilePath()
  const walPath = `${dbPath}-wal`
  const shmPath = `${dbPath}-shm`

  // Emergency safety backup of shekak.db before overwrite
  if (fs.existsSync(dbPath)) {
    try {
      const emergencyBackupPath = `${dbPath}.before_restore`
      fs.copyFileSync(dbPath, emergencyBackupPath)
      console.log(`[Database] Created emergency safety backup at: ${emergencyBackupPath}`)
    } catch (backupErr) {
      console.warn('Could not create emergency backup before restore:', backupErr)
    }
  }

  if (fs.existsSync(walPath)) {
    try {
      fs.unlinkSync(walPath)
    } catch {}
  }
  if (fs.existsSync(shmPath)) {
    try {
      fs.unlinkSync(shmPath)
    } catch {}
  }

  // 4. Overwrite main DB file
  fs.copyFileSync(sourcePath, dbPath)

  // 5. Reinitialize DB connection
  initDatabase()
}

export interface LocalDbMetadata {
  filePath: string
  size: number
  lastModified: string
  customersCount: number
  transactionsCount: number
}

export function getLocalDatabaseMetadata(): LocalDbMetadata {
  const dbPath = getDbFilePath()
  let size = 0
  let lastModified = new Date().toISOString()

  if (fs.existsSync(dbPath)) {
    try {
      const stats = fs.statSync(dbPath)
      size = stats.size
      lastModified = stats.mtime.toISOString()
    } catch (e) {
      console.warn('Could not read db stats:', e)
    }
  }

  let customersCount = 0
  let transactionsCount = 0
  try {
    const database = getDatabase()
    const cRow = database.prepare('SELECT COUNT(*) as count FROM customers').get() as
      | { count: number }
      | undefined
    customersCount = cRow ? Number(cRow.count) : 0

    const tRow = database.prepare('SELECT COUNT(*) as count FROM transactions').get() as
      | { count: number }
      | undefined
    transactionsCount = tRow ? Number(tRow.count) : 0
  } catch (err) {
    console.warn('Could not count customers/transactions:', err)
  }

  return {
    filePath: dbPath,
    size,
    lastModified,
    customersCount,
    transactionsCount
  }
}

export function getDatabase(): Database.Database {
  if (!db) {
    const dbPath = getDbFilePath()
    db = new Database(dbPath)

    // Enable WAL mode and foreign keys
    db.pragma('journal_mode = WAL')
    db.pragma('foreign_keys = ON')

    // Schema migration / legacy table cleanup if previously created
    const existingCols = db.prepare("PRAGMA table_info('transactions')").all() as {
      name: string
    }[]
    if (existingCols.some((col) => col.name === 'account_id')) {
      db.exec('DROP TABLE IF EXISTS transactions;')
      db.exec('DROP TABLE IF EXISTS accounts;')
    }

    // Create tables if they do not exist
    db.exec(`
      CREATE TABLE IF NOT EXISTS customers (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        phone TEXT,
        notes TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS transactions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        customer_id INTEGER NOT NULL,
        type TEXT CHECK(type IN ('debt', 'payment')) NOT NULL,
        amount REAL NOT NULL,
        item_name TEXT,
        date TEXT NOT NULL,
        notes TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
      );
    `)
  }
  return db
}

export function initDatabase(): Database.Database {
  return getDatabase()
}

// ==========================================
// Customer Database Operations
// ==========================================

export function getCustomersWithBalance(): CustomerWithBalance[] {
  const database = getDatabase()
  const query = `
    SELECT 
      c.id,
      c.name,
      c.phone,
      c.notes,
      c.created_at,
      COALESCE(SUM(CASE WHEN t.type = 'debt' THEN t.amount ELSE -t.amount END), 0) AS total_debt
    FROM customers c
    LEFT JOIN transactions t ON c.id = t.customer_id
    GROUP BY c.id
    ORDER BY total_debt DESC
  `
  return database.prepare(query).all() as CustomerWithBalance[]
}

export function getCustomerById(id: number): Customer | undefined {
  const database = getDatabase()
  return database.prepare('SELECT * FROM customers WHERE id = ?').get(id) as Customer | undefined
}

export function addCustomer(name: string, phone?: string, notes?: string): Customer {
  const database = getDatabase()
  const stmt = database.prepare(`
    INSERT INTO customers (name, phone, notes)
    VALUES (?, ?, ?)
  `)
  const result = stmt.run(name.trim(), phone?.trim() || null, notes?.trim() || null)
  const created = getCustomerById(Number(result.lastInsertRowid))
  if (!created) {
    throw new Error('Failed to retrieve newly created customer')
  }
  return created
}

export function updateCustomer(id: number, name: string, phone?: string, notes?: string): Customer {
  const database = getDatabase()
  const stmt = database.prepare(`
    UPDATE customers
    SET name = ?, phone = ?, notes = ?
    WHERE id = ?
  `)
  stmt.run(name.trim(), phone?.trim() || null, notes?.trim() || null, id)
  const updated = getCustomerById(id)
  if (!updated) {
    throw new Error(`Customer with id ${id} not found`)
  }
  return updated
}

export function deleteCustomer(id: number): boolean {
  const database = getDatabase()
  const stmt = database.prepare('DELETE FROM customers WHERE id = ?')
  const result = stmt.run(id)
  return result.changes > 0
}

// ==========================================
// Transaction Database Operations
// ==========================================

export function getCustomerTransactions(customerId: number): Transaction[] {
  const database = getDatabase()
  const stmt = database.prepare(`
    SELECT id, customer_id, type, amount, item_name, date, notes, created_at
    FROM transactions
    WHERE customer_id = ?
    ORDER BY date DESC, id DESC
  `)
  return stmt.all(customerId) as Transaction[]
}

export function addTransaction(data: NewTransactionInput): Transaction {
  const database = getDatabase()
  const stmt = database.prepare(`
    INSERT INTO transactions (customer_id, type, amount, item_name, date, notes)
    VALUES (?, ?, ?, ?, ?, ?)
  `)
  const result = stmt.run(
    data.customerId,
    data.type,
    data.amount,
    data.itemName?.trim() || null,
    data.date,
    data.notes?.trim() || null
  )
  const created = database
    .prepare('SELECT * FROM transactions WHERE id = ?')
    .get(Number(result.lastInsertRowid)) as Transaction | undefined

  if (!created) {
    throw new Error('Failed to retrieve newly created transaction')
  }
  return created
}

export function getTransactionById(id: number): Transaction | undefined {
  const database = getDatabase()
  return database.prepare('SELECT * FROM transactions WHERE id = ?').get(id) as
    Transaction | undefined
}

export function updateTransaction(id: number, data: UpdateTransactionInput): Transaction {
  const database = getDatabase()
  const stmt = database.prepare(`
    UPDATE transactions
    SET type = ?, amount = ?, item_name = ?, date = ?, notes = ?
    WHERE id = ?
  `)
  stmt.run(
    data.type,
    data.amount,
    data.itemName?.trim() || null,
    data.date,
    data.notes?.trim() || null,
    id
  )
  const updated = getTransactionById(id)
  if (!updated) {
    throw new Error(`Transaction with id ${id} not found`)
  }
  return updated
}

export function deleteTransaction(id: number): boolean {
  const database = getDatabase()
  const stmt = database.prepare('DELETE FROM transactions WHERE id = ?')
  const result = stmt.run(id)
  return result.changes > 0
}

export interface TodayStats {
  operationsCount: number
  totalDebt: number
  totalPayment: number
  netFlow: number
}

export function getTodayStats(): TodayStats {
  const database = getDatabase()
  const today = new Date().toISOString().split('T')[0]
  const row = database
    .prepare(
      `
    SELECT 
      COUNT(*) AS operationsCount,
      COALESCE(SUM(CASE WHEN type = 'debt' THEN amount ELSE 0 END), 0) AS totalDebt,
      COALESCE(SUM(CASE WHEN type = 'payment' THEN amount ELSE 0 END), 0) AS totalPayment
    FROM transactions
    WHERE date = ? OR date(created_at, 'localtime') = date('now', 'localtime')
  `
    )
    .get(today) as
    | {
        operationsCount: number
        totalDebt: number
        totalPayment: number
      }
    | undefined

  const count = row ? Number(row.operationsCount) : 0
  const debt = row ? Number(row.totalDebt) : 0
  const payment = row ? Number(row.totalPayment) : 0

  return {
    operationsCount: count,
    totalDebt: debt,
    totalPayment: payment,
    netFlow: debt - payment
  }
}

export interface DatabaseStatus {
  connected: number
  server_time: string
}

export function getDatabaseStatus(): DatabaseStatus {
  const database = getDatabase()
  return database
    .prepare("SELECT 1 as connected, datetime('now', 'localtime') as server_time")
    .get() as DatabaseStatus
}
