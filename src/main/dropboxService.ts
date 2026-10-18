import { app, BrowserWindow, safeStorage } from 'electron'
import { join } from 'path'
import fs from 'fs'
import http from 'http'
import crypto from 'crypto'
import {
  createDatabaseBackup,
  restoreDatabaseBackup,
  getLocalDatabaseMetadata,
  mergeCloudDatabase,
  MergeStats
} from './db'

export const DROPBOX_APP_KEY = 'wqnvnf9va3fu53m'
export const DROPBOX_REDIRECT_URI = 'http://localhost:8912/callback'
const OAUTH_PORT = 8912
const DROPBOX_BACKUP_PATH = '/shekak_backup.db'

export interface DropboxSyncSettings {
  autoSync: boolean
  syncIntervalMinutes: number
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

export interface DropboxSyncResult {
  success: boolean
  timestamp?: string
  error?: string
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

export interface DropboxRestoreResult {
  success: boolean
  timestamp?: string
  error?: string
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

export interface DropboxFileMetadata {
  name: string
  pathLower: string
  id: string
  clientModified: string
  serverModified: string
  size: number
  rev: string
}

interface StoredDropboxConfig {
  encryptedRefreshToken?: string
  plainRefreshToken?: string
  accountName?: string | null
  accountEmail?: string | null
  accountId?: string | null
  autoSync: boolean
  syncIntervalMinutes: number
  lastSyncTimestamp?: string | null
  lastSyncStatus?: 'success' | 'failed' | null
  lastSyncError?: string | null
}

const DEFAULT_CONFIG: StoredDropboxConfig = {
  autoSync: true,
  syncIntervalMinutes: 30,
  lastSyncTimestamp: null,
  lastSyncStatus: null,
  lastSyncError: null
}

let inMemoryAccessToken: string | null = null
let tokenExpiresAt = 0
let isSyncInProgress = false
let autoSyncIntervalTimer: NodeJS.Timeout | null = null
let isQuittingWithSync = false

function getConfigFilePath(): string {
  return join(app.getPath('userData'), 'dropbox_config.json')
}

function loadConfig(): StoredDropboxConfig {
  try {
    const configPath = getConfigFilePath()
    if (fs.existsSync(configPath)) {
      const data = fs.readFileSync(configPath, 'utf-8')
      return { ...DEFAULT_CONFIG, ...JSON.parse(data) }
    }
  } catch (err) {
    console.error('Error loading Dropbox config:', err)
  }
  return { ...DEFAULT_CONFIG }
}

function saveConfig(config: StoredDropboxConfig): void {
  try {
    const configPath = getConfigFilePath()
    fs.writeFileSync(configPath, JSON.stringify(config, null, 2), 'utf-8')
  } catch (err) {
    console.error('Error saving Dropbox config:', err)
  }
}

function encryptSecret(secret: string): string {
  try {
    if (safeStorage.isEncryptionAvailable()) {
      return 'enc:' + safeStorage.encryptString(secret).toString('base64')
    }
  } catch (e) {
    console.warn('safeStorage encryption failed, falling back to base64 encoding:', e)
  }
  return 'plain:' + Buffer.from(secret).toString('base64')
}

function decryptSecret(stored: string): string {
  try {
    if (stored.startsWith('enc:')) {
      const buf = Buffer.from(stored.slice(4), 'base64')
      return safeStorage.decryptString(buf)
    }
    if (stored.startsWith('plain:')) {
      return Buffer.from(stored.slice(6), 'base64').toString('utf-8')
    }
    return stored
  } catch (err) {
    console.error('Failed to decrypt stored Dropbox secret:', err)
    return ''
  }
}

function getStoredRefreshToken(): string | null {
  const config = loadConfig()
  if (config.encryptedRefreshToken) {
    const decrypted = decryptSecret(config.encryptedRefreshToken)
    if (decrypted) return decrypted
  }
  if (config.plainRefreshToken) {
    return config.plainRefreshToken
  }
  return null
}

function generatePkce(): { codeVerifier: string; codeChallenge: string } {
  const codeVerifier = crypto.randomBytes(32).toString('base64url')
  const codeChallenge = crypto.createHash('sha256').update(codeVerifier).digest('base64url')
  return { codeVerifier, codeChallenge }
}

/**
 * Obtain a fresh or cached Dropbox Access Token using the stored Refresh Token
 */
async function getValidAccessToken(): Promise<string> {
  // If we have an unexpired cached access token, return it
  if (inMemoryAccessToken && Date.now() < tokenExpiresAt - 60000) {
    return inMemoryAccessToken
  }

  const refreshToken = getStoredRefreshToken()
  if (!refreshToken) {
    throw new Error('حساب Dropbox غير متصل')
  }

  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), 15000)

