import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs))
}

/**
 * Format monetary amount with Egyptian Pound symbol (ج.م)
 */
export function formatCurrency(amount: number): string {
  const formatted = Math.abs(amount).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })
  return `${amount < 0 ? '-' : ''}${formatted} ج.م`
}

/**
 * Format ISO or SQL date string into a friendly Arabic date
 */
export function formatDate(dateString: string): string {
  if (!dateString) return '-'
  try {
    const date = new Date(dateString)
    if (isNaN(date.getTime())) return dateString
    return new Intl.DateTimeFormat('ar-EG', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    }).format(date)
  } catch {
    return dateString
  }
}

/**
 * Format phone display or return fallback
 */
export function formatPhone(phone: string | null | undefined): string {
  if (!phone || !phone.trim()) return '-'
  return phone.trim()
}
