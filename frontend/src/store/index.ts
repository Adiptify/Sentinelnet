import { create } from 'zustand'
import { Topology, Device, Edge, SimEvent, Alert, SimulationStatus, AIMessage, Toast, DeviceStatus, CanaryType } from '../types'

interface StoreState {
  topology: Topology
  simulationStatus: SimulationStatus
  speed: number
  activeSeed: number
  events: SimEvent[]
  alerts: Alert[]
  selectedPacket: SimEvent | null
  aiMessages: AIMessage[]
  aiOfflineMode: boolean
  aiLoading: boolean
  wsConnected: boolean
  toasts: Toast[]
  activeScenario: string
  sessionId: string

  // Actions
  loadTopologyFromStorage: () => void
  addDevice: (device: Device) => void
  removeDevice: (id: string) => void
  updateDeviceStatus: (id: string, status: DeviceStatus) => void
  updateDevicePosition: (id: string, position: { x: number; y: number }) => void
  addEdge: (edge: Edge) => void
  removeEdge: (id: string) => void
  deployCanary: (deviceId: string, canaryType: CanaryType) => void
  removeCanary: (deviceId: string, canaryType: CanaryType) => void
  setSimulationStatus: (status: SimulationStatus) => void
  setSpeed: (speed: number) => void
  setActiveSeed: (seed: number) => void
  appendEvent: (event: SimEvent) => void
  clearEvents: () => void
  appendAlert: (alert: Alert) => void
  dismissAlert: (alertId: string) => void
  setSelectedPacket: (packet: SimEvent | null) => void
  appendAIMessage: (message: AIMessage) => void
  setAIOfflineMode: (offline: boolean) => void
  setAILoading: (loading: boolean) => void
  setWsConnected: (connected: boolean) => void
  pushToast: (message: string, severity: 'INFO' | 'WARNING' | 'CRITICAL') => void
  removeToast: (id: string) => void
  setActiveScenario: (scenarioId: string) => void
  setSessionId: (id: string) => void
  updateDeviceMetrics: (deviceId: string, metrics: Device['metrics']) => void
  highlightPath: (source: string, target: string) => void
  loadTemplate: (templateName: 'home' | 'industrial' | 'office') => void
}

