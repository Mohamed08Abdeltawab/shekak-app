import React, { useState, useEffect, useCallback, useMemo } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table'
import {
  ArrowRight,
  PlusCircle,
  Banknote,
  Trash2,
  Calendar,
  Phone,
  User,
  Search,
  ReceiptText,
  AlertCircle,
  CheckCircle2,
  ArrowUpRight,
  ArrowDownLeft,
  Loader2,
  Copy,
  Check,
  RefreshCw,
  Printer,
  FileText,
  FileSpreadsheet,
  Pencil
} from 'lucide-react'
import type { CustomerWithBalance, Transaction } from '../../../preload/index.d'
import { formatCurrency, formatDate, formatPhone } from '../lib/utils'
import { toast } from '@/lib/toast'
import { AddDebtDialog } from './AddDebtDialog'
import { AddPaymentDialog } from './AddPaymentDialog'
import { EditTransactionDialog } from './EditTransactionDialog'
import { EditCustomerDialog } from './EditCustomerDialog'
import { DeleteTransactionDialog } from './DeleteTransactionDialog'
import { WhatsAppReminderDialog } from './WhatsAppReminderDialog'
import { WhatsAppIcon } from './icons/WhatsAppIcon'

interface CustomerLedgerViewProps {
  customer: CustomerWithBalance
  onBack: () => void
  onTransactionChanged: () => Promise<void> | void
}

