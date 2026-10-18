export type ToastType = 'success' | 'error' | 'info' | 'warning'

export interface ToastItem {
  id: string
  type: ToastType
  title?: string
  message: string
  duration?: number
}

type ToastListener = (toasts: ToastItem[]) => void

class ToastManager {
  private toasts: ToastItem[] = []
  private listeners: ToastListener[] = []

  subscribe(listener: ToastListener): () => void {
    this.listeners.push(listener)
    listener(this.toasts)
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener)
    }
  }

  private notify(): void {
    for (const listener of this.listeners) {
      listener([...this.toasts])
    }
  }

  show(type: ToastType, message: string, title?: string, duration = 4000): string {
    const id = Math.random().toString(36).slice(2, 9)
    const item: ToastItem = { id, type, title, message, duration }
    this.toasts = [...this.toasts, item]
    this.notify()

    if (duration > 0) {
      setTimeout(() => {
        this.dismiss(id)
      }, duration)
    }

    return id
  }

  success(message: string, title?: string, duration = 4000): string {
    return this.show('success', message, title, duration)
  }

  error(message: string, title?: string, duration = 5000): string {
    return this.show('error', message, title, duration)
  }

  info(message: string, title?: string, duration = 4000): string {
    return this.show('info', message, title, duration)
  }

  warning(message: string, title?: string, duration = 4500): string {
    return this.show('warning', message, title, duration)
  }

  dismiss(id: string): void {
    this.toasts = this.toasts.filter((t) => t.id !== id)
    this.notify()
  }

  clear(): void {
    this.toasts = []
    this.notify()
  }
}

export const toast = new ToastManager()
