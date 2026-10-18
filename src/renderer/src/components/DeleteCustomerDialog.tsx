import React, { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { AlertTriangle, Loader2 } from 'lucide-react'
import { toast } from '@/lib/toast'
import type { CustomerWithBalance } from '../../../preload/index.d'
import { formatCurrency } from '../lib/utils'

interface DeleteCustomerDialogProps {
  customer: CustomerWithBalance | null
  isOpen: boolean
  onClose: () => void
  onConfirmDelete: (id: number) => Promise<{ success: boolean; error?: string }>
}

export function DeleteCustomerDialog({
  customer,
  isOpen,
  onClose,
  onConfirmDelete
}: DeleteCustomerDialogProps): React.JSX.Element {
  const [isDeleting, setIsDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!customer) return <></>

  const handleDelete = async (): Promise<void> => {
    setIsDeleting(true)
    setError(null)
    try {
      const res = await onConfirmDelete(customer.id)
      if (res.success) {
        toast.success(`تم حذف العميل "${customer.name}" وكافة سجلاته بنجاح`, 'تم الحذف')
        onClose()
      } else {
        const msg = res.error || 'تعذر حذف العميل'
        toast.error(msg)
        setError(msg)
      }
    } catch (err) {
      const msg = (err as Error).message || 'حدث خطأ غير متوقع'
      toast.error(msg)
      setError(msg)
    } finally {
      setIsDeleting(false)
    }
  }

  const hasDebt = customer.total_debt > 0

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !isDeleting && !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-full bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 shrink-0">
              <AlertTriangle className="h-6 w-6 stroke-[2.2]" />
            </div>
            <div>
              <DialogTitle className="text-lg font-bold text-foreground">
                تأكيد حذف العميل
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                هذا الإجراء نهائي ولا يمكن التراجع عنه.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-3 py-2 text-sm text-foreground">
          <p>
            هل أنت متأكد من رغبتك في حذف العميل:{' '}
            <strong className="text-foreground font-bold">{customer.name}</strong>؟
          </p>

          {hasDebt ? (
            <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 rounded-lg text-xs space-y-1">
              <p className="font-semibold text-rose-700 dark:text-rose-300">تنبيه مالي مهم:</p>
              <p className="text-rose-600 dark:text-rose-400">
                هذا العميل لديه رصيد متبقي مستحق قدره{' '}
                <span className="font-mono font-bold">{formatCurrency(customer.total_debt)}</span>.
                حذف العميل سيؤدي لحذف كافة المعاملات وسجل الديون المرتبط به بالكامل!
              </p>
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">
              سيتم مسح سجل العميل وأي معاملات سابقة من قاعدة البيانات المحلية.
            </p>
          )}

          {error && (
            <div className="p-2.5 bg-destructive/10 text-destructive text-xs rounded-md">
              {error}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose} disabled={isDeleting}>
            إلغاء الأمر
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={handleDelete}
            disabled={isDeleting}
            className="font-semibold"
          >
            {isDeleting ? (
              <>
                <Loader2 className="h-4 w-4 ml-1.5 animate-spin" />
                <span>جاري الحذف...</span>
              </>
            ) : (
              <span>نعم، حذف العميل</span>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
