'use client'

import { useEffect, useRef } from 'react'
import { io, Socket } from 'socket.io-client'
import { useStore } from '../store'
import { setGlobalSocketInstance } from '../components/shared/ConnectionBanner'
import { SimEvent, Alert } from '../types'

const getWsUrl = () => {
  if (typeof window !== 'undefined') {
    // Dev fallback directly to FastAPI backend port 8000
    if (window.location.port === '3000') {
      return `ws://${window.location.hostname}:8000`
    }
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    return `${protocol}//${window.location.host}`
  }
  return process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost/ws'
}

const WS_URL = getWsUrl()

export function useSocket() {
  const socketRef = useRef<Socket | null>(null)
  const {
    setWsConnected,
    updateDeviceStatus,
    appendAlert,
    appendEvent,
    setSimulationStatus,
    clearEvents,
    setSessionId,
    pushToast,
    updateDeviceMetrics,
    topology,
  } = useStore()

  // Track topology ref so listeners can access latest coordinates without recreating socket
  const topologyRef = useRef(topology)
  useEffect(() => {
    topologyRef.current = topology
  }, [topology])

  useEffect(() => {
    // Create socket connection
    const socket = io(WS_URL, {
      path: '/ws/socket.io', // Mount location in main.py
      transports: ['websocket'],
      reconnectionDelayMax: 16000,
      reconnectionAttempts: 10,
    })

    socketRef.current = socket
    setGlobalSocketInstance(socket)

    socket.on('connect', () => {
      console.log('Socket.IO connected:', socket.id)
      setWsConnected(true)
      pushToast('Deception engine pipeline connected.', 'INFO')
    })

    socket.on('disconnect', () => {
      console.warn('Socket.IO disconnected')
      setWsConnected(false)
      pushToast('Deception pipeline connection lost.', 'WARNING')
    })

    socket.on('simulation_started', (data: { session_id: string }) => {
      clearEvents()
      setSessionId(data.session_id)
      setSimulationStatus('running')
      pushToast('Attack simulation initiated.', 'INFO')
    })

    socket.on('simulation_complete', () => {
      setSimulationStatus('complete')
      pushToast('Simulation playback completed.', 'INFO')
    })

    socket.on('packet_animate', (data: { from: string; to: string; color: string }) => {
      // Find source and target device positions
      const srcNode = topologyRef.current.devices.find((d) => d.id === data.from)
      const tgtNode = topologyRef.current.devices.find((d) => d.id === data.to)

      if (srcNode && tgtNode && (window as any).spawnPacket) {
        // Offset coordinates to target center of nodes (72x72 node size / 2 = 36px offset)
        const fromXY = { x: srcNode.position.x + 36, y: srcNode.position.y + 36 }
        const toXY = { x: tgtNode.position.x + 36, y: tgtNode.position.y + 36 }
        ;(window as any).spawnPacket(fromXY, toXY, data.color, 1200)
      }
    })

    socket.on('device_update', (data: { device_id: string; status: any }) => {
      updateDeviceStatus(data.device_id, data.status)
    })

    socket.on('edge_update', (data: { edge_id: string; status: any }) => {
      // Custom edge updates could update Zustand edges status
      // We will handle edge status updates in store later if needed
    })

    socket.on('alert_triggered', (data: Alert) => {
      appendAlert(data)
    })

    socket.on('event_triggered', (data: SimEvent) => {
      appendEvent(data)
    })

    socket.on('device_metrics_update', (data: { device_id: string; metrics: any }) => {
      updateDeviceMetrics(data.device_id, data.metrics)
    })

    socket.on('toast_triggered', (data: { message: string; severity: 'INFO' | 'WARNING' | 'CRITICAL' }) => {
      pushToast(data.message, data.severity)
    })

    return () => {
      socket.disconnect()
      setGlobalSocketInstance(null)
    }
  }, [
    setWsConnected,
    updateDeviceStatus,
    appendAlert,
    appendEvent,
    setSimulationStatus,
    clearEvents,
    setSessionId,
    pushToast,
    updateDeviceMetrics,
  ])

  return socketRef.current
}

export default useSocket
