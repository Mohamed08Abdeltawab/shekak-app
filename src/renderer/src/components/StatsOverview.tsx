import React from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Coins, Users, CalendarClock, ArrowUpRight, ArrowDownLeft } from 'lucide-react'
import { formatCurrency } from '../lib/utils'

interface StatsOverviewProps {
  stats: {
    totalMarketDebt: number
    totalCustomersCount: number
    indebtedCustomersCount: number
    todayOperationsCount: number
    todayNetFlow: number
    todayDebt: number
    todayPayment: number
  }
}

export function StatsOverview({ stats }: StatsOverviewProps): React.JSX.Element {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 lg:gap-6">
      {/* 1. إجمالي الديون في السوق (Total Market Debt) - Prominently Highlighted */}
      <Card className="relative overflow-hidden border-rose-200/80 dark:border-rose-900/60 bg-linear-to-br from-rose-50/70 via-card to-card dark:from-rose-950/25 dark:via-card dark:to-card shadow-sm hover:shadow-md transition-shadow">
        <div className="absolute top-0 right-0 w-1.5 h-full bg-rose-500" />
        <CardContent className="p-5 sm:p-6">
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <span className="text-xs font-semibold text-rose-600 dark:text-rose-400 tracking-wide uppercase">
                إجمالي الديون في السوق
              </span>
              <div className="text-2xl sm:text-3xl font-extrabold text-rose-700 dark:text-rose-300 font-mono tracking-tight pt-0.5">
                {formatCurrency(stats.totalMarketDebt)}
              </div>
            </div>
            <div className="p-3 bg-rose-100 dark:bg-rose-900/50 text-rose-600 dark:text-rose-300 rounded-xl">
              <Coins className="h-6 w-6 stroke-[2.2]" />
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-rose-100 dark:border-rose-900/40 flex items-center justify-between text-xs text-muted-foreground">
            <span>العملاء المدينون:</span>
            <span className="font-semibold text-foreground">
              {stats.indebtedCustomersCount} من إجمالي {stats.totalCustomersCount} عميل
            </span>
          </div>
        </CardContent>
      </Card>

      {/* 2. إجمالي عدد العملاء (Total Customers Count) */}
      <Card className="relative overflow-hidden border-border bg-card shadow-sm hover:shadow-md transition-shadow">
        <div className="absolute top-0 right-0 w-1.5 h-full bg-primary" />
        <CardContent className="p-5 sm:p-6">
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <span className="text-xs font-semibold text-muted-foreground tracking-wide uppercase">
                إجمالي عدد العملاء
              </span>
              <div className="text-2xl sm:text-3xl font-extrabold text-foreground font-mono tracking-tight pt-0.5">
                {stats.totalCustomersCount}{' '}
                <span className="text-base font-normal text-muted-foreground">عميل</span>
              </div>
            </div>
            <div className="p-3 bg-primary/10 text-primary rounded-xl">
              <Users className="h-6 w-6 stroke-[2.2]" />
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-border flex items-center justify-between text-xs text-muted-foreground">
            <span>الحالة:</span>
            <span className="font-semibold text-foreground">
              {stats.totalCustomersCount - stats.indebtedCustomersCount} عملاء حسابهم خالص
            </span>
          </div>
        </CardContent>
      </Card>

      {/* 3. حركة اليوم (Today's Transactions Summary) */}
      <Card className="relative overflow-hidden border-border bg-card shadow-sm hover:shadow-md transition-shadow">
        <div className="absolute top-0 right-0 w-1.5 h-full bg-amber-500" />
        <CardContent className="p-5 sm:p-6">
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <span className="text-xs font-semibold text-muted-foreground tracking-wide uppercase">
                حركة اليوم
              </span>
              <div className="text-2xl sm:text-3xl font-extrabold text-foreground font-mono tracking-tight pt-0.5">
                {stats.todayOperationsCount}{' '}
                <span className="text-base font-normal text-muted-foreground">عملية مسجلة</span>
              </div>
            </div>
            <div className="p-3 bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 rounded-xl">
              <CalendarClock className="h-6 w-6 stroke-[2.2]" />
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-border flex items-center justify-between text-xs text-muted-foreground">
            <div
              className="flex items-center gap-1 text-rose-600 dark:text-rose-400"
              title="إجمالي مديونيات اليوم"
            >
              <ArrowUpRight className="h-3.5 w-3.5" />
              <span>+{formatCurrency(stats.todayDebt)}</span>
            </div>
            <div
              className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400"
              title="إجمالي تحصيلات اليوم"
            >
              <ArrowDownLeft className="h-3.5 w-3.5" />
              <span>-{formatCurrency(stats.todayPayment)}</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
