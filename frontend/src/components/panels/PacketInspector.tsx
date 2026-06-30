'use client'

import React from 'react'
import { useStore } from '../../store'

export function PacketInspector() {
  const { selectedPacket } = useStore()

  if (!selectedPacket) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center text-xs text-gray-500 p-6 text-center">
        <p>No packet selected.</p>
        <p className="mt-1 text-[10px] text-gray-600">Click a row in the Timeline to inspect full payload.</p>
      </div>
    )
  }

  const formatTime = (ts: number) => {
    const d = new Date(ts)
    return d.toISOString()
  }

  return (
    <div className="w-full h-full overflow-y-auto bg-[#0A1628] p-3 space-y-3">
      <h3 className="text-xs font-bold text-gray-400 border-b border-border/30 pb-1.5 uppercase tracking-wider">
        Packet Inspector
      </h3>

      <div className="space-y-3">
        <div>
          <label className="text-gray-400 text-[10px] uppercase font-semibold block">Event Type</label>
          <span className="text-white text-sm font-semibold">{selectedPacket.event}</span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-gray-400 text-[10px] uppercase font-semibold block">Source IP/ID</label>
            <span className="text-gray-300 text-xs font-mono break-all">{selectedPacket.source}</span>
          </div>
          <div>
            <label className="text-gray-400 text-[10px] uppercase font-semibold block">Target IP/ID</label>
            <span className="text-gray-300 text-xs font-mono break-all">{selectedPacket.target}</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-gray-400 text-[10px] uppercase font-semibold block">Protocol</label>
            <span className="text-teal-400 text-xs font-mono uppercase font-bold">{selectedPacket.protocol}</span>
          </div>
          <div>
            <label className="text-gray-400 text-[10px] uppercase font-semibold block">Severity</label>
            <span
              className={`text-xs font-mono uppercase font-bold ${
                selectedPacket.severity === 'CRITICAL'
                  ? 'text-red-400 threat-pulse'
                  : selectedPacket.severity === 'WARNING'
                  ? 'text-amber-400'
                  : 'text-teal-400'
              }`}
            >
              {selectedPacket.severity}
            </span>
          </div>
        </div>

        <div>
          <label className="text-gray-400 text-[10px] uppercase font-semibold block">Attack Context</label>
          <span className="text-gray-300 text-xs font-mono capitalize">
            {selectedPacket.attack_type || 'None'}
          </span>
        </div>

        <div>
          <label className="text-gray-400 text-[10px] uppercase font-semibold block">Canary Trigger ID</label>
          <span className="text-gray-300 text-xs font-mono break-all">
            {selectedPacket.canary_id || 'None'}
          </span>
        </div>

        <div>
          <label className="text-gray-400 text-[10px] uppercase font-semibold block">Timestamp</label>
          <span className="text-gray-300 text-xs font-mono">{formatTime(selectedPacket.time_ms)}</span>
        </div>

        <div>
          <label className="text-gray-400 text-[10px] uppercase font-semibold block mb-1">Payload Preview</label>
          <pre className="text-teal-400 bg-navy/80 p-2.5 rounded border border-border/40 text-[10px] font-mono whitespace-pre-wrap break-all max-h-[150px] overflow-y-auto">
            {selectedPacket.payload_preview || 'No payload data.'}
          </pre>
        </div>
      </div>
    </div>
  )
}

export default PacketInspector
