'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { Badge } from '@/components/ui/badge'
import { FiCheckCircle } from 'react-icons/fi'
import { HiOutlineSparkles } from 'react-icons/hi'
import TaskSidebar from './sections/TaskSidebar'
import TaskList from './sections/TaskList'
import ChatPanel from './sections/ChatPanel'

// ---- Types ----

interface Subtask {
  id: string
  title: string
  completed: boolean
}

interface Task {
  id: string
  title: string
  description: string
  priority: 'high' | 'medium' | 'low'
  category: string
  dueDate: string
  status: 'active' | 'completed'
  subtasks: Subtask[]
  createdAt: string
  completedAt?: string
}

interface FilterState {
  priority: string | null
  category: string | null
  status: 'active' | 'completed' | 'all'
}

interface AgentAction {
  action: string
  message: string
  task_data?: {
    title?: string
    description?: string
    priority?: 'high' | 'medium' | 'low'
    category?: string
    due_date?: string
    status?: 'active' | 'completed'
    subtasks?: string[]
  }
  filter_criteria?: {
    priority?: string
    category?: string
    status?: string
    search_query?: string
    date_range_start?: string
    date_range_end?: string
  }
}

// ---- ErrorBoundary ----

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button
              onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm"
            >
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ---- Theme ----

const THEME_VARS: Record<string, string> = {
  '--background': '220 27% 98%',
  '--foreground': '220 16% 22%',
  '--card': '220 27% 96%',
  '--card-foreground': '220 16% 22%',
  '--popover': '220 27% 94%',
  '--popover-foreground': '220 16% 22%',
  '--primary': '213 32% 52%',
  '--primary-foreground': '220 27% 98%',
  '--secondary': '220 20% 92%',
  '--secondary-foreground': '220 16% 25%',
  '--accent': '193 43% 67%',
  '--accent-foreground': '220 16% 15%',
  '--destructive': '354 42% 56%',
  '--destructive-foreground': '220 27% 98%',
  '--muted': '220 16% 90%',
  '--muted-foreground': '220 12% 50%',
  '--border': '220 16% 88%',
  '--input': '220 16% 82%',
  '--ring': '213 32% 52%',
  '--chart-1': '213 32% 52%',
  '--chart-2': '193 43% 67%',
  '--chart-3': '92 28% 65%',
  '--chart-4': '311 20% 63%',
  '--chart-5': '14 51% 63%',
  '--sidebar-background': '220 25% 95%',
  '--sidebar-foreground': '220 16% 22%',
  '--sidebar-border': '220 16% 88%',
  '--sidebar-primary': '213 32% 52%',
  '--sidebar-primary-foreground': '220 27% 98%',
  '--sidebar-accent': '220 16% 90%',
  '--sidebar-accent-foreground': '220 16% 22%',
  '--radius': '0.875rem',
} as Record<string, string>

const DARK_THEME_VARS: Record<string, string> = {
  '--background': '220 20% 12%',
  '--foreground': '220 16% 90%',
  '--card': '220 20% 15%',
  '--card-foreground': '220 16% 90%',
  '--popover': '220 20% 13%',
  '--popover-foreground': '220 16% 90%',
  '--primary': '213 40% 60%',
  '--primary-foreground': '220 20% 10%',
  '--secondary': '220 16% 20%',
  '--secondary-foreground': '220 16% 85%',
  '--accent': '193 43% 50%',
  '--accent-foreground': '220 16% 95%',
  '--destructive': '354 42% 50%',
  '--destructive-foreground': '220 16% 95%',
  '--muted': '220 16% 20%',
  '--muted-foreground': '220 12% 60%',
  '--border': '220 16% 25%',
  '--input': '220 16% 28%',
  '--ring': '213 40% 60%',
  '--chart-1': '213 40% 60%',
  '--chart-2': '193 43% 50%',
  '--chart-3': '92 28% 55%',
  '--chart-4': '311 20% 53%',
  '--chart-5': '14 51% 53%',
  '--sidebar-background': '220 20% 10%',
  '--sidebar-foreground': '220 16% 90%',
  '--sidebar-border': '220 16% 25%',
  '--sidebar-primary': '213 40% 60%',
  '--sidebar-primary-foreground': '220 20% 10%',
  '--sidebar-accent': '220 16% 18%',
  '--sidebar-accent-foreground': '220 16% 90%',
  '--radius': '0.875rem',
} as Record<string, string>

// ---- Helpers ----

