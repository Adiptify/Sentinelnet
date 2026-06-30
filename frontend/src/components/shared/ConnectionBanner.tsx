'use client'

import React, { useEffect, useState } from 'react'
import { useStore } from '../../store'
import { AlertTriangle, RefreshCw } from 'lucide-react'

// We will import socket from our useSocket hook to check connection retry counts
let globalSocket: any = null

export function setGlobalSocketInstance(s: any) {
  globalSocket = s
}

export function ConnectionBanner() {
  const { wsConnected } = useStore()
  const [reconnectAttempts, setReconnectAttempts] = useState(0)

  useEffect(() => {
    if (wsConnected) {
      setReconnectAttempts(0)
      return
    }

    const interval = setInterval(() => {
      if (globalSocket) {
        // socket.io-client tracks reconnect attempts under backoff.attempts
        const attempts = globalSocket.io?.backoff?.attempts || 0
        setReconnectAttempts(attempts)
      }
    }, 1000)

    return () => clearInterval(interval)
  }, [wsConnected])

  const handleRetry = () => {
    if (globalSocket) {
      setReconnectAttempts(0)
      globalSocket.connect()
    }
  }

  if (wsConnected) return null

  const isFailed = reconnectAttempts >= 5

  return (
    <div
      className={`fixed top-0 left-0 right-0 z-[9999] h-10 px-4 flex items-center justify-between text-xs font-semibold select-none ${
        isFailed ? 'bg-red-600 text-white' : 'bg-amber-500 text-navy'
      }`}
    >
      <div className="flex items-center gap-2">
        <AlertTriangle size={15} className={isFailed ? 'animate-bounce' : 'animate-pulse'} />
        <span>
          {isFailed
            ? 'Unable to reach server. Check your network.'
            : `Connection lost. Reconnecting... (Attempt ${reconnectAttempts})`}
        </span>
      </div>

      {isFailed && (
        <button
          onClick={handleRetry}
          className="flex items-center gap-1 bg-white/20 hover:bg-white/30 text-white rounded px-2.5 py-1 transition-colors cursor-pointer border border-white/20"
        >
          <RefreshCw size={12} />
          Retry Connection
        </button>
      )}
    </div>
  )
}

export default ConnectionBanner