export function CustomerLedgerView({
  customer,
  onBack,
  onTransactionChanged
}: CustomerLedgerViewProps): React.JSX.Element {
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [searchQuery, setSearchQuery] = useState<string>('')
  const [typeFilter, setTypeFilter] = useState<'all' | 'debt' | 'payment'>('all')

  // Modals and action states
  const [isAddDebtOpen, setIsAddDebtOpen] = useState<boolean>(false)
  const [isAddPaymentOpen, setIsAddPaymentOpen] = useState<boolean>(false)
  const [txToEdit, setTxToEdit] = useState<Transaction | null>(null)
  const [txToDelete, setTxToDelete] = useState<Transaction | null>(null)
  const [isEditCustomerOpen, setIsEditCustomerOpen] = useState<boolean>(false)
  const [copiedPhone, setCopiedPhone] = useState<boolean>(false)
  const [isPrinting, setIsPrinting] = useState<boolean>(false)
  const [isExportingPdf, setIsExportingPdf] = useState<boolean>(false)
  const [isExportingCsv, setIsExportingCsv] = useState<boolean>(false)
  const [isWhatsAppOpen, setIsWhatsAppOpen] = useState<boolean>(false)

  // Fetch transactions for this customer
  const loadTransactions = useCallback(async () => {
    setIsLoading(true)
    try {
      if (window.api?.transactions?.getByCustomer) {
        const data = await window.api.transactions.getByCustomer(customer.id)
        setTransactions(data)
      } else if (window.api?.getCustomerTransactions) {
        const data = await window.api.getCustomerTransactions(customer.id)
        setTransactions(data)
      }
    } catch (err) {
      console.error('Error loading customer transactions:', err)
    } finally {
      setIsLoading(false)
    }
  }, [customer.id])

  useEffect(() => {
    let isMounted = true
    const fetchInitialTransactions = async (): Promise<void> => {
      try {
        if (window.api?.transactions?.getByCustomer) {
          const data = await window.api.transactions.getByCustomer(customer.id)
          if (isMounted) setTransactions(data)
        } else if (window.api?.getCustomerTransactions) {
          const data = await window.api.getCustomerTransactions(customer.id)
          if (isMounted) setTransactions(data)
        }
      } catch (err) {
        console.error('Error loading initial transactions:', err)
      } finally {
        if (isMounted) setIsLoading(false)
      }
    }

    void fetchInitialTransactions()

    return () => {
      isMounted = false
    }
  }, [customer.id])

  // Reload transactions if a database restore occurs while viewing ledger
  useEffect(() => {
    if (window.api?.onDatabaseRestored) {
      const unsubscribe = window.api.onDatabaseRestored(() => {
        void loadTransactions()
      })
      return unsubscribe
    }
    return undefined
  }, [loadTransactions])

  // Recalculate live balance instantaneously from transactions
  const { liveBalance, totalDebts, totalPayments } = useMemo(() => {
    let debts = 0
    let payments = 0
    for (const tx of transactions) {
      if (tx.type === 'debt') {
        debts += tx.amount
      } else {
        payments += tx.amount
      }
    }
    return {
      liveBalance: debts - payments,
      totalDebts: debts,
      totalPayments: payments
    }
  }, [transactions])

  // Handle successful transaction addition
  const handleTransactionSuccess = async (): Promise<void> => {
    await loadTransactions()
    await onTransactionChanged()
  }

  // Handle transaction deletion
  const handleDeleteConfirm = async (txId: number): Promise<void> => {
    try {
      if (window.api?.transactions?.delete) {
        await window.api.transactions.delete(txId)
      } else if (window.api?.deleteTransaction) {
        await window.api.deleteTransaction(txId)
      }
      await loadTransactions()
      await onTransactionChanged()
    } catch (err) {
      console.error('Failed to delete transaction:', err)
      throw err
    }
  }

  // Copy phone number to clipboard
  const handleCopyPhone = (): void => {
    if (!customer.phone) return
    navigator.clipboard.writeText(customer.phone)
    setCopiedPhone(true)
    setTimeout(() => setCopiedPhone(false), 2000)
  }

  // Print ledger
  const handlePrintLedger = async (): Promise<void> => {
    setIsPrinting(true)
    try {
      const res = await window.api.printLedger(customer.id)
      if (res.success) {
        toast.success('تم إرسال أمر الطباعة بنجاح', 'طباعة كشف الحساب')
      } else if (res.error) {
        toast.error(res.error, 'خطأ في الطباعة')
      }
    } catch (err) {
      console.error('Print error:', err)
      toast.error((err as Error).message || 'حدث خطأ أثناء الطباعة', 'خطأ')
    } finally {
      setIsPrinting(false)
    }
  }

  // Export PDF
  const handleExportPdf = async (): Promise<void> => {
    setIsExportingPdf(true)
    try {
      const res = await window.api.exportLedgerPDF(customer.id)
      if (res.success && res.filePath) {
        toast.success(`تم حفظ كشف الحساب بصيغة PDF بنجاح`, 'تم تصدير PDF')
      } else if (!res.canceled && res.error) {
        toast.error(res.error, 'خطأ في تصدير PDF')
      }
    } catch (err) {
      console.error('Export PDF error:', err)
      toast.error((err as Error).message || 'حدث خطأ أثناء تصدير PDF', 'خطأ')
    } finally {
      setIsExportingPdf(false)
    }
  }

  // Export CSV / Excel
  const handleExportCsv = async (): Promise<void> => {
    setIsExportingCsv(true)
    try {
      const today = new Date().toISOString().split('T')[0]
      const cleanCustomerName = customer.name.replace(/[/\\?%*:|"<>]/g, '_')
      const defaultFilename = `كشف_حساب_${cleanCustomerName}_${today}.csv`
      const headers = ['م', 'التاريخ', 'نوع الحركة', 'البيان / الصنف', 'المبلغ (ج.م)', 'ملاحظات']
      const rows = transactions.map((tx, idx) => [
        idx + 1,
        tx.date,
        tx.type === 'debt' ? 'سحب بضاعة (دين)' : 'سداد دفعة',
        tx.item_name || (tx.type === 'debt' ? 'سحب بضاعة' : 'سداد نقدي'),
        tx.amount,
        tx.notes || ''
      ])

      const res = await window.api.exportToCSV({ defaultFilename, headers, rows })
      if (res.success && res.filePath) {
        toast.success('تم تصدير كشف الحساب إلى Excel بنجاح', 'تم تصدير CSV')
      } else if (!res.canceled && res.error) {
        toast.error(res.error, 'خطأ في التصدير')
      }
    } catch (err) {
      console.error('Export CSV error:', err)
      toast.error((err as Error).message || 'حدث خطأ أثناء تصدير CSV', 'خطأ')
    } finally {
      setIsExportingCsv(false)
    }
  }

  // Filter transactions by search and type
  const filteredTransactions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return transactions.filter((tx) => {
      // Type filter
      if (typeFilter !== 'all' && tx.type !== typeFilter) {
        return false
      }
      // Search query filter
      if (!q) return true
      const matchesItem = tx.item_name?.toLowerCase().includes(q)
      const matchesNotes = tx.notes?.toLowerCase().includes(q)
      const matchesDate = tx.date.includes(q)
      const matchesAmount = tx.amount.toString().includes(q)
      return matchesItem || matchesNotes || matchesDate || matchesAmount
    })
  }, [transactions, searchQuery, typeFilter])

  const hasDebt = liveBalance > 0
  const isSettled = liveBalance === 0

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* 1. Top Navigation Bar: Back Button & Context */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-border/60">
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={onBack}
            className="gap-2 font-bold text-foreground hover:bg-accent border-border/80 shadow-2xs"
          >
            <ArrowRight className="h-4 w-4 ml-0.5 text-primary" />
            <span>عودة للقائمة الرئيسية</span>
          </Button>

          <div className="hidden sm:flex items-center gap-2 text-xs text-muted-foreground">
            <span>دفتر الشكك</span>
            <span>/</span>
            <span className="text-foreground font-semibold">كشف حساب: {customer.name}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Print Button */}
          <Button
            variant="outline"
            size="sm"
            onClick={handlePrintLedger}
            disabled={isPrinting || transactions.length === 0}
            className="h-8 px-2.5 text-xs font-bold gap-1.5 border-border shadow-2xs hover:bg-accent"
            title="طباعة كشف الحساب مباشرة"
          >
            {isPrinting ? (
              <Loader2 className="h-3.5 w-3.5 ml-1 animate-spin" />
            ) : (
              <Printer className="h-3.5 w-3.5 ml-1 text-primary" />
            )}
            <span>طباعة كشف الحساب</span>
          </Button>

          {/* Export PDF Button */}
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportPdf}
            disabled={isExportingPdf || transactions.length === 0}
            className="h-8 px-2.5 text-xs font-bold gap-1.5 border-border shadow-2xs hover:bg-accent text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-900"
            title="تصدير كشف الحساب كملف PDF"
          >
            {isExportingPdf ? (
              <Loader2 className="h-3.5 w-3.5 ml-1 animate-spin" />
            ) : (
              <FileText className="h-3.5 w-3.5 ml-1 text-rose-600 dark:text-rose-400" />
            )}
            <span>تصدير PDF</span>
          </Button>

          {/* Export CSV Button */}
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCsv}
            disabled={isExportingCsv || transactions.length === 0}
            className="h-8 px-2.5 text-xs font-bold gap-1.5 border-border shadow-2xs hover:bg-accent text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900"
            title="تصدير كشف الحساب كملف CSV لفتحه ببرنامج Excel"
          >
            {isExportingCsv ? (
              <Loader2 className="h-3.5 w-3.5 ml-1 animate-spin" />
            ) : (
              <FileSpreadsheet className="h-3.5 w-3.5 ml-1 text-emerald-600 dark:text-emerald-400" />
            )}
            <span>تصدير (CSV/Excel)</span>
          </Button>

          {/* WhatsApp Debt Reminder Action Button */}
          <span
            title={
              !customer.phone
                ? 'يرجى إضافة رقم هاتف للعميل أولاً'
                : liveBalance <= 0
                  ? 'لا توجد ديون مستحقة على العميل'
                  : 'إرسال تذكير بالدين عبر واتساب'
            }
            className="inline-block"
          >
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsWhatsAppOpen(true)}
              disabled={!customer.phone || liveBalance <= 0}
              className="h-8 px-2.5 text-xs font-bold gap-1.5 border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 shadow-2xs"
            >
              <WhatsAppIcon className="h-3.5 w-3.5 ml-1 text-emerald-600 dark:text-emerald-400 fill-current" />
              <span>إرسال تذكير عبر واتساب</span>
            </Button>
          </span>

          <Button
            variant="ghost"
            size="sm"
            onClick={loadTransactions}
            disabled={isLoading}
            className="h-8 px-2.5 text-xs text-muted-foreground hover:text-foreground"
            title="تحديث كشف الحساب"
          >
            <RefreshCw className={`h-3.5 w-3.5 ml-1.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>تحديث</span>
          </Button>
        </div>
      </div>

      {/* 2. Customer Profile & Live Balance Header (3.1) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Customer Profile Card (lg:col-span-7) */}
        <Card className="lg:col-span-7 border-border bg-card shadow-xs overflow-hidden">
          <CardContent className="p-5 sm:p-6 flex flex-col justify-between h-full space-y-4">
            <div className="flex items-start gap-4">
              {/* Customer Avatar */}
              <div
                className={`h-14 w-14 rounded-2xl flex items-center justify-center text-lg font-extrabold shrink-0 shadow-2xs ${
                  hasDebt
                    ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                    : 'bg-primary/10 text-primary'
                }`}
              >
                {customer.name.trim().charAt(0) || <User className="h-7 w-7" />}
              </div>

              {/* Name & Details */}
              <div className="space-y-1.5 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="text-2xl font-black text-foreground tracking-tight">
                    {customer.name}
                  </h1>
                  <Badge variant="outline" className="text-[11px] font-mono text-muted-foreground">
                    #{customer.id}
                  </Badge>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setIsEditCustomerOpen(true)}
                    className="h-7 px-2 text-xs text-muted-foreground hover:text-primary hover:bg-primary/10 gap-1 border border-border/50"
                    title="تعديل بيانات العميل"
                  >
                    <Pencil className="h-3 w-3" />
                    <span>تعديل البيانات</span>
                  </Button>
                </div>

                <div className="flex flex-wrap items-center gap-y-1.5 gap-x-4 text-xs text-muted-foreground pt-0.5">
                  {/* Phone */}
                  {customer.phone ? (
                    <div className="flex items-center gap-1.5 bg-muted/60 px-2.5 py-1 rounded-md">
                      <Phone className="h-3.5 w-3.5 text-primary" />
                      <span dir="ltr" className="font-mono text-foreground font-semibold">
                        {formatPhone(customer.phone)}
                      </span>
                      <button
                        type="button"
                        onClick={handleCopyPhone}
                        className="text-muted-foreground hover:text-foreground transition-colors mr-1"
                        title="نسخ رقم الهاتف"
                      >
                        {copiedPhone ? (
                          <Check className="h-3 w-3 text-emerald-600" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                      </button>

                      {/* WhatsApp Quick Action Button */}
                      <span
                        title={
                          liveBalance <= 0
                            ? 'لا توجد ديون مستحقة على العميل'
                            : 'إرسال تذكير بالدين عبر واتساب'
                        }
                        className="mr-1 inline-block"
                      >
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setIsWhatsAppOpen(true)}
                          disabled={liveBalance <= 0}
                          className="h-6 px-2 text-[11px] font-bold text-emerald-700 dark:text-emerald-400 hover:bg-emerald-100/60 dark:hover:bg-emerald-950/60 gap-1 border border-emerald-300/60 dark:border-emerald-800/60"
                        >
                          <WhatsAppIcon className="h-3 w-3 fill-current" />
                          <span>واتساب</span>
                        </Button>
                      </span>
                    </div>
                  ) : (
                    <span className="text-muted-foreground/60 italic">لا يوجد رقم هاتف مسجل</span>
                  )}

                  {/* Registration Date */}
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <Calendar className="h-3.5 w-3.5 opacity-70" />
                    <span>تاريخ التسجيل: {formatDate(customer.created_at)}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Notes if available */}
            {customer.notes && (
              <div className="text-xs bg-muted/40 p-3 rounded-lg border border-border/70 text-muted-foreground">
                <span className="font-semibold text-foreground block mb-0.5">ملاحظات:</span>
                <p className="leading-relaxed">{customer.notes}</p>
              </div>
            )}

            {/* Sub-metrics breakdown */}
            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-border/60 text-center">
              <div className="p-2 rounded-lg bg-muted/30">
                <span className="text-[11px] text-muted-foreground block mb-0.5">
                  إجمالي المسحوبات
                </span>
                <span className="font-mono font-bold text-xs sm:text-sm text-rose-600 dark:text-rose-400">
                  +{formatCurrency(totalDebts)}
                </span>
              </div>
              <div className="p-2 rounded-lg bg-muted/30">
                <span className="text-[11px] text-muted-foreground block mb-0.5">
                  إجمالي المسدد
                </span>
                <span className="font-mono font-bold text-xs sm:text-sm text-emerald-600 dark:text-emerald-400">
                  -{formatCurrency(totalPayments)}
                </span>
              </div>
              <div className="p-2 rounded-lg bg-muted/30">
                <span className="text-[11px] text-muted-foreground block mb-0.5">عدد العمليات</span>
                <span className="font-mono font-bold text-xs sm:text-sm text-foreground">
                  {transactions.length} حركة
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Prominent Live Balance Card (lg:col-span-5) */}
        <Card
          className={`lg:col-span-5 relative overflow-hidden border shadow-sm flex flex-col justify-between ${
            hasDebt
              ? 'border-rose-300 dark:border-rose-900 bg-linear-to-br from-rose-50/90 via-card to-card dark:from-rose-950/30'
              : isSettled
                ? 'border-emerald-300 dark:border-emerald-900 bg-linear-to-br from-emerald-50/90 via-card to-card dark:from-emerald-950/30'
                : 'border-blue-300 dark:border-blue-900 bg-linear-to-br from-blue-50/90 via-card to-card dark:from-blue-950/30'
          }`}
        >
          <div
            className={`absolute top-0 right-0 w-2 h-full ${
              hasDebt ? 'bg-rose-500' : isSettled ? 'bg-emerald-500' : 'bg-blue-500'
            }`}
          />
          <CardContent className="p-5 sm:p-6 space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-xs font-bold text-muted-foreground tracking-wide uppercase block">
                  الرصيد الحالي المستحق
                </span>
                <div
                  className={`text-3xl sm:text-4xl font-black font-mono tracking-tight mt-1 ${
                    hasDebt
                      ? 'text-rose-600 dark:text-rose-400'
                      : isSettled
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-blue-600 dark:text-blue-400'
                  }`}
                >
                  {formatCurrency(liveBalance)}
                </div>
              </div>

              {/* Status Badge */}
              <div>
                {hasDebt ? (
                  <Badge
                    variant="destructive"
                    className="py-1 px-3 text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white gap-1.5 shadow-2xs"
                  >
                    <AlertCircle className="h-3.5 w-3.5" />
                    <span>عليه حساب / مديونية</span>
                  </Badge>
                ) : isSettled ? (
                  <Badge className="py-1 px-3 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5 shadow-2xs">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>خالص / لا يوجد دين</span>
                  </Badge>
                ) : (
                  <Badge className="py-1 px-3 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white gap-1.5 shadow-2xs">
                    <span>له رصيد دائن</span>
                  </Badge>
                )}
              </div>
            </div>

            <p className="text-xs text-muted-foreground pt-1 border-t border-border/50">
              {hasDebt ? (
                <span>
                  مطلوب تحصيل مبلغ{' '}
                  <strong className="text-rose-600 dark:text-rose-400 font-mono">
                    {formatCurrency(liveBalance)}
                  </strong>{' '}
                  من العميل لتصفية الحساب بالكامل.
                </span>
              ) : isSettled ? (
                <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                  حساب العميل مسدد بالكامل ولا توجد أي مديونيات متأخرة.
                </span>
              ) : (
                <span>
                  العميل قام بسداد مبالغ إضافية وله رصيد فائض قدره{' '}
                  <strong className="text-blue-600 dark:text-blue-400 font-mono">
                    {formatCurrency(Math.abs(liveBalance))}
                  </strong>
                  .
                </span>
              )}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* 3. Quick Transaction Actions (Modals / Forms) (3.1 & 3.2) */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-4 bg-card rounded-xl border border-border shadow-2xs">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-lg bg-primary/10 text-primary">
            <ReceiptText className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-foreground">تسجيل المعاملات السريعة</h2>
            <p className="text-xs text-muted-foreground">
              تسجيل مسحوبات جديدة على الحساب أو إثبات دفعة سداد فوراً
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-2.5">
          {/* Action 1: تسجيل سحب / دين جديد (Red / Destructive variant) */}
          <Button
            type="button"
            variant="destructive"
            onClick={() => setIsAddDebtOpen(true)}
            className="w-full sm:w-auto h-10 px-4 text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white shadow-xs gap-2"
          >
            <PlusCircle className="h-4 w-4" />
            <span>تسجيل سحب / دين جديد</span>
          </Button>

          {/* Action 2: تسجيل دفعة سداد (Green / Success variant) */}
          <Button
            type="button"
            onClick={() => setIsAddPaymentOpen(true)}
            className="w-full sm:w-auto h-10 px-4 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs gap-2"
          >
            <Banknote className="h-4 w-4" />
            <span>تسجيل دفعة سداد</span>
          </Button>
        </div>
      </div>

      {/* 4. Transaction History Log & Actions (3.2) */}
      <section className="space-y-3.5" aria-label="سجل المعاملات والحركات">
        {/* Search & Filter Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-bold text-foreground">سجل حركات الحساب</h3>
            <Badge variant="secondary" className="font-mono text-xs">
              {filteredTransactions.length} من {transactions.length}
            </Badge>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            {/* Search Input */}
            <div className="relative min-w-56">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
              <Input
                type="text"
                placeholder="بحث في البيان أو المبلغ..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-8 text-xs pr-8 bg-card"
              />
            </div>

            {/* Filter Buttons */}
            <div className="flex items-center bg-muted/60 rounded-lg p-0.5 border border-border">
              <button
                type="button"
                onClick={() => setTypeFilter('all')}
                className={`text-xs px-2.5 py-1 rounded-md transition-all font-medium ${
                  typeFilter === 'all'
                    ? 'bg-background text-foreground shadow-2xs font-bold'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                الكل
              </button>
              <button
                type="button"
                onClick={() => setTypeFilter('debt')}
                className={`text-xs px-2.5 py-1 rounded-md transition-all font-medium ${
                  typeFilter === 'debt'
                    ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 shadow-2xs font-bold'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                سحب (دين)
              </button>
              <button
                type="button"
                onClick={() => setTypeFilter('payment')}
                className={`text-xs px-2.5 py-1 rounded-md transition-all font-medium ${
                  typeFilter === 'payment'
                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 shadow-2xs font-bold'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                سداد (دفعة)
              </button>
            </div>
          </div>
        </div>

        {/* Transactions Table */}
        <div className="w-full overflow-hidden rounded-xl border border-border bg-card shadow-2xs">
          {isLoading ? (
            <div className="py-20 flex flex-col items-center justify-center text-muted-foreground gap-3">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <p className="text-xs font-medium">جاري تحميل كشف الحساب...</p>
            </div>
          ) : filteredTransactions.length === 0 ? (
            <div className="py-16 px-4 text-center flex flex-col items-center justify-center">
              <div className="h-14 w-14 rounded-2xl bg-muted/60 text-muted-foreground flex items-center justify-center mb-3">
                <ReceiptText className="h-7 w-7 stroke-[1.8]" />
              </div>
              <h4 className="text-sm font-bold text-foreground">
                {searchQuery || typeFilter !== 'all'
                  ? 'لا توجد حركات مطابقة للبحث'
                  : 'لا توجد حركات مسجلة لهذا العميل بعد'}
              </h4>
              <p className="text-xs text-muted-foreground max-w-sm mt-1">
                {searchQuery || typeFilter !== 'all'
                  ? 'جرب تغيير كلمة البحث أو فلتر الحركة لعرض النتائج.'
                  : 'ابدأ بتسجيل أول سحب بضاعة أو دفعة سداد باستخدام الأزرار أعلاه.'}
              </p>
              {transactions.length === 0 && (
                <div className="flex items-center gap-2 mt-4">
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => setIsAddDebtOpen(true)}
                    className="text-xs font-semibold bg-rose-600 hover:bg-rose-700 gap-1.5"
                  >
                    <PlusCircle className="h-3.5 w-3.5" />
                    <span>تسجيل سحب جديد</span>
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => setIsAddPaymentOpen(true)}
                    className="text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5"
                  >
                    <Banknote className="h-3.5 w-3.5" />
                    <span>تسجيل دفعة سداد</span>
                  </Button>
                </div>
              )}
            </div>
          ) : (
            <Table>
              <TableHeader className="bg-muted/40">
                <TableRow className="hover:bg-transparent">
                  <TableHead className="w-[17%] font-bold text-foreground">التاريخ</TableHead>
                  <TableHead className="w-[15%] font-bold text-foreground">نوع الحركة</TableHead>
                  <TableHead className="w-[28%] font-bold text-foreground">
                    البيان / الصنف
                  </TableHead>
                  <TableHead className="w-[18%] font-bold text-foreground">المبلغ</TableHead>
                  <TableHead className="w-[12%] font-bold text-foreground">ملاحظات</TableHead>
                  <TableHead className="w-[10%] text-center font-bold text-foreground">
                    الإجراءات
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredTransactions.map((tx) => {
                  const isDebt = tx.type === 'debt'

                  return (
                    <TableRow key={tx.id} className="group transition-colors hover:bg-muted/30">
                      {/* 1. التاريخ */}
                      <TableCell className="font-mono text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 opacity-60 text-primary" />
                          <span>{formatDate(tx.date)}</span>
                        </span>
                      </TableCell>

                      {/* 2. نوع الحركة */}
                      <TableCell>
                        {isDebt ? (
                          <Badge
                            variant="destructive"
                            className="py-0.5 px-2 text-[11px] font-semibold bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200 dark:border-rose-900 gap-1"
                          >
                            <ArrowUpRight className="h-3 w-3" />
                            <span>سحب بضاعة</span>
                          </Badge>
                        ) : (
                          <Badge
                            variant="secondary"
                            className="py-0.5 px-2 text-[11px] font-semibold bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900 gap-1"
                          >
                            <ArrowDownLeft className="h-3 w-3" />
                            <span>سداد دفعة</span>
                          </Badge>
                        )}
                      </TableCell>

                      {/* 3. البيان / الصنف */}
                      <TableCell className="text-foreground">
                        <span className="font-bold text-xs">
                          {tx.item_name || (isDebt ? 'سحب بضاعة' : 'سداد نقدي')}
                        </span>
                      </TableCell>

                      {/* 4. المبلغ */}
                      <TableCell
                        className={`font-mono font-black text-sm ${
                          isDebt
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        <span className="ml-1">{isDebt ? '+' : '-'}</span>
                        <span>{formatCurrency(tx.amount)}</span>
                      </TableCell>

                      {/* 5. ملاحظات */}
                      <TableCell className="text-xs text-muted-foreground max-w-xs truncate">
                        {tx.notes ? <span>{tx.notes}</span> : <span className="opacity-40">-</span>}
                      </TableCell>

                      {/* 6. إجراءات (تعديل وحذف المعاملة) */}
                      <TableCell className="text-center">
                        <div className="flex items-center justify-center gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setTxToEdit(tx)}
                            className="h-8 w-8 p-0 text-muted-foreground hover:text-primary hover:bg-primary/10"
                            title="تعديل هذه المعاملة"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            <span className="sr-only">تعديل</span>
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setTxToDelete(tx)}
                            className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                            title="حذف هذه المعاملة"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span className="sr-only">حذف</span>
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}
        </div>
      </section>

      {/* Modal 1: Add Debt Dialog */}
      <AddDebtDialog
        customer={customer}
        isOpen={isAddDebtOpen}
        onOpenChange={setIsAddDebtOpen}
        onSuccess={handleTransactionSuccess}
      />

      {/* Modal 2: Add Payment Dialog */}
      <AddPaymentDialog
        customer={customer}
        currentBalance={liveBalance}
        isOpen={isAddPaymentOpen}
        onOpenChange={setIsAddPaymentOpen}
        onSuccess={handleTransactionSuccess}
      />

      {/* Modal 3: Edit Transaction Dialog */}
      <EditTransactionDialog
        transaction={txToEdit}
        isOpen={!!txToEdit}
        onClose={() => setTxToEdit(null)}
        onSuccess={handleTransactionSuccess}
      />

      {/* Modal 4: Edit Customer Dialog */}
      <EditCustomerDialog
        customer={customer}
        isOpen={isEditCustomerOpen}
        onClose={() => setIsEditCustomerOpen(false)}
        onSuccess={onTransactionChanged}
      />

      {/* Modal 5: Delete Transaction Confirmation Dialog */}
      <DeleteTransactionDialog
        transaction={txToDelete}
        isOpen={!!txToDelete}
        onClose={() => setTxToDelete(null)}
        onConfirmDelete={handleDeleteConfirm}
      />

      {/* Modal 6: WhatsApp Debt Reminder Preview & Customize Dialog */}
      <WhatsAppReminderDialog
        customer={customer}
        currentBalance={liveBalance}
        isOpen={isWhatsAppOpen}
        onClose={() => setIsWhatsAppOpen(false)}
      />
    </div>
  )
}
