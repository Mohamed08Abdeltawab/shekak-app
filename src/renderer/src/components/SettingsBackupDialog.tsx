import React, { useState, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import {
  ShieldCheck,
  Download,
  Upload,
  AlertTriangle,
  Loader2,
  HardDrive,
  Database,
  CheckCircle2,
  Cloud,
  Unlink,
  Clock,
  User,
  RefreshCw,
  AlertCircle,
  Sparkles,
  Store
} from 'lucide-react'
import { toast } from '@/lib/toast'
import { formatDateTime } from '@/lib/utils'
import { getStoreName, setStoreName } from '../utils/whatsappUtils'
import type { DbStatus } from '../hooks/useCustomers'
import type { DropboxStatus, ConflictDetails } from '../../../preload/index.d'
import { DropboxConflictDialog } from './DropboxConflictDialog'

interface SettingsBackupDialogProps {
  isOpen: boolean
  onClose: () => void
  dbStatus: DbStatus | null
  onDataRestored: () => Promise<void> | void
  onOpenAbout?: () => void
}

export function SettingsBackupDialog({
  isOpen,
  onClose,
  dbStatus,
  onDataRestored,
  onOpenAbout
}: SettingsBackupDialogProps): React.JSX.Element {
  // Local Backup & Restore state
  const [isBackingUp, setIsBackingUp] = useState(false)
  const [isRestoring, setIsRestoring] = useState(false)
  const [isConfirmingRestore, setIsConfirmingRestore] = useState(false)

  // Dropbox Cloud Sync state
  const [dropboxStatus, setDropboxStatus] = useState<DropboxStatus | null>(null)
  const [isLoadingDropbox, setIsLoadingDropbox] = useState(false)
  const [isConnectingDropbox, setIsConnectingDropbox] = useState(false)
  const [isDisconnectingDropbox, setIsDisconnectingDropbox] = useState(false)
  const [isConfirmingDisconnect, setIsConfirmingDisconnect] = useState(false)
  const [isSyncingDropbox, setIsSyncingDropbox] = useState(false)

  // Cloud Restore and Conflict Resolution state
  const [isRestoringCloud, setIsRestoringCloud] = useState(false)
  const [isConfirmingCloudRestore, setIsConfirmingCloudRestore] = useState(false)
  const [isMergingCloud, setIsMergingCloud] = useState(false)
  const [isConfirmingCloudMerge, setIsConfirmingCloudMerge] = useState(false)
  const [isConflictOpen, setIsConflictOpen] = useState(false)
  const [pendingConflict, setPendingConflict] = useState<ConflictDetails | null>(null)

  // Store Name / WhatsApp Profile Settings
  const [storeName, setStoreNameState] = useState<string>('')
  const [isStoreSaved, setIsStoreSaved] = useState<boolean>(false)

  // Fetch Dropbox status whenever dialog opens
  const fetchDropboxStatus = async (): Promise<void> => {
    if (!window.api?.dropbox?.getStatus) return
    setIsLoadingDropbox(true)
    try {
      const status = await window.api.dropbox.getStatus()
      setDropboxStatus(status)
    } catch (err) {
      console.error('Failed to get Dropbox status:', err)
    } finally {
      setIsLoadingDropbox(false)
    }
  }

  useEffect(() => {
    if (isOpen) {
      fetchDropboxStatus()
      setIsConfirmingRestore(false)
      setIsConfirmingDisconnect(false)
      setStoreNameState(getStoreName())
      setIsStoreSaved(false)
    }
  }, [isOpen])

  const handleStoreNameChange = (val: string): void => {
    setStoreNameState(val)
    setStoreName(val)
    setIsStoreSaved(true)
    setTimeout(() => setIsStoreSaved(false), 2000)
  }

  // ==========================================
  // Local Backup & Restore Handlers
  // ==========================================
  const handleCreateBackup = async (): Promise<void> => {
    setIsBackingUp(true)
    try {
      const res = await window.api.createBackup()
      if (res.success && res.filePath) {
        toast.success(`تم حفظ النسخة الاحتياطية بنجاح في: ${res.filePath}`, 'نجاح النسخ الاحتياطي')
      } else if (!res.canceled && res.error) {
        toast.error(res.error, 'خطأ في النسخ الاحتياطي')
      }
    } catch (err) {
      console.error('Backup error:', err)
      toast.error((err as Error).message || 'حدث خطأ غير متوقع', 'خطأ')
    } finally {
      setIsBackingUp(false)
    }
  }

  const handleExecuteRestore = async (): Promise<void> => {
    setIsRestoring(true)
    try {
      const res = await window.api.restoreBackup()
      if (res.success) {
        setIsConfirmingRestore(false)
        onClose()
        toast.success(
          'تم استرجاع قاعدة البيانات وتحديث كافة شاشات الدفتر بنجاح',
          'تمت الاستعادة بنجاح'
        )
        await onDataRestored()
      } else if (!res.canceled && res.error) {
        toast.error(res.error, 'فشل استعادة النسخة الاحتياطية')
      }
    } catch (err) {
      console.error('Restore error:', err)
      toast.error((err as Error).message || 'تعذر استعادة النسخة الاحتياطية', 'خطأ')
    } finally {
      setIsRestoring(false)
    }
  }

  // ==========================================
  // Dropbox Cloud Handlers
  // ==========================================
  const handleConnectDropbox = async (): Promise<void> => {
    setIsConnectingDropbox(true)
    try {
      const res = await window.api.dropbox.connect()
      if (res.success) {
        if (res.conflictDetected && res.conflictDetails) {
          setPendingConflict(res.conflictDetails)
          setIsConflictOpen(true)
        } else {
          toast.success(
            res.accountName
              ? `تم ربط حساب Dropbox بنجاح (${res.accountName})`
              : 'تم ربط حساب Dropbox بنجاح',
            'تم الربط بنجاح'
          )
        }
        await fetchDropboxStatus()
      } else if (res.error) {
        toast.error(res.error, 'فشل ربط Dropbox')
      }
    } catch (err) {
      console.error('Dropbox connect error:', err)
      toast.error((err as Error).message || 'تعذر الاتصال بـ Dropbox', 'خطأ')
    } finally {
      setIsConnectingDropbox(false)
    }
  }

  const handleRestoreFromCloud = async (): Promise<void> => {
    setIsRestoringCloud(true)
    try {
      const res = await window.api.dropbox.restoreFromCloud()
      if (res.success) {
        setIsConfirmingCloudRestore(false)
        toast.success(
          'تم استرجاع قاعدة البيانات من Dropbox وتحديث كافة الشاشات بنجاح',
          'تمت الاستعادة بنجاح'
        )
        await fetchDropboxStatus()
        await onDataRestored()
      } else {
        toast.error(res.error || 'تعذر استرجاع النسخة السحابية', 'فشل الاسترجاع')
      }
    } catch (err) {
      console.error('Cloud restore error:', err)
      toast.error((err as Error).message || 'حدث خطأ أثناء استعادة النسخة السحابية', 'خطأ')
    } finally {
      setIsRestoringCloud(false)
    }
  }

  const handleMergeFromCloud = async (): Promise<void> => {
    setIsMergingCloud(true)
    try {
      const res = await window.api.dropbox.mergeFromCloud()
      if (res.success) {
        setIsConfirmingCloudMerge(false)
        const stats = res.stats
        const customersInfo = stats?.customersAdded
          ? `إضافة ${stats.customersAdded} عميل جديد`
          : 'لا يوجد عملاء جدد'
        const txInfo = stats?.transactionsAdded
          ? `إضافة ${stats.transactionsAdded} حركة جديدة`
          : 'لا توجد حركات جديدة'
        toast.success(
          `تم دمج البيانات السحابية والمحلية بنجاح (${customersInfo}، ${txInfo}) وحفظ النتيجة بالسحابة`,
          'تم دمج البيانات بنجاح'
        )
        await fetchDropboxStatus()
        await onDataRestored()
      } else {
        toast.error(res.error || 'تعذر دمج البيانات مع السحابة', 'فشل الدمج')
      }
    } catch (err) {
      console.error('Cloud merge error:', err)
      toast.error((err as Error).message || 'حدث خطأ أثناء دمج البيانات مع السحابة', 'خطأ')
    } finally {
      setIsMergingCloud(false)
    }
  }

  const handleDisconnectDropbox = async (): Promise<void> => {
    setIsDisconnectingDropbox(true)
    try {
      await window.api.dropbox.disconnect()
      setIsConfirmingDisconnect(false)
      toast.success('تم إلغاء ربط الحساب وحذف بيانات الاعتماد المحلية', 'تم إلغاء الربط')
      await fetchDropboxStatus()
    } catch (err) {
      console.error('Dropbox disconnect error:', err)
      toast.error((err as Error).message || 'تعذر إلغاء الربط', 'خطأ')
    } finally {
      setIsDisconnectingDropbox(false)
    }
  }

  const handleToggleAutoSync = async (enabled: boolean): Promise<void> => {
    if (!dropboxStatus) return
    try {
      const updated = await window.api.dropbox.setSyncSettings({
        autoSync: enabled,
        syncIntervalMinutes: dropboxStatus.settings.syncIntervalMinutes || 30
      })
      setDropboxStatus(updated)
      toast.success(
        enabled
          ? 'تم تفعيل المزامنة التلقائية الدورية وعند إغلاق البرنامج'
          : 'تم تعطيل المزامنة التلقائية (الوضع اليدوي فقط)',
        'تم حفظ الإعدادات'
      )
    } catch (err) {
      console.error('Error toggling auto sync:', err)
      toast.error('فشل حفظ إعدادات المزامنة', 'خطأ')
    }
  }

  const handleChangeInterval = async (minutes: number): Promise<void> => {
    if (!dropboxStatus) return
    try {
      const updated = await window.api.dropbox.setSyncSettings({
        autoSync: dropboxStatus.settings.autoSync,
        syncIntervalMinutes: minutes
      })
      setDropboxStatus(updated)
      toast.success(`تم ضبط تكرار المزامنة كل ${minutes} دقيقة`, 'تم الحفظ')
    } catch (err) {
      console.error('Error updating sync interval:', err)
      toast.error('فشل تحديث وقت التكرار', 'خطأ')
    }
  }

  const handleSyncNow = async (): Promise<void> => {
    setIsSyncingDropbox(true)
    try {
      const res = await window.api.dropbox.syncNow()
      if (res.success) {
        toast.success(
          'تم إنشاء نسخة احتياطية آمنة ورفعها إلى Dropbox بنجاح',
          'اكتملت المزامنة السحابية'
        )
      } else {
        toast.error(res.error || 'تعذر إتمام المزامنة السحابية', 'فشل المزامنة')
      }
      await fetchDropboxStatus()
    } catch (err) {
      console.error('Sync now error:', err)
      toast.error((err as Error).message || 'حدث خطأ أثناء المزامنة السحابية', 'خطأ')
    } finally {
      setIsSyncingDropbox(false)
    }
  }

  return (
    <>
      <Dialog
      open={isOpen}
      onOpenChange={(open) =>
        !isRestoring && !isBackingUp && !isSyncingDropbox && !isConnectingDropbox && !open && onClose()
      }
    >
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader className="border-b pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-primary/10 text-primary shrink-0">
              <ShieldCheck className="h-6 w-6 stroke-[2.2]" />
            </div>
            <div>
              <DialogTitle className="text-xl font-bold text-foreground">
                الإعدادات والنسخ الاحتياطي
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                حماية وأمان بيانات المتجر، والمزامنة السحابية عبر Dropbox وإنشاء النسخ المحلية
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-4 py-2 text-foreground">
          {/* Section 1: Local SQLite Status */}
          <div className="p-3.5 bg-muted/40 rounded-xl border border-border flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Database className="h-4 w-4 text-primary" />
              <div>
                <span className="text-xs font-bold block text-foreground">
                  حالة قاعدة البيانات المحلية
                </span>
                <span className="text-[11px] text-muted-foreground">
                  SQLite مع دعم تقنية الكتابة المسبقة السريعة (WAL)
                </span>
              </div>
            </div>
            {dbStatus ? (
              <Badge
                variant="secondary"
                className="bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 text-[11px] gap-1 font-semibold"
              >
                <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                <span>متصلة وجاهزة</span>
              </Badge>
            ) : (
              <Badge variant="outline" className="text-[11px]">
                جاري الفحص...
              </Badge>
            )}
          </div>

          {/* Section: Store Name & WhatsApp Profile Settings */}
          <div className="p-4 rounded-xl border border-border bg-card space-y-3 shadow-2xs">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 shrink-0">
                <Store className="h-5 w-5" />
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="text-sm font-bold text-foreground">بيانات المتجر (رسائل تذكير الواتساب)</h4>
                <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
                  اسم المحل أو النشاط التجاري الذي يظهر تلقائياً في رسائل تنبيه الديون عبر واتساب وفي كشوف الحسابات.
                </p>
                <div className="mt-2.5 flex items-center gap-2">
                  <Input
                    type="text"
                    value={storeName}
                    onChange={(e) => handleStoreNameChange(e.target.value)}
                    placeholder="مثال: بقالة الأمانة / معرض النور"
                    className="text-xs h-9 bg-background max-w-sm"
                  />
                  {isStoreSaved && (
                    <span className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1 animate-in fade-in">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>تم الحفظ</span>
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* ========================================== */}
          {/* Section 2: Dropbox Cloud Backup & Sync */}
          {/* ========================================== */}
          <div className="p-4 rounded-xl border border-border bg-card space-y-4 shadow-2xs">
            {/* Header */}
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
                  <Cloud className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-foreground">
                    النسخ الاحتياطي السحابي (Dropbox)
                  </h4>
                  <p className="text-[11px] text-muted-foreground">
                    مزامنة آمنة لقاعدة البيانات سحابياً للحماية من فقدان البيانات
                  </p>
                </div>
              </div>

              {isLoadingDropbox ? (
                <Badge variant="outline" className="text-[11px] gap-1">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  <span>فحص الحالة...</span>
                </Badge>
              ) : dropboxStatus?.isConnected ? (
                <Badge
                  variant="secondary"
                  className="bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 text-[11px] gap-1 font-semibold"
                >
                  <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                  <span>متصل بحساب Dropbox</span>
                </Badge>
              ) : (
                <Badge variant="outline" className="text-[11px] text-muted-foreground">
                  غير متصل
                </Badge>
              )}
            </div>

            {/* Content: Disconnected View */}
            {!dropboxStatus?.isConnected ? (
              <div className="space-y-3.5 py-1">
                <p className="text-xs text-muted-foreground leading-relaxed">
                  قم بربط حسابك الشخصي على Dropbox لتفعيل الحفظ الاحتياطي السحابي التلقائي. سيتم رفع
                  نسخة مشفرة وآمنة من قاعدة البيانات تلقائياً لحمايتها في حال حدوث أي عطل بجهاز
                  الكمبيوتر.
                </p>

                <div className="pt-1 flex items-center justify-between">
                  <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                    <ShieldCheck className="h-3.5 w-3.5 text-blue-600" />
                    <span>يتم حفظ مفاتيح الاعتماد وتشفيرها محلياً بأمان (PKCE)</span>
                  </span>

                  <Button
                    type="button"
                    onClick={handleConnectDropbox}
                    disabled={isConnectingDropbox}
                    className="gap-2 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-xs"
                  >
                    {isConnectingDropbox ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        <span>جاري تسجيل الدخول...</span>
                      </>
                    ) : (
                      <>
                        <Cloud className="h-4 w-4 ml-1" />
                        <span>ربط حساب Dropbox</span>
                      </>
                    )}
                  </Button>
                </div>
              </div>
            ) : (
              /* Content: Connected View */
              <div className="space-y-4">
                {/* Linked Account Details Row */}
                <div className="p-3 bg-muted/30 rounded-lg border border-border/70 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="h-8 w-8 rounded-full bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-blue-300 flex items-center justify-center shrink-0">
                      <User className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-foreground truncate">
                        {dropboxStatus.accountName || 'مستخدم Dropbox'}
                      </div>
                      {dropboxStatus.accountEmail && (
                        <div className="text-[11px] text-muted-foreground truncate" dir="ltr">
                          {dropboxStatus.accountEmail}
                        </div>
                      )}
                    </div>
                  </div>

                  {isConfirmingDisconnect ? (
                    <div className="flex items-center gap-1.5 animate-in fade-in">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setIsConfirmingDisconnect(false)}
                        disabled={isDisconnectingDropbox}
                        className="h-7 px-2 text-[11px]"
                      >
                        إلغاء
                      </Button>
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        onClick={handleDisconnectDropbox}
                        disabled={isDisconnectingDropbox}
                        className="h-7 px-2 text-[11px] font-bold"
                      >
                        {isDisconnectingDropbox ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          'تأكيد إلغاء الربط'
                        )}
                      </Button>
                    </div>
                  ) : (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setIsConfirmingDisconnect(true)}
                      className="h-7 px-2.5 text-xs text-rose-600 dark:text-rose-400 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 border-rose-200 dark:border-rose-900 gap-1.5"
                    >
                      <Unlink className="h-3.5 w-3.5" />
                      <span>إلغاء الربط</span>
                    </Button>
                  )}
                </div>

                {/* Synchronization Modes */}
                <div className="space-y-2">
                  <span className="text-xs font-bold text-foreground block">وضع المزامنة:</span>
                  <div className="grid grid-cols-2 gap-2.5">
                    {/* Manual Mode Card */}
                    <button
                      type="button"
                      onClick={() => handleToggleAutoSync(false)}
                      className={`p-3 rounded-lg border text-right transition-all flex flex-col justify-between gap-1.5 ${
                        !dropboxStatus.settings.autoSync
                          ? 'border-blue-500 bg-blue-50/60 dark:bg-blue-950/40 ring-1 ring-blue-500/30'
                          : 'border-border bg-card hover:bg-muted/30'
                      }`}
                    >
                      <div className="flex items-center justify-between w-full">
                        <span className="text-xs font-bold text-foreground">يدوي فقط</span>
                        <div
                          className={`h-3.5 w-3.5 rounded-full border flex items-center justify-center ${
                            !dropboxStatus.settings.autoSync
                              ? 'border-blue-600 bg-blue-600'
                              : 'border-muted-foreground/40'
                          }`}
                        >
                          {!dropboxStatus.settings.autoSync && (
                            <div className="h-1.5 w-1.5 rounded-full bg-white" />
                          )}
                        </div>
                      </div>
                      <p className="text-[11px] text-muted-foreground leading-relaxed">
                        يتم النسخ السحابي فقط عند الضغط على زر &quot;مزامنة الآن&quot;.
                      </p>
                    </button>

                    {/* Automatic Mode Card */}
                    <button
                      type="button"
                      onClick={() => handleToggleAutoSync(true)}
                      className={`p-3 rounded-lg border text-right transition-all flex flex-col justify-between gap-1.5 ${
                        dropboxStatus.settings.autoSync
                          ? 'border-blue-500 bg-blue-50/60 dark:bg-blue-950/40 ring-1 ring-blue-500/30'
                          : 'border-border bg-card hover:bg-muted/30'
                      }`}
                    >
                      <div className="flex items-center justify-between w-full">
                        <span className="text-xs font-bold text-foreground">تلقائي (مستحسن)</span>
                        <div
                          className={`h-3.5 w-3.5 rounded-full border flex items-center justify-center ${
                            dropboxStatus.settings.autoSync
                              ? 'border-blue-600 bg-blue-600'
                              : 'border-muted-foreground/40'
                          }`}
                        >
                          {dropboxStatus.settings.autoSync && (
                            <div className="h-1.5 w-1.5 rounded-full bg-white" />
                          )}
                        </div>
                      </div>
                      <p className="text-[11px] text-muted-foreground leading-relaxed">
                        مزامنة دورية في الخلفية تلقائياً وعند إغلاق التطبيق.
                      </p>
                    </button>
                  </div>
                </div>

                {/* Interval Frequency Options when Auto Sync is on */}
                {dropboxStatus.settings.autoSync && (
                  <div className="p-2.5 bg-muted/30 rounded-lg border border-border/60 flex items-center justify-between text-xs">
                    <span className="text-muted-foreground text-[11px]">تكرار المزامنة أثناء تشغيل البرنامج:</span>
                    <div className="flex items-center gap-1.5">
                      {[15, 30, 60].map((mins) => (
                        <button
                          key={mins}
                          type="button"
                          onClick={() => handleChangeInterval(mins)}
                          className={`px-2 py-0.5 rounded text-[11px] font-medium border transition-colors ${
                            dropboxStatus.settings.syncIntervalMinutes === mins
                              ? 'bg-blue-600 text-white border-blue-600'
                              : 'bg-background hover:bg-muted text-foreground border-border'
                          }`}
                        >
                          كل {mins} دقيقة
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* On-Demand Cloud Merge Warning & Confirmation */}
                {isConfirmingCloudMerge && (
                  <div className="p-3 bg-emerald-50 dark:bg-emerald-950/60 rounded-xl border border-emerald-300 dark:border-emerald-800 space-y-2.5 animate-in fade-in">
                    <div className="flex items-start gap-2 text-xs">
                      <Sparkles className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-bold text-emerald-900 dark:text-emerald-100 block">
                          تأكيد دمج البيانات الذكي مع Dropbox (مستحسن):
                        </span>
                        <p className="text-emerald-800 dark:text-emerald-300 text-[11px] mt-0.5 leading-relaxed">
                          الاحتفاظ ببيانات هذا الجهاز بالكامل، مع إضافة أي عملاء أو معاملات جديدة مسجلة على السحابة، ثم رفع النتيجة المكتملة إلى Dropbox. (لن يتم مسح أي سجلات موجودة).
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center justify-end gap-2 pt-1">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setIsConfirmingCloudMerge(false)}
                        disabled={isMergingCloud}
                        className="text-xs h-8"
                      >
                        إلغاء
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        onClick={handleMergeFromCloud}
                        disabled={isMergingCloud}
                        className="text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5 h-8"
                      >
                        {isMergingCloud ? (
                          <>
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            <span>جاري الدمج والتحديث...</span>
                          </>
                        ) : (
                          <>
                            <Sparkles className="h-3.5 w-3.5" />
                            <span>نعم، دمج البيانات الآن</span>
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                )}

                {/* On-Demand Cloud Restore Warning & Confirmation */}
                {isConfirmingCloudRestore && (
                  <div className="p-3 bg-amber-50 dark:bg-amber-950/60 rounded-xl border border-amber-300 dark:border-amber-800 space-y-2.5 animate-in fade-in">
                    <div className="flex items-start gap-2 text-xs">
                      <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-bold text-amber-900 dark:text-amber-100 block">
                          تأكيد استرجاع النسخة السحابية من Dropbox:
                        </span>
                        <p className="text-amber-800 dark:text-amber-300 text-[11px] mt-0.5 leading-relaxed">
                          سيتم تنزيل النسخة الاحتياطية واستبدال بيانات هذا الجهاز بالكامل بما هو محفوظ على Dropbox.
                          سيتم إنشاء نسخة أمان طوارئ تلقائياً على هذا الجهاز قبل الاستبدال.
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center justify-end gap-2 pt-1">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setIsConfirmingCloudRestore(false)}
                        disabled={isRestoringCloud}
                        className="text-xs h-8"
                      >
                        إلغاء
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        onClick={handleRestoreFromCloud}
                        disabled={isRestoringCloud}
                        className="text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white gap-1.5 h-8"
                      >
                        {isRestoringCloud ? (
                          <>
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            <span>جاري التنزيل والاسترجاع...</span>
                          </>
                        ) : (
                          <>
                            <Download className="h-3.5 w-3.5" />
                            <span>نعم، استرجاع من السحابة الآن</span>
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                )}

                {/* Last Sync Info & Action Buttons */}
                <div className="pt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t pt-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                      <span>آخر مزامنة ناجحة:</span>
                      <strong className="text-foreground font-semibold">
                        {dropboxStatus.lastSyncTimestamp
                          ? formatDateTime(dropboxStatus.lastSyncTimestamp)
                          : 'لم تتم المزامنة بعد'}
                      </strong>
                    </div>

                    {dropboxStatus.lastSyncStatus === 'failed' && dropboxStatus.lastSyncError && (
                      <div className="flex items-center gap-1.5 text-[11px] text-rose-600 dark:text-rose-400">
                        <AlertCircle className="h-3 w-3 shrink-0" />
                        <span>فشل آخر محاولة: {dropboxStatus.lastSyncError}</span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setIsConfirmingCloudRestore(false)
                        setIsConfirmingCloudMerge(true)
                      }}
                      disabled={isSyncingDropbox || isRestoringCloud || isMergingCloud}
                      className="gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 h-9 px-3"
                      title="دمج بيانات هذا الجهاز مع أحدث نسخة سحابية دون حذف أي سجلات"
                    >
                      <Sparkles className="h-3.5 w-3.5 ml-1 text-emerald-600 dark:text-emerald-400" />
                      <span>دمج ذكي</span>
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setIsConfirmingCloudMerge(false)
                        setIsConfirmingCloudRestore(true)
                      }}
                      disabled={isSyncingDropbox || isRestoringCloud || isMergingCloud}
                      className="gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-800 hover:bg-amber-50 dark:hover:bg-amber-950/40 h-9 px-3"
                      title="استرجاع وتنزيل أحدث نسخة من Dropbox"
                    >
                      <Download className="h-3.5 w-3.5 ml-1" />
                      <span>استرجاع</span>
                    </Button>

                    <Button
                      type="button"
                      onClick={handleSyncNow}
                      disabled={isSyncingDropbox || isRestoringCloud || isMergingCloud}
                      className="gap-2 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-xs shrink-0 h-9 px-3"
                    >
                      {isSyncingDropbox ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          <span>جاري المزامنة...</span>
                        </>
                      ) : (
                        <>
                          <RefreshCw className="h-3.5 w-3.5 ml-1" />
                          <span>مزامنة الآن</span>
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* ========================================== */}
          {/* Section 3: Create Local Backup Card */}
          {/* ========================================== */}
          <div className="p-4 rounded-xl border border-border bg-card space-y-3 shadow-2xs">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-lg bg-sky-100 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 shrink-0">
                <Download className="h-5 w-5" />
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="text-sm font-bold text-foreground">إنشاء نسخة احتياطية محلية جديدة</h4>
                <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
                  احفظ نسخة كاملة من سجل العملاء والمعاملات على فلاشة USB أو مجلد خارجي أو قرص تخزين
                  لحماية بياناتك من تلف الجهاز أو الأعطال المفاجئة.
                </p>
              </div>
            </div>

            <div className="pt-1 flex justify-end">
              <Button
                type="button"
                onClick={handleCreateBackup}
                disabled={isBackingUp || isRestoring || isSyncingDropbox}
                className="gap-2 text-xs font-semibold"
              >
                {isBackingUp ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>جاري إنشاء النسخة...</span>
                  </>
                ) : (
                  <>
                    <HardDrive className="h-4 w-4 ml-1" />
                    <span>إنشاء نسخة احتياطية الآن</span>
                  </>
                )}
              </Button>
            </div>
          </div>

          {/* ========================================== */}
          {/* Section 4: Restore Backup Card */}
          {/* ========================================== */}
          <div className="p-4 rounded-xl border border-border bg-card space-y-3 shadow-2xs">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-lg bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 shrink-0">
                <Upload className="h-5 w-5" />
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="text-sm font-bold text-foreground">استعادة نسخة احتياطية</h4>
                <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
                  استرجاع بيانات الدفتر وحسابات العملاء من ملف نسخة احتياطية سابقة تم إنشاؤها عبر
                  التطبيق (<code className="font-mono text-[11px]">.db</code>).
                </p>
              </div>
            </div>

            {/* Red Warning Banner */}
            <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 rounded-lg text-xs flex items-start gap-2.5">
              <AlertTriangle className="h-4 w-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <span className="font-bold text-rose-700 dark:text-rose-300 block">
                  تحذير أمان هام:
                </span>
                <p className="text-rose-600 dark:text-rose-400 leading-relaxed">
                  استعادة نسخة سابقة ستقوم بحذف واستبدال جميع بيانات الدفتر الحالية بالبيانات
                  الموجودة في ملف النسخة. لا يمكن التراجع بعد إتمام العملية.
                </p>
              </div>
            </div>

            {/* Confirm Step Toggle */}
            {isConfirmingRestore ? (
              <div className="p-3 bg-rose-100/70 dark:bg-rose-950/80 rounded-lg border border-rose-300 dark:border-rose-800 space-y-2.5 animate-in fade-in">
                <p className="text-xs font-bold text-rose-900 dark:text-rose-100">
                  هل أنت متأكد تماماً من رغبتك في استعادة النسخة واستبدال كافة البيانات الحالية؟
                </p>
                <div className="flex items-center justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setIsConfirmingRestore(false)}
                    disabled={isRestoring}
                    className="text-xs"
                  >
                    إلغاء
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    onClick={handleExecuteRestore}
                    disabled={isRestoring}
                    className="text-xs font-bold bg-rose-600 hover:bg-rose-700 gap-1.5"
                  >
                    {isRestoring ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        <span>جاري الاستعادة والتحقق...</span>
                      </>
                    ) : (
                      <>
                        <Upload className="h-3.5 w-3.5" />
                        <span>نعم، اختيار ملف النسخة واستعادتها</span>
                      </>
                    )}
                  </Button>
                </div>
              </div>
            ) : (
              <div className="pt-1 flex justify-end">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsConfirmingRestore(true)}
                  disabled={isBackingUp || isRestoring || isSyncingDropbox}
                  className="gap-2 text-xs font-semibold text-rose-600 dark:text-rose-400 border-rose-300 dark:border-rose-800 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                >
                  <Upload className="h-4 w-4 ml-1" />
                  <span>بدء استعادة نسخة احتياطية</span>
                </Button>
              </div>
            )}
          </div>

          {/* Section: About App & Developer Link */}
          {onOpenAbout && (
            <div className="p-3.5 rounded-xl border border-primary/20 bg-primary/5 flex items-center justify-between gap-3 shadow-2xs">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-primary/10 text-primary">
                  <User className="h-4 w-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-foreground">عن البرنامج والمطوّر</h4>
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    تعرّف على فكرة البرنامج، مطوّر التطبيق، وقنوات التواصل والدعم
                  </p>
                </div>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  onClose()
                  onOpenAbout()
                }}
                className="h-8 px-3 text-xs font-bold gap-1.5 border-primary/30 text-primary hover:bg-primary/10 hover:border-primary/50 shrink-0"
              >
                <span>عرض التفاصيل</span>
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>

    {/* Cloud Conflict Resolution Modal */}
    <DropboxConflictDialog
      isOpen={isConflictOpen}
      conflictDetails={pendingConflict}
      onClose={() => {
        setIsConflictOpen(false)
        setPendingConflict(null)
      }}
      onResolved={async () => {
        setIsConflictOpen(false)
        setPendingConflict(null)
        await fetchDropboxStatus()
        await onDataRestored()
      }}
    />
  </>
  )
}
