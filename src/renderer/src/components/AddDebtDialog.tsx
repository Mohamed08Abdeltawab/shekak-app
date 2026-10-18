import React, { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ArrowUpRight, PlusCircle, Loader2, AlertCircle } from 'lucide-react'
import { toast } from '@/lib/toast'
import type { CustomerWithBalance, NewTransactionInput } from '../../../preload/index.d'
import { getTodayDateString } from '../lib/utils'

interface AddDebtDialogProps {
  customer: CustomerWithBalance
  onSuccess: () => void
  trigger?: React.ReactNode
  isOpen?: boolean
  onOpenChange?: (open: boolean) => void
}

export function AddDebtDialog({
  customer,
  onSuccess,
  trigger,
  isOpen: controlledIsOpen,
  onOpenChange: controlledOnOpenChange
}: AddDebtDialogProps): React.JSX.Element {
  const [internalIsOpen, setInternalIsOpen] = useState(false)
  const isControlled = controlledIsOpen !== undefined
  const isOpen = isControlled ? controlledIsOpen : internalIsOpen

  const setOpen = (open: boolean): void => {
    if (isControlled && controlledOnOpenChange) {
      controlledOnOpenChange(open)
    } else {
      setInternalIsOpen(open)
    }
  }

  const [itemName, setItemName] = useState('')
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(getTodayDateString())
  const [notes, setNotes] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [touched, setTouched] = useState({ itemName: false, amount: false })

  const handleOpenChange = (open: boolean): void => {
    setOpen(open)
    if (!open) {
      setItemName('')
      setAmount('')
      setDate(getTodayDateString())
      setNotes('')
      setErrorMessage(null)
      setTouched({ itemName: false, amount: false })
      setIsSubmitting(false)
    }
  }

  const parsedAmount = parseFloat(amount)
  const isAmountValid = !isNaN(parsedAmount) && parsedAmount > 0
  const isItemNameValid = itemName.trim().length > 0

  const handleSubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    setTouched({ itemName: true, amount: true })

    if (!isItemNameValid) {
      setErrorMessage('يرجى كتابة بيان البضاعة أو الصنف المسحوب.')
      return
    }

    if (!isAmountValid) {
      setErrorMessage('يرجى إدخال مبلغ صحيح أكبر من الصفر.')
      return
    }

    if (!date) {
      setErrorMessage('يرجى تحديد تاريخ المعاملة.')
      return
    }

    setIsSubmitting(true)
    setErrorMessage(null)

    try {
      const input: NewTransactionInput = {
        customerId: customer.id,
        type: 'debt',
        amount: parsedAmount,
        itemName: itemName.trim(),
        date: date,
        notes: notes.trim() || undefined
      }

      if (window.api?.transactions?.add) {
        await window.api.transactions.add(input)
      } else if (window.api?.addTransaction) {
        await window.api.addTransaction(input)
      } else {
        throw new Error('IPC transaction API not found')
      }

      handleOpenChange(false)
      toast.success(
        `تم تسجيل دين بقيمة ${parsedAmount.toLocaleString('en-US')} ج.م على ${customer.name}`,
        'تم تسجيل الدين'
      )
      onSuccess()
    } catch (err) {
      console.error('Failed to add debt transaction:', err)
      const msg = (err as Error).message || 'حدث خطأ أثناء تسجيل الدين.'
      toast.error(msg)
      setErrorMessage(msg)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      {trigger ? (
        <DialogTrigger asChild>{trigger}</DialogTrigger>
      ) : !isControlled ? (
        <DialogTrigger asChild>
          <Button
            variant="destructive"
            className="flex items-center gap-2 bg-rose-600 hover:bg-rose-700 text-white font-bold shadow-sm"
          >
            <PlusCircle className="h-4 w-4" />
            <span>تسجيل سحب / دين جديد</span>
          </Button>
        </DialogTrigger>
      ) : null}

      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400">
              <ArrowUpRight className="h-5 w-5 stroke-[2.5]" />
            </div>
            <div>
              <DialogTitle className="text-lg font-bold text-foreground">
                تسجيل سحب بضاعة (دين جديد)
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                إضافة مسحوبات أو ديون جديدة على حساب العميل: <strong>{customer.name}</strong>
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {errorMessage && (
          <div className="flex items-center gap-2 p-3 text-xs bg-destructive/10 text-destructive rounded-lg border border-destructive/20">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 py-1">
          {/* الصنف / البيان */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground flex items-center justify-between">
              <span>
                الصنف / البيان <span className="text-destructive">*</span>
              </span>
              <span className="text-[11px] text-muted-foreground font-normal">مطلوب</span>
            </label>
            <Input
              type="text"
              placeholder="مثال: كيلو سكر + 2 شاي، أو مسحوبات بقالة"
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
              autoFocus
              required
            />
            {touched.itemName && !isItemNameValid && (
              <p className="text-[11px] text-destructive">
                يرجى توضيح اسم البضاعة أو السحب المسجل على العميل.
              </p>
            )}
          </div>

          {/* المبلغ والتاريخ في سطر واحد */}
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
                <span className="text-[11px] text-muted-foreground font-normal">
                  اليوم افتراضياً
                </span>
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

          {/* ملاحظات إضافية */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground flex items-center justify-between">
              <span>ملاحظات إضافية</span>
              <span className="text-[11px] text-muted-foreground font-normal">اختياري</span>
            </label>
            <Input
              type="text"
              placeholder="مثال: استلمها ابنه، أو بعد العصر"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={isSubmitting}
            >
              إلغاء
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting || !isItemNameValid || !isAmountValid}
              variant="destructive"
              className="bg-rose-600 hover:bg-rose-700 text-white font-bold min-w-32 shadow-sm"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 ml-1.5 animate-spin" />
                  <span>جاري التسجيل...</span>
                </>
              ) : (
                <span>تسجيل الدين</span>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