const TEMPLATES: Record<'home' | 'industrial' | 'office', Topology> = {
  home: {
    name: 'Smart Home Network',
    devices: [
      { id: 'router-1', type: 'router', label: 'Home Router', status: 'healthy', position: { x: 400, y: 100 }, canaries: [], metrics: { cpu: 12, ram: 25, pktSent: 150, pktRecv: 140 } },
      { id: 'camera-1', type: 'camera', label: 'Living Room Camera', status: 'healthy', position: { x: 250, y: 250 }, canaries: [], metrics: { cpu: 5, ram: 18, pktSent: 890, pktRecv: 50 } },
      { id: 'tv-1', type: 'workstation', label: 'Smart TV', status: 'healthy', position: { x: 550, y: 250 }, canaries: [], metrics: { cpu: 22, ram: 45, pktSent: 430, pktRecv: 1200 } },
      { id: 'plug-1', type: 'sensor', label: 'Smart Plug', status: 'healthy', position: { x: 400, y: 400 }, canaries: [], metrics: { cpu: 1, ram: 8, pktSent: 45, pktRecv: 45 } },
      { id: 'attacker-1', type: 'attacker', label: 'Malicious Laptop', status: 'healthy', position: { x: 100, y: 100 }, canaries: [], metrics: { cpu: 8, ram: 12, pktSent: 500, pktRecv: 10 } },
    ],
    edges: [
      { id: 'e1', source: 'router-1', target: 'camera-1', status: 'active' },
      { id: 'e2', source: 'router-1', target: 'tv-1', status: 'active' },
      { id: 'e3', source: 'router-1', target: 'plug-1', status: 'active' },
      { id: 'e4', source: 'attacker-1', target: 'router-1', status: 'active' },
    ],
  },
  industrial: {
    name: 'Industrial Plant ICS',
    devices: [
      { id: 'firewall-1', type: 'firewall', label: 'Plant Firewall', status: 'healthy', position: { x: 400, y: 80 }, canaries: [], metrics: { cpu: 18, ram: 30, pktSent: 2000, pktRecv: 1950 } },
      { id: 'switch-1', type: 'switch', label: 'Core Switch', status: 'healthy', position: { x: 400, y: 200 }, canaries: [], metrics: { cpu: 10, ram: 15, pktSent: 5400, pktRecv: 5350 } },
      { id: 'plc-1', type: 'plc', label: 'Assembly PLC', status: 'healthy', position: { x: 200, y: 350 }, canaries: [], metrics: { cpu: 45, ram: 12, pktSent: 1200, pktRecv: 1100 } },
      { id: 'hmi-1', type: 'hmi', label: 'Operator HMI', status: 'healthy', position: { x: 600, y: 350 }, canaries: [], metrics: { cpu: 28, ram: 55, pktSent: 800, pktRecv: 850 } },
      { id: 'gateway-1', type: 'gateway', label: 'IoT Gateway', status: 'healthy', position: { x: 400, y: 500 }, canaries: [], metrics: { cpu: 8, ram: 20, pktSent: 350, pktRecv: 300 } },
      { id: 'attacker-1', type: 'attacker', label: 'External IP', status: 'healthy', position: { x: 100, y: 80 }, canaries: [], metrics: { cpu: 2, ram: 5, pktSent: 150, pktRecv: 0 } },
    ],
    edges: [
      { id: 'e1', source: 'firewall-1', target: 'switch-1', status: 'active' },
      { id: 'e2', source: 'switch-1', target: 'plc-1', status: 'active' },
      { id: 'e3', source: 'switch-1', target: 'hmi-1', status: 'active' },
      { id: 'e4', source: 'switch-1', target: 'gateway-1', status: 'active' },
      { id: 'e5', source: 'attacker-1', target: 'firewall-1', status: 'active' },
    ],
  },
  office: {
    name: 'Corporate Office LAN',
    devices: [
      { id: 'gateway-1', type: 'gateway', label: 'Office Gateway', status: 'healthy', position: { x: 400, y: 80 }, canaries: [], metrics: { cpu: 15, ram: 28, pktSent: 4500, pktRecv: 4400 } },
      { id: 'switch-1', type: 'switch', label: 'Floor Switch', status: 'healthy', position: { x: 400, y: 200 }, canaries: [], metrics: { cpu: 5, ram: 10, pktSent: 8900, pktRecv: 8800 } },
      { id: 'server-1', type: 'server', label: 'Active Directory', status: 'healthy', position: { x: 200, y: 350 }, canaries: [], metrics: { cpu: 30, ram: 70, pktSent: 4200, pktRecv: 3800 } },
      { id: 'mqtt-1', type: 'mqtt_broker', label: 'Building MQTT', status: 'healthy', position: { x: 400, y: 350 }, canaries: [], metrics: { cpu: 15, ram: 35, pktSent: 1800, pktRecv: 1900 } },
      { id: 'work-1', type: 'workstation', label: 'HR Workstation', status: 'healthy', position: { x: 600, y: 350 }, canaries: [], metrics: { cpu: 12, ram: 40, pktSent: 850, pktRecv: 900 } },
      { id: 'sensor-1', type: 'sensor', label: 'HVAC Sensor', status: 'healthy', position: { x: 400, y: 500 }, canaries: [], metrics: { cpu: 2, ram: 8, pktSent: 240, pktRecv: 240 } },
      { id: 'attacker-1', type: 'attacker', label: 'Rogue AP Device', status: 'healthy', position: { x: 100, y: 200 }, canaries: [], metrics: { cpu: 5, ram: 10, pktSent: 300, pktRecv: 20 } },
    ],
    edges: [
      { id: 'e1', source: 'gateway-1', target: 'switch-1', status: 'active' },
      { id: 'e2', source: 'switch-1', target: 'server-1', status: 'active' },
      { id: 'e3', source: 'switch-1', target: 'mqtt-1', status: 'active' },
      { id: 'e4', source: 'switch-1', target: 'work-1', status: 'active' },
      { id: 'e5', source: 'mqtt-1', target: 'sensor-1', status: 'active' },
      { id: 'e6', source: 'attacker-1', target: 'switch-1', status: 'active' },
    ],
  },
}

