'use client'

import React from 'react'
import { useStore } from '../../store'
import { CanaryType } from '../../types'
import { ShieldCheck, ShieldAlert } from 'lucide-react'

const CANARIES: { type: CanaryType; label: string; desc: string }[] = [
  { type: 'credential', label: 'Credential File', desc: 'admin.txt, passwords.txt' },
  { type: 'ssh_key', label: 'SSH Key', desc: 'id_rsa, backup_key.pem' },
  { type: 'api_key', label: 'API Key', desc: 'AZURE_API_KEY, MQTT_SECRET' },
  { type: 'mqtt', label: 'MQTT Trap', desc: 'Fake MQTT credentials' },
  { type: 'url', label: 'URL Canary', desc: 'Fake service endpoint' },
  { type: 'config_file', label: 'Config File', desc: 'router.conf, camera.json' },
]

export function CanaryDeployPanel({ deviceId }: { deviceId: string | null }) {
  const { topology, deployCanary, removeCanary, pushToast } = useStore()

  if (!deviceId) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center text-xs text-gray-500 p-6 text-center">
        <p>No device selected.</p>
        <p className="mt-1 text-[10px] text-gray-600">Right-click a device on the canvas and choose &quot;Deploy Canary&quot;.</p>
      </div>
    )
  }

  const device = topology.devices.find((d) => d.id === deviceId)

  if (!device) {
    return (
      <div className="w-full h-full flex items-center justify-center text-xs text-gray-500 p-6 text-center">
        Device not found.
      </div>
    )
  }

  const handleToggle = (canaryType: CanaryType, active: boolean) => {
    if (active) {
      deployCanary(deviceId, canaryType)
      pushToast(`Deployed ${canaryType} canary on ${device.label}`, 'INFO')
    } else {
      removeCanary(deviceId, canaryType)
      pushToast(`Removed ${canaryType} canary from ${device.label}`, 'INFO')
    }
  }

  const armedCanaries = device.canaries || []

  return (
    <div className="w-full h-full flex flex-col bg-[#0A1628] text-xs">
      {/* Header */}
      <div className="p-3 border-b border-border/30 shrink-0">
        <span className="text-[10px] uppercase font-bold text-gray-500 block">Configure Canaries</span>
        <span className="font-bold text-gray-200 text-sm truncate block mt-0.5">{device.label}</span>
      </div>

      {/* Canary Toggles */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3.5">
        {CANARIES.map((c) => {
          const isArmed = armedCanaries.includes(c.type)

          return (
            <div
              key={c.type}
              className={`p-2.5 rounded-lg border transition-all flex items-start justify-between gap-3 ${
                isArmed
                  ? 'bg-amber-500/5 border-amber-500/40 canary-armed shadow-md shadow-amber-950/20'
                  : 'bg-[var(--color-surface)] border-border hover:border-muted'
              }`}
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className={`font-semibold text-xs ${isArmed ? 'text-amber-400' : 'text-gray-200'}`}>
                    {c.label}
                  </span>
                  {isArmed && (
                    <span className="bg-amber-500/20 text-amber-400 font-bold text-[8px] px-1 rounded uppercase tracking-wider">
                      Armed
                    </span>
                  )}
                </div>
                <p className="text-[10px] text-gray-400 mt-0.5 leading-normal">{c.desc}</p>
              </div>

              {/* Toggle Switch */}
              <button
                onClick={() => handleToggle(c.type, !isArmed)}
                className={`relative w-8 h-4.5 rounded-full transition-colors cursor-pointer shrink-0 mt-0.5 border ${
                  isArmed ? 'bg-amber-500 border-amber-600' : 'bg-navy border-border'
                }`}
              >
                <div
                  className={`w-3.5 h-3.5 rounded-full bg-white transition-transform ${
                    isArmed ? 'translate-x-3.5' : 'translate-x-0.5'
                  }`}
                />
              </button>
            </div>
          )
        })}
      </div>

      {/* Armed summary footer */}
      <div className="p-3 bg-[var(--color-surface)] border-t border-border/40 space-y-2 shrink-0">
        <span className="text-gray-400 font-semibold block">Armed Deception Summary:</span>
        <div className="flex flex-wrap gap-1">
          {armedCanaries.length === 0 ? (
            <span className="text-gray-600 text-[10px] italic">No honeypot triggers deployed on this device.</span>
          ) : (
            armedCanaries.map((c) => (
              <span
                key={c}
                className="bg-amber-500 text-navy font-bold text-[9px] px-2 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-1"
              >
                <ShieldAlert size={10} />
                {c}
              </span>
            ))
          )}
        </div>
      </div>
    </div>
  )
}

export default CanaryDeployPanel
