'use client'

import React from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { cn } from '@/lib/utils'
import { FiChevronLeft, FiChevronRight, FiLayers, FiAlertCircle, FiArrowUp, FiArrowDown, FiMinus, FiCheckCircle, FiCircle, FiFilter, FiTag, FiFolderMinus as FiFolderOpen } from 'react-icons/fi'

interface FilterState {
  priority: string | null
  category: string | null
  status: 'active' | 'completed' | 'all'
}

interface Task {
  id: string
  title: string
  description: string
  priority: 'high' | 'medium' | 'low'
  category: string
  dueDate: string
  status: 'active' | 'completed'
  subtasks: { id: string; title: string; completed: boolean }[]
  createdAt: string
  completedAt?: string
}

interface TaskSidebarProps {
  tasks: Task[]
  categories: string[]
  filters: FilterState
  onFilterChange: (filters: FilterState) => void
  collapsed: boolean
  onToggleCollapse: () => void
}

export default function TaskSidebar({
  tasks,
  categories,
  filters,
  onFilterChange,
  collapsed,
  onToggleCollapse,
}: TaskSidebarProps) {
  const safeTasks = Array.isArray(tasks) ? tasks : []
  const safeCategories = Array.isArray(categories) ? categories : []

  const totalActive = safeTasks.filter((t) => t?.status === 'active').length
  const totalCompleted = safeTasks.filter((t) => t?.status === 'completed').length
  const highCount = safeTasks.filter((t) => t?.priority === 'high' && t?.status === 'active').length
  const mediumCount = safeTasks.filter((t) => t?.priority === 'medium' && t?.status === 'active').length
  const lowCount = safeTasks.filter((t) => t?.priority === 'low' && t?.status === 'active').length

  const getCategoryCount = (cat: string) =>
    safeTasks.filter((t) => t?.category === cat && t?.status === 'active').length

  const overdueCount = safeTasks.filter((t) => {
    if (t?.status !== 'active' || !t?.dueDate) return false
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const due = new Date(t.dueDate + 'T00:00:00')
    return due < today
  }).length

  if (collapsed) {
    return (
      <div className="flex flex-col items-center py-4 w-14 bg-card border-r border-border h-full">
        <Button
          variant="ghost"
          size="icon"
          onClick={onToggleCollapse}
          className="mb-4"
        >
          <FiChevronRight className="h-4 w-4" />
        </Button>
        <div className="flex flex-col items-center gap-3 mt-2">
          <div className="relative">
            <FiLayers className="h-5 w-5 text-muted-foreground" />
            {totalActive > 0 && (
              <span className="absolute -top-1 -right-1 bg-primary text-primary-foreground text-[10px] rounded-full h-4 w-4 flex items-center justify-center font-medium">
                {totalActive}
              </span>
            )}
          </div>
          {overdueCount > 0 && (
            <div className="relative">
              <FiAlertCircle className="h-5 w-5 text-destructive" />
              <span className="absolute -top-1 -right-1 bg-destructive text-destructive-foreground text-[10px] rounded-full h-4 w-4 flex items-center justify-center font-medium">
                {overdueCount}
              </span>
            </div>
          )}
          <FiFilter className="h-5 w-5 text-muted-foreground" />
          <FiTag className="h-5 w-5 text-muted-foreground" />
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col w-64 bg-card border-r border-border h-full">
      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
        <h2 className="font-semibold text-sm tracking-tight text-foreground">TaskFlow</h2>
        <Button variant="ghost" size="icon" onClick={onToggleCollapse} className="h-7 w-7">
          <FiChevronLeft className="h-4 w-4" />
        </Button>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-3 space-y-4">
          {/* Overview */}
          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider px-1">Overview</p>
            <button
              onClick={() => onFilterChange({ ...filters, status: 'all', priority: null, category: null })}
              className={cn(
                'w-full flex items-center justify-between px-2 py-1.5 rounded-md text-sm transition-colors',
                filters.status === 'all' && !filters.priority && !filters.category
                  ? 'bg-primary/10 text-primary font-medium'
                  : 'text-foreground hover:bg-muted'
              )}
            >
              <span className="flex items-center gap-2">
                <FiLayers className="h-4 w-4" />
                All Tasks
              </span>
              <Badge variant="secondary" className="text-xs h-5">{safeTasks.length}</Badge>
            </button>
            <button
              onClick={() => onFilterChange({ ...filters, status: 'active', priority: null, category: null })}
              className={cn(
                'w-full flex items-center justify-between px-2 py-1.5 rounded-md text-sm transition-colors',
                filters.status === 'active' && !filters.priority && !filters.category
                  ? 'bg-primary/10 text-primary font-medium'
                  : 'text-foreground hover:bg-muted'
              )}
            >
              <span className="flex items-center gap-2">
                <FiCircle className="h-4 w-4" />
                Active
              </span>
              <Badge variant="secondary" className="text-xs h-5">{totalActive}</Badge>
            </button>
            <button
              onClick={() => onFilterChange({ ...filters, status: 'completed', priority: null, category: null })}
              className={cn(
                'w-full flex items-center justify-between px-2 py-1.5 rounded-md text-sm transition-colors',
                filters.status === 'completed' && !filters.priority && !filters.category
                  ? 'bg-primary/10 text-primary font-medium'
                  : 'text-foreground hover:bg-muted'
              )}
            >
              <span className="flex items-center gap-2">
                <FiCheckCircle className="h-4 w-4" />
                Completed
              </span>
              <Badge variant="secondary" className="text-xs h-5">{totalCompleted}</Badge>
            </button>
            {overdueCount > 0 && (
              <div className="flex items-center gap-2 px-2 py-1.5 text-destructive text-sm">
                <FiAlertCircle className="h-4 w-4" />
                <span>{overdueCount} overdue</span>
              </div>
            )}
          </div>

          <Separator />

          {/* Priority Filters */}
          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider px-1">Priority</p>
            {[
              { value: 'high', label: 'High', icon: FiArrowUp, count: highCount, color: 'text-destructive' },
              { value: 'medium', label: 'Medium', icon: FiMinus, count: mediumCount, color: 'text-[hsl(14,51%,63%)]' },
              { value: 'low', label: 'Low', icon: FiArrowDown, count: lowCount, color: 'text-[hsl(92,28%,65%)]' },
            ].map((p) => (
              <button
                key={p.value}
                onClick={() =>
                  onFilterChange({
                    ...filters,
                    priority: filters.priority === p.value ? null : p.value,
                  })
                }
                className={cn(
                  'w-full flex items-center justify-between px-2 py-1.5 rounded-md text-sm transition-colors',
                  filters.priority === p.value
                    ? 'bg-primary/10 text-primary font-medium'
                    : 'text-foreground hover:bg-muted'
                )}
              >
                <span className="flex items-center gap-2">
                  <p.icon className={cn('h-4 w-4', p.color)} />
                  {p.label}
                </span>
                <Badge variant="secondary" className="text-xs h-5">{p.count}</Badge>
              </button>
            ))}
          </div>

          <Separator />

          {/* Categories */}
          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider px-1">Categories</p>
            {safeCategories.length === 0 ? (
              <p className="text-xs text-muted-foreground px-2 py-1">No categories yet</p>
            ) : (
              safeCategories.map((cat) => (
                <button
                  key={cat}
                  onClick={() =>
                    onFilterChange({
                      ...filters,
                      category: filters.category === cat ? null : cat,
                    })
                  }
                  className={cn(
                    'w-full flex items-center justify-between px-2 py-1.5 rounded-md text-sm transition-colors',
                    filters.category === cat
                      ? 'bg-primary/10 text-primary font-medium'
                      : 'text-foreground hover:bg-muted'
                  )}
                >
                  <span className="flex items-center gap-2">
                    <FiFolderOpen className="h-4 w-4 text-muted-foreground" />
                    {cat}
                  </span>
                  <Badge variant="secondary" className="text-xs h-5">{getCategoryCount(cat)}</Badge>
                </button>
              ))
            )}
          </div>
        </div>
      </ScrollArea>
    </div>
  )
}
