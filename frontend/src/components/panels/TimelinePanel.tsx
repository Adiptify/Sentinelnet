'use client'

import React, { useRef, useEffect, useState } from 'react'
import { FixedSizeList as List } from 'react-window'
import { useStore } from '../../store'
import { SimEvent, Severity } from '../../types'

const SEVERITY_STYLE: Record<Severity, string> = {
  INFO: 'bg-teal-500/10 text-teal-400 border-teal-500/30',
  WARNING: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
  CRITICAL: 'bg-red-500/10 text-red-400 border-red-500/30 threat-pulse border',
}

export function TimelinePanel() {
  const { events, setSelectedPacket, highlightPath, selectedPacket } = useStore()
  const containerRef = useRef<HTMLDivElement | null>(null)
  const [dimensions, setDimensions] = useState({ height: 180, width: 800 })

  useEffect(() => {
    if (!containerRef.current) return
    const resizeObserver = new ResizeObserver((entries) => {
      for (let entry of entries) {
        setDimensions({
          height: entry.contentRect.height || 180,
          width: entry.contentRect.width || 800,
        })
      }
    })
    resizeObserver.observe(containerRef.current)
    return () => resizeObserver.disconnect()
  }, [])

  const formatTime = (timeMs: number) => {
    const date = new Date(timeMs)
    const hh = String(date.getHours()).padStart(2, '0')
    const mm = String(date.getMinutes()).padStart(2, '0')
    const ss = String(date.getSeconds()).padStart(2, '0')
    const ms = String(date.getMilliseconds()).padStart(3, '0')
    return `${hh}:${mm}:${ss}.${ms}`
  }

  const Row = ({ index, style }: { index: number; style: React.CSSProperties }) => {
    const event = events[index]
    if (!event) return null

    const isSelected = selectedPacket?.id === event.id

    const handleClick = () => {
      setSelectedPacket(event)
      highlightPath(event.source, event.target)
    }

    return (
      <div
        style={style}
        onClick={handleClick}
        className={`flex items-center gap-4 px-4 py-2 border-b border-navy/30 cursor-pointer transition-colors text-xs ${
          isSelected ? 'bg-teal-500/10 text-white font-medium border-l-2 border-l-teal-500' : 'hover:bg-navy/40 text-gray-400'
        }`}
      >
        <span
          className={`px-2 py-0.5 rounded text-[10px] font-bold border uppercase tracking-wider ${
            SEVERITY_STYLE[event.severity]
          }`}
        >
          {event.severity}
        </span>
        <span className="font-mono text-gray-500">{formatTime(event.time_ms)}</span>
        <span className="font-semibold text-gray-300 min-w-[120px]">{event.event}</span>
        <span className="font-mono text-gray-400 flex-1 truncate">
          {event.source} <span className="text-teal-400">→</span> {event.target}
        </span>
        {event.protocol && (
          <span className="px-1.5 py-0.5 rounded font-mono text-[9px] bg-navy border border-border/50 text-gray-400 uppercase">
            {event.protocol}
          </span>
        )}
      </div>
    )
  }

  if (events.length === 0) {
    return (
      <div className="w-full h-full flex items-center justify-center text-xs text-gray-500">
        Start a simulation to see events in the timeline.
      </div>
    )
  }

  return (
    <div ref={containerRef} className="w-full h-full min-h-[120px] overflow-hidden bg-[#0A1628]">
      <List
        height={dimensions.height}
        itemCount={events.length}
        itemSize={48}
        width="100%"
      >
        {Row}
      </List>
    </div>
  )
}

export default TimelinePanel
