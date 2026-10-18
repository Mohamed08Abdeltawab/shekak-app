import React, { useState } from 'react'
import { Header } from './components/Header'
import { StatsOverview } from './components/StatsOverview'
import { CustomerSearch } from './components/CustomerSearch'
import { CustomerTable } from './components/CustomerTable'
import { AddCustomerDialog } from './components/AddCustomerDialog'
import { DeleteCustomerDialog } from './components/DeleteCustomerDialog'
import { CustomerLedgerView } from './components/CustomerLedgerView'
import { useCustomers } from './hooks/useCustomers'
import type { CustomerWithBalance } from '../../preload/index.d'
import { Users } from 'lucide-react'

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
    deleteCustomer
  } = useCustomers()

  // Selected customer for dedicated ledger view
  const [selectedCustomerId, setSelectedCustomerId] = useState<number | null>(null)
  const [customerToDelete, setCustomerToDelete] = useState<CustomerWithBalance | null>(null)

  // Keep active customer data synchronized with the customer list
  const activeCustomer = selectedCustomerId
    ? customers.find((c) => c.id === selectedCustomerId) || null
    : null

  const handleBackToDirectory = (): void => {
    setSelectedCustomerId(null)
  }

  return (
    <div className="min-h-screen bg-slate-50/60 dark:bg-slate-950 text-foreground flex flex-col antialiased">
      {/* Top Application Header */}
      <Header dbStatus={dbStatus} dbError={dbError} isLoading={isLoading} onRefresh={refreshData} />

      {/* Main Container Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {activeCustomer ? (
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

                {/* Add Customer Modal Trigger */}
                <AddCustomerDialog onAddCustomer={addCustomer} />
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
                onRequestDelete={(customer) => setCustomerToDelete(customer)}
                onClearSearch={() => setSearchQuery('')}
              />
            </section>
          </>
        )}
      </main>

      {/* Confirmation Modal for Customer Deletion */}
      <DeleteCustomerDialog
        customer={customerToDelete}
        isOpen={!!customerToDelete}
        onClose={() => setCustomerToDelete(null)}
        onConfirmDelete={deleteCustomer}
      />
    </div>
  )
}

export default App
