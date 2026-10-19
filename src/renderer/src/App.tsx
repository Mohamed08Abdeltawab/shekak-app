import React, { useState, useEffect } from 'react'
import { Header } from './components/Header'
import { StatsOverview } from './components/StatsOverview'
import { CustomerSearch } from './components/CustomerSearch'
import { CustomerTable } from './components/CustomerTable'
import { AddCustomerDialog } from './components/AddCustomerDialog'
import { EditCustomerDialog } from './components/EditCustomerDialog'
import { DeleteCustomerDialog } from './components/DeleteCustomerDialog'
import { CustomerLedgerView } from './components/CustomerLedgerView'
import { SettingsBackupDialog } from './components/SettingsBackupDialog'
import { WhatsAppReminderDialog } from './components/WhatsAppReminderDialog'
import { AboutView } from './components/AboutView'
import { Toaster } from './components/ui/toaster'
import { Button } from './components/ui/button'
import { useCustomers } from './hooks/useCustomers'
import type { CustomerWithBalance } from '../../preload/index.d'
import { Users, FileSpreadsheet, Loader2 } from 'lucide-react'
import { toast } from './lib/toast'
import { formatDate } from './lib/utils'

export function App(): React.JSX.Element {
  const {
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
  } = useCustomers()

  // Selected customer for dedicated ledger view
  const [selectedCustomerId, setSelectedCustomerId] = useState<number | null>(null)
  const [isAboutView, setIsAboutView] = useState<boolean>(false)
  const [customerToEdit, setCustomerToEdit] = useState<CustomerWithBalance | null>(null)
  const [customerToDelete, setCustomerToDelete] = useState<CustomerWithBalance | null>(null)
  const [customerForWhatsAppReminder, setCustomerForWhatsAppReminder] = useState<CustomerWithBalance | null>(null)
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false)
  const [isExportingAllCustomers, setIsExportingAllCustomers] = useState<boolean>(false)

  // Listen for database restored events from main process (Local restore or Dropbox restore)
  useEffect(() => {
    if (window.api?.onDatabaseRestored) {
      const unsubscribe = window.api.onDatabaseRestored(() => {
        refreshData()
      })
      return unsubscribe
    }
    return undefined
  }, [refreshData])

  // Keep active customer data synchronized with the customer list
  const activeCustomer = selectedCustomerId
    ? customers.find((c) => c.id === selectedCustomerId) || null
    : null

  const handleBackToDirectory = (): void => {
    setSelectedCustomerId(null)
  }

  const handleGoHome = (): void => {
    setIsAboutView(false)
    setSelectedCustomerId(null)
  }

  // Export all customers to CSV / Excel
  const handleExportCustomersCsv = async (): Promise<void> => {
    if (customers.length === 0) return
    setIsExportingAllCustomers(true)
    try {
      const today = new Date().toISOString().split('T')[0]
      const defaultFilename = `عملاء_دفتر_الشكك_${today}.csv`
      const headers = [
        'معرف العميل',
        'اسم العميل',
        'رقم الهاتف',
        'الرصيد المتبقي (ج.م)',
        'حالة الحساب',
        'ملاحظات',
        'تاريخ التسجيل'
      ]
      const rows = customers.map((c) => [
        c.id,
        c.name,
        c.phone || '',
        c.total_debt,
        c.total_debt > 0 ? 'عليه حساب (مدين)' : c.total_debt === 0 ? 'خالص' : 'له رصيد دائن',
        c.notes || '',
        formatDate(c.created_at)
      ])

      const res = await window.api.exportToCSV({ defaultFilename, headers, rows })
      if (res.success && res.filePath) {
        toast.success('تم تصدير سجل العملاء إلى ملف Excel بنجاح', 'تم التصدير')
      } else if (!res.canceled && res.error) {
        toast.error(res.error, 'خطأ في التصدير')
      }
    } catch (err) {
      console.error('Export error:', err)
      toast.error((err as Error).message || 'فشل تصدير ملف العملاء', 'خطأ')
    } finally {
      setIsExportingAllCustomers(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50/60 dark:bg-slate-950 text-foreground flex flex-col antialiased">
      {/* Top Application Header */}
      <Header
        dbStatus={dbStatus}
        dbError={dbError}
        isLoading={isLoading}
        onRefresh={refreshData}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenAbout={() => setIsAboutView(true)}
        isAboutActive={isAboutView}
        onGoHome={handleGoHome}
      />

      {/* Main Container Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {isAboutView ? (
          /* Dedicated About App & Developer View */
          <AboutView onBack={() => setIsAboutView(false)} />
        ) : activeCustomer ? (
          /* Dedicated Customer Ledger View (Phase 3) */
          <CustomerLedgerView
            customer={activeCustomer}
            onBack={handleBackToDirectory}
            onTransactionChanged={refreshData}
          />
        ) : (
          /* Main Customer Directory & Store Overview */
          <>
            {/* Top Metrics & Overview Bar (2.1) */}
            <section aria-label="ملخص المؤشرات العامة">
              <StatsOverview stats={stats} />
            </section>

            {/* Customer Management Section (2.2) */}
            <section className="space-y-4" aria-label="إدارة العملاء والديون">
              {/* Section Action Bar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-primary/10 rounded-lg text-primary">
                    <Users className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold tracking-tight text-foreground">
                      سجل العملاء وحسابات الآجل
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      إجمالي {customers.length} عميل مسجل بالدفتر
                    </p>
                  </div>
                </div>

                {/* Directory Action Buttons: Export & Add */}
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleExportCustomersCsv}
                    disabled={customers.length === 0 || isExportingAllCustomers}
                    className="h-10 px-3.5 text-xs font-bold gap-1.5 border-border shadow-2xs hover:bg-accent text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900"
                    title="تصدير بيانات جميع العملاء إلى ملف Excel"
                  >
                    {isExportingAllCustomers ? (
                      <Loader2 className="h-4 w-4 ml-1 animate-spin" />
                    ) : (
                      <FileSpreadsheet className="h-4 w-4 ml-1 text-emerald-600 dark:text-emerald-400" />
                    )}
                    <span>تصدير كل العملاء (Excel)</span>
                  </Button>

                  {/* Add Customer Modal Trigger */}
                  <AddCustomerDialog onAddCustomer={addCustomer} />
                </div>
              </div>

              {/* Search & Filter Bar */}
              <CustomerSearch
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                filter={filter}
                onFilterChange={setFilter}
                totalCount={customers.length}
                filteredCount={filteredCustomers.length}
              />

              {/* Customer Table */}
              <CustomerTable
                customers={filteredCustomers}
                isLoading={isLoading}
                searchQuery={searchQuery}
                onOpenStatement={(customer) => setSelectedCustomerId(customer.id)}
                onOpenWhatsAppReminder={(customer) => setCustomerForWhatsAppReminder(customer)}
                onRequestEdit={(customer) => setCustomerToEdit(customer)}
                onRequestDelete={(customer) => setCustomerToDelete(customer)}
                onClearSearch={() => setSearchQuery('')}
              />
            </section>
          </>
        )}
      </main>

      {/* Application Footer */}
      <footer className="border-t border-border/60 py-3.5 px-4 text-xs text-muted-foreground bg-card/40 mt-auto">
        <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2.5 text-center sm:text-start">
          <p>
            دفتر الشكك — برنامج مجاني لإدارة ديون وحسابات الآجل للمحلات والأنشطة التجارية
          </p>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setIsAboutView(true)}
              className="text-primary hover:underline font-bold transition-colors"
            >
              عن البرنامج والمطوّر
            </button>
          </div>
        </div>
      </footer>

      {/* Dialog for Editing Customer Details */}
      <EditCustomerDialog
        customer={customerToEdit}
        isOpen={!!customerToEdit}
        onClose={() => setCustomerToEdit(null)}
        onUpdateCustomer={updateCustomer}
      />

      {/* Confirmation Modal for Customer Deletion */}
      <DeleteCustomerDialog
        customer={customerToDelete}
        isOpen={!!customerToDelete}
        onClose={() => setCustomerToDelete(null)}
        onConfirmDelete={deleteCustomer}
      />

      {/* WhatsApp Debt Reminder Dialog (Triggered from directory table) */}
      <WhatsAppReminderDialog
        customer={customerForWhatsAppReminder}
        currentBalance={customerForWhatsAppReminder?.total_debt || 0}
        isOpen={!!customerForWhatsAppReminder}
        onClose={() => setCustomerForWhatsAppReminder(null)}
      />

      {/* Settings & Backup Modal (Phase 4.2) */}
      <SettingsBackupDialog
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        dbStatus={dbStatus}
        onDataRestored={refreshData}
        onOpenAbout={() => {
          setIsSettingsOpen(false)
          setIsAboutView(true)
        }}
      />

      {/* Floating Toast Notification Center (Phase 4.3) */}
      <Toaster />
    </div>
  )
}

export default App
