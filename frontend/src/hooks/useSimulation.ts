'use client'

import { useStore } from '../store'

export function useSimulation() {
  const {
    topology,
    speed,
    activeSeed,
    sessionId,
    setSessionId,
    setSimulationStatus,
    clearEvents,
    pushToast,
  } = useStore()

  const start = async (scenarioId: string) => {
    if (!scenarioId) return

    pushToast('Syncing topology data...', 'INFO')
    try {
      // 1. Save topology to backend
      const topoRes = await fetch('/api/topologies/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(topology),
      })

      if (!topoRes.ok) {
        throw new Error('Failed to save network configuration.')
      }

      const topoData = await topoRes.json()
      const topologyId = topoData.topology_id

      // 2. Start simulation
      const simRes = await fetch('/api/simulations/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topology: { ...topology, id: topologyId },
          scenario_id: scenarioId,
          seed: activeSeed,
          speed: speed,
        }),
      })

      if (!simRes.ok) {
        throw new Error('Failed to start simulation session.')
      }

      const simData = await simRes.json()
      setSessionId(simData.session_id)
      setSimulationStatus('running')
    } catch (e: any) {
      console.error(e)
      pushToast(e.message || 'Error executing simulation.', 'CRITICAL')
    }
  }

  const pause = async () => {
    if (!sessionId) return
    try {
      const res = await fetch(`/api/simulations/${sessionId}/pause`, { method: 'POST' })
      if (res.ok) {
        setSimulationStatus('paused')
        pushToast('Simulation execution paused.', 'INFO')
      }
    } catch (e) {
      pushToast('Failed to pause simulation.', 'CRITICAL')
    }
  }

  const resume = async () => {
    if (!sessionId) return
    try {
      const res = await fetch(`/api/simulations/${sessionId}/resume`, { method: 'POST' })
      if (res.ok) {
        setSimulationStatus('running')
        pushToast('Simulation execution resumed.', 'INFO')
      }
    } catch (e) {
      pushToast('Failed to resume simulation.', 'CRITICAL')
    }
  }

  const reset = () => {
    clearEvents()
    setSimulationStatus('idle')
    setSessionId('')
    
    // Restore devices back to healthy and reload initial configuration
    try {
      const stored = localStorage.getItem('canary_topology')
      if (stored) {
        const parsed = JSON.parse(stored)
        // Reset all devices status to healthy
        const resetDevices = parsed.devices.map((d: any) => ({
          ...d,
          status: 'healthy',
        }))
        const resetEdges = parsed.edges.map((e: any) => ({
          ...e,
          status: 'active',
        }))
        const resetTopology = { ...parsed, devices: resetDevices, edges: resetEdges }
        localStorage.setItem('canary_topology', JSON.stringify(resetTopology))
      }
    } catch (e) {
      console.error('Failed to parse cached topology for reset:', e)
    }
    
    // Reload state
    const { loadTopologyFromStorage } = useStore.getState()
    loadTopologyFromStorage()
    
    pushToast('Simulation board and telemetry reset.', 'INFO')
  }

  return { start, pause, resume, reset }
}

export default useSimulation
