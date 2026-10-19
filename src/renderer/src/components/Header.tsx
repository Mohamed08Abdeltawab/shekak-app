import React from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Store, CheckCircle2, AlertCircle, Database, RefreshCw, ShieldCheck, User } from 'lucide-react'
import type { DbStatus } from '../hooks/useCustomers'

interface HeaderProps {
  dbStatus: DbStatus | null
  dbError: string | null
  isLoading: boolean
  onRefresh: () => void
  onOpenSettings?: () => void
  onOpenAbout?: () => void
  isAboutActive?: boolean
  onGoHome?: () => void
}

export function Header({
  dbStatus,
  dbError,
  isLoading,
  onRefresh,
  onOpenSettings,
  onOpenAbout,
  isAboutActive,
  onGoHome
}: HeaderProps): React.JSX.Element {
  return (
    <header className="w-full bg-card border-b border-border shadow-xs sticky top-0 z-20 backdrop-blur-md bg-card/95">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-4">
        {/* App Title & Identity */}
        <div
          className={`flex items-center gap-3.5 ${onGoHome ? 'cursor-pointer select-none group' : ''}`}
          onClick={onGoHome}
          role={onGoHome ? 'button' : undefined}
          title={onGoHome ? 'العودة للرئيسية' : undefined}
        >
          <div className="h-11 w-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center shadow-xs border border-primary/20 transition-transform duration-200 group-hover:scale-105">
            <Store className="h-6 w-6 text-primary stroke-[2.2]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-foreground transition-colors group-hover:text-primary">
                دفتر الشكك
              </h1>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-primary/10 text-primary border border-primary/20">
                حسابات الآجل
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              إدارة ديون ومستحقات العملاء للمحلات والأنشطة التجارية
            </p>
          </div>
        </div>

        {/* Database Status, Settings, About & Refresh */}
        <div className="flex items-center gap-2.5">
          {onOpenAbout && (
            <Button
              variant={isAboutActive ? 'default' : 'outline'}
              size="sm"
              onClick={onOpenAbout}
              className={`h-8 px-2.5 text-xs font-bold gap-1.5 shadow-2xs transition-all ${
                isAboutActive
                  ? 'bg-primary text-primary-foreground'
                  : 'border-primary/30 text-primary hover:bg-primary/10 hover:border-primary/50'
              }`}
              title="عن البرنامج والمطوّر"
            >
              <User className="h-3.5 w-3.5" />
              <span>عن البرنامج والمطوّر</span>
            </Button>
          )}

          {onOpenSettings && (
            <Button
              variant="outline"
              size="sm"
              onClick={onOpenSettings}
              className="h-8 px-2.5 text-xs font-bold gap-1.5 border-border shadow-2xs hover:bg-accent"
              title="الإعدادات والنسخ الاحتياطي"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-primary" />
              <span>الإعدادات والنسخ الاحتياطي</span>
            </Button>
          )}

          <Button
            variant="ghost"
            size="sm"
            onClick={onRefresh}
            disabled={isLoading}
            className="h-8 px-2.5 text-xs text-muted-foreground hover:text-foreground"
            title="تحديث البيانات"
          >
            <RefreshCw className={`h-3.5 w-3.5 ml-1.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>تحديث</span>
          </Button>

          {dbStatus ? (
            <Badge
              variant="secondary"
              className="flex items-center gap-1.5 py-1 px-3 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800"
            >
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              <span className="text-xs font-medium">قاعدة البيانات متصلة (WAL)</span>
            </Badge>
          ) : dbError ? (
            <Badge variant="destructive" className="flex items-center gap-1.5 py-1 px-3">
              <AlertCircle className="h-3.5 w-3.5" />
              <span className="text-xs">خطأ: {dbError}</span>
            </Badge>
          ) : (
            <Badge variant="outline" className="flex items-center gap-1.5 py-1 px-3 animate-pulse">
              <Database className="h-3.5 w-3.5 ml-1" />
              <span className="text-xs">جاري الاتصال...</span>
            </Badge>
          )}
        </div>
      </div>
    </header>
  )
}
