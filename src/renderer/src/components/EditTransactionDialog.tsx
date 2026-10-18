import React, { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { PencilLine, Plus, Minus, Loader2, AlertCircle } from 'lucide-react'
import { toast } from '@/lib/toast'
import type { Transaction, TransactionType, UpdateTransactionInput } from '../../../preload/index.d'

interface EditTransactionDialogProps {
  transaction: Transaction | null
  isOpen: boolean
  onClose: () => void
  onSuccess: () => Promise<void> | void
}

interface EditTransactionFormProps {
  transaction: Transaction
  onClose: () => void
  onSuccess: () => Promise<void> | void
}

function EditTransactionForm({
  transaction,
  onClose,
  onSuccess
}: EditTransactionFormProps): React.JSX.Element {
  const [txType, setTxType] = useState<TransactionType>(transaction.type)
  const [amount, setAmount] = useState(transaction.amount.toString())
  const [itemName, setItemName] = useState(transaction.item_name || '')
  const [date, setDate] = useState(transaction.date)
  const [notes, setNotes] = useState(transaction.notes || '')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [touched, setTouched] = useState({ amount: false, itemName: false })

  const parsedAmount = parseFloat(amount)
  const isAmountValid = !isNaN(parsedAmount) && parsedAmount > 0
  const isItemNameValid = txType === 'payment' || itemName.trim().length > 0

  const handleSubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    setTouched({ amount: true, itemName: true })

    if (!isAmountValid) {
      setErrorMessage('يرجى إدخال مبلغ صحيح أكبر من الصفر.')
      return
    }

    if (!isItemNameValid) {
      setErrorMessage('يرجى إدخال بيان البضاعة أو الصنف المسحوب.')
      return
    }

    if (!date) {
      setErrorMessage('يرجى تحديد تاريخ المعاملة.')
      return
    }

    setIsSubmitting(true)
    setErrorMessage(null)

    try {
      const input: UpdateTransactionInput = {
        type: txType,
        amount: parsedAmount,
        itemName: itemName.trim() || (txType === 'payment' ? 'سداد نقدي' : undefined),
        date: date,
        notes: notes.trim() || undefined
      }

      if (window.api?.transactions?.update) {
        await window.api.transactions.update(transaction.id, input)
      } else if (window.api?.updateTransaction) {
        await window.api.updateTransaction(transaction.id, input)
      } else {
        throw new Error('API لتعديل المعاملة غير متوفرة')
      }

      toast.success('تم حفظ تعديلات المعاملة بنجاح', 'تم التعديل')
      onClose()
      await onSuccess()
    } catch (err) {
      console.error('Error updating transaction:', err)
      setErrorMessage((err as Error).message || 'حدث خطأ أثناء تعديل المعاملة.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <>
      {errorMessage && (
        <div className="flex items-center gap-2 p-3 text-xs bg-destructive/10 text-destructive rounded-lg border border-destructive/20">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4 py-1">
        {/* Toggle Debt / Payment */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-foreground">نوع الحركة:</label>
          <div className="grid grid-cols-2 gap-2 p-1 bg-muted/60 rounded-lg border border-border">
            <button
              type="button"
              onClick={() => setTxType('debt')}
              className={`flex items-center justify-center gap-1.5 text-xs py-2 px-3 rounded-md font-bold transition-all ${
                txType === 'debt'
                  ? 'bg-rose-600 text-white shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <Plus className="h-3.5 w-3.5" />
              <span>سحب بضاعة (دين)</span>
            </button>
            <button
              type="button"
              onClick={() => setTxType('payment')}
              className={`flex items-center justify-center gap-1.5 text-xs py-2 px-3 rounded-md font-bold transition-all ${
                txType === 'payment'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <Minus className="h-3.5 w-3.5" />
              <span>تسديد دفعة (سداد)</span>
            </button>
          </div>
        </div>

        {/* المبلغ والتاريخ */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* المبلغ */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground flex items-center justify-between">
              <span>
                المبلغ (ج.م) <span className="text-destructive">*</span>
              </span>
              <span className="text-[11px] text-muted-foreground font-normal">مطلوب</span>
            </label>
            <Input
              type="number"
              step="0.01"
              min="0.01"
              placeholder="0.00"
              value={amount}
              onChange={(e) => {
                setAmount(e.target.value)
                if (errorMessage) setErrorMessage(null)
              }}
              onBlur={() => setTouched((prev) => ({ ...prev, amount: true }))}
              className={`font-mono text-base ${
                touched.amount && !isAmountValid
                  ? 'border-destructive focus-visible:ring-destructive/30'
                  : ''
              }`}
              required
            />
            {touched.amount && !isAmountValid && (
              <p className="text-[11px] text-destructive">أدخل قيمة صحيحة أكبر من صفر.</p>
            )}
          </div>

          {/* التاريخ */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground flex items-center justify-between">
              <span>
                التاريخ <span className="text-destructive">*</span>
              </span>
              <span className="text-[11px] text-muted-foreground font-normal">مطلوب</span>
            </label>
            <Input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="font-mono text-sm"
              required
            />
          </div>
        </div>

        {/* البيان / الصنف */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-foreground flex items-center justify-between">
            <span>
              {txType === 'debt' ? 'بيان البضاعة / الصنف' : 'طريقة الدفع / البيان'}{' '}
              {txType === 'debt' && <span className="text-destructive">*</span>}
            </span>
            <span className="text-[11px] text-muted-foreground font-normal">
              {txType === 'debt' ? 'مطلوب' : 'اختياري (سداد نقدي)'}
            </span>
          </label>
          <Input
            type="text"
            placeholder={
              txType === 'debt'
                ? 'مثال: كيلو سكر + 2 شاي، أو مسحوبات بقالة'
                : 'مثال: سداد نقدي، كاش، تحويل فودافون كاش...'
            }
            value={itemName}
            onChange={(e) => {
              setItemName(e.target.value)
              if (errorMessage) setErrorMessage(null)
            }}
            onBlur={() => setTouched((prev) => ({ ...prev, itemName: true }))}
            className={
              touched.itemName && !isItemNameValid
                ? 'border-destructive focus-visible:ring-destructive/30'
                : ''
            }
            required={txType === 'debt'}
          />
          {touched.itemName && !isItemNameValid && (
            <p className="text-[11px] text-destructive">
              يرجى توضيح اسم البضاعة أو السحب المسجل على العميل.
            </p>
          )}
        </div>

        {/* ملاحظات إضافية */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-foreground flex items-center justify-between">
            <span>ملاحظات إضافية</span>
            <span className="text-[11px] text-muted-foreground font-normal">اختياري</span>
          </label>
          <Input
            type="text"
            placeholder="أي ملاحظات أو تفاصيل إضافية"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-3 border-t">
          <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
            إلغاء
          </Button>
          <Button
            type="submit"
            disabled={isSubmitting || !isAmountValid || !isItemNameValid}
            className="font-bold min-w-32 shadow-sm"
            variant={txType === 'debt' ? 'destructive' : 'default'}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 ml-1.5 animate-spin" />
                <span>جاري الحفظ...</span>
              </>
            ) : (
              <span>حفظ التعديلات</span>
            )}
          </Button>
        </div>
      </form>
    </>
  )
}

export function EditTransactionDialog({
  transaction,
  isOpen,
  onClose,
  onSuccess
}: EditTransactionDialogProps): React.JSX.Element {
  if (!transaction) return <></>

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-primary/10 text-primary">
              <PencilLine className="h-5 w-5 stroke-[2.2]" />
            </div>
            <div>
              <DialogTitle className="text-lg font-bold text-foreground">
                تعديل بيانات المعاملة
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                تعديل نوع الحركة أو المبلغ أو البيان وتاريخ المعاملة مباشرة
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {isOpen && (
          <EditTransactionForm
            key={transaction.id}
            transaction={transaction}
            onClose={onClose}
            onSuccess={onSuccess}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}
