import React, { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { UserCheck, Loader2, AlertCircle } from 'lucide-react'
import { toast } from '@/lib/toast'
import type { Customer, CustomerWithBalance } from '../../../preload/index.d'

interface EditCustomerDialogProps {
  customer: CustomerWithBalance | Customer | null
  isOpen: boolean
  onClose: () => void
  onSuccess?: () => void
  onUpdateCustomer?: (
    id: number,
    name: string,
    phone?: string,
    notes?: string
  ) => Promise<{ success: boolean; error?: string }>
}

interface EditCustomerFormProps {
  customer: CustomerWithBalance | Customer
  onClose: () => void
  onSuccess?: () => void
  onUpdateCustomer?: (
    id: number,
    name: string,
    phone?: string,
    notes?: string
  ) => Promise<{ success: boolean; error?: string }>
}

function EditCustomerForm({
  customer,
  onClose,
  onSuccess,
  onUpdateCustomer
}: EditCustomerFormProps): React.JSX.Element {
  const [name, setName] = useState(customer.name || '')
  const [phone, setPhone] = useState(customer.phone || '')
  const [notes, setNotes] = useState(customer.notes || '')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [nameTouched, setNameTouched] = useState(false)

  const isNameInvalid = nameTouched && !name.trim()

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
      if (onUpdateCustomer) {
        const result = await onUpdateCustomer(
          customer.id,
          trimmedName,
          phone.trim() || undefined,
          notes.trim() || undefined
        )
        if (!result.success) {
          throw new Error(result.error || 'فشل في تعديل بيانات العميل.')
        }
      } else {
        if (window.api?.customers?.update) {
          await window.api.customers.update(
            customer.id,
            trimmedName,
            phone.trim() || undefined,
            notes.trim() || undefined
          )
        } else if (window.api?.updateCustomer) {
          await window.api.updateCustomer(
            customer.id,
            trimmedName,
            phone.trim() || undefined,
            notes.trim() || undefined
          )
        } else {
          throw new Error('API لتعديل بيانات العميل غير متوفرة')
        }
      }

      toast.success(`تم تحديث بيانات العميل "${trimmedName}" بنجاح`, 'تم التعديل')
      onClose()
      onSuccess?.()
    } catch (err) {
      console.error('Error updating customer:', err)
      setErrorMessage((err as Error).message || 'حدث خطأ أثناء تعديل بيانات العميل.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <>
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
            className={isNameInvalid ? 'border-destructive focus-visible:ring-destructive/30' : ''}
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
          <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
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
              <span>حفظ التعديلات</span>
            )}
          </Button>
        </div>
      </form>
    </>
  )
}

export function EditCustomerDialog({
  customer,
  isOpen,
  onClose,
  onSuccess,
  onUpdateCustomer
}: EditCustomerDialogProps): React.JSX.Element {
  if (!customer) return <></>

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-primary/10 text-primary">
              <UserCheck className="h-5 w-5 stroke-[2.2]" />
            </div>
            <div>
              <DialogTitle className="text-lg font-bold">تعديل بيانات العميل</DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                تعديل الاسم ورقم الهاتف والملاحظات للعميل: <strong>{customer.name}</strong>
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {isOpen && (
          <EditCustomerForm
            key={customer.id}
            customer={customer}
            onClose={onClose}
            onSuccess={onSuccess}
            onUpdateCustomer={onUpdateCustomer}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}
