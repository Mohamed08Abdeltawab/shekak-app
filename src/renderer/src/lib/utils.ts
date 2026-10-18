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

export function getTodayDateString(): string {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/**
 * Format ISO or SQL date string into a friendly Arabic date
 */
export function formatDate(dateString: string): string {
  if (!dateString) return '-'
  try {
    // If string is YYYY-MM-DD, append T00:00:00 to avoid UTC midnight timezone rollback
    const normalized = /^\d{4}-\d{2}-\d{2}$/.test(dateString)
      ? `${dateString}T00:00:00`
      : dateString
    const date = new Date(normalized)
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

/**
 * Format ISO or SQL date string into a friendly Arabic date and time
 */
export function formatDateTime(dateString: string | null | undefined): string {
  if (!dateString) return '-'
  try {
    const date = new Date(dateString)
    if (isNaN(date.getTime())) return dateString
    return new Intl.DateTimeFormat('ar-EG', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date)
  } catch {
    return dateString
  }
}

/**
 * Format file size in bytes to a friendly Arabic string (بايت، كيلوبايت، ميجابايت)
 */
export function formatBytes(bytes: number | null | undefined): string {
  if (bytes === null || bytes === undefined || isNaN(bytes) || bytes <= 0) return '0 بايت'
  const k = 1024
  const sizes = ['بايت', 'كيلوبايت', 'ميجابايت', 'جيجابايت']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  const formatted = (bytes / Math.pow(k, i)).toFixed(1)
  return `${formatted} ${sizes[i] || 'بايت'}`
}


