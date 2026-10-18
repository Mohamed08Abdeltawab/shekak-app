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
import { ArrowDownLeft, Banknote, Loader2, AlertCircle } from 'lucide-react'
import { toast } from '@/lib/toast'
import type { CustomerWithBalance, NewTransactionInput } from '../../../preload/index.d'
import { getTodayDateString } from '../lib/utils'

interface AddPaymentDialogProps {
  customer: CustomerWithBalance
  onSuccess: () => void
  trigger?: React.ReactNode
  isOpen?: boolean
  onOpenChange?: (open: boolean) => void
}

export function AddPaymentDialog({
  customer,
  onSuccess,
  trigger,
  isOpen: controlledIsOpen,
  onOpenChange: controlledOnOpenChange
}: AddPaymentDialogProps): React.JSX.Element {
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

  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(getTodayDateString())
  const [paymentMethod, setPaymentMethod] = useState('سداد نقدي')
  const [notes, setNotes] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [touched, setTouched] = useState({ amount: false })

  const handleOpenChange = (open: boolean): void => {
    setOpen(open)
    if (!open) {
      setAmount('')
      setDate(getTodayDateString())
      setPaymentMethod('سداد نقدي')
      setNotes('')
      setErrorMessage(null)
      setTouched({ amount: false })
      setIsSubmitting(false)
    }
  }

  const parsedAmount = parseFloat(amount)
  const isAmountValid = !isNaN(parsedAmount) && parsedAmount > 0

  const handleSubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    setTouched({ amount: true })

    if (!isAmountValid) {
      setErrorMessage('يرجى إدخال مبلغ سداد صحيح أكبر من الصفر.')
      return
    }

    if (!date) {
      setErrorMessage('يرجى تحديد تاريخ السداد.')
      return
    }

    setIsSubmitting(true)
    setErrorMessage(null)

    try {
      const input: NewTransactionInput = {
        customerId: customer.id,
        type: 'payment',
        amount: parsedAmount,
        itemName: paymentMethod.trim() || 'سداد نقدي',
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
        `تم تسجيل سداد دفعة بمبلغ ${parsedAmount.toLocaleString('en-US')} ج.م من ${customer.name}`,
        'تم تسجيل السداد'
      )
      onSuccess()
    } catch (err) {
      console.error('Failed to add payment transaction:', err)
      const msg = (err as Error).message || 'حدث خطأ أثناء تسجيل السداد.'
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
          <Button className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-sm">
            <Banknote className="h-4 w-4" />
            <span>تسجيل دفعة سداد</span>
          </Button>
        </DialogTrigger>
      ) : null}

      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
              <ArrowDownLeft className="h-5 w-5 stroke-[2.5]" />
            </div>
            <div>
              <DialogTitle className="text-lg font-bold text-foreground">
                تسجيل دفعة سداد (قبض نقدية)
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                تسجيل مبلغ مدفوع خصماً من حساب العميل: <strong>{customer.name}</strong>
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
          {/* المبلغ والتاريخ */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* المبلغ */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                <span>
                  المبلغ المسدد (ج.م) <span className="text-destructive">*</span>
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
                onBlur={() => setTouched({ amount: true })}
                className={`font-mono text-base ${
                  touched.amount && !isAmountValid
                    ? 'border-destructive focus-visible:ring-destructive/30'
                    : ''
                }`}
                autoFocus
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
                  تاريخ السداد <span className="text-destructive">*</span>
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

          {/* طريقة السداد / البيان */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground flex items-center justify-between">
              <span>طريقة الدفع / البيان</span>
              <span className="text-[11px] text-muted-foreground font-normal">
                افتراضي: سداد نقدي
              </span>
            </label>
            <div className="space-y-2">
              <Input
                type="text"
                placeholder="مثال: سداد نقدي، كاش، تحويل فودافون كاش..."
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
              />
              <div className="flex flex-wrap gap-1.5">
                {['سداد نقدي', 'تحويل محفظة (كاش)', 'تحويل بنكي (InstaPay)', 'شيك'].map(
                  (method) => (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setPaymentMethod(method)}
                      className={`text-[11px] px-2.5 py-1 rounded-md border transition-all ${
                        paymentMethod === method
                          ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 font-bold'
                          : 'bg-muted/40 hover:bg-muted text-muted-foreground border-transparent'
                      }`}
                    >
                      {method}
                    </button>
                  )
                )}
              </div>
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
              placeholder="مثال: رقم العملية، أو سداد جزء من الحساب"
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
              disabled={isSubmitting || !isAmountValid}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold min-w-32 shadow-sm"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 ml-1.5 animate-spin" />
                  <span>جاري التسجيل...</span>
                </>
              ) : (
                <span>تسجيل السداد</span>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
