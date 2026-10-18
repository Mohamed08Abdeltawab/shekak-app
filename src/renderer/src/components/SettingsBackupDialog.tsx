import React, { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  ShieldCheck,
  Download,
  Upload,
  AlertTriangle,
  Loader2,
  HardDrive,
  Database,
  CheckCircle2
} from 'lucide-react'
import { toast } from '@/lib/toast'
import type { DbStatus } from '../hooks/useCustomers'

interface SettingsBackupDialogProps {
  isOpen: boolean
  onClose: () => void
  dbStatus: DbStatus | null
  onDataRestored: () => Promise<void> | void
}

export function SettingsBackupDialog({
  isOpen,
  onClose,
  dbStatus,
  onDataRestored
}: SettingsBackupDialogProps): React.JSX.Element {
  const [isBackingUp, setIsBackingUp] = useState(false)
  const [isRestoring, setIsRestoring] = useState(false)
  const [isConfirmingRestore, setIsConfirmingRestore] = useState(false)

  // 1. Handle Backup Creation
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

  // 2. Handle Backup Restore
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

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => !isRestoring && !isBackingUp && !open && onClose()}
    >
      <DialogContent className="sm:max-w-xl">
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
                حماية وأمان بيانات المتجر، وإنشاء واسترجاع النسخ الاحتياطية بسهولة
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-4 py-2 text-foreground">
          {/* Section 1: System Status */}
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

          {/* Section 2: Create Backup Card */}
          <div className="p-4 rounded-xl border border-border bg-card space-y-3 shadow-2xs">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-lg bg-sky-100 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 shrink-0">
                <Download className="h-5 w-5" />
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="text-sm font-bold text-foreground">إنشاء نسخة احتياطية جديدة</h4>
                <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
                  احفظ نسخة كاملة من سجل العملاء والمعاملات على فلاشة USB أو مجلد خارجي أو قرص تخزين
                  سحابي لحماية بياناتك من تلف الجهاز أو الأعطال المفاجئة.
                </p>
              </div>
            </div>

            <div className="pt-1 flex justify-end">
              <Button
                type="button"
                onClick={handleCreateBackup}
                disabled={isBackingUp || isRestoring}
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

          {/* Section 3: Restore Backup Card */}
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
                  disabled={isBackingUp || isRestoring}
                  className="gap-2 text-xs font-semibold text-rose-600 dark:text-rose-400 border-rose-300 dark:border-rose-800 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                >
                  <Upload className="h-4 w-4 ml-1" />
                  <span>بدء استعادة نسخة احتياطية</span>
                </Button>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
