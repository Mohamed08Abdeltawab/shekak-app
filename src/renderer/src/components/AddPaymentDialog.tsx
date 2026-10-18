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
import {
  ArrowDownLeft,
  Banknote,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Wallet,
  Check
} from 'lucide-react'
import { toast } from '@/lib/toast'
import type { CustomerWithBalance, NewTransactionInput } from '../../../preload/index.d'
import { formatCurrency, getTodayDateString } from '../lib/utils'

interface AddPaymentDialogProps {
  customer: CustomerWithBalance
  currentBalance?: number
  onSuccess: () => void
  trigger?: React.ReactNode
  isOpen?: boolean
  onOpenChange?: (open: boolean) => void
}

interface AddPaymentFormProps {
  customer: CustomerWithBalance
  currentBalance?: number
  onClose: () => void
  onSuccess: () => void
}

function AddPaymentForm({
  customer,
  currentBalance,
  onClose,
  onSuccess
}: AddPaymentFormProps): React.JSX.Element {
  // Outstanding balance calculation: use current live balance if provided, otherwise fallback to customer.total_debt
  const outstandingBalance =
    currentBalance !== undefined ? currentBalance : (customer.total_debt ?? 0)
  const roundMoney = (v: number): number => Math.round((v + Number.EPSILON) * 100) / 100
  const roundedDebt = roundMoney(Math.max(0, outstandingBalance))
  const hasDebt = roundedDebt > 0

  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(getTodayDateString())
  const [paymentMethod, setPaymentMethod] = useState('سداد نقدي')
  const [notes, setNotes] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [touched, setTouched] = useState({ amount: false })

  const parsedAmount = parseFloat(amount)
  const hasEnteredAmount = amount.trim().length > 0
  const isNumeric = !isNaN(parsedAmount) && parsedAmount > 0
  const roundedEntered = isNumeric ? roundMoney(parsedAmount) : 0

  // Validation rules:
  // 1. Amount must be positive number > 0
  // 2. Customer must have an outstanding debt > 0
  // 3. Amount must not exceed outstanding debt (prevent overpayment)
  const isZeroOrNegative = hasEnteredAmount && (!isNumeric || parsedAmount <= 0)
  const isOverDebt = isNumeric && roundedEntered > roundedDebt
  const isAmountValid = isNumeric && !isOverDebt && hasDebt

  // Determine friendly validation error messages
  const getValidationError = (): string | null => {
    if (!hasDebt) {
      return 'العميل ليس عليه أي مديونية مستحقة حالياً، لا يمكن تسجيل دفعة سداد.'
    }
    if (isZeroOrNegative) {
      return 'المبلغ المدخل يجب أن يكون رقماً أكبر من الصفر.'
    }
    if (isOverDebt) {
      return `المبلغ المدخل (${formatCurrency(parsedAmount)}) أكبر من إجمالي الدين المستحق (${formatCurrency(roundedDebt)}).`
    }
    if (touched.amount && !hasEnteredAmount) {
      return 'يرجى إدخال مبلغ السداد.'
    }
    return null
  }

  const liveValidationError = getValidationError()
  const displayError =
    errorMessage ||
    (isOverDebt || isZeroOrNegative || (touched.amount && !hasEnteredAmount)
      ? liveValidationError
      : null)

  // Remaining balance preview calculation
  const remainingAfterPayment =
    isAmountValid && remainingAfterPaymentCalc(roundedDebt, roundedEntered)
  const isFullSettlement = isAmountValid && remainingAfterPayment === 0

  function remainingAfterPaymentCalc(debt: number, pay: number): number {
    return Math.max(0, roundMoney(debt - pay))
  }

  // Quick Action: Fill full balance
  const handleFillFullBalance = (): void => {
    if (!hasDebt) return
    const val = roundedDebt % 1 === 0 ? roundedDebt.toString() : roundedDebt.toFixed(2)
    setAmount(val)
    setErrorMessage(null)
    setTouched({ amount: true })
  }

  const handleSubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    setTouched({ amount: true })

    if (!hasDebt) {
      setErrorMessage('العميل ليس عليه دين مستحق حالياً.')
      return
    }

    if (!isAmountValid) {
      const err = liveValidationError || 'يرجى إدخال مبلغ سداد صحيح ولا يتجاوز الدين المستحق.'
      setErrorMessage(err)
      return
    }

    if (!date) {
      setErrorMessage('يرجى تحديد تاريخ السداد.')
      return
    }

    setIsSubmitting(true)
    setErrorMessage(null)

    try {
      const finalAmount = roundMoney(parsedAmount)
      const input: NewTransactionInput = {
        customerId: customer.id,
        type: 'payment',
        amount: finalAmount,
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

      toast.success(
        `تم تسجيل سداد دفعة بمبلغ ${formatCurrency(finalAmount)} من ${customer.name}`,
        'تم تسجيل السداد'
      )
      onClose()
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
    <>
      {/* 1. بطاقة الرصيد المستحق الحالي */}
      {hasDebt ? (
        <div className="flex items-center justify-between p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 text-foreground">
          <div className="flex items-center gap-2">
            <Wallet className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <span className="text-xs font-semibold">إجمالي الدين المستحق الحالي:</span>
          </div>
          <span className="font-mono text-sm font-bold text-amber-700 dark:text-amber-300">
            {formatCurrency(roundedDebt)}
          </span>
        </div>
      ) : (
        <div className="flex items-center gap-2.5 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-800 dark:text-emerald-200 text-xs">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <div>
            <p className="font-bold">الحساب خالص تماماً</p>
            <p className="text-[11px] text-emerald-700 dark:text-emerald-300 mt-0.5">
              العميل ليس عليه أي مديونية مستحقة حالياً، لا يمكن تسجيل دفعة سداد.
            </p>
          </div>
        </div>
      )}

      {/* 2. رسالة الخطأ إن وجدت */}
      {displayError && (
        <div className="flex items-start gap-2 p-3 text-xs bg-destructive/10 text-destructive rounded-lg border border-destructive/20 animate-in fade-in-50 duration-200">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span className="font-medium leading-relaxed">{displayError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4 py-1">
        {/* المبلغ وسداد كامل المبلغ */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <label className="text-xs font-semibold text-foreground flex items-center gap-1">
              <span>المبلغ المسدد (ج.م)</span>
              <span className="text-destructive">*</span>
            </label>

            {/* زر سداد المبلغ بالكامل Quick Option */}
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!hasDebt || isSubmitting}
              onClick={handleFillFullBalance}
              className={`h-7 px-2.5 text-[11px] font-bold gap-1.5 transition-all shadow-none ${
                hasDebt
                  ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-300 dark:bg-emerald-950/60 dark:hover:bg-emerald-900/60 dark:text-emerald-300 dark:border-emerald-800'
                  : 'opacity-50 cursor-not-allowed bg-muted text-muted-foreground border-transparent'
              }`}
              title={
                hasDebt
                  ? `ملء المبلغ بكامل الدين المستحق (${formatCurrency(roundedDebt)})`
                  : 'لا يوجد دين مستحق لسداده'
              }
            >
              <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>سداد كامل المبلغ المتبقي ({formatCurrency(roundedDebt)})</span>
            </Button>
          </div>

          <Input
            type="number"
            step="0.01"
            min="0.01"
            max={roundedDebt > 0 ? roundedDebt : undefined}
            placeholder={hasDebt ? '0.00' : 'لا يوجد دين'}
            value={amount}
            disabled={!hasDebt || isSubmitting}
            onChange={(e) => {
              setAmount(e.target.value)
              if (errorMessage) setErrorMessage(null)
            }}
            onBlur={() => setTouched({ amount: true })}
            className={`font-mono text-base ${
              (touched.amount && !hasEnteredAmount) || isOverDebt || isZeroOrNegative
                ? 'border-destructive focus-visible:ring-destructive/30'
                : isFullSettlement
                  ? 'border-emerald-500 focus-visible:ring-emerald-500/30 bg-emerald-50/20'
                  : ''
            }`}
            autoFocus={hasDebt}
            required
          />

          {/* Real-time Feedback & Preview */}
          {isAmountValid && remainingAfterPayment !== false ? (
            <div
              className={`flex items-center justify-between text-xs px-2.5 py-1.5 rounded-md border transition-all ${
                isFullSettlement
                  ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 font-semibold'
                  : 'bg-muted/40 border-border text-muted-foreground'
              }`}
            >
              <span className="flex items-center gap-1.5">
                {isFullSettlement ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>تصفية كاملة للحساب:</span>
                  </>
                ) : (
                  <span>المتبقي بعد هذا السداد:</span>
                )}
              </span>
              <span className="font-mono font-bold">
                {isFullSettlement
                  ? '0.00 ج.م (خالص)'
                  : formatCurrency(remainingAfterPayment as number)}
              </span>
            </div>
          ) : !hasDebt ? (
            <p className="text-[11px] text-muted-foreground">
              لا يمكن إدخال سداد لعميل حسابه خالص.
            </p>
          ) : null}
        </div>

        {/* التاريخ */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-foreground flex items-center justify-between">
            <span>
              تاريخ السداد <span className="text-destructive">*</span>
            </span>
            <span className="text-[11px] text-muted-foreground font-normal">اليوم افتراضياً</span>
          </label>
          <Input
            type="date"
            value={date}
            disabled={!hasDebt || isSubmitting}
            onChange={(e) => setDate(e.target.value)}
            className="font-mono text-sm"
            required
          />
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
              disabled={!hasDebt || isSubmitting}
              onChange={(e) => setPaymentMethod(e.target.value)}
            />
            <div className="flex flex-wrap gap-1.5">
              {['سداد نقدي', 'تحويل محفظة (كاش)', 'تحويل بنكي (InstaPay)', 'شيك'].map(
                (method) => (
                  <button
                    key={method}
                    type="button"
                    disabled={!hasDebt || isSubmitting}
                    onClick={() => setPaymentMethod(method)}
                    className={`text-[11px] px-2.5 py-1 rounded-md border transition-all ${
                      paymentMethod === method
                        ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 font-bold'
                        : 'bg-muted/40 hover:bg-muted text-muted-foreground border-transparent'
                    } disabled:opacity-50 disabled:cursor-not-allowed`}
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
            disabled={!hasDebt || isSubmitting}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-3 border-t">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isSubmitting}
          >
            إلغاء
          </Button>
          <Button
            type="submit"
            disabled={isSubmitting || !isAmountValid || !hasDebt}
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold min-w-32 shadow-sm disabled:opacity-50"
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
    </>
  )
}

export function AddPaymentDialog({
  customer,
  currentBalance,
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

  const handleClose = (): void => {
    setOpen(false)
  }

  return (
    <Dialog open={isOpen} onOpenChange={setOpen}>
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

        {isOpen && (
          <AddPaymentForm
            customer={customer}
            currentBalance={currentBalance}
            onClose={handleClose}
            onSuccess={onSuccess}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}
