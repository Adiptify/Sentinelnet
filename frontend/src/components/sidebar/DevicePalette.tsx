'use client'

import React from 'react'
import { DeviceType } from '../../types'
import {
  Monitor,
  Cpu,
  Camera,
  Radio,
  Shield,
  Router,
  Skull,
  Bird,
  Thermometer,
  Server,
  LayoutDashboard,
  Globe,
  Layers,
} from 'lucide-react'

interface PaletteItem {
  type: DeviceType
  label: string
  icon: any
}

const PALETTE_ITEMS: PaletteItem[] = [
  { type: 'workstation', label: 'Workstation', icon: Monitor },
  { type: 'plc', label: 'Assembly PLC', icon: Cpu },
  { type: 'camera', label: 'IP Camera', icon: Camera },
  { type: 'mqtt_broker', label: 'MQTT Broker', icon: Radio },
  { type: 'firewall', label: 'Firewall', icon: Shield },
  { type: 'router', label: 'Core Router', icon: Router },
  { type: 'switch', label: 'Network Switch', icon: Layers },
  { type: 'server', label: 'Secure Server', icon: Server },
  { type: 'gateway', label: 'IoT Gateway', icon: Globe },
  { type: 'hmi', label: 'Operator HMI', icon: LayoutDashboard },
  { type: 'sensor', label: 'Smart Sensor', icon: Thermometer },
  { type: 'canary_node', label: 'Decoy Node', icon: Bird },
  { type: 'attacker', label: 'Attacker Point', icon: Skull },
]

export function DevicePalette() {
  const onDragStart = (event: React.DragEvent, nodeType: DeviceType, label: string) => {
    event.dataTransfer.setData('application/reactflow/type', 'deviceNode')
    event.dataTransfer.setData('application/reactflow/deviceType', nodeType)
    event.dataTransfer.setData('application/reactflow/label', label)
    event.dataTransfer.effectAllowed = 'move'
  }

  return (
    <div className="w-full h-full flex flex-col bg-[#0A1628] text-xs">
      <div className="p-3 border-b border-border/30 shrink-0">
        <span className="font-bold text-gray-300 uppercase tracking-wider">Device Palette</span>
        <p className="text-[9px] text-gray-500 mt-0.5 leading-normal">
          Drag and drop nodes onto the canvas to customize network topology.
        </p>
      </div>

      <div className="flex-1 overflow-y-auto p-3 grid grid-cols-2 gap-2">
        {PALETTE_ITEMS.map((item) => {
          const Icon = item.icon
          return (
            <div
              key={item.type}
              draggable
              onDragStart={(e) => onDragStart(e, item.type, item.label)}
              className="bg-[var(--color-surface)] border border-border hover:border-teal-500/50 rounded-lg p-2.5 flex flex-col items-center justify-center text-center cursor-grab hover:scale-102 transition-all select-none active:cursor-grabbing"
            >
              <Icon size={18} className="text-teal-400 mb-1" />
              <span className="text-[10px] text-gray-300 font-medium truncate max-w-full">
                {item.label}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default DevicePalette
