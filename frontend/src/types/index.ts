// ─── Device & Network Types ───────────────────────────────────────────────────

export type DeviceType =
  | 'router'
  | 'switch'
  | 'firewall'
  | 'gateway'
  | 'workstation'
  | 'plc'
  | 'hmi'
  | 'mqtt_broker'
  | 'camera'
  | 'sensor'
  | 'server'
  | 'attacker'
  | 'canary_node'

export type DeviceStatus = 'healthy' | 'suspicious' | 'compromised' | 'isolated' | 'offline'

export type CanaryType = 'credential' | 'ssh_key' | 'api_key' | 'mqtt' | 'url' | 'config_file'

export type EdgeStatus = 'active' | 'under_attack' | 'isolated' | 'inactive'

export type Severity = 'INFO' | 'WARNING' | 'CRITICAL'

export type SimulationStatus = 'idle' | 'running' | 'paused' | 'complete'

// ─── Core Data Models ─────────────────────────────────────────────────────────

export interface DeviceMetrics {
  cpu: number
  ram: number
  pktSent: number
  pktRecv: number
}

export interface Device {
  id: string
  type: DeviceType
  label: string
  status: DeviceStatus
  position: { x: number; y: number }
  canaries: CanaryType[]
  metrics: DeviceMetrics
}

export interface Edge {
  id: string
  source: string
  target: string
  status: EdgeStatus
}

export interface Topology {
  id?: string
  name: string
  devices: Device[]
  edges: Edge[]
}

// ─── Simulation & Events ──────────────────────────────────────────────────────

export interface SimEvent {
  id: string
  time_ms: number
  seed: number
  source: string
  target: string
  event: string
  protocol: string
  attack_type: string
  payload_preview: string
  canary_id: string | null
  severity: Severity
}

export interface Alert {
  id: string
  canary_type: CanaryType
  device_id: string
  device_label: string
  timestamp: number
  dismissed: boolean
}

// ─── AI Chat ─────────────────────────────────────────────────────────────────

export interface AIMessage {
  role: 'user' | 'assistant'
  content: string
  offline: boolean
}

// ─── Toast Notifications ─────────────────────────────────────────────────────

export interface Toast {
  id: string
  message: string
  severity: Severity
  duration: number
}

// ─── Packet Animation ─────────────────────────────────────────────────────────

export interface Packet {
  id: string
  fromXY: { x: number; y: number }
  toXY: { x: number; y: number }
  color: string
  progress: number
}
