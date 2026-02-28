'use client'

import React, { useState, useRef, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Badge } from '@/components/ui/badge'
import { callAIAgent } from '@/lib/aiAgent'
import { cn } from '@/lib/utils'
import { FiX, FiSend, FiUser, FiMessageSquare } from 'react-icons/fi'
import { HiOutlineSparkles } from 'react-icons/hi'
import { BiBot } from 'react-icons/bi'
import { CgSpinner } from 'react-icons/cg'

const AGENT_ID = '69a27c03d56a3c78b8262a39'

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

interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: string
  action?: AgentAction
}

interface ChatPanelProps {
  isOpen: boolean
  onClose: () => void
  onAction: (action: AgentAction) => void
}

const QUICK_ACTIONS = [
  { label: 'Add a task', prompt: 'Create a new task called "Review weekly report" with high priority, category "Work", due tomorrow' },
  { label: 'Show overdue', prompt: 'Show me all overdue tasks' },
  { label: 'Filter high priority', prompt: 'Filter tasks by high priority' },
  { label: 'List all tasks', prompt: 'List all my active tasks' },
]

export default function ChatPanel({ isOpen, onClose, onAction }: ChatPanelProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages])

  const handleSend = async (messageText?: string) => {
    const text = messageText ?? input.trim()
    if (!text || loading) return

    const userMsg: ChatMessage = {
      id: Date.now().toString(36) + Math.random().toString(36).substr(2, 4),
      role: 'user',
      content: text,
      timestamp: new Date().toISOString(),
    }
    setMessages((prev) => [...prev, userMsg])
    setInput('')
    setLoading(true)
    setError(null)

    try {
      const result = await callAIAgent(text, AGENT_ID)

      if (result.success && result?.response?.status === 'success') {
        const agentData = result?.response?.result
        const action = agentData?.action ?? 'general_response'
        const msg = agentData?.message ?? result?.response?.message ?? 'Done.'
        const taskData = agentData?.task_data
        const filterCriteria = agentData?.filter_criteria

        const agentAction: AgentAction = {
          action,
          message: msg,
          task_data: taskData,
          filter_criteria: filterCriteria,
        }

        const assistantMsg: ChatMessage = {
          id: Date.now().toString(36) + Math.random().toString(36).substr(2, 4),
          role: 'assistant',
          content: msg,
          timestamp: new Date().toISOString(),
          action: agentAction,
        }
        setMessages((prev) => [...prev, assistantMsg])

        // Auto-execute action
        if (action && action !== 'general_response') {
          onAction(agentAction)
        }
      } else {
        const errMsg = result?.response?.message ?? result?.error ?? 'Something went wrong'
        setError(errMsg)
        const errorAssistantMsg: ChatMessage = {
          id: Date.now().toString(36) + Math.random().toString(36).substr(2, 4),
          role: 'assistant',
          content: `Sorry, I encountered an error: ${errMsg}`,
          timestamp: new Date().toISOString(),
        }
        setMessages((prev) => [...prev, errorAssistantMsg])
      }
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'Network error'
      setError(errMsg)
    } finally {
      setLoading(false)
    }
  }

  const getActionBadge = (action?: string) => {
    if (!action || action === 'general_response') return null
    const labels: Record<string, string> = {
      create_task: 'Created',
      update_task: 'Updated',
      delete_task: 'Deleted',
      complete_task: 'Completed',
      filter_tasks: 'Filtered',
      add_subtask: 'Subtask Added',
      list_tasks: 'Listed',
    }
    return (
      <Badge variant="secondary" className="text-[10px] mt-1">
        {labels[action] ?? action}
      </Badge>
    )
  }

  if (!isOpen) return null

  return (
    <div className="flex flex-col w-80 lg:w-96 bg-card border-l border-border h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
        <div className="flex items-center gap-2">
          <div className="h-7 w-7 rounded-full bg-primary/10 flex items-center justify-center">
            <BiBot className="h-4 w-4 text-primary" />
          </div>
          <div>
            <h3 className="text-sm font-semibold tracking-tight text-foreground">AI Assistant</h3>
            <p className="text-[11px] text-muted-foreground">Task management helper</p>
          </div>
        </div>
        <Button variant="ghost" size="icon" onClick={onClose} className="h-7 w-7">
          <FiX className="h-4 w-4" />
        </Button>
      </div>

      {/* Messages */}
      <ScrollArea className="flex-1 px-3 py-3">
        <div ref={scrollRef} className="space-y-3">
          {messages.length === 0 && (
            <div className="text-center py-8 space-y-3">
              <div className="mx-auto h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
                <HiOutlineSparkles className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-sm font-medium text-foreground">How can I help?</p>
                <p className="text-xs text-muted-foreground mt-1">Ask me to create, filter, or manage your tasks</p>
              </div>
              <div className="space-y-2 mt-4">
                {QUICK_ACTIONS.map((qa) => (
                  <button
                    key={qa.label}
                    onClick={() => handleSend(qa.prompt)}
                    className="w-full text-left px-3 py-2 rounded-lg border border-border text-xs text-foreground hover:bg-muted transition-colors"
                  >
                    <span className="flex items-center gap-2">
                      <FiMessageSquare className="h-3 w-3 text-muted-foreground" />
                      {qa.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg) => (
            <div
              key={msg.id}
              className={cn(
                'flex gap-2',
                msg.role === 'user' ? 'justify-end' : 'justify-start'
              )}
            >
              {msg.role === 'assistant' && (
                <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <BiBot className="h-3.5 w-3.5 text-primary" />
                </div>
              )}
              <div
                className={cn(
                  'max-w-[80%] rounded-xl px-3 py-2 text-sm',
                  msg.role === 'user'
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted text-foreground'
                )}
              >
                <p className="whitespace-pre-wrap">{msg.content}</p>
                {msg.role === 'assistant' && getActionBadge(msg.action?.action)}
              </div>
              {msg.role === 'user' && (
                <div className="h-6 w-6 rounded-full bg-secondary flex items-center justify-center flex-shrink-0 mt-0.5">
                  <FiUser className="h-3.5 w-3.5 text-secondary-foreground" />
                </div>
              )}
            </div>
          ))}

          {loading && (
            <div className="flex gap-2 justify-start">
              <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                <BiBot className="h-3.5 w-3.5 text-primary" />
              </div>
              <div className="bg-muted rounded-xl px-3 py-2 text-sm text-muted-foreground flex items-center gap-2">
                <CgSpinner className="h-3.5 w-3.5 animate-spin" />
                Thinking...
              </div>
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Quick actions after conversation starts */}
      {messages.length > 0 && !loading && (
        <div className="px-3 py-2 border-t border-border flex gap-1.5 flex-wrap">
          {QUICK_ACTIONS.slice(0, 3).map((qa) => (
            <button
              key={qa.label}
              onClick={() => handleSend(qa.prompt)}
              className="text-[10px] px-2 py-1 rounded-md border border-border text-muted-foreground hover:bg-muted transition-colors"
            >
              {qa.label}
            </button>
          ))}
        </div>
      )}

      {/* Input */}
      <div className="px-3 py-3 border-t border-border">
        {error && (
          <p className="text-xs text-destructive mb-2">{error}</p>
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault()
            handleSend()
          }}
          className="flex gap-2"
        >
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about your tasks..."
            className="text-sm h-9"
            disabled={loading}
          />
          <Button
            type="submit"
            size="icon"
            className="h-9 w-9 flex-shrink-0"
            disabled={loading || !input.trim()}
          >
            {loading ? (
              <CgSpinner className="h-4 w-4 animate-spin" />
            ) : (
              <FiSend className="h-4 w-4" />
            )}
          </Button>
        </form>
      </div>
    </div>
  )
}
