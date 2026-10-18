import React, { useState, useEffect } from 'react'
import { toast, ToastItem } from '@/lib/toast'
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from 'lucide-react'

export function Toaster(): React.JSX.Element {
  const [toasts, setToasts] = useState<ToastItem[]>([])

  useEffect(() => {
    const unsubscribe = toast.subscribe((updated) => {
      setToasts(updated)
    })
    return () => {
      unsubscribe()
    }
  }, [])

  if (toasts.length === 0) return <></>

  return (
    <div
      dir="rtl"
      aria-live="polite"
      className="fixed bottom-5 start-5 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none"
    >
      {toasts.map((item) => {
        const isSuccess = item.type === 'success'
        const isError = item.type === 'error'
        const isWarning = item.type === 'warning'
        const isInfo = item.type === 'info'

        return (
          <div
            key={item.id}
            role="status"
            className={`pointer-events-auto flex items-start gap-3 p-3.5 rounded-xl border shadow-lg backdrop-blur-md transition-all duration-200 animate-in fade-in slide-in-from-bottom-3 ${
              isSuccess
                ? 'bg-emerald-50/95 dark:bg-emerald-950/90 border-emerald-300 dark:border-emerald-800 text-emerald-950 dark:text-emerald-100'
                : isError
                  ? 'bg-rose-50/95 dark:bg-rose-950/90 border-rose-300 dark:border-rose-800 text-rose-950 dark:text-rose-100'
                  : isWarning
                    ? 'bg-amber-50/95 dark:bg-amber-950/90 border-amber-300 dark:border-amber-800 text-amber-950 dark:text-amber-100'
                    : 'bg-card/95 border-border text-card-foreground'
            }`}
          >
            {/* Icon */}
            <div className="shrink-0 mt-0.5">
              {isSuccess && (
                <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400 stroke-[2.2]" />
              )}
              {isError && (
                <AlertCircle className="h-5 w-5 text-rose-600 dark:text-rose-400 stroke-[2.2]" />
              )}
              {isWarning && (
                <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400 stroke-[2.2]" />
              )}
              {isInfo && (
                <Info className="h-5 w-5 text-sky-600 dark:text-sky-400 stroke-[2.2]" />
              )}
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0">
              {item.title && (
                <h4 className="text-xs font-bold leading-tight mb-0.5">{item.title}</h4>
              )}
              <p className="text-xs font-medium leading-relaxed">{item.message}</p>
            </div>

            {/* Dismiss Button */}
            <button
              type="button"
              onClick={() => toast.dismiss(item.id)}
              className="shrink-0 -me-1 -mt-1 p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
              title="إغلاق الإشعار"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )
      })}
    </div>
  )
}