  try {
    const params = new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
      client_id: DROPBOX_APP_KEY
    })

    const response = await fetch('https://api.dropboxapi.com/oauth2/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: params.toString(),
      signal: controller.signal
    })

    clearTimeout(timeoutId)

    if (!response.ok) {
      const errText = await response.text()
      let msg = 'تعذر تحديث جلسة اتصال Dropbox'
      try {
        const parsed = JSON.parse(errText)
        if (parsed.error_description) msg = parsed.error_description
      } catch {}
      throw new Error(msg)
    }

    const data = (await response.json()) as { access_token: string; expires_in: number }
    inMemoryAccessToken = data.access_token
    tokenExpiresAt = Date.now() + (data.expires_in || 14400) * 1000
    return inMemoryAccessToken
  } catch (err: unknown) {
    clearTimeout(timeoutId)
    if (
      err instanceof Error &&
      (err.name === 'AbortError' ||
        err.message.includes('fetch failed') ||
        err.message.includes('ENOTFOUND') ||
        err.message.includes('EAI_AGAIN'))
    ) {
      throw new Error('تعذر الاتصال بـ Dropbox (الجهاز غير متصل بالإنترنت)')
    }
    throw err
  }
}

/**
 * Fetch connected Dropbox account details (display name and email)
 */
async function fetchCurrentAccount(
  accessToken: string
): Promise<{ accountId: string; name: string; email: string }> {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), 15000)

  try {
    const response = await fetch('https://api.dropboxapi.com/2/users/get_current_account', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: 'null',
      signal: controller.signal
    })

    clearTimeout(timeoutId)

    if (!response.ok) {
      throw new Error('فشل جلب بيانات الحساب من Dropbox')
    }

    const data = (await response.json()) as {
      account_id: string
      name?: { display_name?: string }
      email?: string
    }

    return {
      accountId: data.account_id,
      name: data.name?.display_name || 'مستخدم Dropbox',
      email: data.email || ''
    }
  } catch (err) {
    clearTimeout(timeoutId)
    throw err
  }
}

/**
 * Connect to Dropbox using PKCE flow with local loopback callback server
 */
