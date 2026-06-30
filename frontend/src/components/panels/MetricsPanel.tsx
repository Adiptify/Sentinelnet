'use client'

import React from 'react'
import { useStore } from '../../store'

export function MetricsPanel() {
  const { topology } = useStore()
  const devices = topology.devices || []

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'healthy':
        return 'bg-[var(--color-healthy)]'
      case 'suspicious':
        return 'bg-[var(--color-suspicious)]'
      case 'compromised':
        return 'bg-[var(--color-compromised)]'
      case 'isolated':
        return 'bg-[var(--color-isolated)]'
      default:
        return 'bg-gray-500'
    }
  }

  if (devices.length === 0) {
    return (
      <div className="w-full h-full flex items-center justify-center text-xs text-gray-500 p-4">
        No devices on the network.
      </div>
    )
  }

  return (
    <div className="w-full h-full overflow-y-auto bg-[#0A1628] p-3 space-y-3">
      <h3 className="text-xs font-bold text-gray-400 border-b border-border/30 pb-1.5 uppercase tracking-wider">
        Device System Metrics
      </h3>
      <div className="grid grid-cols-1 gap-2.5">
        {devices.map((device) => {
          const { cpu, ram, pktSent, pktRecv } = device.metrics || { cpu: 0, ram: 0, pktSent: 0, pktRecv: 0 }

          return (
            <div
              key={device.id}
              className="bg-[var(--color-surface)] border border-border/50 rounded-lg p-3 space-y-2 text-xs"
            >
              {/* Header */}
              <div className="flex items-center justify-between">
                <span className="font-semibold text-gray-200 truncate pr-2 max-w-[150px]">
                  {device.label}
                </span>
                <div className="flex items-center gap-1.5">
                  <div className={`w-1.5 h-1.5 rounded-full ${getStatusColor(device.status)}`} />
                  <span className="text-[10px] text-gray-400 capitalize font-medium">
                    {device.status}
                  </span>
                </div>
              </div>

              {/* Progress bars */}
              <div className="space-y-1.5">
                <div>
                  <div className="flex justify-between text-[10px] text-gray-400 mb-0.5">
                    <span>CPU Usage</span>
                    <span>{Math.round(cpu)}%</span>
                  </div>
                  <div className="w-full bg-navy h-1.5 rounded-full overflow-hidden border border-border/20">
                    <div
                      className="bg-teal-500 h-full rounded-full transition-all duration-500"
                      style={{ width: `${Math.min(100, Math.max(0, cpu))}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-[10px] text-gray-400 mb-0.5">
                    <span>RAM Usage</span>
                    <span>{Math.round(ram)}%</span>
                  </div>
                  <div className="w-full bg-navy h-1.5 rounded-full overflow-hidden border border-border/20">
                    <div
                      className="bg-teal-500 h-full rounded-full transition-all duration-500"
                      style={{ width: `${Math.min(100, Math.max(0, ram))}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Packets */}
              <div className="flex justify-between items-center text-[10px] text-gray-400 border-t border-navy/50 pt-2 font-mono">
                <div>
                  Sent: <span className="text-teal-400 font-semibold">{pktSent}</span>
                </div>
                <div>
                  Recv: <span className="text-teal-400 font-semibold">{pktRecv}</span>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default MetricsPanel
