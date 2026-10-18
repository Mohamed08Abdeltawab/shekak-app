import React from 'react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Search, X, Filter } from 'lucide-react'
import type { DebtFilter } from '../hooks/useCustomers'

interface CustomerSearchProps {
  searchQuery: string
  onSearchChange: (query: string) => void
  filter: DebtFilter
  onFilterChange: (filter: DebtFilter) => void
  totalCount: number
  filteredCount: number
}

export function CustomerSearch({
  searchQuery,
  onSearchChange,
  filter,
  onFilterChange,
  totalCount,
  filteredCount
}: CustomerSearchProps): React.JSX.Element {
  return (
    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-card p-3 rounded-xl border border-border shadow-2xs">
      {/* Search Input Box */}
      <div className="relative flex-1">
        <div className="absolute inset-y-0 right-0 pr-3.5 flex items-center pointer-events-none text-muted-foreground">
          <Search className="h-4 w-4" />
        </div>
        <Input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="ابحث بالاسم أو رقم الهاتف..."
          className="pr-10 pl-9 h-10 bg-background text-sm focus-visible:ring-primary/20"
        />
        {searchQuery && (
          <button
            onClick={() => onSearchChange('')}
            className="absolute inset-y-0 left-0 pl-3 flex items-center text-muted-foreground hover:text-foreground transition-colors"
            title="مسح البحث"
            type="button"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1 bg-muted p-1 rounded-lg self-start sm:self-auto">
        <Button
          type="button"
          variant={filter === 'all' ? 'default' : 'ghost'}
          size="sm"
          onClick={() => onFilterChange('all')}
          className="h-8 text-xs px-3 font-medium"
        >
          الكل
          <span className="mr-1.5 px-1.5 py-0.2 rounded-full text-[10px] bg-background/20 font-mono">
            {totalCount}
          </span>
        </Button>
        <Button
          type="button"
          variant={filter === 'has_debt' ? 'destructive' : 'ghost'}
          size="sm"
          onClick={() => onFilterChange('has_debt')}
          className="h-8 text-xs px-3 font-medium"
        >
          عليهم ديون
        </Button>
        <Button
          type="button"
          variant={filter === 'settled' ? 'secondary' : 'ghost'}
          size="sm"
          onClick={() => onFilterChange('settled')}
          className="h-8 text-xs px-3 font-medium"
        >
          خالص
        </Button>
      </div>

      {searchQuery && (
        <div className="text-xs text-muted-foreground flex items-center gap-1 sm:hidden">
          <Filter className="h-3 w-3" />
          <span>النتائج: {filteredCount} عميل</span>
        </div>
      )}
    </div>
  )
}
