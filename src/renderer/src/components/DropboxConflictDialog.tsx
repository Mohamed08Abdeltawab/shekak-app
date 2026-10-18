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
  AlertTriangle,
  Cloud,
  HardDrive,
  Download,
  Upload,
  Loader2,
  Calendar,
  Users,
  Receipt,
  FileBox,
  ShieldCheck
} from 'lucide-react'
import { formatDateTime, formatBytes } from '@/lib/utils'
import { toast } from '@/lib/toast'
import type { ConflictDetails } from '../../../preload/index.d'

interface DropboxConflictDialogProps {
  isOpen: boolean
  conflictDetails: ConflictDetails | null
  onClose: () => void
  onResolved: () => Promise<void> | void
}

export function DropboxConflictDialog({
  isOpen,
  conflictDetails,
  onClose,
  onResolved
}: DropboxConflictDialogProps): React.JSX.Element {
  const [isRestoring, setIsRestoring] = useState(false)
  const [isUploading, setIsUploading] = useState(false)

  if (!conflictDetails) {
    return <></>
  }

  const { local, cloud } = conflictDetails

  // 1. User selects "استرجاع من السحابة" (Download cloud copy and replace local)
  const handleRestoreFromCloud = async (): Promise<void> => {
    setIsRestoring(true)
    try {
      const res = await window.api.dropbox.restoreFromCloud()
      if (res.success) {
        toast.success(
          'تم تنزيل النسخة السحابية واستبدال البيانات المحلية بنجاح',
          'تم الاسترجاع بنجاح'
        )
        onClose()
        await onResolved()
      } else {
        toast.error(res.error || 'فشلت عملية استرجاع النسخة السحابية', 'خطأ في الاسترجاع')
      }
    } catch (err) {
      console.error('Error restoring from cloud:', err)
      toast.error((err as Error).message || 'حدث خطأ أثناء الاسترجاع', 'خطأ')
    } finally {
      setIsRestoring(false)
    }
  }

  // 2. User selects "رفع البيانات الحالية" (Upload local copy and overwrite cloud)
  const handleUploadLocalToCloud = async (): Promise<void> => {
    setIsUploading(true)
    try {
      const res = await window.api.dropbox.syncNow()
      if (res.success) {
        toast.success(
          'تم رفع بيانات هذا الجهاز واعتمادها كنسخة سحابية رئيسية على Dropbox',
          'تم الرفع بنجاح'
        )
        onClose()
        await onResolved()
      } else {
        toast.error(res.error || 'فشلت عملية رفع البيانات إلى السحابة', 'خطأ في الرفع')
      }
    } catch (err) {
      console.error('Error uploading local to cloud:', err)
      toast.error((err as Error).message || 'حدث خطأ أثناء الرفع', 'خطأ')
    } finally {
      setIsUploading(false)
    }
  }

  const isBusy = isRestoring || isUploading

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !isBusy && !open && onClose()}>
      <DialogContent className="sm:max-w-2xl max-h-[92vh] overflow-y-auto">
        <DialogHeader className="border-b pb-4">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5">
              <AlertTriangle className="h-6 w-6 stroke-[2.2]" />
            </div>
            <div>
              <DialogTitle className="text-xl font-bold text-foreground">
                تم العثور على نسخة احتياطية سحابية سابقة
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-1 leading-relaxed">
                يحتوي حساب Dropbox المرتبط بالفعل على نسخة احتياطية من قاعدة بيانات دفتر الشكك.
                يرجى تحديد الإجراء المناسب لمنع فقدان البيانات أو التعارض.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-4 py-2 text-foreground">
          {/* Side-by-side comparison grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {/* Card 1: Local Data */}
            <div className="p-4 rounded-xl border border-border bg-muted/20 space-y-3">
              <div className="flex items-center justify-between border-b pb-2">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-lg bg-sky-100 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300">
                    <HardDrive className="h-4 w-4" />
                  </div>
                  <span className="text-xs font-bold text-foreground">
                    البيانات المحلية (على هذا الجهاز)
                  </span>
                </div>
                <Badge variant="outline" className="text-[10px]">
                  الجهاز الحالي
                </Badge>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between text-muted-foreground">
                  <span className="flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5" />
                    <span>آخر تعديل محلي:</span>
                  </span>
                  <span className="font-semibold text-foreground text-[11px]">
                    {formatDateTime(local.lastModified)}
                  </span>
                </div>

                <div className="flex items-center justify-between text-muted-foreground">
                  <span className="flex items-center gap-1.5">
                    <FileBox className="h-3.5 w-3.5" />
                    <span>حجم الملف:</span>
                  </span>
                  <span className="font-semibold text-foreground text-[11px]" dir="ltr">
                    {formatBytes(local.size)}
                  </span>
                </div>

                <div className="flex items-center justify-between text-muted-foreground">
                  <span className="flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5" />
                    <span>عدد العملاء:</span>
                  </span>
                  <span className="font-bold text-foreground text-[11px]">
                    {local.customersCount} عميل
                  </span>
                </div>

                <div className="flex items-center justify-between text-muted-foreground">
                  <span className="flex items-center gap-1.5">
                    <Receipt className="h-3.5 w-3.5" />
                    <span>عدد المعاملات:</span>
                  </span>
                  <span className="font-bold text-foreground text-[11px]">
                    {local.transactionsCount} حركة
                  </span>
                </div>
              </div>
            </div>

            {/* Card 2: Cloud Data */}
            <div className="p-4 rounded-xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/30 dark:bg-blue-950/20 space-y-3">
              <div className="flex items-center justify-between border-b border-blue-200 dark:border-blue-900/60 pb-2">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-lg bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300">
                    <Cloud className="h-4 w-4" />
                  </div>
                  <span className="text-xs font-bold text-blue-950 dark:text-blue-200">
                    البيانات السحابية (على Dropbox)
                  </span>
                </div>
                <Badge
                  variant="secondary"
                  className="bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200 text-[10px]"
                >
                  نسخة السحابة
                </Badge>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between text-muted-foreground">
                  <span className="flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-blue-600" />
                    <span>تاريخ الحفظ بالسحابة:</span>
                  </span>
                  <span className="font-semibold text-foreground text-[11px]">
                    {formatDateTime(cloud.serverModified)}
                  </span>
                </div>

                <div className="flex items-center justify-between text-muted-foreground">
                  <span className="flex items-center gap-1.5">
                    <FileBox className="h-3.5 w-3.5 text-blue-600" />
                    <span>حجم النسخة السحابية:</span>
                  </span>
                  <span className="font-semibold text-foreground text-[11px]" dir="ltr">
                    {formatBytes(cloud.size)}
                  </span>
                </div>

                <div className="pt-2 text-[11px] text-muted-foreground flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                  <span>نسخة كاملة وسليمة محفوظة تلقائياً في مجلد التطبيق</span>
                </div>
              </div>
            </div>
          </div>

          {/* Action Choice Cards */}
          <div className="space-y-3 pt-1">
            <span className="text-xs font-bold text-foreground block">
              اختر الإجراء الذي ترغب في تنفيذه:
            </span>

            {/* Option 1: Restore from Cloud */}
            <div className="p-4 rounded-xl border border-border hover:border-blue-400 dark:hover:border-blue-700 transition-colors bg-card space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <div className="p-2 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 shrink-0 mt-0.5">
                    <Download className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-xs font-bold text-foreground">
                        الخيار 1: استبدال البيانات المحلية بالنسخة السحابية (استرجاع من السحابة)
                      </h4>
                      <Badge className="bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border-emerald-300 text-[10px]">
                        موصى به للأجهزة الجديدة
                      </Badge>
                    </div>
                    <p className="text-[11px] text-muted-foreground mt-1 leading-relaxed">
                      تنزيل بيانات السحابة واستبدال ما هو موجود على هذا الجهاز. مناسب تماماً عند فتح
                      البرنامج على جهاز جديد أو بعد فورمات الجهاز لاسترجاع دفتر حساباتك كما كان.
                      (سيتم حفظ نسخة احتياطية محلية للطوارئ تلقائياً).
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-1">
                <Button
                  type="button"
                  onClick={handleRestoreFromCloud}
                  disabled={isBusy}
                  className="gap-2 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs"
                >
                  {isRestoring ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>جاري الاسترجاع والتحديث...</span>
                    </>
                  ) : (
                    <>
                      <Download className="h-3.5 w-3.5 ml-1" />
                      <span>تحميل واسترجاع بيانات السحابة</span>
                    </>
                  )}
                </Button>
              </div>
            </div>

            {/* Option 2: Upload Local */}
            <div className="p-4 rounded-xl border border-border hover:border-blue-400 dark:hover:border-blue-700 transition-colors bg-card space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <div className="p-2 rounded-lg bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 shrink-0 mt-0.5">
                    <Upload className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-xs font-bold text-foreground">
                        الخيار 2: استبدال النسخة السحابية بالبيانات المحلية (رفع البيانات الحالية)
                      </h4>
                      <Badge variant="outline" className="text-[10px]">
                        إذا كان هذا الجهاز أحدث
                      </Badge>
                    </div>
                    <p className="text-[11px] text-muted-foreground mt-1 leading-relaxed">
                      رفع بيانات هذا الجهاز لتصبح هي النسخة السحابية المعتمدة على Dropbox واستبدال
                      ما هو محفوظ بالسحابة سابقاً. مناسب إذا كنت قد سجلت حركات جديدة على هذا الجهاز
                      وتريد اعتمادها.
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-1">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleUploadLocalToCloud}
                  disabled={isBusy}
                  className="gap-2 text-xs font-bold border-blue-300 dark:border-blue-800 text-blue-700 dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-950/40"
                >
                  {isUploading ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>جاري رفع البيانات...</span>
                    </>
                  ) : (
                    <>
                      <Upload className="h-3.5 w-3.5 ml-1" />
                      <span>رفع واعتماد بيانات هذا الجهاز</span>
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>

          {/* Cancel button footer */}
          <div className="pt-2 border-t flex items-center justify-between text-xs text-muted-foreground">
            <span>لن يتم تعديل أي بيانات في حال الإلغاء.</span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onClose}
              disabled={isBusy}
              className="text-xs font-semibold text-muted-foreground hover:text-foreground"
            >
              إلغاء العملية
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