export async function connectDropbox(
  parentWindow?: BrowserWindow | null
): Promise<DropboxAuthResult> {
  const { codeVerifier, codeChallenge } = generatePkce()

  return new Promise((resolve) => {
    let authWindow: BrowserWindow | null = null
    let server: http.Server | null = null
    let isCompleted = false

    const cleanup = (): void => {
      if (server) {
        try {
          server.close()
        } catch {}
        server = null
      }
      if (authWindow && !authWindow.isDestroyed()) {
        try {
          authWindow.close()
        } catch {}
        authWindow = null
      }
    }

    const finishWithResult = (result: DropboxAuthResult): void => {
      if (isCompleted) return
      isCompleted = true
      cleanup()
      resolve(result)
    }

    // 1. Create a local temporary loopback server on fixed port 8912
    server = http.createServer(async (req, res) => {
      try {
        const reqUrl = new URL(req.url || '', `http://${req.headers.host || 'localhost:8912'}`)
        const pathname = reqUrl.pathname.replace(/\/$/, '')
        if (pathname === '/callback') {
          const code = reqUrl.searchParams.get('code')
          const error = reqUrl.searchParams.get('error')
          const errorDescription = reqUrl.searchParams.get('error_description')

          if (error) {
            res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
            res.end(`
              <!DOCTYPE html>
              <html dir="rtl" lang="ar">
              <head><meta charset="utf-8"><title>فشل الربط</title>
              <style>
                body { font-family: system-ui, -apple-system, sans-serif; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; background: #fff1f2; color: #9f1239; }
                .card { background: white; padding: 2rem; border-radius: 1rem; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1); max-width: 400px; text-align: center; }
                h1 { font-size: 1.25rem; margin-bottom: 0.5rem; color: #e11d48; }
                p { font-size: 0.875rem; color: #475569; }
              </style>
              </head>
              <body>
                <div class="card">
                  <h1>فشل ربط حساب Dropbox</h1>
                  <p>${errorDescription || error}</p>
                </div>
              </body>
              </html>
            `)
            finishWithResult({
              success: false,
              error: errorDescription || 'تم رفض الإذن أو إلغاء العملية من قبل المستخدم'
            })
            return
          }

          if (!code) {
            res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' })
            res.end('رمز التفويض غير متوفر')
            finishWithResult({ success: false, error: 'رمز تفويض Dropbox غير متوفر' })
            return
          }

          // Return successful authentication HTML feedback page to browser
          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
          res.end(`
            <!DOCTYPE html>
            <html dir="rtl" lang="ar">
            <head>
              <meta charset="utf-8">
              <title>تم ربط Dropbox بنجاح</title>
              <style>
                body { font-family: system-ui, -apple-system, sans-serif; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; background: #f0fdf4; color: #166534; }
                .card { background: white; padding: 2.2rem; border-radius: 1rem; box-shadow: 0 10px 15px -3px rgba(0,0,0,0.1); max-width: 420px; text-align: center; }
                .badge { width: 56px; height: 56px; margin: 0 auto 1rem; background: #dcfce7; color: #15803d; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 28px; }
                h1 { font-size: 1.25rem; font-weight: bold; margin-bottom: 0.5rem; color: #15803d; }
                p { font-size: 0.875rem; color: #64748b; line-height: 1.6; margin: 0; }
              </style>
            </head>
            <body>
              <div class="card">
                <div class="badge">✓</div>
                <h1>تم ربط حساب Dropbox بنجاح!</h1>
                <p>تم استلام بيانات التفويض والربط بنجاح. يمكنك الآن إغلاق هذه النافذة والعودة إلى التطبيق.</p>
              </div>
              <script>
                setTimeout(() => { try { window.close(); } catch(e){} }, 2000);
              </script>
            </body>
            </html>
          `)

          // Exchange authorization code for refresh token and access token
          try {
            const redirectUri = DROPBOX_REDIRECT_URI
            const tokenParams = new URLSearchParams({
              code,
              grant_type: 'authorization_code',
              client_id: DROPBOX_APP_KEY,
              redirect_uri: redirectUri,
              code_verifier: codeVerifier
            })

            const tokenRes = await fetch('https://api.dropboxapi.com/oauth2/token', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/x-www-form-urlencoded'
              },
              body: tokenParams.toString()
            })

            if (!tokenRes.ok) {
              const errBody = await tokenRes.text()
              console.error('Dropbox token exchange error:', errBody)
              finishWithResult({
                success: false,
                error: 'فشل استبدال رمز التفويض مع خوادم Dropbox'
              })
              return
            }

            const tokenData = (await tokenRes.json()) as {
              access_token: string
              refresh_token?: string
              expires_in: number
              account_id?: string
            }

            if (!tokenData.refresh_token) {
              finishWithResult({
                success: false,
                error: 'لم يتم استلام مفتاح التحديث (Refresh Token) من Dropbox'
              })
              return
            }

            inMemoryAccessToken = tokenData.access_token
            tokenExpiresAt = Date.now() + (tokenData.expires_in || 14400) * 1000

            // Fetch current account profile info
            let accountName = 'حساب Dropbox'
            let accountEmail = ''
            let accountId = tokenData.account_id || ''

            try {
              const account = await fetchCurrentAccount(tokenData.access_token)
              accountName = account.name
              accountEmail = account.email
              accountId = account.accountId
            } catch (accErr) {
              console.warn('Could not fetch account details:', accErr)
            }

            // Save credentials safely to configuration
            const currentConfig = loadConfig()
            currentConfig.encryptedRefreshToken = encryptSecret(tokenData.refresh_token)
            delete currentConfig.plainRefreshToken
            currentConfig.accountName = accountName
            currentConfig.accountEmail = accountEmail
            currentConfig.accountId = accountId
            currentConfig.lastSyncStatus = null
            currentConfig.lastSyncError = null
            saveConfig(currentConfig)

            // Check if remote cloud backup already exists on Dropbox
            let conflictDetected = false
            let conflictDetails: ConflictDetails | null = null

            try {
              const remoteMeta = await getRemoteBackupMetadata()
              if (remoteMeta) {
                const localMeta = getLocalDatabaseMetadata()
                conflictDetected = true
                conflictDetails = {
                  local: {
                    filePath: localMeta.filePath,
                    size: localMeta.size,
                    lastModified: localMeta.lastModified,
                    customersCount: localMeta.customersCount,
                    transactionsCount: localMeta.transactionsCount
                  },
                  cloud: {
                    serverModified: remoteMeta.serverModified,
                    clientModified: remoteMeta.clientModified,
                    size: remoteMeta.size,
                    rev: remoteMeta.rev
                  }
                }
                console.log(
                  '[Dropbox] Existing cloud backup found during link. Triggering conflict resolution prompt.'
                )
              }
            } catch (conflictCheckErr) {
              console.warn('[Dropbox] Failed to check for cloud backup during link:', conflictCheckErr)
            }

            if (!conflictDetected) {
              // Only start auto sync background schedule if no conflict detected
              startAutoSyncTimer()
            }

            finishWithResult({
              success: true,
              accountName,
              accountEmail,
              conflictDetected,
              conflictDetails
            })
          } catch (exchangeErr) {
            console.error('Error during token exchange:', exchangeErr)
            finishWithResult({
              success: false,
              error: (exchangeErr as Error).message || 'حدث خطأ أثناء إتمام ربط الحساب'
            })
          }
        }
      } catch (reqErr) {
        console.error('HTTP Callback handler error:', reqErr)
      }
    })

    // Listen on fixed port 8912 matching Dropbox registered Redirect URI
    server.listen(OAUTH_PORT, () => {
      const authUrl = `https://www.dropbox.com/oauth2/authorize?client_id=${DROPBOX_APP_KEY}&response_type=code&code_challenge=${codeChallenge}&code_challenge_method=S256&token_access_type=offline&redirect_uri=${encodeURIComponent(DROPBOX_REDIRECT_URI)}&scope=files.content.write+files.content.read+account_info.read`

      // 2. Open dedicated Electron BrowserWindow for authentication
      authWindow = new BrowserWindow({
        width: 600,
        height: 740,
        title: 'تسجيل الدخول وربط Dropbox',
        parent: parentWindow || undefined,
        modal: true,
        autoHideMenuBar: true,
        show: true,
        webPreferences: {
          nodeIntegration: false,
          contextIsolation: true
        }
      })

      // Standard modern user agent to prevent embedded webview blocks
      authWindow.webContents.setUserAgent(
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36'
      )

      authWindow.on('closed', () => {
        authWindow = null
        if (!isCompleted) {
          finishWithResult({
            success: false,
            error: 'تم إلغاء نافذة تسجيل الدخول قبل إتمام الربط'
          })
        }
      })

      authWindow.loadURL(authUrl).catch((err) => {
        console.error('Failed to load Dropbox OAuth URL in window:', err)
        finishWithResult({
          success: false,
          error: 'تعذر تحميل صفحة تسجيل دخول Dropbox، يرجى التحقق من اتصال الإنترنت'
        })
      })
    })

    server.on('error', (serverErr: any) => {
      console.error('OAuth loopback server error:', serverErr)
      const message =
        serverErr.code === 'EADDRINUSE'
          ? 'المنفذ 8912 مستخدم حالياً بواسطة برنامج آخر. يرجى إغلاق البرنامج الذي يشغل هذا المنفذ والمحاولة مرة أخرى.'
          : `فشل تشغيل خادم الاستقبال المحلي: ${serverErr.message}`
      finishWithResult({
        success: false,
        error: message
      })
    })

    // Safety timeout: 5 minutes max to complete authentication
    setTimeout(() => {
      if (!isCompleted) {
        finishWithResult({
          success: false,
          error: 'انتهت مهلة الانتظار لتسجيل الدخول (5 دقائق)'
        })
      }
    }, 5 * 60 * 1000)
  })
}

