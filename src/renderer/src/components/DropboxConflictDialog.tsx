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
  ShieldCheck,
  Sparkles,
  GitMerge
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
  const [isMerging, setIsMerging] = useState(false)
  const [isRestoring, setIsRestoring] = useState(false)
  const [isUploading, setIsUploading] = useState(false)

  if (!conflictDetails) {
    return <></>
  }

  const { local, cloud } = conflictDetails

  // 1. User selects "دمج البيانات (مستحسن)" (Smart Database Merge)
  const handleMergeData = async (): Promise<void> => {
    setIsMerging(true)
    try {
      const res = await window.api.dropbox.mergeFromCloud()
      if (res.success) {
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
        onClose()
        await onResolved()
      } else {
        toast.error(res.error || 'فشلت عملية دمج البيانات السحابية', 'خطأ في الدمج')
      }
    } catch (err) {
      console.error('Error merging cloud data:', err)
      toast.error((err as Error).message || 'حدث خطأ أثناء دمج البيانات', 'خطأ')
    } finally {
      setIsMerging(false)
    }
  }

  // 2. User selects "استرجاع من السحابة" (Download cloud copy and replace local)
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

  // 3. User selects "رفع البيانات الحالية" (Upload local copy and overwrite cloud)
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

  const isBusy = isMerging || isRestoring || isUploading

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

            {/* Option 1: Smart Merge (Recommended) */}
            <div className="p-4 rounded-xl border-2 border-emerald-500/70 dark:border-emerald-500/80 bg-emerald-50/40 dark:bg-emerald-950/25 space-y-3 shadow-xs ring-1 ring-emerald-500/20">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <div className="p-2.5 rounded-xl bg-emerald-600 text-white shrink-0 mt-0.5 shadow-xs">
                    <Sparkles className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="text-sm font-bold text-emerald-950 dark:text-emerald-100">
                        الخيار 1: دمج بيانات الجهاز مع السحابة (مستحسن)
                      </h4>
                      <Badge className="bg-emerald-600 text-white hover:bg-emerald-700 text-[10px] font-bold gap-1 px-2 py-0.5 shadow-2xs">
                        <ShieldCheck className="h-3 w-3" />
                        <span>مستحسن - يمنع فقدان أي بيانات</span>
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
                      الاحتفاظ ببيانات هذا الجهاز مع إضافة أي عملاء أو معاملات جديدة مسجلة على السحابة
                      دون مسح أي سجلات موجودة. سيتم أيضاً رفع نتيجة الدمج المكتملة إلى Dropbox فوراً
                      ليصبح كلا الطرفين متطابقين تماماً بأحدث البيانات.
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium">
                  ✓ لا يحذف أي عميل أو حركة مسجلة على هذا الجهاز
                </span>
                <Button
                  type="button"
                  onClick={handleMergeData}
                  disabled={isBusy}
                  className="gap-2 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs px-4 h-9"
                >
                  {isMerging ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>جاري الدمج والتحديث السحابي...</span>
                    </>
                  ) : (
                    <>
                      <GitMerge className="h-3.5 w-3.5 ml-1" />
                      <span>دمج البيانات الذكي الآن</span>
                    </>
                  )}
                </Button>
              </div>
            </div>

            {/* Option 2: Restore from Cloud */}
            <div className="p-3.5 rounded-xl border border-border hover:border-blue-400 dark:hover:border-blue-700 transition-colors bg-card space-y-2.5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <div className="p-2 rounded-lg bg-sky-100 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 shrink-0 mt-0.5">
                    <Download className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-xs font-bold text-foreground">
                        الخيار 2: استبدال البيانات المحلية بالسحابة (استرجاع من السحابة)
                      </h4>
                      <Badge variant="outline" className="text-[10px]">
                        للأجهزة الجديدة أو بعد الفورمات
                      </Badge>
                    </div>
                    <p className="text-[11px] text-muted-foreground mt-1 leading-relaxed">
                      تنزيل بيانات السحابة واستبدال ما هو موجود على هذا الجهاز بالكامل. مناسب إذا كنت تريد إلغاء التعديلات المحلية والرجوع إلى ما كان في السحابة.
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-0.5">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleRestoreFromCloud}
                  disabled={isBusy}
                  className="gap-1.5 text-xs font-semibold text-foreground hover:bg-accent h-8"
                >
                  {isRestoring ? (
                    <>
                      <Loader2 className="h-3 w-3 animate-spin" />
                      <span>جاري الاسترجاع...</span>
                    </>
                  ) : (
                    <>
                      <Download className="h-3 w-3 ml-1" />
                      <span>تحميل واسترجاع بيانات السحابة</span>
                    </>
                  )}
                </Button>
              </div>
            </div>

            {/* Option 3: Upload Local to Cloud */}
            <div className="p-3.5 rounded-xl border border-border hover:border-blue-400 dark:hover:border-blue-700 transition-colors bg-card space-y-2.5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <div className="p-2 rounded-lg bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 shrink-0 mt-0.5">
                    <Upload className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-xs font-bold text-foreground">
                        الخيار 3: استبدال بيانات السحابة بالبيانات المحلية (رفع البيانات الحالية)
                      </h4>
                      <Badge variant="outline" className="text-[10px]">
                        إذا كان هذا الجهاز أحدث
                      </Badge>
                    </div>
                    <p className="text-[11px] text-muted-foreground mt-1 leading-relaxed">
                      رفع بيانات هذا الجهاز لتصبح هي النسخة السحابية المعتمدة على Dropbox واستبدال ما هو محفوظ بالسحابة سابقاً.
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-0.5">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleUploadLocalToCloud}
                  disabled={isBusy}
                  className="gap-1.5 text-xs font-semibold text-blue-700 dark:text-blue-300 border-blue-300 dark:border-blue-800 hover:bg-blue-50 dark:hover:bg-blue-950/40 h-8"
                >
                  {isUploading ? (
                    <>
                      <Loader2 className="h-3 w-3 animate-spin" />
                      <span>جاري رفع البيانات...</span>
                    </>
                  ) : (
                    <>
                      <Upload className="h-3 w-3 ml-1" />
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
