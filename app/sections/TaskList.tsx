'use client'

import React, { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Progress } from '@/components/ui/progress'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Separator } from '@/components/ui/separator'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog'
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from '@/components/ui/select'
import {
  Collapsible,
  CollapsibleTrigger,
  CollapsibleContent,
} from '@/components/ui/collapsible'
import { cn } from '@/lib/utils'
import { FiSearch, FiPlus, FiCalendar, FiChevronDown, FiTrash2, FiEdit, FiX, FiSun, FiMoon, FiAlertCircle, FiMessageSquare, FiClock, FiCheckCircle, FiArrowUp, FiMinus, FiArrowDown } from 'react-icons/fi'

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

interface TaskListProps {
  tasks: Task[]
  filters: FilterState
  searchQuery: string
  categories: string[]
  onSearchChange: (query: string) => void
  onCreateTask: (task: Task) => void
  onUpdateTask: (task: Task) => void
  onDeleteTask: (id: string) => void
  onToggleComplete: (id: string) => void
  onToggleSubtask: (taskId: string, subtaskId: string) => void
  onAddSubtask: (taskId: string, title: string) => void
  onRemoveFilter: (key: string) => void
  darkMode: boolean
  onToggleDarkMode: () => void
  onOpenChat: () => void
}

function genId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 6)
}

const priorityConfig = {
  high: { border: 'border-l-destructive', color: 'text-destructive', bg: 'bg-destructive/10', icon: FiArrowUp },
  medium: { border: 'border-l-[hsl(14,51%,63%)]', color: 'text-[hsl(14,51%,63%)]', bg: 'bg-[hsl(14,51%,63%)]/10', icon: FiMinus },
  low: { border: 'border-l-[hsl(92,28%,65%)]', color: 'text-[hsl(92,28%,65%)]', bg: 'bg-[hsl(92,28%,65%)]/10', icon: FiArrowDown },
}

function getToday() {
  return new Date().toISOString().split('T')[0]
}

function isOverdue(task: Task) {
  if (task?.status !== 'active' || !task?.dueDate) return false
  return task.dueDate < getToday()
}

function groupTasks(tasks: Task[]) {
  const today = getToday()
  const nextWeek = new Date()
  nextWeek.setDate(nextWeek.getDate() + 7)
  const nextWeekStr = nextWeek.toISOString().split('T')[0]

  const groups: { label: string; key: string; tasks: Task[]; icon: React.ReactNode }[] = [
    { label: 'Overdue', key: 'overdue', tasks: [], icon: <FiAlertCircle className="h-4 w-4 text-destructive" /> },
    { label: 'Today', key: 'today', tasks: [], icon: <FiSun className="h-4 w-4 text-[hsl(14,51%,63%)]" /> },
    { label: 'Upcoming', key: 'upcoming', tasks: [], icon: <FiClock className="h-4 w-4 text-primary" /> },
    { label: 'Someday', key: 'someday', tasks: [], icon: <FiCalendar className="h-4 w-4 text-muted-foreground" /> },
    { label: 'Completed', key: 'completed', tasks: [], icon: <FiCheckCircle className="h-4 w-4 text-[hsl(92,28%,65%)]" /> },
  ]

  const safeTasks = Array.isArray(tasks) ? tasks : []
  safeTasks.forEach((t) => {
    if (!t) return
    if (t.status === 'completed') {
      groups[4].tasks.push(t)
    } else if (t.dueDate && t.dueDate < today) {
      groups[0].tasks.push(t)
    } else if (t.dueDate === today) {
      groups[1].tasks.push(t)
    } else if (t.dueDate && t.dueDate <= nextWeekStr) {
      groups[2].tasks.push(t)
    } else {
      groups[3].tasks.push(t)
    }
  })

  return groups.filter((g) => g.tasks.length > 0)
}

