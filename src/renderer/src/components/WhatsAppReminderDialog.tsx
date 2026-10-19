import React, { useState, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Phone,
  RotateCcw,
  Copy,
  Check,
  Send,
  Loader2,
  AlertTriangle,
  Info
} from 'lucide-react'
import { WhatsAppIcon } from './icons/WhatsAppIcon'
import type { CustomerWithBalance } from '../../../preload/index.d'
import { formatCurrency, formatPhone } from '../lib/utils'
import {
  generateWhatsAppDebtMessage,
  normalizePhoneNumber,
  buildWhatsAppUrl,
  getStoreName
} from '../utils/whatsappUtils'
import { toast } from '@/lib/toast'

interface WhatsAppReminderDialogProps {
  isOpen: boolean
  onClose: () => void
  customer: CustomerWithBalance | null
  currentBalance: number
}

export function WhatsAppReminderDialog({
  isOpen,
  onClose,
  customer,
  currentBalance
}: WhatsAppReminderDialogProps): React.JSX.Element {
  const [message, setMessage] = useState<string>('')
  const [isSending, setIsSending] = useState<boolean>(false)
  const [copied, setCopied] = useState<boolean>(false)

  // Initialize or reset message when modal opens or customer changes
  useEffect(() => {
    if (isOpen && customer) {
      const storeName = getStoreName()
      const initialMessage = generateWhatsAppDebtMessage({
        customerName: customer.name,
        totalBalance: currentBalance,
        storeName
      })
      setMessage(initialMessage)
      setCopied(false)
    }
  }, [isOpen, customer, currentBalance])

  if (!customer) return <></>

  const rawPhone = customer.phone || ''
  const normalizedPhone = normalizePhoneNumber(rawPhone)
  const isPhoneMissing = !rawPhone.trim()
  const hasNoDebt = currentBalance <= 0

  // Handle resetting message text to original generated template
  const handleResetMessage = (): void => {
    const storeName = getStoreName()
    const defaultTemplate = generateWhatsAppDebtMessage({
      customerName: customer.name,
      totalBalance: currentBalance,
      storeName
    })
    setMessage(defaultTemplate)
    toast.info('تم استعادة قالب الرسالة الافتراضي')
  }

  // Handle copying message text to clipboard
  const handleCopyText = (): void => {
    if (!message) return
    navigator.clipboard.writeText(message)
    setCopied(true)
    toast.success('تم نسخ نص الرسالة إلى الحافظة')
    setTimeout(() => setCopied(false), 2000)
  }

  // Handle sending via WhatsApp
  const handleSendWhatsApp = async (): Promise<void> => {
    if (isPhoneMissing) {
      toast.error('يرجى إضافة رقم هاتف للعميل أولاً قبل الإرسال')
      return
    }

    if (!message.trim()) {
      toast.error('لا يمكن إرسال رسالة فارغة')
      return
    }

    setIsSending(true)
    try {
      const url = buildWhatsAppUrl(rawPhone, message.trim())

      if (window.api?.openExternal) {
        const res = await window.api.openExternal(url)
        if (res && res.success === false && res.error) {
          throw new Error(res.error)
        }
      } else {
        window.open(url, '_blank')
      }

      toast.success(
        `تم فتح تطبيق واتساب لرقم (${normalizedPhone}) بنجاح`,
        'إرسال تذكير بالدين'
      )
      onClose()
    } catch (err) {
      console.error('Error opening WhatsApp:', err)
      toast.error((err as Error).message || 'تعذر فتح تطبيق واتساب', 'خطأ')
    } finally {
      setIsSending(false)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !isSending && !open && onClose()}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] flex flex-col p-6 overflow-y-auto">
        {/* Header */}
        <DialogHeader className="border-b pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 shrink-0">
              <WhatsAppIcon className="h-6 w-6 fill-current" />
            </div>
            <div>
              <DialogTitle className="text-lg font-bold text-foreground">
                إرسال تنبيه بالدين عبر واتساب
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                معاينة وتخصيص نص رسالة المطالبة بالرصيد المستحق قبل إرسالها للعميل
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-4 py-2 text-foreground">
          {/* Recipient Customer Details Card */}
          <div className="p-3.5 bg-muted/40 rounded-xl border border-border space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-foreground">بيانات العميل المستلم:</span>
              <Badge
                variant="destructive"
                className="py-0.5 px-2.5 font-mono font-bold text-xs bg-rose-600 hover:bg-rose-700 text-white"
              >
                <span>المبلغ المستحق: </span>
                <span className="ml-1">{formatCurrency(currentBalance)}</span>
              </Badge>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pt-1">
              <div>
                <span className="text-muted-foreground block text-[11px]">اسم العميل:</span>
                <strong className="text-foreground font-bold">{customer.name}</strong>
              </div>

              <div>
                <span className="text-muted-foreground block text-[11px]">رقم الهاتف للواتساب:</span>
                {rawPhone ? (
                  <div className="flex items-center gap-1.5 font-mono font-semibold" dir="ltr">
                    <Phone className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>{formatPhone(rawPhone)}</span>
                    <span className="text-[10px] text-muted-foreground font-normal">
                      ({normalizedPhone})
                    </span>
                  </div>
                ) : (
                  <span className="text-rose-600 dark:text-rose-400 font-semibold text-xs">
                    غير مسجل
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Validation Warnings if phone is missing or debt is 0 */}
          {isPhoneMissing && (
            <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 text-xs flex items-start gap-2 text-amber-800 dark:text-amber-300">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
              <div>
                <span className="font-bold block">رقم الهاتف غير متوفر:</span>
                <p className="text-[11px] mt-0.5">
                  يرجى تعديل بيانات العميل وإضافة رقم هاتف محمول صالح لتتمكن من إرسال رسائل الواتساب.
                </p>
              </div>
            </div>
          )}

          {hasNoDebt && (
            <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 text-xs flex items-start gap-2 text-blue-800 dark:text-blue-300">
              <Info className="h-4 w-4 shrink-0 mt-0.5 text-blue-600 dark:text-blue-400" />
              <div>
                <span className="font-bold block">لا توجد ديون مستحقة:</span>
                <p className="text-[11px] mt-0.5">
                  رصيد هذا العميل مسدد بالكامل أو له رصيد دائن.
                </p>
              </div>
            </div>
          )}

          {/* Message Preview and Editable Textarea */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="whatsapp-message-text" className="text-xs font-bold text-foreground">
                نص الرسالة (يمكنك التعديل اليدوي قبل الإرسال):
              </label>
              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleResetMessage}
                  className="h-6 px-1.5 text-[11px] text-muted-foreground hover:text-foreground gap-1"
                  title="استعادة نص القالب الافتراضي"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>إعادة ضبط</span>
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleCopyText}
                  className="h-6 px-1.5 text-[11px] text-muted-foreground hover:text-foreground gap-1"
                  title="نسخ نص الرسالة"
                >
                  {copied ? (
                    <Check className="h-3 w-3 text-emerald-600" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                  <span>{copied ? 'تم النسخ' : 'نسخ'}</span>
                </Button>
              </div>
            </div>

            <textarea
              id="whatsapp-message-text"
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="اكتب نص رسالة التذكير هنا..."
              className="w-full text-xs sm:text-sm p-3 rounded-lg border border-border bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 leading-relaxed resize-y font-sans text-foreground"
              dir="rtl"
            />

            <div className="flex items-center justify-between text-[11px] text-muted-foreground px-1">
              <span>{message.length} حرف</span>
              <span>سيتم فتح المحادثة مباشرة مع العميل</span>
            </div>
          </div>

          {/* Quick Notice */}
          <div className="p-2.5 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-900/60 text-[11px] text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
            <WhatsAppIcon className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400 fill-current" />
            <span>
              عند الضغط على &quot;إرسال عبر واتساب&quot;، سيتم فتح تطبيق واتساب على جهازك أو المتصفح مع تجهيز نص الرسالة مباشرة للمطالبة بالدين.
            </span>
          </div>
        </div>

        {/* Footer Actions */}
        <DialogFooter className="border-t pt-4 flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isSending}
            className="text-xs h-9 font-medium"
          >
            إلغاء
          </Button>

          <Button
            type="button"
            onClick={handleSendWhatsApp}
            disabled={isSending || isPhoneMissing || !message.trim()}
            className="text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white gap-2 shadow-xs h-9 px-4"
          >
            {isSending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>جاري الفتح...</span>
              </>
            ) : (
              <>
                <WhatsAppIcon className="h-4 w-4 fill-current" />
                <span>إرسال عبر واتساب</span>
                <Send className="h-3 w-3 ml-0.5 opacity-80" />
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
