import React from 'react'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  ReceiptText,
  Trash2,
  Pencil,
  Phone,
  Calendar,
  User,
  SearchX,
  UsersRound,
  Loader2
} from 'lucide-react'
import { WhatsAppIcon } from './icons/WhatsAppIcon'
import type { CustomerWithBalance } from '../../../preload/index.d'
import { formatCurrency, formatDate, formatPhone } from '../lib/utils'

interface CustomerTableProps {
  customers: CustomerWithBalance[]
  isLoading: boolean
  searchQuery: string
  onOpenStatement: (customer: CustomerWithBalance) => void
  onOpenWhatsAppReminder?: (customer: CustomerWithBalance) => void
  onRequestEdit?: (customer: CustomerWithBalance) => void
  onRequestDelete: (customer: CustomerWithBalance) => void
  onClearSearch: () => void
  onOpenAddCustomer?: () => void
}

export function CustomerTable({
  customers,
  isLoading,
  searchQuery,
  onOpenStatement,
  onOpenWhatsAppReminder,
  onRequestEdit,
  onRequestDelete,
  onClearSearch,
  onOpenAddCustomer
}: CustomerTableProps): React.JSX.Element {
  // Loading state
  if (isLoading) {
    return (
      <div className="py-20 flex flex-col items-center justify-center text-muted-foreground gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="text-sm font-medium">جاري تحميل بيانات دفتر العملاء...</p>
      </div>
    )
  }

  // Empty state: Search query returned no results
  if (customers.length === 0 && searchQuery) {
    return (
      <div className="py-16 px-4 text-center flex flex-col items-center justify-center">
        <div className="h-14 w-14 rounded-2xl bg-muted/60 text-muted-foreground flex items-center justify-center mb-3">
          <SearchX className="h-7 w-7 stroke-[1.8]" />
        </div>
        <h3 className="text-base font-bold text-foreground">لا يوجد عملاء مطابقين للبحث</h3>
        <p className="text-xs text-muted-foreground max-w-sm mt-1">
          لم يتم العثور على أي نتائج مطابقة لـ:{' '}
          <span className="font-semibold text-foreground">&quot;{searchQuery}&quot;</span>
        </p>
        <Button
          variant="outline"
          size="sm"
          onClick={onClearSearch}
          className="mt-4 text-xs font-medium"
        >
          مسح البحث وعرض كل العملاء
        </Button>
      </div>
    )
  }

  // Empty state: No registered customers at all
  if (customers.length === 0) {
    return (
      <div className="py-16 px-4 text-center flex flex-col items-center justify-center">
        <div className="h-16 w-16 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mb-4">
          <UsersRound className="h-8 w-8 stroke-[1.8]" />
        </div>
        <h3 className="text-lg font-bold text-foreground">لا يوجد عملاء مسجلين بعد</h3>
        <p className="text-xs text-muted-foreground max-w-sm mt-1">
          ابدأ بإضافة أول عميل إلى دفتر الشكك لتسجيل المعاملات وحسابات الآجل بسهولة.
        </p>
        {onOpenAddCustomer && (
          <Button onClick={onOpenAddCustomer} className="mt-5 text-xs font-semibold gap-1.5">
            إضافة أول عميل الآن
          </Button>
        )}
      </div>
    )
  }

  return (
    <div className="w-full overflow-hidden rounded-xl border border-border bg-card shadow-2xs">
      <Table>
        <TableHeader className="bg-muted/40">
          <TableRow className="hover:bg-transparent">
            <TableHead className="w-[30%] font-bold text-foreground">اسم العميل</TableHead>
            <TableHead className="w-[20%] font-bold text-foreground">رقم الهاتف</TableHead>
            <TableHead className="w-[22%] font-bold text-foreground">الرصيد المتبقي</TableHead>
            <TableHead className="w-[15%] font-bold text-foreground">تاريخ التسجيل</TableHead>
            <TableHead className="w-[13%] text-start font-bold text-foreground">
              الإجراءات
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {customers.map((customer) => {
            const hasDebt = customer.total_debt > 0
            const isSettled = customer.total_debt === 0

            return (
              <TableRow key={customer.id} className="group transition-colors hover:bg-muted/30">
                {/* 1. اسم العميل */}
                <TableCell className="font-medium">
                  <div className="flex items-center gap-3">
                    <div
                      className={`h-9 w-9 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                        hasDebt
                          ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                          : 'bg-primary/10 text-primary'
                      }`}
                    >
                      {customer.name.trim().charAt(0) || <User className="h-4 w-4" />}
                    </div>
                    <div className="flex flex-col min-w-0">
                      <button
                        type="button"
                        onClick={() => onOpenStatement(customer)}
                        className="text-start font-bold text-sm text-foreground hover:text-primary transition-colors truncate hover:underline"
                        title="عرض كشف الحساب"
                      >
                        {customer.name}
                      </button>
                      {customer.notes && (
                        <span className="text-[11px] text-muted-foreground truncate max-w-xs mt-0.5">
                          {customer.notes}
                        </span>
                      )}
                    </div>
                  </div>
                </TableCell>

                {/* 2. رقم الهاتف */}
                <TableCell className="text-muted-foreground">
                  {customer.phone ? (
                    <span
                      dir="ltr"
                      className="inline-flex items-center gap-1.5 font-mono text-xs text-foreground bg-muted/50 px-2 py-0.5 rounded-md"
                    >
                      <Phone className="h-3 w-3 text-muted-foreground" />
                      <span>{formatPhone(customer.phone)}</span>
                    </span>
                  ) : (
                    <span className="text-muted-foreground/60 text-xs">-</span>
                  )}
                </TableCell>

                {/* 3. الرصيد المتبقي (Badge) */}
                <TableCell>
                  {hasDebt ? (
                    <Badge
                      variant="destructive"
                      className="py-1 px-2.5 font-mono font-bold text-xs bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-800"
                    >
                      <span className="text-[11px] font-sans font-normal ml-1">مطلوب:</span>
                      {formatCurrency(customer.total_debt)}
                    </Badge>
                  ) : isSettled ? (
                    <Badge
                      variant="secondary"
                      className="py-1 px-2.5 font-mono font-medium text-xs bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                    >
                      <span className="text-[11px] font-sans font-normal ml-1">خالص:</span>
                      0.00 ج.م
                    </Badge>
                  ) : (
                    /* Customer has credit / overpaid */
                    <Badge
                      variant="secondary"
                      className="py-1 px-2.5 font-mono font-medium text-xs bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-200 dark:border-blue-800"
                    >
                      <span className="text-[11px] font-sans font-normal ml-1">له رصيد:</span>
                      {formatCurrency(Math.abs(customer.total_debt))}
                    </Badge>
                  )}
                </TableCell>

                {/* 4. تاريخ التسجيل */}
                <TableCell className="text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-3 w-3 text-muted-foreground/70" />
                    <span>{formatDate(customer.created_at)}</span>
                  </span>
                </TableCell>

                {/* 5. الإجراءات */}
                <TableCell className="text-start">
                  <div className="flex items-center gap-1.5">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onOpenStatement(customer)}
                      className="h-8 px-2.5 text-xs font-semibold text-primary hover:text-primary hover:bg-primary/10 border-primary/20"
                      title="فتح كشف الحساب"
                    >
                      <ReceiptText className="h-3.5 w-3.5 ml-1" />
                      <span>كشف الحساب</span>
                    </Button>

                    {onOpenWhatsAppReminder && (
                      <span
                        title={
                          !customer.phone
                            ? 'يرجى إضافة رقم هاتف للعميل أولاً'
                            : !hasDebt
                              ? 'لا توجد ديون مستحقة'
                              : 'إرسال تذكير بالدين عبر واتساب'
                        }
                      >
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => onOpenWhatsAppReminder(customer)}
                          disabled={!customer.phone || !hasDebt}
                          className="h-8 w-8 p-0 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
                          title="إرسال تذكير بالدين عبر واتساب"
                        >
                          <WhatsAppIcon className="h-4 w-4 fill-current" />
                          <span className="sr-only">تذكير واتساب</span>
                        </Button>
                      </span>
                    )}

                    {onRequestEdit && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onRequestEdit(customer)}
                        className="h-8 w-8 p-0 text-muted-foreground hover:text-primary hover:bg-primary/10"
                        title="تعديل بيانات العميل"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        <span className="sr-only">تعديل</span>
                      </Button>
                    )}

                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onRequestDelete(customer)}
                      className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                      title="حذف العميل"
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
    </div>
  )
}
