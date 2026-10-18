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
import { UserPlus, Loader2, AlertCircle } from 'lucide-react'
import { toast } from '@/lib/toast'

interface AddCustomerDialogProps {
  onAddCustomer: (
    name: string,
    phone?: string,
    notes?: string
  ) => Promise<{ success: boolean; error?: string }>
}

export function AddCustomerDialog({ onAddCustomer }: AddCustomerDialogProps): React.JSX.Element {
  const [isOpen, setIsOpen] = useState(false)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [notes, setNotes] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [nameTouched, setNameTouched] = useState(false)

  const isNameInvalid = nameTouched && !name.trim()

  const handleOpenChange = (open: boolean): void => {
    setIsOpen(open)
    if (!open) {
      // Reset form state on close
      setName('')
      setPhone('')
      setNotes('')
      setErrorMessage(null)
      setNameTouched(false)
      setIsSubmitting(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    setNameTouched(true)

    const trimmedName = name.trim()
    if (!trimmedName) {
      setErrorMessage('يرجى كتابة اسم العميل، هذا الحقل مطلوب.')
      return
    }

    setIsSubmitting(true)
    setErrorMessage(null)

    try {
      const result = await onAddCustomer(
        trimmedName,
        phone.trim() || undefined,
        notes.trim() || undefined
      )

      if (result.success) {
        toast.success(`تمت إضافة العميل "${trimmedName}" بنجاح`, 'تمت الإضافة')
        handleOpenChange(false)
      } else {
        toast.error(result.error || 'حدث خطأ أثناء إضافة العميل.')
        setErrorMessage(result.error || 'حدث خطأ أثناء إضافة العميل.')
      }
    } catch (err) {
      const msg = (err as Error).message || 'حدث خطأ غير متوقع.'
      toast.error(msg)
      setErrorMessage(msg)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button className="flex items-center gap-2 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold px-4 py-2 shadow-sm">
          <UserPlus className="h-4 w-4 stroke-[2.2]" />
          <span>إضافة عميل جديد</span>
        </Button>
      </DialogTrigger>

      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-primary/10 text-primary">
              <UserPlus className="h-5 w-5 stroke-[2.2]" />
            </div>
            <div>
              <DialogTitle className="text-lg font-bold">تسجيل عميل جديد</DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                أدخل بيانات العميل للبدء في تدوين حساباته وديونه بالدفتر.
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
          {/* اسم العميل */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground flex items-center justify-between">
              <span>
                اسم العميل <span className="text-destructive">*</span>
              </span>
              <span className="text-[11px] text-muted-foreground font-normal">مطلوب</span>
            </label>
            <Input
              type="text"
              placeholder="مثال: محمد أحمد علي"
              value={name}
              onChange={(e) => {
                setName(e.target.value)
                if (errorMessage) setErrorMessage(null)
              }}
              onBlur={() => setNameTouched(true)}
              className={
                isNameInvalid ? 'border-destructive focus-visible:ring-destructive/30' : ''
              }
              autoFocus
              required
            />
            {isNameInvalid && (
              <p className="text-[11px] text-destructive mt-1">
                اسم العميل مطلوب ولا يمكن تركه فارغاً.
              </p>
            )}
          </div>

          {/* رقم الهاتف */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground flex items-center justify-between">
              <span>رقم الهاتف</span>
              <span className="text-[11px] text-muted-foreground font-normal">اختياري</span>
            </label>
            <Input
              type="tel"
              dir="ltr"
              placeholder="01012345678"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="text-start font-mono text-sm"
            />
          </div>

          {/* ملاحظات إضافية */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground flex items-center justify-between">
              <span>ملاحظات أو العنوان</span>
              <span className="text-[11px] text-muted-foreground font-normal">اختياري</span>
            </label>
            <Input
              type="text"
              placeholder="مثال: جار المحل، عمارة 5"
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
              disabled={isSubmitting || !name.trim()}
              className="font-semibold min-w-28"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 ml-1.5 animate-spin" />
                  <span>جاري الحفظ...</span>
                </>
              ) : (
                <span>حفظ العميل</span>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