export default function TaskList({
  tasks,
  filters,
  searchQuery,
  categories,
  onSearchChange,
  onCreateTask,
  onUpdateTask,
  onDeleteTask,
  onToggleComplete,
  onToggleSubtask,
  onAddSubtask,
  onRemoveFilter,
  darkMode,
  onToggleDarkMode,
  onOpenChat,
}: TaskListProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingTask, setEditingTask] = useState<Task | null>(null)
  const [newSubtask, setNewSubtask] = useState('')
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    priority: 'medium' as 'high' | 'medium' | 'low',
    category: '',
    newCategory: '',
    dueDate: '',
  })
  const [formSubtasks, setFormSubtasks] = useState<string[]>([])
  const [subtaskInput, setSubtaskInput] = useState('')

  const safeTasks = Array.isArray(tasks) ? tasks : []
  const safeCategories = Array.isArray(categories) ? categories : []

  const overdueCount = safeTasks.filter((t) => isOverdue(t)).length

  const activeFilters: { key: string; label: string }[] = []
  if (filters.priority) activeFilters.push({ key: 'priority', label: `Priority: ${filters.priority}` })
  if (filters.category) activeFilters.push({ key: 'category', label: `Category: ${filters.category}` })
  if (filters.status !== 'all') activeFilters.push({ key: 'status', label: `Status: ${filters.status}` })

  const openCreateDialog = () => {
    setEditingTask(null)
    setFormData({ title: '', description: '', priority: 'medium', category: '', newCategory: '', dueDate: '' })
    setFormSubtasks([])
    setSubtaskInput('')
    setDialogOpen(true)
  }

  const openEditDialog = (task: Task) => {
    setEditingTask(task)
    setFormData({
      title: task.title,
      description: task.description,
      priority: task.priority,
      category: task.category,
      newCategory: '',
      dueDate: task.dueDate,
    })
    setFormSubtasks(Array.isArray(task?.subtasks) ? task.subtasks.map((s) => s.title) : [])
    setSubtaskInput('')
    setDialogOpen(true)
  }

  const handleSaveTask = () => {
    const categoryToUse = formData.newCategory.trim() || formData.category
    if (!formData.title.trim()) return

    if (editingTask) {
      const updated: Task = {
        ...editingTask,
        title: formData.title.trim(),
        description: formData.description.trim(),
        priority: formData.priority,
        category: categoryToUse,
        dueDate: formData.dueDate,
        subtasks: formSubtasks.map((s, i) => {
          const existing = Array.isArray(editingTask?.subtasks) ? editingTask.subtasks[i] : undefined
          return {
            id: existing?.id ?? genId(),
            title: s,
            completed: existing?.completed ?? false,
          }
        }),
      }
      onUpdateTask(updated)
    } else {
      const newTask: Task = {
        id: genId(),
        title: formData.title.trim(),
        description: formData.description.trim(),
        priority: formData.priority,
        category: categoryToUse,
        dueDate: formData.dueDate,
        status: 'active',
        subtasks: formSubtasks.map((s) => ({ id: genId(), title: s, completed: false })),
        createdAt: new Date().toISOString(),
      }
      onCreateTask(newTask)
    }
    setDialogOpen(false)
  }

  const addFormSubtask = () => {
    if (!subtaskInput.trim()) return
    setFormSubtasks((prev) => [...prev, subtaskInput.trim()])
    setSubtaskInput('')
  }

  const groups = groupTasks(safeTasks)
  const hasAnyTasks = safeTasks.length > 0

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden">
      {/* Header */}
      <div className="px-4 lg:px-6 py-3 border-b border-border bg-card/80 backdrop-blur-md">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative flex-1 min-w-[200px] max-w-md">
            <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search tasks... (press /)"
              className="pl-9 h-9 text-sm"
            />
          </div>

          <Button onClick={openCreateDialog} size="sm" className="h-9 gap-1.5">
            <FiPlus className="h-4 w-4" />
            Add Task
          </Button>

          <Button variant="outline" size="sm" className="h-9 gap-1.5 relative" onClick={onOpenChat}>
            <FiMessageSquare className="h-4 w-4" />
            <span className="hidden sm:inline">AI Chat</span>
          </Button>

          {overdueCount > 0 && (
            <Badge variant="destructive" className="gap-1 text-xs">
              <FiAlertCircle className="h-3 w-3" />
              {overdueCount} overdue
            </Badge>
          )}

          <div className="flex items-center gap-2 ml-auto">
            <FiSun className="h-4 w-4 text-muted-foreground" />
            <Switch checked={darkMode} onCheckedChange={onToggleDarkMode} />
            <FiMoon className="h-4 w-4 text-muted-foreground" />
          </div>
        </div>

        {/* Active filter chips */}
        {activeFilters.length > 0 && (
          <div className="flex gap-2 mt-2 flex-wrap">
            {activeFilters.map((f) => (
              <Badge key={f.key} variant="secondary" className="gap-1 text-xs cursor-pointer hover:bg-destructive/10" onClick={() => onRemoveFilter(f.key)}>
                {f.label}
                <FiX className="h-3 w-3" />
              </Badge>
            ))}
          </div>
        )}
      </div>

      {/* Task list */}
      <ScrollArea className="flex-1">
        <div className="px-4 lg:px-6 py-4 space-y-4">
          {!hasAnyTasks ? (
            <div className="text-center py-16 space-y-3">
              <div className="mx-auto h-16 w-16 rounded-2xl bg-primary/10 flex items-center justify-center">
                <FiCheckCircle className="h-8 w-8 text-primary" />
              </div>
              <h3 className="text-lg font-semibold text-foreground">No tasks yet</h3>
              <p className="text-sm text-muted-foreground max-w-xs mx-auto">Add your first task or use the AI assistant to get started!</p>
              <Button onClick={openCreateDialog} className="mt-2 gap-1.5">
                <FiPlus className="h-4 w-4" />
                Create Your First Task
              </Button>
            </div>
          ) : groups.length === 0 ? (
            <div className="text-center py-12 space-y-2">
              <FiSearch className="h-8 w-8 text-muted-foreground mx-auto" />
              <p className="text-sm text-muted-foreground">No matching tasks found</p>
              <Button variant="ghost" size="sm" onClick={() => { onSearchChange(''); onRemoveFilter('priority'); onRemoveFilter('category'); onRemoveFilter('status'); }}>
                Clear filters
              </Button>
            </div>
          ) : (
            groups.map((group) => (
              <Collapsible key={group.key} defaultOpen={group.key !== 'completed'}>
                <CollapsibleTrigger className="flex items-center gap-2 w-full text-left py-1 group">
                  <FiChevronDown className="h-4 w-4 text-muted-foreground transition-transform group-data-[state=closed]:rotate-[-90deg]" />
                  {group.icon}
                  <span className="text-sm font-semibold text-foreground">{group.label}</span>
                  <Badge variant="secondary" className="text-xs h-5 ml-1">{group.tasks.length}</Badge>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <div className="space-y-2 mt-2">
                    {group.tasks.map((task) => {
                      const pc = priorityConfig[task.priority] ?? priorityConfig.medium
                      const PIcon = pc.icon
                      const isExpanded = expandedId === task.id
                      const safeSubtasks = Array.isArray(task?.subtasks) ? task.subtasks : []
                      const completedSubs = safeSubtasks.filter((s) => s?.completed).length
                      const totalSubs = safeSubtasks.length
                      const progressPct = totalSubs > 0 ? Math.round((completedSubs / totalSubs) * 100) : 0
                      const overdue = isOverdue(task)

                      return (
                        <Card
                          key={task.id}
                          className={cn(
                            'border-l-4 transition-all duration-200 hover:shadow-md',
                            pc.border,
                            overdue && 'ring-1 ring-destructive/30 bg-destructive/5',
                            task.status === 'completed' && 'opacity-60'
                          )}
                        >
                          <CardContent className="p-3">
                            <div className="flex items-start gap-3">
                              <Checkbox
                                checked={task.status === 'completed'}
                                onCheckedChange={() => onToggleComplete(task.id)}
                                className="mt-0.5"
                              />
                              <div className="flex-1 min-w-0 cursor-pointer" onClick={() => setExpandedId(isExpanded ? null : task.id)}>
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className={cn('text-sm font-medium', task.status === 'completed' && 'line-through text-muted-foreground')}>{task.title}</span>
                                  <Badge variant="outline" className={cn('text-[10px] gap-0.5 h-5', pc.color, pc.bg)}>
                                    <PIcon className="h-2.5 w-2.5" />
                                    {task.priority}
                                  </Badge>
                                  {task.category && (
                                    <Badge variant="secondary" className="text-[10px] h-5">{task.category}</Badge>
                                  )}
                                </div>
                                <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                                  {task.dueDate && (
                                    <span className={cn('flex items-center gap-1', overdue && 'text-destructive font-medium')}>
                                      <FiCalendar className="h-3 w-3" />
                                      {task.dueDate}
                                    </span>
                                  )}
                                  {totalSubs > 0 && (
                                    <span className="flex items-center gap-1">
                                      <FiCheckCircle className="h-3 w-3" />
                                      {completedSubs}/{totalSubs}
                                    </span>
                                  )}
                                </div>
                                {totalSubs > 0 && (
                                  <Progress value={progressPct} className="h-1 mt-2" />
                                )}
                              </div>
                              <div className="flex items-center gap-1 flex-shrink-0">
                                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEditDialog(task)}>
                                  <FiEdit className="h-3.5 w-3.5" />
                                </Button>
                                <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive" onClick={() => onDeleteTask(task.id)}>
                                  <FiTrash2 className="h-3.5 w-3.5" />
                                </Button>
                              </div>
                            </div>

                            {/* Expanded section */}
                            {isExpanded && (
                              <div className="mt-3 pt-3 border-t border-border space-y-3">
                                {task.description && (
                                  <p className="text-sm text-muted-foreground">{task.description}</p>
                                )}
                                {totalSubs > 0 && (
                                  <div className="space-y-1.5">
                                    <p className="text-xs font-medium text-muted-foreground">Subtasks</p>
                                    {safeSubtasks.map((sub) => (
                                      <div key={sub.id} className="flex items-center gap-2">
                                        <Checkbox
                                          checked={sub.completed}
                                          onCheckedChange={() => onToggleSubtask(task.id, sub.id)}
                                          className="h-3.5 w-3.5"
                                        />
                                        <span className={cn('text-xs', sub.completed && 'line-through text-muted-foreground')}>{sub.title}</span>
                                      </div>
                                    ))}
                                  </div>
                                )}
                                <div className="flex items-center gap-2">
                                  <Input
                                    value={newSubtask}
                                    onChange={(e) => setNewSubtask(e.target.value)}
                                    placeholder="Add subtask..."
                                    className="h-7 text-xs flex-1"
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter' && newSubtask.trim()) {
                                        onAddSubtask(task.id, newSubtask.trim())
                                        setNewSubtask('')
                                      }
                                    }}
                                  />
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-7 w-7"
                                    onClick={() => {
                                      if (newSubtask.trim()) {
                                        onAddSubtask(task.id, newSubtask.trim())
                                        setNewSubtask('')
                                      }
                                    }}
                                  >
                                    <FiPlus className="h-3.5 w-3.5" />
                                  </Button>
                                </div>
                              </div>
                            )}
                          </CardContent>
                        </Card>
                      )
                    })}
                  </div>
                </CollapsibleContent>
              </Collapsible>
            ))
          )}
        </div>
      </ScrollArea>

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editingTask ? 'Edit Task' : 'Create New Task'}</DialogTitle>
            <DialogDescription>
              {editingTask ? 'Update task details below.' : 'Fill in the task details below.'}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div>
              <Label className="text-xs font-medium">Title *</Label>
              <Input
                value={formData.title}
                onChange={(e) => setFormData((prev) => ({ ...prev, title: e.target.value }))}
                placeholder="Task title"
                className="mt-1 h-9 text-sm"
              />
            </div>
            <div>
              <Label className="text-xs font-medium">Description</Label>
              <Textarea
                value={formData.description}
                onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
                placeholder="Optional description..."
                className="mt-1 text-sm"
                rows={3}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs font-medium">Priority</Label>
                <Select value={formData.priority} onValueChange={(v) => setFormData((prev) => ({ ...prev, priority: v as 'high' | 'medium' | 'low' }))}>
                  <SelectTrigger className="mt-1 h-9 text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="low">Low</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs font-medium">Due Date</Label>
                <Input
                  type="date"
                  value={formData.dueDate}
                  onChange={(e) => setFormData((prev) => ({ ...prev, dueDate: e.target.value }))}
                  className="mt-1 h-9 text-sm"
                />
              </div>
            </div>
            <div>
              <Label className="text-xs font-medium">Category</Label>
              <Select value={formData.category} onValueChange={(v) => setFormData((prev) => ({ ...prev, category: v, newCategory: '' }))}>
                <SelectTrigger className="mt-1 h-9 text-sm">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {safeCategories.map((c) => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                  <SelectItem value="__new__">+ New category</SelectItem>
                </SelectContent>
              </Select>
              {formData.category === '__new__' && (
                <Input
                  value={formData.newCategory}
                  onChange={(e) => setFormData((prev) => ({ ...prev, newCategory: e.target.value }))}
                  placeholder="New category name"
                  className="mt-1 h-9 text-sm"
                />
              )}
            </div>
            <div>
              <Label className="text-xs font-medium">Subtasks</Label>
              <div className="space-y-1 mt-1">
                {formSubtasks.map((s, i) => (
                  <div key={i} className="flex items-center gap-2 text-xs bg-muted rounded px-2 py-1.5">
                    <span className="flex-1">{s}</span>
                    <button onClick={() => setFormSubtasks((prev) => prev.filter((_, j) => j !== i))} className="text-muted-foreground hover:text-destructive">
                      <FiX className="h-3 w-3" />
                    </button>
                  </div>
                ))}
                <div className="flex gap-2">
                  <Input
                    value={subtaskInput}
                    onChange={(e) => setSubtaskInput(e.target.value)}
                    placeholder="Add subtask..."
                    className="h-8 text-xs flex-1"
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addFormSubtask() } }}
                  />
                  <Button variant="outline" size="sm" onClick={addFormSubtask} className="h-8 text-xs">
                    <FiPlus className="h-3 w-3" />
                  </Button>
                </div>
              </div>
            </div>
          </div>
          <DialogFooter className="gap-2">
            {editingTask && (
              <Button variant="destructive" size="sm" onClick={() => { onDeleteTask(editingTask.id); setDialogOpen(false) }}>
                Delete
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button size="sm" onClick={handleSaveTask} disabled={!formData.title.trim()}>
              {editingTask ? 'Save Changes' : 'Create Task'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
