'use client'

import React, { useEffect } from 'react'
import { Handle, Position } from '@xyflow/react'
import { motion, useAnimation } from 'framer-motion'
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
  Lock,
} from 'lucide-react'
import { Device, DeviceStatus } from '../../types'

const ICON_MAP = {
  workstation: Monitor,
  plc: Cpu,
  camera: Camera,
  mqtt_broker: Radio,
  firewall: Shield,
  router: Router,
  attacker: Skull,
  canary_node: Bird,
  sensor: Thermometer,
  server: Server,
  hmi: LayoutDashboard,
  gateway: Globe,
  switch: Layers,
}

const STATUS_BORDER = {
  healthy: 'border-[var(--color-healthy)]',
  suspicious: 'border-[var(--color-suspicious)]',
  compromised: 'border-[var(--color-compromised)]',
  isolated: 'border-[var(--color-isolated)]',
  offline: 'border-gray-600',
}

const STATUS_BG = {
  healthy: 'bg-[var(--color-healthy)]',
  suspicious: 'bg-[var(--color-suspicious)]',
  compromised: 'bg-[var(--color-compromised)]',
  isolated: 'bg-[var(--color-isolated)]',
  offline: 'bg-gray-600',
}

export function DeviceNode({ data }: { data: Device }) {
  const controls = useAnimation()
  const IconComponent = ICON_MAP[data.type] || Cpu

  useEffect(() => {
    controls.start({
      scale: [1, 1.08, 1],
      transition: { duration: 0.3, ease: 'easeInOut' },
    })
  }, [data.status, controls])

  const truncateLabel = (text: string) => {
    return text.length > 10 ? `${text.substring(0, 9)}…` : text
  }

  return (
    <motion.div
      animate={controls}
      className={`relative w-[72px] h-[72px] rounded-xl border-2 flex flex-col items-center justify-center bg-[var(--color-surface)] select-none ${
        STATUS_BORDER[data.status] || STATUS_BORDER.healthy
      } transition-colors duration-300`}
    >
      {/* Target handle at the top */}
      <Handle
        type="target"
        position={Position.Top}
        className="!bg-transparent !border-none !w-0 !h-0"
        style={{ top: '50%', left: '50%', transform: 'translate(-50%, -50%)' }}
      />

      {/* Status LED */}
      <div
        className={`absolute top-1.5 right-1.5 w-2 h-2 rounded-full ${
          STATUS_BG[data.status] || STATUS_BG.healthy
        } led-${data.status}`}
      />

      {/* Main Icon */}
      <IconComponent
        size={24}
        className={`text-gray-300 mb-1 ${
          data.status === 'compromised' ? 'text-red-400 threat-pulse' : ''
        }`}
      />

      {/* Device Label */}
      <span className="text-[10px] text-gray-300 text-center font-medium px-1 max-w-full truncate" title={data.label}>
        {truncateLabel(data.label)}
      </span>

      {/* Canary Badge */}
      {data.canaries && data.canaries.length > 0 && (
        <div className="absolute -bottom-1 -right-1 bg-amber-500 text-navy font-bold text-[9px] w-4.5 h-4.5 rounded-full flex items-center justify-center border border-navy shadow-lg" title={`Armed canaries: ${data.canaries.join(', ')}`}>
          {data.canaries.length}
        </div>
      )}

      {/* Isolation Overlay */}
      {data.status === 'isolated' && (
        <div className="absolute inset-0 bg-[var(--color-surface)]/80 rounded-lg flex items-center justify-center">
          <Lock size={20} className="text-gray-400" />
        </div>
      )}

      {/* Source handle at the bottom */}
      <Handle
        type="source"
        position={Position.Bottom}
        className="!bg-transparent !border-none !w-0 !h-0"
        style={{ top: '50%', left: '50%', transform: 'translate(-50%, -50%)' }}
      />
    </motion.div>
  )
}

export default DeviceNode
