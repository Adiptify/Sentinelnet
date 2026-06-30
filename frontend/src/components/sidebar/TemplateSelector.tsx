'use client'

import React from 'react'
import { useStore } from '../../store'
import { Network, Factory, Building, ShieldAlert } from 'lucide-react'

interface TemplateItem {
  id: 'home' | 'industrial' | 'office'
  name: string
  desc: string
  devices: number
  edges: number
  icon: any
}

const TEMPLATES: TemplateItem[] = [
  {
    id: 'home',
    name: 'Smart Home LAN',
    desc: 'Router, IP camera, smart TV, smart plug, and attacker foothold.',
    devices: 5,
    edges: 4,
    icon: Network,
  },
  {
    id: 'industrial',
    name: 'ICS Industrial Plant',
    desc: 'Firewall, core switch, PLC, HMI, gateway, and external attacker.',
    devices: 6,
    edges: 5,
    icon: Factory,
  },
  {
    id: 'office',
    name: 'Corporate Office LAN',
    desc: 'Gateway, floor switch, AD server, MQTT broker, HR station, sensor, AP rogue node.',
    devices: 7,
    edges: 6,
    icon: Building,
  },
]

export function TemplateSelector() {
  const { loadTemplate, pushToast, topology } = useStore()

  const handleLoad = (id: 'home' | 'industrial' | 'office') => {
    loadTemplate(id)
    pushToast(`Loaded ${id} network template`, 'INFO')
  }

  return (
    <div className="w-full h-full flex flex-col bg-[#0A1628] text-xs">
      <div className="p-3 border-b border-border/30 shrink-0">
        <span className="font-bold text-gray-300 uppercase tracking-wider">Network Templates</span>
        <p className="text-[9px] text-gray-500 mt-0.5 leading-normal">
          Load a pre-configured network topology to test threat detection.
        </p>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {TEMPLATES.map((t) => {
          const Icon = t.icon
          const isActive = topology.name.toLowerCase().includes(t.id)

          return (
            <div
              key={t.id}
              onClick={() => handleLoad(t.id)}
              className={`p-3 bg-[var(--color-surface)] border rounded-lg cursor-pointer transition-all flex gap-3 ${
                isActive ? 'border-teal-500 ring-1 ring-teal-500/20' : 'border-border hover:border-muted'
              }`}
            >
              <div className="p-2 rounded bg-navy text-teal-400 self-start shrink-0">
                <Icon size={16} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-gray-200 text-xs">{t.name}</span>
                  {isActive && (
                    <span className="bg-teal-500/20 text-teal-400 font-bold text-[8px] px-1 rounded uppercase">
                      Active
                    </span>
                  )}
                </div>
                <p className="text-[10px] text-gray-400 mt-1 leading-relaxed">{t.desc}</p>
                <div className="flex gap-3 text-[9px] font-semibold text-gray-500 mt-2 font-mono uppercase">
                  <span>Nodes: {t.devices}</span>
                  <span>Connections: {t.edges}</span>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default TemplateSelector
