import { useState, useEffect, useCallback, useMemo } from 'react'
import type { CustomerWithBalance, TodayStats } from '../../../preload/index.d'

export interface DbStatus {
  connected?: number
  server_time?: string
}

export type DebtFilter = 'all' | 'has_debt' | 'settled'

export interface CustomerStats {
  totalMarketDebt: number
  totalCustomersCount: number
  indebtedCustomersCount: number
  todayOperationsCount: number
  todayNetFlow: number
  todayDebt: number
  todayPayment: number
}

export interface UseCustomersReturn {
  customers: CustomerWithBalance[]
  filteredCustomers: CustomerWithBalance[]
  searchQuery: string
  setSearchQuery: (query: string) => void
  filter: DebtFilter
  setFilter: (filter: DebtFilter) => void
  isLoading: boolean
  dbStatus: DbStatus | null
  dbError: string | null
  stats: CustomerStats
  refreshData: () => Promise<void>
  addCustomer: (
    name: string,
    phone?: string,
    notes?: string
  ) => Promise<{ success: boolean; error?: string }>
  updateCustomer: (
    id: number,
    name: string,
    phone?: string,
    notes?: string
  ) => Promise<{ success: boolean; error?: string }>
  deleteCustomer: (id: number) => Promise<{ success: boolean; error?: string }>
}

export function useCustomers(): UseCustomersReturn {
  const [customers, setCustomers] = useState<CustomerWithBalance[]>([])
  const [todayStats, setTodayStats] = useState<TodayStats>({
    operationsCount: 0,
    totalDebt: 0,
    totalPayment: 0,
    netFlow: 0
  })
  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [dbStatus, setDbStatus] = useState<DbStatus | null>(null)
  const [dbError, setDbError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState<string>('')
  const [filter, setFilter] = useState<DebtFilter>('all')

  const refreshData = useCallback(async () => {
    try {
      if (window.api?.customers?.getAll) {
        const data = await window.api.customers.getAll()
        setCustomers(data)
      } else if (window.api?.getCustomers) {
        const data = await window.api.getCustomers()
        setCustomers(data)
      }

      // Fetch today's summary stats
      if (window.api?.transactions?.getTodaySummary) {
        const stats = await window.api.transactions.getTodaySummary()
        setTodayStats(stats)
      } else if (window.api?.getTodaySummary) {
        const stats = await window.api.getTodaySummary()
        setTodayStats(stats)
      }
    } catch (err) {
      console.error('Error refreshing customer data:', err)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    let isMounted = true

    const loadInitialData = async (): Promise<void> => {
      try {
        if (window.api?.checkDbStatus) {
          const res = await window.api.checkDbStatus()
          if (isMounted) {
            if (res.success && res.data) {
              setDbStatus(res.data as DbStatus)
            } else {
              setDbError(res.error || 'فشل الاتصال بقاعدة البيانات')
            }
          }
        }

        if (window.api?.customers?.getAll) {
          const data = await window.api.customers.getAll()
          if (isMounted) setCustomers(data)
        } else if (window.api?.getCustomers) {
          const data = await window.api.getCustomers()
          if (isMounted) setCustomers(data)
        }

        if (window.api?.transactions?.getTodaySummary) {
          const stats = await window.api.transactions.getTodaySummary()
          if (isMounted) setTodayStats(stats)
        } else if (window.api?.getTodaySummary) {
          const stats = await window.api.getTodaySummary()
          if (isMounted) setTodayStats(stats)
        }
      } catch (err) {
        console.error('Error loading initial customer data:', err)
      } finally {
        if (isMounted) setIsLoading(false)
      }
    }

    void loadInitialData()

    return () => {
      isMounted = false
    }
  }, [])

  // Filtered customer list by search query (name or phone) and debt status
  const filteredCustomers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    return customers.filter((customer) => {
      // Search matching: name or phone
      const matchesSearch =
        !query ||
        customer.name.toLowerCase().includes(query) ||
        (customer.phone && customer.phone.toLowerCase().includes(query)) ||
        (customer.notes && customer.notes.toLowerCase().includes(query))

      if (!matchesSearch) return false

      // Status filter
      if (filter === 'has_debt') {
        return customer.total_debt > 0
      }
      if (filter === 'settled') {
        return customer.total_debt <= 0
      }

      return true
    })
  }, [customers, searchQuery, filter])

  // Add new customer
  const addCustomer = async (
    name: string,
    phone?: string,
    notes?: string
  ): Promise<{ success: boolean; error?: string }> => {
    try {
      if (window.api?.customers?.add) {
        await window.api.customers.add(name, phone, notes)
      } else if (window.api?.addCustomer) {
        await window.api.addCustomer(name, phone, notes)
      }
      await refreshData()
      return { success: true }
    } catch (err) {
      const msg = (err as Error).message || 'فشل في حفظ بيانات العميل'
      return { success: false, error: msg }
    }
  }

  // Update customer
  const updateCustomer = async (
    id: number,
    name: string,
    phone?: string,
    notes?: string
  ): Promise<{ success: boolean; error?: string }> => {
    try {
      if (window.api?.customers?.update) {
        await window.api.customers.update(id, name, phone, notes)
      } else if (window.api?.updateCustomer) {
        await window.api.updateCustomer(id, name, phone, notes)
      }
      await refreshData()
      return { success: true }
    } catch (err) {
      const msg = (err as Error).message || 'فشل في تعديل بيانات العميل'
      return { success: false, error: msg }
    }
  }

  // Delete customer
  const deleteCustomer = async (id: number): Promise<{ success: boolean; error?: string }> => {
    try {
      // Optimistic UI update
      setCustomers((prev) => prev.filter((c) => c.id !== id))

      if (window.api?.customers?.delete) {
        await window.api.customers.delete(id)
      } else if (window.api?.deleteCustomer) {
        await window.api.deleteCustomer(id)
      }

      await refreshData()
      return { success: true }
    } catch (err) {
      const msg = (err as Error).message || 'فشل في حذف العميل'
      await refreshData() // rollback on error
      return { success: false, error: msg }
    }
  }

  // Calculate market debt statistics
  const stats = useMemo(() => {
    // Total debt in market (sum of customers with positive debt)
    const totalMarketDebt = customers.reduce((sum, c) => {
      return c.total_debt > 0 ? sum + c.total_debt : sum
    }, 0)

    const totalCustomersCount = customers.length
    const indebtedCustomersCount = customers.filter((c) => c.total_debt > 0).length

    return {
      totalMarketDebt,
      totalCustomersCount,
      indebtedCustomersCount,
      todayOperationsCount: todayStats.operationsCount,
      todayNetFlow: todayStats.netFlow,
      todayDebt: todayStats.totalDebt,
      todayPayment: todayStats.totalPayment
    }
  }, [customers, todayStats])

  return {
    customers,
    filteredCustomers,
    searchQuery,
    setSearchQuery,
    filter,
    setFilter,
    isLoading,
    dbStatus,
    dbError,
    stats,
    refreshData,
    addCustomer,
    updateCustomer,
    deleteCustomer
  }
}