export const useStore = create<StoreState>((set, get) => ({
  topology: { name: 'Untitled', devices: [], edges: [] },
  simulationStatus: 'idle',
  speed: 1.0,
  activeSeed: 42,
  events: [],
  alerts: [],
  selectedPacket: null,
  aiMessages: [],
  aiOfflineMode: false,
  aiLoading: false,
  wsConnected: false,
  toasts: [],
  activeScenario: '',
  sessionId: '',

  loadTopologyFromStorage: () => {
    try {
      const stored = localStorage.getItem('canary_topology')
      if (stored) {
        set({ topology: JSON.parse(stored) })
      } else {
        // Load smart home by default
        set({ topology: TEMPLATES.home })
      }
    } catch (e) {
      console.error('Failed to load topology', e)
    }
  },

  addDevice: (device) => {
    const updated = {
      ...get().topology,
      devices: [...get().topology.devices, device],
    }
    localStorage.setItem('canary_topology', JSON.stringify(updated))
    set({ topology: updated })
  },

  removeDevice: (id) => {
    const updated = {
      name: get().topology.name,
      devices: get().topology.devices.filter((d) => d.id !== id),
      edges: get().topology.edges.filter((e) => e.source !== id && e.target !== id),
    }
    localStorage.setItem('canary_topology', JSON.stringify(updated))
    set({ topology: updated })
  },

  updateDeviceStatus: (id, status) => {
    const updatedDevices = get().topology.devices.map((d) =>
      d.id === id ? { ...d, status } : d
    )
    const updated = { ...get().topology, devices: updatedDevices }
    localStorage.setItem('canary_topology', JSON.stringify(updated))
    set({ topology: updated })
  },

  updateDevicePosition: (id, position) => {
    const updatedDevices = get().topology.devices.map((d) =>
      d.id === id ? { ...d, position } : d
    )
    const updated = { ...get().topology, devices: updatedDevices }
    localStorage.setItem('canary_topology', JSON.stringify(updated))
    set({ topology: updated })
  },

  addEdge: (edge) => {
    const updated = {
      ...get().topology,
      edges: [...get().topology.edges, edge],
    }
    localStorage.setItem('canary_topology', JSON.stringify(updated))
    set({ topology: updated })
  },

  removeEdge: (id) => {
    const updated = {
      ...get().topology,
      edges: get().topology.edges.filter((e) => e.id !== id),
    }
    localStorage.setItem('canary_topology', JSON.stringify(updated))
    set({ topology: updated })
  },

  deployCanary: (deviceId, canaryType) => {
    const updatedDevices = get().topology.devices.map((d) => {
      if (d.id === deviceId) {
        if (d.canaries.includes(canaryType)) return d
        return { ...d, canaries: [...d.canaries, canaryType] }
      }
      return d
    })
    const updated = { ...get().topology, devices: updatedDevices }
    localStorage.setItem('canary_topology', JSON.stringify(updated))
    set({ topology: updated })
  },

  removeCanary: (deviceId, canaryType) => {
    const updatedDevices = get().topology.devices.map((d) => {
      if (d.id === deviceId) {
        return { ...d, canaries: d.canaries.filter((c) => c !== canaryType) }
      }
      return d
    })
    const updated = { ...get().topology, devices: updatedDevices }
    localStorage.setItem('canary_topology', JSON.stringify(updated))
    set({ topology: updated })
  },

  setSimulationStatus: (status) => set({ simulationStatus: status }),
  setSpeed: (speed) => set({ speed }),
  setActiveSeed: (seed) => set({ activeSeed: seed }),

  appendEvent: (event) => set((state) => ({ events: [event, ...state.events] })),
  clearEvents: () => set({ events: [], alerts: [], selectedPacket: null }),

  appendAlert: (alert) => set((state) => ({ alerts: [alert, ...state.alerts] })),
  dismissAlert: (alertId) => {
    const updated = get().alerts.map((a) =>
      a.id === alertId ? { ...a, dismissed: true } : a
    )
    set({ alerts: updated })
  },

  setSelectedPacket: (packet) => set({ selectedPacket: packet }),
  appendAIMessage: (message) => set((state) => ({ aiMessages: [...state.aiMessages, message] })),
  setAIOfflineMode: (offline) => set({ aiOfflineMode: offline }),
  setAILoading: (loading) => set({ aiLoading: loading }),
  setWsConnected: (connected) => set({ wsConnected: connected }),

  pushToast: (message, severity) => {
    const id = Math.random().toString(36).substring(7)
    const toast: Toast = { id, message, severity, duration: 5000 }
    set((state) => ({ toasts: [...state.toasts, toast] }))
  },

  removeToast: (id) => set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),

  setActiveScenario: (scenarioId) => set({ activeScenario: scenarioId }),

  setSessionId: (id) => set({ sessionId: id }),

  updateDeviceMetrics: (deviceId, metrics) => {
    const updatedDevices = get().topology.devices.map((d) =>
      d.id === deviceId ? { ...d, metrics: { ...d.metrics, ...metrics } } : d
    )
    set((state) => ({
      topology: { ...state.topology, devices: updatedDevices },
    }))
  },

  highlightPath: (source, target) => {
    // Temporarily set the target edge status to under_attack for 1.5s
    const updatedEdges = get().topology.edges.map((e) => {
      if ((e.source === source && e.target === target) || (e.source === target && e.target === source)) {
        return { ...e, status: 'under_attack' as const }
      }
      return e
    })
    set((state) => ({ topology: { ...state.topology, edges: updatedEdges } }))

    setTimeout(() => {
      const restoredEdges = get().topology.edges.map((e) => {
        if ((e.source === source && e.target === target) || (e.source === target && e.target === source)) {
          return { ...e, status: 'active' as const }
        }
        return e
      })
      set((state) => ({ topology: { ...state.topology, edges: restoredEdges } }))
    }, 1500)
  },

  loadTemplate: (templateName) => {
    const template = TEMPLATES[templateName]
    if (template) {
      localStorage.setItem('canary_topology', JSON.stringify(template))
      set({ topology: template, events: [], alerts: [], selectedPacket: null })
    }
  },
}))
