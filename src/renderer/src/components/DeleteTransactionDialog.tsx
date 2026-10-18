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
import { Badge } from '@/components/ui/badge'
import { AlertTriangle, Loader2, ArrowUpRight, ArrowDownLeft, Calendar } from 'lucide-react'
import { toast } from '@/lib/toast'
import type { Transaction } from '../../../preload/index.d'
import { formatCurrency, formatDate } from '../lib/utils'

interface DeleteTransactionDialogProps {
  transaction: Transaction | null
  isOpen: boolean
  onClose: () => void
  onConfirmDelete: (id: number) => Promise<void>
}

export function DeleteTransactionDialog({
  transaction,
  isOpen,
  onClose,
  onConfirmDelete
}: DeleteTransactionDialogProps): React.JSX.Element {
  const [isDeleting, setIsDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!transaction) return <></>

  const handleDelete = async (): Promise<void> => {
    setIsDeleting(true)
    setError(null)
    try {
      await onConfirmDelete(transaction.id)
      toast.success('تم حذف المعاملة وتحديث الرصيد بنجاح', 'تم الحذف')
      onClose()
    } catch (err) {
      console.error('Error deleting transaction:', err)
      const msg = (err as Error).message || 'تعذر حذف المعاملة'
      toast.error(msg)
      setError(msg)
    } finally {
      setIsDeleting(false)
    }
  }

  const isDebt = transaction.type === 'debt'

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
                تأكيد حذف المعاملة
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                سيتم حذف المعاملة نهائياً وإعادة احتساب رصيد العميل فوراً.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-3 py-2 text-sm text-foreground">
          {/* تفاصيل المعاملة المراد حذفها */}
          <div className="p-3 bg-muted/50 rounded-xl border border-border space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {isDebt ? (
                  <Badge
                    variant="destructive"
                    className="gap-1 text-[11px] bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
                  >
                    <ArrowUpRight className="h-3 w-3" />
                    <span>سحب بضاعة (دين)</span>
                  </Badge>
                ) : (
                  <Badge
                    variant="secondary"
                    className="gap-1 text-[11px] bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                  >
                    <ArrowDownLeft className="h-3 w-3" />
                    <span>سداد دفعة</span>
                  </Badge>
                )}
                <span className="text-xs text-muted-foreground font-mono flex items-center gap-1">
                  <Calendar className="h-3 w-3 opacity-70" />
                  {formatDate(transaction.date)}
                </span>
              </div>
              <span
                className={`font-mono font-bold text-sm ${
                  isDebt
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-emerald-600 dark:text-emerald-400'
                }`}
              >
                {isDebt ? '+' : '-'}
                {formatCurrency(transaction.amount)}
              </span>
            </div>

            <div className="text-xs pt-1 border-t border-border/60">
              <span className="font-semibold text-foreground">
                {transaction.item_name || 'بدون بيان'}
              </span>
              {transaction.notes && (
                <p className="text-[11px] text-muted-foreground mt-0.5">{transaction.notes}</p>
              )}
            </div>
          </div>

          <p className="text-xs text-muted-foreground">
            هل أنت متأكد من رغبتك في حذف هذه المعاملة؟ هذا الإجراء لا يمكن التراجع عنه.
          </p>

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
              <span>نعم، حذف المعاملة</span>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