/**
 * Disconnect Dropbox account and clear stored credentials
 */
export async function disconnectDropbox(): Promise<boolean> {
  // Stop periodic auto-sync timer
  if (autoSyncIntervalTimer) {
    clearInterval(autoSyncIntervalTimer)
    autoSyncIntervalTimer = null
  }

  // Attempt to revoke access token on Dropbox (non-blocking)
  if (inMemoryAccessToken) {
    try {
      fetch('https://api.dropboxapi.com/2/auth/token/revoke', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${inMemoryAccessToken}`,
          'Content-Type': 'application/json'
        },
        body: 'null'
      }).catch(() => {})
    } catch {}
  }

  inMemoryAccessToken = null
  tokenExpiresAt = 0

  const currentConfig = loadConfig()
  delete currentConfig.encryptedRefreshToken
  delete currentConfig.plainRefreshToken
  currentConfig.accountName = null
  currentConfig.accountEmail = null
  currentConfig.accountId = null
  currentConfig.lastSyncStatus = null
  currentConfig.lastSyncError = null
  saveConfig(currentConfig)

  return true
}

/**
 * Get current Dropbox connection, user, sync status and settings
 */
export function getDropboxStatus(): DropboxStatus {
  const config = loadConfig()
  const isConnected = !!(config.encryptedRefreshToken || config.plainRefreshToken)

  return {
    isConnected,
    accountName: config.accountName || null,
    accountEmail: config.accountEmail || null,
    accountId: config.accountId || null,
    lastSyncTimestamp: config.lastSyncTimestamp || null,
    lastSyncStatus: config.lastSyncStatus || null,
    lastSyncError: config.lastSyncError || null,
    settings: {
      autoSync: config.autoSync ?? true,
      syncIntervalMinutes: config.syncIntervalMinutes || 30
    },
    isSyncing: isSyncInProgress
  }
}

/**
 * Update synchronization preferences
 */
export function setDropboxSyncSettings(settings: DropboxSyncSettings): DropboxStatus {
  const config = loadConfig()
  config.autoSync = !!settings.autoSync
  config.syncIntervalMinutes = Math.max(5, Number(settings.syncIntervalMinutes) || 30)
  saveConfig(config)

  startAutoSyncTimer()
  return getDropboxStatus()
}

/**
 * Perform an immediate safe snapshot and upload to Dropbox
 */
export async function syncDatabaseToDropbox(): Promise<DropboxSyncResult> {
  if (isSyncInProgress) {
    return { success: false, error: 'عملية مزامنة قيد التنفيذ حالياً' }
  }

  const refreshToken = getStoredRefreshToken()
  if (!refreshToken) {
    return { success: false, error: 'حساب Dropbox غير متصل، يرجى ربط الحساب أولاً' }
  }

  isSyncInProgress = true
  const tempSnapshotPath = join(app.getPath('temp'), `shekak_sync_${Date.now()}.db`)

  try {
    // 1. Get or refresh valid access token
    const token = await getValidAccessToken()

    // 2. Create clean, lock-safe SQLite snapshot (flushes WAL checkpoint safely)
    await createDatabaseBackup(tempSnapshotPath)

    // Ensure the temporary snapshot file exists before attempting upload
    if (!fs.existsSync(tempSnapshotPath)) {
      throw new Error(`تعذر العثور على ملف النسخة الاحتياطية المؤقت: ${tempSnapshotPath}`)
    }

    const fileStats = fs.statSync(tempSnapshotPath)
    console.log(
      `[Dropbox] Temporary snapshot verified. Size: ${fileStats.size} bytes at: ${tempSnapshotPath}`
    )

    // 3. Safely read file contents into memory buffer
    const fileBuffer = fs.readFileSync(tempSnapshotPath)

    // 4. Upload to Dropbox App Folder (strictly formatted as "/shekak_backup.db")
    const uploadArg = {
      path: DROPBOX_BACKUP_PATH,
      mode: { '.tag': 'overwrite' },
      autorename: false,
      mute: false
    }

    console.log('[Dropbox] Uploading backup to Dropbox with args:', JSON.stringify(uploadArg))

    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 60000)

    const uploadRes = await fetch('https://content.dropboxapi.com/2/files/upload', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Dropbox-API-Arg': JSON.stringify(uploadArg),
        'Content-Type': 'application/octet-stream',
        'Content-Length': String(fileBuffer.length)
      },
      body: fileBuffer,
      signal: controller.signal
    })

    clearTimeout(timeoutId)

    if (!uploadRes.ok) {
      const errText = await uploadRes.text()
      let parsed: any = null
      try {
        parsed = JSON.parse(errText)
      } catch {}

      console.error('[Dropbox Upload Rejection Status]:', uploadRes.status, uploadRes.statusText)
      console.error('[Dropbox Upload Rejection Body]:', errText)
      console.error('Dropbox rejection details - error.error:', parsed?.error)
      console.error('Dropbox rejection details - error.status:', uploadRes.status)
      console.error('Dropbox rejection details - error.response?.text:', errText)

      let errMsg = 'فشل رفع ملف النسخة الاحتياطية إلى Dropbox'
      if (parsed?.error_summary) {
        errMsg = `فشل رفع الملف: ${parsed.error_summary}`
      } else if (errText) {
        errMsg = `فشل رفع الملف (${uploadRes.status}): ${errText}`
      }

      const config = loadConfig()
      config.lastSyncStatus = 'failed'
      config.lastSyncError = errMsg
      saveConfig(config)

      return { success: false, error: errMsg }
    }

    const now = new Date().toISOString()
    const config = loadConfig()
    config.lastSyncTimestamp = now
    config.lastSyncStatus = 'success'
    config.lastSyncError = null
    saveConfig(config)

    console.log('[Dropbox] Database backup uploaded and synced successfully at:', now)
    return { success: true, timestamp: now }
  } catch (err: unknown) {
    const errorObj = err as any
    console.error('[Dropbox Sync Exception Details]:', err)
    console.error('Dropbox error.error:', errorObj?.error)
    console.error('Dropbox error.status:', errorObj?.status)
    console.error('Dropbox error.response?.text:', errorObj?.response?.text || errorObj?.response)

    let errorMessage = (err as Error).message || 'حدث خطأ غير متوقع أثناء المزامنة'
    if (
      err instanceof Error &&
      (err.name === 'AbortError' ||
        err.message.includes('fetch failed') ||
        err.message.includes('ENOTFOUND') ||
        err.message.includes('EAI_AGAIN') ||
        err.message.includes('network'))
    ) {
      errorMessage = 'تعذر الاتصال بـ Dropbox (الجهاز غير متصل بالإنترنت)'
    }

    const config = loadConfig()
    config.lastSyncStatus = 'failed'
    config.lastSyncError = errorMessage
    saveConfig(config)

    return { success: false, error: errorMessage }
  } finally {
    // 5. Always clean up temporary snapshot file
    try {
      if (fs.existsSync(tempSnapshotPath)) {
        fs.unlinkSync(tempSnapshotPath)
      }
    } catch (cleanupErr) {
      console.warn('Failed to delete temporary sync snapshot:', cleanupErr)
    }
    isSyncInProgress = false
  }
}

/**
 * Check and retrieve metadata for existing backup file on Dropbox
 */
export async function getRemoteBackupMetadata(): Promise<DropboxFileMetadata | null> {
  try {
    const token = await getValidAccessToken()
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 15000)

    const response = await fetch('https://api.dropboxapi.com/2/files/get_metadata', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        path: DROPBOX_BACKUP_PATH
      }),
      signal: controller.signal
    })

    clearTimeout(timeoutId)

    if (response.status === 409) {
      // File not found on Dropbox
      return null
    }

    if (!response.ok) {
      console.warn('[Dropbox] get_metadata returned non-ok status:', response.status)
      return null
    }

    const data = (await response.json()) as {
      name: string
      path_lower: string
      id: string
      client_modified: string
      server_modified: string
      size: number
      rev: string
    }

    return {
      name: data.name,
      pathLower: data.path_lower,
      id: data.id,
      clientModified: data.client_modified,
      serverModified: data.server_modified,
      size: data.size,
      rev: data.rev
    }
  } catch (err) {
    console.warn('[Dropbox] Could not check remote backup metadata:', err)
    return null
  }
}

/**
 * Check if a conflict exists between local database and remote cloud backup
 */
export async function checkDropboxConflict(): Promise<DropboxConflictCheckResult> {
  try {
    const refreshToken = getStoredRefreshToken()
    if (!refreshToken) {
      return { hasConflict: false }
    }

    const remoteMeta = await getRemoteBackupMetadata()
    if (!remoteMeta) {
      return { hasConflict: false }
    }

    const localMeta = getLocalDatabaseMetadata()

    const details: ConflictDetails = {
      local: {
        filePath: localMeta.filePath,
        size: localMeta.size,
        lastModified: localMeta.lastModified,
        customersCount: localMeta.customersCount,
        transactionsCount: localMeta.transactionsCount
      },
      cloud: {
        serverModified: remoteMeta.serverModified,
        clientModified: remoteMeta.clientModified,
        size: remoteMeta.size,
        rev: remoteMeta.rev
      }
    }

    return {
      hasConflict: true,
      details
    }
  } catch (err) {
    console.error('Error checking Dropbox conflict:', err)
    return { hasConflict: false, error: (err as Error).message }
  }
}

/**
 * Download database file from Dropbox to a destination local file path
 */
export async function downloadDatabaseFromDropbox(destinationPath: string): Promise<void> {
  const token = await getValidAccessToken()
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), 60000)

  try {
    const response = await fetch('https://content.dropboxapi.com/2/files/download', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Dropbox-API-Arg': JSON.stringify({ path: DROPBOX_BACKUP_PATH })
      },
      signal: controller.signal
    })

    clearTimeout(timeoutId)

    if (!response.ok) {
      const errText = await response.text()
      throw new Error(`فشل تنزيل ملف النسخة الاحتياطية من Dropbox (${response.status}): ${errText}`)
    }

    const arrayBuffer = await response.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)

    fs.writeFileSync(destinationPath, buffer)
    console.log(
      `[Dropbox] Downloaded backup file successfully to ${destinationPath} (${buffer.length} bytes)`
    )
  } catch (err) {
    clearTimeout(timeoutId)
    throw err
  }
}

/**
 * Restore the database from Dropbox cloud backup:
 * 1. Downloads /shekak_backup.db to a temp file
 * 2. Creates emergency local safety backup (shekak.db.before_restore)
 * 3. Safely disconnects and replaces shekak.db
 * 4. Reconnects SQLite database
 * 5. Notifies renderer windows
 */
export async function restoreDatabaseFromDropbox(
  windowToNotify?: BrowserWindow | null
): Promise<DropboxRestoreResult> {
  if (isSyncInProgress) {
    return { success: false, error: 'عملية مزامنة أو استرجاع قيد التنفيذ حالياً' }
  }

  isSyncInProgress = true
  const tempDownloadPath = join(app.getPath('temp'), `shekak_cloud_restore_${Date.now()}.db`)

  try {
    console.log('[Dropbox] Starting cloud database restore from Dropbox...')
    await downloadDatabaseFromDropbox(tempDownloadPath)

    if (!fs.existsSync(tempDownloadPath)) {
      throw new Error('فشل تنزيل ملف النسخة الاحتياطية من السحابة')
    }

    // Restore database snapshot safely (with emergency safety backup created automatically in restoreDatabaseBackup)
    await restoreDatabaseBackup(tempDownloadPath)

    const now = new Date().toISOString()
    const config = loadConfig()
    config.lastSyncTimestamp = now
    config.lastSyncStatus = 'success'
    config.lastSyncError = null
    saveConfig(config)

    // Notify all active renderer windows
    const allWindows = BrowserWindow.getAllWindows()
    for (const win of allWindows) {
      if (!win.isDestroyed()) {
        win.webContents.send('database:restored')
      }
    }
    if (windowToNotify && !windowToNotify.isDestroyed()) {
      windowToNotify.webContents.send('database:restored')
    }

    // Start auto sync background schedule if enabled
    startAutoSyncTimer()

    console.log('[Dropbox] Cloud database restore completed successfully at:', now)
    return { success: true, timestamp: now }
  } catch (err: unknown) {
    console.error('[Dropbox Restore Error]:', err)
    let errorMessage = (err as Error).message || 'حدث خطأ أثناء استعادة النسخة السحابية'
    if (
      err instanceof Error &&
      (err.name === 'AbortError' ||
        err.message.includes('fetch failed') ||
        err.message.includes('ENOTFOUND') ||
        err.message.includes('EAI_AGAIN') ||
        err.message.includes('network'))
    ) {
      errorMessage = 'تعذر الاتصال بـ Dropbox (الجهاز غير متصل بالإنترنت)'
    }

    return { success: false, error: errorMessage }
  } finally {
    try {
      if (fs.existsSync(tempDownloadPath)) {
        fs.unlinkSync(tempDownloadPath)
      }
    } catch (cleanupErr) {
      console.warn('Failed to delete temp downloaded restore file:', cleanupErr)
    }
    isSyncInProgress = false
  }
}

/**
 * Smart Database Merge with Dropbox cloud backup:
 * 1. Downloads cloud /shekak_backup.db to a temp file.
 * 2. Runs safe local smart merge (preserving local data, reconciling customers and transactions).
 * 3. Removes temporary downloaded cloud file.
 * 4. Uploads the newly merged local database to Dropbox so cloud is in sync.
 * 5. Notifies renderer windows to reload state immediately.
 */
export async function mergeDatabaseFromDropbox(
  windowToNotify?: BrowserWindow | null
): Promise<DropboxMergeResult> {
  if (isSyncInProgress) {
    return { success: false, error: 'عملية مزامنة أو استرجاع قيد التنفيذ حالياً' }
  }

  isSyncInProgress = true
  const tempDownloadPath = join(app.getPath('temp'), `shekak_cloud_merge_${Date.now()}.db`)

  try {
    console.log('[Dropbox] Downloading cloud backup for smart merge...')
    await downloadDatabaseFromDropbox(tempDownloadPath)

    if (!fs.existsSync(tempDownloadPath)) {
      throw new Error('فشل تنزيل ملف النسخة السحابية للدمج')
    }

    // 1. Perform smart SQLite merge locally
    console.log('[Dropbox] Running smart SQLite database merge...')
    const stats = mergeCloudDatabase(tempDownloadPath)

    // 2. Clean up temporary downloaded cloud DB cleanly
    try {
      if (fs.existsSync(tempDownloadPath)) {
        fs.unlinkSync(tempDownloadPath)
      }
    } catch (e) {
      console.warn('Failed to delete temp downloaded merge file:', e)
    }

    // 3. Immediately upload the newly merged database to Dropbox
    console.log('[Dropbox] Uploading merged database to Dropbox...')
    isSyncInProgress = false // unblock for syncDatabaseToDropbox
    const syncRes = await syncDatabaseToDropbox()
    if (!syncRes.success) {
      console.warn(
        '[Dropbox] Local merge succeeded, but auto-uploading to Dropbox failed:',
        syncRes.error
      )
    }

    // 4. Notify renderer windows to reload state
    const allWindows = BrowserWindow.getAllWindows()
    for (const win of allWindows) {
      if (!win.isDestroyed()) {
        win.webContents.send('database:restored')
      }
    }
    if (windowToNotify && !windowToNotify.isDestroyed()) {
      windowToNotify.webContents.send('database:restored')
    }

    // Start auto sync background schedule if enabled
    startAutoSyncTimer()

    const now = new Date().toISOString()
    return {
      success: true,
      stats,
      timestamp: now
    }
  } catch (err: unknown) {
    console.error('[Dropbox Merge Error]:', err)
    let errorMessage = (err as Error).message || 'حدث خطأ أثناء دمج البيانات'
    if (
      err instanceof Error &&
      (err.name === 'AbortError' ||
        err.message.includes('fetch failed') ||
        err.message.includes('ENOTFOUND') ||
        err.message.includes('EAI_AGAIN') ||
        err.message.includes('network'))
    ) {
      errorMessage = 'تعذر الاتصال بـ Dropbox (الجهاز غير متصل بالإنترنت)'
    }

    return { success: false, error: errorMessage }
  } finally {
    try {
      if (fs.existsSync(tempDownloadPath)) {
        fs.unlinkSync(tempDownloadPath)
      }
    } catch {}
    isSyncInProgress = false
  }
}

/**
 * Start or refresh the background periodic sync interval timer
 */
export function startAutoSyncTimer(): void {
  if (autoSyncIntervalTimer) {
    clearInterval(autoSyncIntervalTimer)
    autoSyncIntervalTimer = null
  }

  const config = loadConfig()
  const hasToken = !!(config.encryptedRefreshToken || config.plainRefreshToken)

  if (config.autoSync && hasToken) {
    const intervalMinutes = Math.max(5, config.syncIntervalMinutes || 30)
    const intervalMs = intervalMinutes * 60 * 1000

    autoSyncIntervalTimer = setInterval(async () => {
      try {
        // Run background sync quietly without throwing
        await syncDatabaseToDropbox()
      } catch (timerErr) {
        console.warn('Background auto sync failed:', timerErr)
      }
    }, intervalMs)
  }
}

/**
 * Handle application before-quit lifecycle event to trigger automatic sync if enabled
 */
export async function handleAppBeforeQuit(event: Electron.Event): Promise<void> {
  if (isQuittingWithSync) return

  const config = loadConfig()
  const hasToken = !!(config.encryptedRefreshToken || config.plainRefreshToken)

  if (config.autoSync && hasToken) {
    isQuittingWithSync = true
    event.preventDefault()

    try {
      // Run sync on quit with a strict 4-second timeout to avoid app freeze
      await Promise.race([
        syncDatabaseToDropbox(),
        new Promise((resolve) => setTimeout(resolve, 4000))
      ])
    } catch (e) {
      console.warn('Sync on quit timed out or failed:', e)
    } finally {
      app.quit()
    }
  }
}

/**
 * Initialize Dropbox service on application start
 */
export function initDropboxService(): void {
  startAutoSyncTimer()
}
