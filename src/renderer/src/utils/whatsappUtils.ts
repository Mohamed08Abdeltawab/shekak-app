import { formatDate } from '../lib/utils'

/**
 * Normalizes an Arabic or international phone number:
 * - Converts Arabic-Indic numerals (٠-٩) to ASCII (0-9)
 * - Strips all non-numeric characters (spaces, dashes, parentheses, +, etc.)
 * - Handles Egyptian numbers: converts 01xxxxxxxxx to 201xxxxxxxxx
 * - Handles 0020... and +20... prefix normalization
 * - Preserves other valid international formats without leading zeros or '+'
 */
export function normalizePhoneNumber(phone: string | null | undefined): string {
  if (!phone || typeof phone !== 'string') return ''

  // 1. Convert Arabic-Indic numerals to ASCII digits (٠-٩ -> 0-9)
  const arabicDigits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩']
  let sanitized = phone.replace(/[٠-٩]/g, (d) => String(arabicDigits.indexOf(d)))

  // 2. Remove all non-digit characters except an initial plus
  sanitized = sanitized.replace(/[^\d+]/g, '')

  // 3. Remove leading '+' or '00'
  if (sanitized.startsWith('+')) {
    sanitized = sanitized.slice(1)
  } else if (sanitized.startsWith('00')) {
    sanitized = sanitized.slice(2)
  }

  // 4. Handle Egyptian local mobile formats:
  // Egyptian mobile numbers have prefixes: 010, 011, 012, 015 followed by 8 digits (11 digits total)
  if (/^01[0125]\d{8}$/.test(sanitized)) {
    // 01xxxxxxxxx -> strip leading 0, prepend 20 -> 201xxxxxxxxx
    sanitized = '20' + sanitized.slice(1)
  } else if (/^1[0125]\d{8}$/.test(sanitized)) {
    // 10 digits without leading 0: 10..., 11..., 12..., 15... -> prepend 20
    sanitized = '20' + sanitized
  } else if (/^201[0125]\d{8}$/.test(sanitized)) {
    // Already normalized Egyptian international format
  } else if (sanitized.startsWith('0') && sanitized.length === 11) {
    // General Egyptian local number starting with 0
    sanitized = '20' + sanitized.slice(1)
  }

  return sanitized
}

/**
 * Checks whether a phone number is valid for WhatsApp messaging
 */
export function isValidPhoneNumber(phone: string | null | undefined): boolean {
  const normalized = normalizePhoneNumber(phone)
  // International E.164 phone numbers typically consist of 8 to 15 digits
  return /^\d{8,15}$/.test(normalized)
}

/**
 * Interface for generating WhatsApp debt reminder messages
 */
export interface WhatsAppMessageParams {
  customerName: string
  totalBalance: number
  storeName?: string
  date?: string
}

/**
 * Generates a polite, professional Arabic WhatsApp reminder message template
 */
export function generateWhatsAppDebtMessage({
  customerName,
  totalBalance,
  storeName,
  date
}: WhatsAppMessageParams): string {
  const formattedBalance = Math.abs(totalBalance).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })

  const effectiveDate = date || formatDate(new Date().toISOString().split('T')[0])
  const trimmedStore = storeName?.trim()

  const storeClause = trimmedStore ? ` طرف (${trimmedStore})` : ''

  return [
    `السلام عليكم أستاذ/ة ${customerName.trim()}،`,
    `نود تذكيركم بأن إجمالي الرصيد المستحق في دفتر الحسابات${storeClause} حتى تاريخ ${effectiveDate} هو: ${formattedBalance} جنيه.`,
    '',
    `شكراً لتعاملكم معنا.`
  ].join('\n')
}

/**
 * Constructs a secure WhatsApp Click-to-Chat URL
 * Format: https://wa.me/{sanitizedPhoneNumber}?text={encodeURIComponent(message)}
 */
export function buildWhatsAppUrl(phoneNumber: string, message: string): string {
  const normalized = normalizePhoneNumber(phoneNumber)
  if (!normalized) {
    throw new Error('يرجى التأكد من صحة رقم الهاتف المسجل للعميل')
  }

  const encodedText = encodeURIComponent(message)
  return `https://wa.me/${normalized}?text=${encodedText}`
}

const STORE_NAME_STORAGE_KEY = 'shekak_store_name'

/**
 * Retrieve configured store name from localStorage
 */
export function getStoreName(): string {
  try {
    return localStorage.getItem(STORE_NAME_STORAGE_KEY) || ''
  } catch {
    return ''
  }
}

/**
 * Persist configured store name to localStorage
 */
export function setStoreName(name: string): void {
  try {
    const trimmed = name.trim()
    if (trimmed) {
      localStorage.setItem(STORE_NAME_STORAGE_KEY, trimmed)
    } else {
      localStorage.removeItem(STORE_NAME_STORAGE_KEY)
    }
  } catch (e) {
    console.error('Failed to save store name to localStorage:', e)
  }
}
