'use client'

import React from 'react'
import { createPortal } from 'react-dom'
import { useStore } from '../../store'
import { X, AlertCircle, Info, ShieldAlert } from 'lucide-react'
import { Severity } from '../../types'

const ICONS: Record<Severity, any> = {
  INFO: Info,
  WARNING: AlertCircle,
  CRITICAL: ShieldAlert,
}

const BG_COLORS: Record<Severity, string> = {
  INFO: 'bg-teal-950/90 border-teal-500/30 text-teal-200',
  WARNING: 'bg-amber-950/90 border-amber-500/30 text-amber-200',
  CRITICAL: 'bg-red-950/95 border-red-500/30 text-red-200 threat-pulse border-2',
}

interface ToastItemProps {
  id: string
  message: string
  severity: Severity
  duration: number
}

function ToastItem({ id, message, severity, duration }: ToastItemProps) {
  const { removeToast } = useStore()
  const timerRef = React.useRef<number | null>(null)
  const [remaining, setRemaining] = React.useState(duration)
  const startRef = React.useRef(Date.now())

  const Icon = ICONS[severity] || Info

  const startTimer = () => {
    startRef.current = Date.now()
    timerRef.current = window.setTimeout(() => {
      removeToast(id)
    }, remaining)
  }

  const pauseTimer = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
      setRemaining((prev) => prev - (Date.now() - startRef.current))
    }
  }

  React.useEffect(() => {
    startTimer()
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [id])

  return (
    <div
      onMouseEnter={pauseTimer}
      onMouseLeave={startTimer}
      className={`w-80 p-3 rounded-lg border shadow-2xl flex gap-3 items-start select-none glass ${BG_COLORS[severity]}`}
    >
      <div className="shrink-0 mt-0.5">
        <Icon size={16} />
      </div>
      <div className="flex-1 text-xs leading-normal">
        <span className="font-bold block uppercase tracking-wider text-[9px] mb-0.5 opacity-80">
          {severity === 'CRITICAL' ? '⚠️ Canary Triggered' : severity}
        </span>
        {message}
      </div>
      <button
        onClick={() => removeToast(id)}
        className="p-0.5 rounded text-white/50 hover:text-white transition-colors cursor-pointer"
      >
        <X size={12} />
      </button>
    </div>
  )
}

export function ToastPortal() {
  const { toasts } = useStore()
  const [mounted, setMounted] = React.useState(false)

  React.useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted) return null

  const visibleToasts = toasts.slice(0, 4)

  return createPortal(
    <div className="fixed top-16 right-4 z-[9999] flex flex-col gap-2 pointer-events-auto">
      {visibleToasts.map((toast) => (
        <ToastItem key={toast.id} {...toast} />
      ))}
    </div>,
    document.body
  )
}

export default ToastPortal
