'use client'

import React, { useState, useEffect, useRef, FormEvent } from 'react'
import { useStore } from '../../store'
import { AIMessage } from '../../types'
import { Send, Sparkles, AlertTriangle } from 'lucide-react'
import offlineAnswers from '../../lib/offline_answers.json'

const API_TIMEOUT = 10000 // 10s

export function AIAssistant() {
  const {
    events,
    alerts,
    topology,
    aiMessages,
    aiOfflineMode,
    aiLoading,
    activeScenario,
    appendAIMessage,
    setAIOfflineMode,
    setAILoading,
  } = useStore()

  const [input, setInput] = useState('')
  const [retryTimer, setRetryTimer] = useState<number | null>(null)
  const messagesEndRef = useRef<HTMLDivElement | null>(null)

  // Auto-scroll on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [aiMessages, aiLoading, retryTimer])

  // Get active scenario key or map appropriately
  const getScenarioKey = () => {
    // SCENARIO_KEY_MAP style
    if (activeScenario.includes('credential') || activeScenario.includes('theft') || activeScenario.includes('ransomware')) {
      return 'credential_harvesting'
    }
    if (activeScenario.includes('mqtt')) {
      return 'mqtt_abuse'
    }
    if (activeScenario.includes('move') || activeScenario.includes('lateral')) {
      return 'lateral_movement'
    }
    return 'credential_harvesting' // default fallback
  }

  // Get last triggered device label
  const getDeviceLabel = () => {
    if (alerts.length > 0) {
      // Find first undismissed or most recent alert
      const activeAlert = alerts.find((a) => !a.dismissed) || alerts[0]
      return activeAlert.device_label
    }
    return 'the device'
  }

  const deviceLabel = getDeviceLabel()

  // Suggestion chips configurations
  const chips = [
    `Why was ${deviceLabel} isolated?`,
    `Which canary was most effective?`,
    `How did the attacker move laterally?`,
    `What should be done to prevent this?`,
  ]

  const getOfflineKey = (question: string): 'why_isolated' | 'most_effective' | 'how_lateral' | 'prevention' => {
    const q = question.toLowerCase()
    if (q.includes('isolat')) return 'why_isolated'
    if (q.includes('effective')) return 'most_effective'
    if (q.includes('lateral')) return 'how_lateral'
    return 'prevention'
  }

  const getOfflineAnswer = (question: string) => {
    const scenario = getScenarioKey() as keyof typeof offlineAnswers
    const key = getOfflineKey(question)
    const answers = offlineAnswers[scenario] || offlineAnswers.credential_harvesting
    return answers[key] || answers.prevention
  }

  const executeSend = async (question: string) => {
    if (!question.trim() || aiLoading) return

    // 1. Add user message to store
    appendAIMessage({ role: 'user', content: question, offline: false })
    setInput('')
    setAILoading(true)

    // 2. Fetch context
    const context = {
      events: events.slice(0, 50),
      alerts,
      topology,
    }

    const scenario = getScenarioKey()

    const triggerOfflineFallback = () => {
      const answer = getOfflineAnswer(question)
      appendAIMessage({ role: 'assistant', content: answer, offline: true })
      setAIOfflineMode(true)
      setAILoading(false)
    }

    // Call API with timeout
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), API_TIMEOUT)

    try {
      const response = await fetch('/api/ai/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question,
          context,
          scenario_id: activeScenario || scenario,
        }),
        signal: controller.signal,
      })

      clearTimeout(timeoutId)

      if (response.status === 200) {
        const data = await response.json()
        if (data.offline) setAIOfflineMode(true)
        appendAIMessage({
          role: 'assistant',
          content: data.answer,
          offline: !!data.offline,
        })
        setAILoading(false)
      } else if (response.status === 429) {
        // Handle 429 RateLimit by waiting 5s and retrying once
        let sec = 5
        setRetryTimer(sec)

        const interval = setInterval(() => {
          sec -= 1
          if (sec > 0) {
            setRetryTimer(sec)
          } else {
            clearInterval(interval)
            setRetryTimer(null)
          }
        }, 1000)

        await new Promise((resolve) => setTimeout(resolve, 5000))

        // Retry
        const retryController = new AbortController()
        const retryTimeoutId = setTimeout(() => retryController.abort(), API_TIMEOUT)

        try {
          const retryRes = await fetch('/api/ai/query', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              question,
              context,
              scenario_id: activeScenario || scenario,
            }),
            signal: retryController.signal,
          })
          clearTimeout(retryTimeoutId)

          if (retryRes.status === 200) {
            const data = await retryRes.json()
            if (data.offline) setAIOfflineMode(true)
            appendAIMessage({
              role: 'assistant',
              content: data.answer,
              offline: !!data.offline,
            })
            setAILoading(false)
          } else {
            triggerOfflineFallback()
          }
        } catch {
          clearTimeout(retryTimeoutId)
          triggerOfflineFallback()
        }
      } else {
        triggerOfflineFallback()
      }
    } catch (err) {
      clearTimeout(timeoutId)
      triggerOfflineFallback()
    }
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    executeSend(input)
  }

  const hasEvents = events.length > 0

  return (
    <div className="w-full h-full flex flex-col bg-[#0A1628] text-xs">
      {/* Offline Banner */}
      {aiOfflineMode && (
        <div className="w-full bg-amber-500/10 border-b border-amber-500/20 text-amber-400 p-2 flex items-center gap-1.5 font-medium shrink-0">
          <AlertTriangle size={14} className="shrink-0" />
          <span>AI Assistant: offline fallback mode active</span>
        </div>
      )}

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {aiMessages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center text-gray-500 p-4 space-y-2">
            <div className="p-2.5 rounded-full bg-teal-500/10 text-teal-400">
              <Sparkles size={20} />
            </div>
            <p className="font-semibold text-gray-400">Home SOC Copilot</p>
            <p className="text-[10px] text-gray-600 max-w-[200px]">
              Ask questions about device isolation, compromise indicators, or threat vectors.
            </p>
          </div>
        ) : (
          aiMessages.map((msg, i) => (
            <div
              key={i}
              className={`flex flex-col max-w-[85%] ${
                msg.role === 'user' ? 'ml-auto items-end' : 'mr-auto items-start'
              }`}
            >
              <div
                className={`p-2.5 rounded-xl text-xs leading-relaxed whitespace-pre-wrap ${
                  msg.role === 'user'
                    ? 'bg-teal-500/10 text-teal-200 rounded-br-none border border-teal-500/20'
                    : 'bg-[var(--color-surface)] text-gray-300 rounded-bl-none border border-border/50'
                }`}
              >
                {msg.content}
              </div>
              {msg.role === 'assistant' && msg.offline && (
                <span className="text-[9px] italic text-gray-500 mt-1 pl-1">(offline answer)</span>
              )}
            </div>
          ))
        )}

        {aiLoading && (
          <div className="flex flex-col mr-auto items-start max-w-[85%]">
            <div className="p-2.5 rounded-xl bg-[var(--color-surface)] text-gray-400 rounded-bl-none border border-border/50 flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-teal-400 animate-bounce" style={{ animationDelay: '0ms' }} />
              <div className="w-1.5 h-1.5 rounded-full bg-teal-400 animate-bounce" style={{ animationDelay: '150ms' }} />
              <div className="w-1.5 h-1.5 rounded-full bg-teal-400 animate-bounce" style={{ animationDelay: '300ms' }} />
              {retryTimer !== null && (
                <span className="text-[9px] text-gray-500">Queued: retrying in {retryTimer}s...</span>
              )}
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Suggestion Chips */}
      {hasEvents && (
        <div className="px-3 py-1.5 bg-[var(--color-surface)]/40 border-t border-border/10 shrink-0">
          <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            {chips.map((chip, idx) => (
              <button
                key={idx}
                onClick={() => executeSend(chip)}
                disabled={aiLoading}
                className="bg-[var(--color-surface)] hover:bg-navy border border-border/40 text-gray-400 hover:text-teal-400 rounded-full px-3 py-1 text-[10px] whitespace-nowrap transition-colors cursor-pointer shrink-0 disabled:opacity-50"
              >
                {chip}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input Form */}
      <form
        onSubmit={handleSubmit}
        className="p-3 bg-[var(--color-surface)] border-t border-border/40 flex items-center gap-2 shrink-0"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={!hasEvents || aiLoading}
          placeholder={hasEvents ? 'Ask about the compromise event...' : 'Start simulation to ask questions.'}
          className="flex-1 bg-navy/60 border border-border/80 focus:border-teal-500 rounded-lg px-3 py-2 text-xs text-gray-200 placeholder-gray-600 focus:outline-none transition-colors disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={!hasEvents || aiLoading || !input.trim()}
          className="p-2 rounded-lg bg-teal-500/10 hover:bg-teal-500/20 text-teal-400 hover:text-teal-300 border border-teal-500/30 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Send size={14} />
        </button>
      </form>
    </div>
  )
}

export default AIAssistant
