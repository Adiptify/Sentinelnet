'use client'

import React from 'react'
import { useStore } from '../../store'
import { Shield, ShieldAlert, X, AlertTriangle } from 'lucide-react'
import { CanaryType } from '../../types'

const CANARY_LABELS: Record<CanaryType, string> = {
  credential: 'Fake Credentials File',
  ssh_key: 'Decoy SSH Key',
  api_key: 'Fake Cloud API Key',
  mqtt: 'Fake MQTT Topic credentials',
  url: 'Fake Web Admin URL',
  config_file: 'Honey Configuration File',
}

const CANARY_ICONS: Record<CanaryType, any> = {
  credential: ShieldAlert,
  ssh_key: ShieldAlert,
  api_key: ShieldAlert,
  mqtt: ShieldAlert,
  url: Shield,
  config_file: Shield,
}

export function AlertsPanel() {
  const { alerts, dismissAlert, pushToast } = useStore()

  const handleDismiss = (id: string) => {
    dismissAlert(id)
    pushToast('Alert dismissed', 'INFO')
  }

  const formatTime = (ts: number) => {
    const d = new Date(ts)
    return d.toLocaleTimeString()
  }

  if (alerts.length === 0) {
    return (
      <div className="w-full h-full flex items-center justify-center text-xs text-gray-500 p-4 text-center">
        No alerts yet. Deploy canary tokens and start a simulation to verify threat detection.
      </div>
    )
  }

  return (
    <div className="w-full h-full overflow-y-auto bg-[#0A1628] p-2 space-y-2">
      {alerts.map((alert) => {
        const Icon = CANARY_ICONS[alert.canary_type] || AlertTriangle
        const isDismissed = alert.dismissed

        return (
          <div
            key={alert.id}
            className={`flex items-center gap-3 p-3 rounded-lg border transition-all ${
              isDismissed
                ? 'bg-navy/20 border-border/20 opacity-50'
                : 'bg-red-500/5 border-red-500/30 threat-pulse shadow-md shadow-red-950/20'
            }`}
          >
            <div
              className={`p-1.5 rounded-full ${
                isDismissed ? 'bg-[var(--color-surface)] text-gray-400' : 'bg-red-500/10 text-red-400'
              }`}
            >
              <Icon size={16} />
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span
                  className={`font-semibold text-xs truncate ${
                    isDismissed ? 'text-gray-500' : 'text-red-400'
                  }`}
                >
                  Canary Triggered: {CANARY_LABELS[alert.canary_type]}
                </span>
                {!isDismissed && (
                  <span className="bg-red-500/20 text-red-400 font-bold text-[9px] px-1.5 py-0.5 rounded uppercase tracking-wider border border-red-500/30">
                    Active
                  </span>
                )}
              </div>
              <p className="text-[10px] text-gray-400 mt-0.5">
                Device: <span className="font-semibold text-gray-300">{alert.device_label}</span> •{' '}
                <span className="font-mono text-gray-500">{formatTime(alert.timestamp)}</span>
              </p>
            </div>

            {!isDismissed && (
              <button
                onClick={() => handleDismiss(alert.id)}
                className="p-1 rounded bg-[var(--color-surface)] text-gray-400 hover:bg-navy hover:text-white transition-colors"
                title="Dismiss alert"
              >
                <X size={14} />
              </button>
            )}
          </div>
        )
      })}
    </div>
  )
}

export default AlertsPanel
