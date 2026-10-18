import React, { useState, useEffect, useCallback } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table'
import {
  Receipt,
  Plus,
  Minus,
  Trash2,
  Calendar,
  Loader2,
  Phone,
  ArrowUpRight,
  ArrowDownLeft
} from 'lucide-react'
import type { CustomerWithBalance, Transaction } from '../../../preload/index.d'
import { formatCurrency, formatDate } from '../lib/utils'

interface CustomerStatementDialogProps {
  customer: CustomerWithBalance | null
  isOpen: boolean
  onClose: () => void
  onTransactionChanged: () => void
}

export function CustomerStatementDialog({
  customer,
  isOpen,
  onClose,
  onTransactionChanged
}: CustomerStatementDialogProps): React.JSX.Element {
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [txType, setTxType] = useState<'debt' | 'payment'>('debt')
  const [amount, setAmount] = useState('')
  const [itemName, setItemName] = useState('')
  const [notes, setNotes] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const loadTransactions = useCallback(async (customerId: number) => {
    setIsLoading(true)
    try {
      if (window.api?.transactions?.getByCustomer) {
        const data = await window.api.transactions.getByCustomer(customerId)
        setTransactions(data)
      } else if (window.api?.getCustomerTransactions) {
        const data = await window.api.getCustomerTransactions(customerId)
        setTransactions(data)
      }
    } catch (err) {
      console.error('Error loading transactions:', err)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    let isMounted = true
    if (customer && isOpen) {
      const fetchTransactions = async (): Promise<void> => {
        setIsLoading(true)
        try {
          if (window.api?.transactions?.getByCustomer) {
            const data = await window.api.transactions.getByCustomer(customer.id)
            if (isMounted) setTransactions(data)
          } else if (window.api?.getCustomerTransactions) {
            const data = await window.api.getCustomerTransactions(customer.id)
            if (isMounted) setTransactions(data)
          }
        } catch (err) {
          console.error('Error loading transactions:', err)
        } finally {
          if (isMounted) setIsLoading(false)
        }
      }
      void fetchTransactions()
    }
    return () => {
      isMounted = false
    }
  }, [customer, isOpen])

  if (!customer) return <></>

  const handleAddTransaction = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    const parsedAmount = parseFloat(amount)
    if (isNaN(parsedAmount) || parsedAmount <= 0) return

    setIsSubmitting(true)
    try {
      const todayDate = new Date().toISOString().split('T')[0]
      const input = {
        customerId: customer.id,
        type: txType,
        amount: parsedAmount,
        itemName: itemName.trim() || undefined,
        notes: notes.trim() || undefined,
        date: todayDate
      }

      if (window.api?.transactions?.add) {
        await window.api.transactions.add(input)
      } else if (window.api?.addTransaction) {
        await window.api.addTransaction(input)
      }

      setAmount('')
      setItemName('')
      setNotes('')
      await loadTransactions(customer.id)
      onTransactionChanged()
    } catch (err) {
      console.error('Failed to add transaction:', err)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDeleteTransaction = async (txId: number): Promise<void> => {
    if (!confirm('هل تريد بالتأكيد حذف هذه المعاملة؟')) return

    try {
      if (window.api?.transactions?.delete) {
        await window.api.transactions.delete(txId)
      } else if (window.api?.deleteTransaction) {
        await window.api.deleteTransaction(txId)
      }
      await loadTransactions(customer.id)
      onTransactionChanged()
    } catch (err) {
      console.error('Failed to delete transaction:', err)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-3xl max-h-[90vh] flex flex-col p-6">
        <DialogHeader className="border-b pb-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-primary/10 text-primary">
                <Receipt className="h-6 w-6 stroke-[2.2]" />
              </div>
              <div>
                <DialogTitle className="text-xl font-bold flex items-center gap-2">
                  <span>كشف حساب: {customer.name}</span>
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground mt-0.5 flex items-center gap-2">
                  <span>تاريخ التسجيل: {formatDate(customer.created_at)}</span>
                  {customer.phone && (
                    <>
                      <span>•</span>
                      <span className="flex items-center gap-1 font-mono" dir="ltr">
                        <Phone className="h-3 w-3" /> {customer.phone}
                      </span>
                    </>
                  )}
                </DialogDescription>
              </div>
            </div>

            {/* Current Balance Badge */}
            <div className="text-start sm:text-end">
              <span className="text-xs text-muted-foreground block mb-0.5">الرصيد الحالي</span>
              <span
                className={`text-xl font-extrabold font-mono ${
                  customer.total_debt > 0
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-emerald-600 dark:text-emerald-400'
                }`}
              >
                {formatCurrency(customer.total_debt)}
              </span>
            </div>
          </div>
        </DialogHeader>

        {/* Quick Add Transaction Bar */}
        <form
          onSubmit={handleAddTransaction}
          className="bg-muted/50 p-3.5 rounded-xl border border-border space-y-3"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-foreground">تسجيل معاملة سريعة:</span>
            {/* Toggle Debt / Payment */}
            <div className="flex items-center bg-background rounded-lg border p-0.5">
              <button
                type="button"
                onClick={() => setTxType('debt')}
                className={`flex items-center gap-1 text-xs px-3 py-1 rounded-md font-semibold transition-all ${
                  txType === 'debt'
                    ? 'bg-rose-500 text-white shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <Plus className="h-3.5 w-3.5 ml-0.5" />
                <span>سحب بضاعة (آجل)</span>
              </button>
              <button
                type="button"
                onClick={() => setTxType('payment')}
                className={`flex items-center gap-1 text-xs px-3 py-1 rounded-md font-semibold transition-all ${
                  txType === 'payment'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <Minus className="h-3.5 w-3.5 ml-0.5" />
                <span>تسديد دفعة</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <div className="sm:col-span-3">
              <Input
                type="number"
                step="0.01"
                min="0.01"
                placeholder="المبلغ (ج.م) *"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
                className="bg-background text-sm font-mono h-9"
              />
            </div>
            <div className="sm:col-span-4">
              <Input
                type="text"
                placeholder={
                  txType === 'debt' ? 'بيان البضاعة (أرز، زيت...)' : 'بيان الدفعة (نقدي، حوالة...)'
                }
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                className="bg-background text-sm h-9"
              />
            </div>
            <div className="sm:col-span-3">
              <Input
                type="text"
                placeholder="ملاحظة إضافية"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="bg-background text-sm h-9"
              />
            </div>
            <div className="sm:col-span-2">
              <Button
                type="submit"
                disabled={isSubmitting || !amount}
                className="w-full font-semibold text-xs h-9"
                variant={txType === 'debt' ? 'destructive' : 'default'}
              >
                {isSubmitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'تسجيل'}
              </Button>
            </div>
          </div>
        </form>

        {/* Transactions Table */}
        <div className="flex-1 overflow-y-auto border rounded-xl min-h-[220px]">
          {isLoading ? (
            <div className="py-12 text-center text-muted-foreground flex flex-col items-center gap-2">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
              <span className="text-xs">جاري تحميل كشف الحساب...</span>
            </div>
          ) : transactions.length === 0 ? (
            <div className="py-12 text-center text-muted-foreground text-xs space-y-1">
              <p>لا توجد معاملات مسجلة لهذا العميل حتى الآن.</p>
              <p className="text-[11px] text-muted-foreground/70">
                استخدم النموذج أعلاه لتسجيل أول معاملة آجل أو دفعة سداد.
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader className="bg-muted/40 sticky top-0">
                <TableRow>
                  <TableHead className="w-[20%] text-xs font-bold">التاريخ</TableHead>
                  <TableHead className="w-[18%] text-xs font-bold">النوع</TableHead>
                  <TableHead className="w-[32%] text-xs font-bold">البيان والملاحظات</TableHead>
                  <TableHead className="w-[20%] text-xs font-bold">المبلغ</TableHead>
                  <TableHead className="w-[10%] text-xs font-bold text-center"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {transactions.map((tx) => (
                  <TableRow key={tx.id} className="text-xs">
                    <TableCell className="font-mono text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3 w-3 opacity-60" />
                        {tx.date}
                      </span>
                    </TableCell>
                    <TableCell>
                      {tx.type === 'debt' ? (
                        <Badge
                          variant="destructive"
                          className="text-[11px] font-medium bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
                        >
                          <ArrowUpRight className="h-3 w-3 ml-0.5" />
                          آجل (دين)
                        </Badge>
                      ) : (
                        <Badge
                          variant="secondary"
                          className="text-[11px] font-medium bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                        >
                          <ArrowDownLeft className="h-3 w-3 ml-0.5" />
                          سداد (دفعة)
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-foreground">
                      <div>
                        <span className="font-medium">{tx.item_name || 'بدون تفاصيل'}</span>
                        {tx.notes && (
                          <span className="text-muted-foreground block text-[10px]">
                            {tx.notes}
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell
                      className={`font-mono font-bold ${
                        tx.type === 'debt'
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      {tx.type === 'debt' ? '+' : '-'}
                      {formatCurrency(tx.amount)}
                    </TableCell>
                    <TableCell className="text-center">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteTransaction(tx.id)}
                        className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive"
                        title="حذف المعاملة"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