const STORAGE_TASKS = 'taskflow-tasks'
const STORAGE_DARK = 'taskflow-dark-mode'

function genId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 6)
}

function loadTasks(): Task[] {
  try {
    const raw = localStorage.getItem(STORAGE_TASKS)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function saveTasks(tasks: Task[]) {
  try {
    localStorage.setItem(STORAGE_TASKS, JSON.stringify(tasks))
  } catch {}
}

function loadDarkMode(): boolean {
  try {
    return localStorage.getItem(STORAGE_DARK) === 'true'
  } catch {
    return false
  }
}

// ---- Sample Data ----

const SAMPLE_TASKS: Task[] = [
  {
    id: 'sample-1',
    title: 'Review quarterly report',
    description: 'Go through Q4 financials and prepare summary for the board meeting.',
    priority: 'high',
    category: 'Work',
    dueDate: new Date().toISOString().split('T')[0],
    status: 'active',
    subtasks: [
      { id: 's1a', title: 'Read financials', completed: true },
      { id: 's1b', title: 'Draft summary', completed: false },
      { id: 's1c', title: 'Create slides', completed: false },
    ],
    createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
  {
    id: 'sample-2',
    title: 'Buy groceries',
    description: 'Milk, eggs, bread, vegetables, and fruits for the week.',
    priority: 'medium',
    category: 'Personal',
    dueDate: new Date().toISOString().split('T')[0],
    status: 'active',
    subtasks: [
      { id: 's2a', title: 'Make shopping list', completed: true },
      { id: 's2b', title: 'Go to store', completed: false },
    ],
    createdAt: new Date(Date.now() - 86400000).toISOString(),
  },
  {
    id: 'sample-3',
    title: 'Fix login page bug',
    description: 'Users report intermittent 500 errors on login. Check auth middleware.',
    priority: 'high',
    category: 'Work',
    dueDate: new Date(Date.now() - 86400000).toISOString().split('T')[0],
    status: 'active',
    subtasks: [],
    createdAt: new Date(Date.now() - 86400000 * 3).toISOString(),
  },
  {
    id: 'sample-4',
    title: 'Plan weekend trip',
    description: 'Research destinations and book accommodation.',
    priority: 'low',
    category: 'Personal',
    dueDate: new Date(Date.now() + 86400000 * 5).toISOString().split('T')[0],
    status: 'active',
    subtasks: [{ id: 's4a', title: 'Pick destination', completed: false }],
    createdAt: new Date(Date.now() - 86400000).toISOString(),
  },
  {
    id: 'sample-5',
    title: 'Write unit tests for API',
    description: 'Cover all CRUD endpoints with integration tests.',
    priority: 'medium',
    category: 'Work',
    dueDate: new Date(Date.now() + 86400000 * 3).toISOString().split('T')[0],
    status: 'active',
    subtasks: [],
    createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
]

// ---- Page Component ----

export default function Page() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [darkMode, setDarkMode] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [chatOpen, setChatOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [filters, setFilters] = useState<FilterState>({
    priority: null,
    category: null,
    status: 'active',
  })
  const [sampleMode, setSampleMode] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [statusMsg, setStatusMsg] = useState<string | null>(null)

  // Load from localStorage on mount
  useEffect(() => {
    setTasks(loadTasks())
    setDarkMode(loadDarkMode())
    setMounted(true)
  }, [])

  // Persist tasks
  useEffect(() => {
    if (mounted) saveTasks(tasks)
  }, [tasks, mounted])

  // Dark mode class
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }
    try {
      localStorage.setItem(STORAGE_DARK, String(darkMode))
    } catch {}
  }, [darkMode])

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      )
        return
      if (e.key === '/') {
        e.preventDefault()
        const searchInput = document.querySelector(
          'input[placeholder*="Search"]'
        ) as HTMLInputElement | null
        searchInput?.focus()
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  // Categories derived from tasks
  const allTasks = sampleMode ? SAMPLE_TASKS : tasks
  const categories = Array.from(
    new Set(allTasks.map((t) => t?.category).filter(Boolean))
  ) as string[]

  // Filter tasks
  const filteredTasks = allTasks.filter((t) => {
    if (!t) return false
    if (filters.status === 'active' && t.status !== 'active') return false
    if (filters.status === 'completed' && t.status !== 'completed') return false
    if (filters.priority && t.priority !== filters.priority) return false
    if (filters.category && t.category !== filters.category) return false
    if (searchQuery) {
      const q = searchQuery.toLowerCase()
      const inTitle = (t.title ?? '').toLowerCase().includes(q)
      const inDesc = (t.description ?? '').toLowerCase().includes(q)
      if (!inTitle && !inDesc) return false
    }
    return true
  })

  // Task CRUD
  const handleCreateTask = useCallback((task: Task) => {
    setTasks((prev) => [task, ...prev])
    showStatus('Task created!')
  }, [])

  const handleUpdateTask = useCallback((updated: Task) => {
    setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)))
    showStatus('Task updated!')
  }, [])

  const handleDeleteTask = useCallback((id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id))
    showStatus('Task deleted!')
  }, [])

  const handleToggleComplete = useCallback((id: string) => {
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t
        const isCompleting = t.status === 'active'
        return {
          ...t,
          status: isCompleting ? ('completed' as const) : ('active' as const),
          completedAt: isCompleting ? new Date().toISOString() : undefined,
        }
      })
    )
  }, [])

  const handleToggleSubtask = useCallback(
    (taskId: string, subtaskId: string) => {
      setTasks((prev) =>
        prev.map((t) => {
          if (t.id !== taskId) return t
          const subs = Array.isArray(t?.subtasks) ? t.subtasks : []
          return {
            ...t,
            subtasks: subs.map((s) =>
              s.id === subtaskId ? { ...s, completed: !s.completed } : s
            ),
          }
        })
      )
    },
    []
  )

  const handleAddSubtask = useCallback((taskId: string, title: string) => {
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== taskId) return t
        const subs = Array.isArray(t?.subtasks) ? t.subtasks : []
        return {
          ...t,
          subtasks: [...subs, { id: genId(), title, completed: false }],
        }
      })
    )
  }, [])

  const handleRemoveFilter = useCallback((key: string) => {
    setFilters((prev) => {
      if (key === 'priority') return { ...prev, priority: null }
      if (key === 'category') return { ...prev, category: null }
      if (key === 'status') return { ...prev, status: 'all' }
      return prev
    })
  }, [])

  // Agent action handler
  const handleAgentAction = useCallback((action: AgentAction) => {
    switch (action.action) {
      case 'create_task': {
        const td = action.task_data
        if (!td?.title) break
        const newTask: Task = {
          id: genId(),
          title: td.title,
          description: td.description ?? '',
          priority: td.priority ?? 'medium',
          category: td.category ?? '',
          dueDate: td.due_date ?? '',
          status: td.status ?? 'active',
          subtasks: Array.isArray(td.subtasks)
            ? td.subtasks.map((s) => ({
                id: genId(),
                title: s,
                completed: false,
              }))
            : [],
          createdAt: new Date().toISOString(),
        }
        setTasks((prev) => [newTask, ...prev])
        showStatus('AI created a task!')
        break
      }
      case 'complete_task': {
        const td = action.task_data
        if (td?.title) {
          setTasks((prev) =>
            prev.map((t) => {
              if (
                t.title.toLowerCase().includes(td.title!.toLowerCase()) &&
                t.status === 'active'
              ) {
                return {
                  ...t,
                  status: 'completed' as const,
                  completedAt: new Date().toISOString(),
                }
              }
              return t
            })
          )
          showStatus('AI completed a task!')
        }
        break
      }
      case 'filter_tasks': {
        const fc = action.filter_criteria
        if (fc) {
          setFilters({
            priority: fc.priority ?? null,
            category: fc.category ?? null,
            status:
              (fc.status as 'active' | 'completed' | 'all') ?? 'all',
          })
          if (fc.search_query) setSearchQuery(fc.search_query)
          showStatus('Filters applied by AI!')
        }
        break
      }
      case 'delete_task': {
        const td = action.task_data
        if (td?.title) {
          setTasks((prev) =>
            prev.filter(
              (t) =>
                !t.title.toLowerCase().includes(td.title!.toLowerCase())
            )
          )
          showStatus('AI deleted a task!')
        }
        break
      }
      case 'add_subtask': {
        const td = action.task_data
        if (
          td?.title &&
          Array.isArray(td.subtasks) &&
          td.subtasks.length > 0
        ) {
          setTasks((prev) =>
            prev.map((t) => {
              if (
                t.title.toLowerCase().includes(td.title!.toLowerCase())
              ) {
                const subs = Array.isArray(t?.subtasks) ? t.subtasks : []
                const newSubs = td.subtasks!.map((s) => ({
                  id: genId(),
                  title: s,
                  completed: false,
                }))
                return { ...t, subtasks: [...subs, ...newSubs] }
              }
              return t
            })
          )
          showStatus('AI added subtasks!')
        }
        break
      }
      case 'update_task': {
        const td = action.task_data
        if (td?.title) {
          setTasks((prev) =>
            prev.map((t) => {
              if (t.title.toLowerCase().includes(td.title!.toLowerCase())) {
                return {
                  ...t,
                  ...(td.description !== undefined && { description: td.description }),
                  ...(td.priority && { priority: td.priority }),
                  ...(td.category && { category: td.category }),
                  ...(td.due_date && { dueDate: td.due_date }),
                  ...(td.status && { status: td.status }),
                }
              }
              return t
            })
          )
          showStatus('AI updated a task!')
        }
        break
      }
      case 'list_tasks':
        setFilters({ priority: null, category: null, status: 'all' })
        setSearchQuery('')
        showStatus('Showing all tasks')
        break
      default:
        break
    }
  }, [])

  function showStatus(msg: string) {
    setStatusMsg(msg)
    setTimeout(() => setStatusMsg(null), 3000)
  }

  const themeVars = darkMode ? DARK_THEME_VARS : THEME_VARS

  if (!mounted) {
    return (
      <div
        style={THEME_VARS as React.CSSProperties}
        className="min-h-screen bg-background flex items-center justify-center"
      >
        <div className="animate-pulse text-muted-foreground text-sm">
          Loading TaskFlow...
        </div>
      </div>
    )
  }

  return (
    <ErrorBoundary>
      <div
        style={themeVars as React.CSSProperties}
        className="min-h-screen h-screen bg-background text-foreground font-sans flex flex-col overflow-hidden"
      >
        {/* Status toast */}
        {statusMsg && (
          <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-primary text-primary-foreground px-4 py-2 rounded-lg shadow-lg text-sm font-medium flex items-center gap-2">
            <FiCheckCircle className="h-4 w-4" />
            {statusMsg}
          </div>
        )}

        {/* Sample data toggle */}
        <div className="absolute top-3 right-4 z-40 flex items-center gap-2">
          <label className="text-xs text-muted-foreground cursor-pointer select-none flex items-center gap-2">
            <span>Sample Data</span>
            <input
              type="checkbox"
              checked={sampleMode}
              onChange={(e) => setSampleMode(e.target.checked)}
              className="h-4 w-4 rounded border-border accent-primary"
            />
          </label>
        </div>

        {/* Main layout */}
        <div className="flex flex-1 overflow-hidden">
          {/* Sidebar */}
          <TaskSidebar
            tasks={sampleMode ? SAMPLE_TASKS : tasks}
            categories={categories}
            filters={filters}
            onFilterChange={setFilters}
            collapsed={sidebarCollapsed}
            onToggleCollapse={() => setSidebarCollapsed((p) => !p)}
          />

          {/* Task list */}
          <TaskList
            tasks={filteredTasks}
            filters={filters}
            searchQuery={searchQuery}
            categories={categories}
            onSearchChange={setSearchQuery}
            onCreateTask={handleCreateTask}
            onUpdateTask={handleUpdateTask}
            onDeleteTask={handleDeleteTask}
            onToggleComplete={handleToggleComplete}
            onToggleSubtask={handleToggleSubtask}
            onAddSubtask={handleAddSubtask}
            onRemoveFilter={handleRemoveFilter}
            darkMode={darkMode}
            onToggleDarkMode={() => setDarkMode((p) => !p)}
            onOpenChat={() => setChatOpen(true)}
          />

          {/* Chat panel */}
          <ChatPanel
            isOpen={chatOpen}
            onClose={() => setChatOpen(false)}
            onAction={handleAgentAction}
          />
        </div>

        {/* Agent status footer */}
        <div className="border-t border-border bg-card/80 backdrop-blur-md px-4 py-2 flex items-center justify-between text-xs text-muted-foreground">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              <HiOutlineSparkles className="h-3.5 w-3.5 text-primary" />
              <span className="font-medium text-foreground">
                Task Assistant Agent
              </span>
            </div>
            <Badge variant="outline" className="text-[10px] h-4">
              AI-Powered
            </Badge>
          </div>
          <div className="flex items-center gap-4">
            <span>
              {allTasks.filter((t) => t?.status === 'active').length} active
            </span>
            <span>
              {allTasks.filter((t) => t?.status === 'completed').length}{' '}
              completed
            </span>
          </div>
        </div>
      </div>
    </ErrorBoundary>
  )
}
