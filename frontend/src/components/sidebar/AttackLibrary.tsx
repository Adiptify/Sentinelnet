'use client'

import React, { useState } from 'react'
import { useStore } from '../../store'
import { ChevronDown, ChevronRight, ShieldAlert, Zap } from 'lucide-react'
import { useSimulation } from '../../hooks/useSimulation'

interface AttackScenario {
  id: string
  name: string
  desc: string
}

const CATEGORIES: Record<string, AttackScenario[]> = {
  'Reconnaissance': [
    { id: 'port_scan', name: 'Port Scan', desc: 'Scan all network devices for open TCP ports.' },
    { id: 'service_discovery', name: 'Service Discovery', desc: 'Identify protocols and server software headers.' },
    { id: 'arp_scan', name: 'ARP Probe Scan', desc: 'Discover network MAC addresses via ARP requests.' },
  ],
  'Credential Theft': [
    { id: 'credential_harvesting', name: 'Credential Harvesting', desc: 'Search and read credentials from system file logs.' },
    { id: 'config_theft', name: 'Config Theft', desc: 'Extract plain config and network passwords.' },
  ],
  'Lateral Movement': [
    { id: 'camera_plc_move', name: 'Camera-to-PLC Pivot', desc: 'Pivot from camera-1 endpoint to PLCs using cached credentials.' },
    { id: 'plc_gateway_move', name: 'PLC-to-Gateway Pivot', desc: 'Pivot from local PLCs to network gateway.' },
  ],
  'MQTT Abuse': [
    { id: 'mqtt_abuse', name: 'MQTT Publish & Subscribe', desc: 'Publish commands to control smart components via unauthorized MQTT.' },
  ],
  'Ransomware': [
    { id: 'config_ransomware', name: 'ICS Ransomware', desc: 'Simulate file encryption on controllers followed by ransom notes.' },
  ],
}

export function AttackLibrary() {
  const { activeScenario, setActiveScenario, simulationStatus, activeSeed, setActiveSeed } = useStore()
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({
    'Reconnaissance': false,
    'Credential Theft': false,
    'Lateral Movement': false,
    'MQTT Abuse': false,
    'Ransomware': false,
  })

  const sim = useSimulation()

  const toggleCategory = (cat: string) => {
    setCollapsed((prev) => ({ ...prev, [cat]: !prev[cat] }))
  }

  const handleSelect = (id: string) => {
    setActiveScenario(id)
  }

  const handleStart = () => {
    if (activeScenario) {
      sim.start(activeScenario)
    }
  }

  const isIdle = simulationStatus === 'idle'

  return (
    <div className="w-full h-full flex flex-col bg-[#0A1628] text-xs">
      <div className="p-3 border-b border-border/30 shrink-0 flex items-center justify-between">
        <span className="font-bold text-gray-300 uppercase tracking-wider">Attack Library</span>
        <Zap size={14} className="text-teal-400 animate-pulse" />
      </div>

      {/* Scenario List */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {Object.entries(CATEGORIES).map(([category, scenarios]) => {
          const isCollapsed = collapsed[category]

          return (
            <div key={category} className="space-y-1.5">
              <button
                onClick={() => toggleCategory(category)}
                className="w-full flex items-center justify-between py-1 px-2 rounded hover:bg-[var(--color-surface)] text-[10px] uppercase font-bold text-gray-500 hover:text-gray-300 transition-colors text-left"
              >
                <span>{category}</span>
                {isCollapsed ? <ChevronRight size={12} /> : <ChevronDown size={12} />}
              </button>

              {!isCollapsed && (
                <div className="space-y-2 pl-1">
                  {scenarios.map((sc) => {
                    const isSelected = activeScenario === sc.id
                    return (
                      <div
                        key={sc.id}
                        onClick={() => handleSelect(sc.id)}
                        className={`p-2.5 rounded-lg border bg-[var(--color-surface)] cursor-pointer transition-all ${
                          isSelected
                            ? 'border-teal-500 shadow-md shadow-teal-950/20'
                            : 'border-border hover:border-muted'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className={`font-semibold text-xs ${isSelected ? 'text-teal-400' : 'text-gray-200'}`}>
                            {sc.name}
                          </span>
                          <input
                            type="radio"
                            name="scenario"
                            checked={isSelected}
                            onChange={() => handleSelect(sc.id)}
                            className="accent-teal-500 pointer-events-none"
                          />
                        </div>
                        <p className="text-[10px] text-gray-400 mt-1 leading-normal">{sc.desc}</p>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Control panel */}
      <div className="p-3 bg-[var(--color-surface)] border-t border-border/40 space-y-2.5 shrink-0">
        <div className="flex items-center justify-between">
          <span className="text-gray-400 font-semibold">Simulation Seed:</span>
          <input
            type="number"
            value={activeSeed}
            onChange={(e) => setActiveSeed(Number(e.target.value) || 1)}
            className="w-16 bg-navy border border-border text-center rounded py-0.5 text-gray-200 font-mono focus:outline-none focus:border-teal-500"
            min="1"
          />
        </div>
        <p className="text-[9px] text-gray-500 italic">Same seed = identical playback replay</p>

        <button
          onClick={handleStart}
          disabled={!activeScenario || !isIdle}
          className="w-full py-2 bg-teal-500 hover:bg-teal-400 text-navy font-bold rounded-lg text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <Zap size={13} fill="currentColor" />
          Start Attack Simulation
        </button>
      </div>
    </div>
  )
}

export default AttackLibrary
