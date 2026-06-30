'use client'

import React, { useState, useEffect } from 'react'
import { useStore } from '../../store'
import { useSocket } from '../../hooks/useSocket'
import CanvasWrapper from '../canvas/CanvasWrapper'
import AttackLibrary from '../sidebar/AttackLibrary'
import CanaryDeployPanel from '../sidebar/CanaryDeployPanel'
import DevicePalette from '../sidebar/DevicePalette'
import TemplateSelector from '../sidebar/TemplateSelector'
import TimelinePanel from '../panels/TimelinePanel'
import AlertsPanel from '../panels/AlertsPanel'
import PacketInspector from '../panels/PacketInspector'
import MetricsPanel from '../panels/MetricsPanel'
import AIAssistant from '../panels/AIAssistant'
import ConnectionBanner from './ConnectionBanner'
import ToastPortal from './Toast'
import SimulationControls from './SimulationControls'
import { usePacketAnimation } from '../canvas/PacketOverlay'
import {
  FileText,
  LayoutDashboard,
  Shield,
  Layers,
  ChevronDown,
  Terminal,
  Activity,
  AlertOctagon,
  Download,
  Settings,
  HelpCircle,
} from 'lucide-react'

export function LabShell() {
  const {
    loadTopologyFromStorage,
    topology,
    alerts,
    events,
    sessionId,
    pushToast,
    simulationStatus,
    activeScenario,
  } = useStore()

  // Initialize socket connection
  const socket = useSocket()

  // Packet animation hook
  const { packets, spawnPacket } = usePacketAnimation()

  // Local state for canary deployment targeting
  const [canaryPanelDeviceId, setCanaryPanelDeviceId] = useState<string | null>(null)

  // Sidebar Tab States
  const [leftTab, setLeftTab] = useState<'palette' | 'templates' | 'attacks'>('templates')
  const [rightTab, setRightTab] = useState<'inspector' | 'canary' | 'metrics'>('metrics')
  const [bottomTab, setBottomTab] = useState<'timeline' | 'alerts' | 'copilot' | 'logs'>('timeline')

  useEffect(() => {
    loadTopologyFromStorage()
  }, [loadTopologyFromStorage])

  // Expose spawnPacket on window for useSocket handler to access it
  useEffect(() => {
    if (typeof window !== 'undefined') {
      ;(window as any).spawnPacket = spawnPacket
    }
    return () => {
      if (typeof window !== 'undefined') {
        delete (window as any).spawnPacket
      }
    }
  }, [spawnPacket])

  const handleExportPDF = async () => {
    if (!sessionId) {
      pushToast('Start a simulation first to export a report.', 'WARNING')
      return
    }

    pushToast('Generating PDF Report...', 'INFO')
    try {
      const url = `/api/reports/pdf?session_id=${sessionId}`
      const response = await fetch(url)
      if (response.status === 200) {
        const blob = await response.blob()
        const downloadUrl = window.URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = downloadUrl
        a.download = `Home_SOC_Security_Report_${sessionId.substring(0, 8)}.pdf`
        document.body.appendChild(a)
        a.click()
        a.remove()
        pushToast('PDF Report downloaded successfully.', 'INFO')
      } else {
        pushToast('Failed to generate PDF Report.', 'CRITICAL')
      }
    } catch (e) {
      pushToast('Network error during report export.', 'CRITICAL')
    }
  }

  const handleExportJSON = () => {
    if (events.length === 0) {
      pushToast('No simulation events to export.', 'WARNING')
      return
    }
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(events, null, 2))
    const a = document.createElement('a')
    a.setAttribute('href', dataStr)
    a.setAttribute('download', `SOC_Simulation_Report_${Date.now()}.json`)
    document.body.appendChild(a)
    a.click()
    a.remove()
    pushToast('JSON Report exported successfully.', 'INFO')
  }

  const unreadAlertsCount = alerts.filter((a) => !a.dismissed).length

  return (
    <div className="w-screen h-screen flex flex-col bg-[#0A1628] text-gray-100 overflow-hidden relative">
      <ConnectionBanner />
      <ToastPortal />

      {/* TOP HEADER */}
      <header className="h-14 border-b border-border/80 bg-[var(--color-surface)] px-4 flex items-center justify-between shrink-0 select-none z-40">
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 rounded-lg bg-teal-500/10 text-teal-400 border border-teal-500/20">
            <Shield size={20} className="animate-pulse" />
          </div>
          <div>
            <h1 className="font-bold text-sm tracking-wider uppercase text-white">
              Sentinel Home SOC
            </h1>
            <p className="text-[9px] text-gray-500 font-mono">
              IoT Canary Deception Engine • V1.0.0
            </p>
          </div>
        </div>

        {/* Simulation Controls */}
        <SimulationControls />

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          <div className="relative group">
            <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--color-surface)] text-gray-300 hover:text-white border border-border text-xs transition-all cursor-pointer">
              <Download size={13} />
              <span>Export</span>
              <ChevronDown size={12} />
            </button>
            <div className="absolute right-0 top-full mt-1.5 bg-[var(--color-surface)] border border-border rounded-lg shadow-xl py-1 w-32 hidden group-hover:block z-50">
              <button
                onClick={handleExportPDF}
                className="w-full text-left px-3 py-2 text-[11px] text-gray-300 hover:bg-[var(--color-surface)] hover:text-white transition-colors"
              >
                PDF Narrative
              </button>
              <button
                onClick={handleExportJSON}
                className="w-full text-left px-3 py-2 text-[11px] text-gray-300 hover:bg-[var(--color-surface)] hover:text-white transition-colors"
              >
                JSON Events
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* MAIN CONTAINER */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* LEFT SIDEBAR (240px) */}
        <aside className="w-[240px] border-r border-border/80 bg-[var(--color-surface)]/40 flex flex-col shrink-0">
          {/* Left Tabs */}
          <div className="flex border-b border-border/40 bg-[var(--color-surface)] text-[10px] font-bold uppercase tracking-wider">
            <button
              onClick={() => setLeftTab('templates')}
              className={`flex-1 py-2.5 text-center transition-colors cursor-pointer border-b-2 ${
                leftTab === 'templates'
                  ? 'border-teal-500 text-teal-400 bg-navy/20'
                  : 'border-transparent text-gray-500 hover:text-gray-300'
              }`}
            >
              Templates
            </button>
            <button
              onClick={() => setLeftTab('palette')}
              className={`flex-1 py-2.5 text-center transition-colors cursor-pointer border-b-2 ${
                leftTab === 'palette'
                  ? 'border-teal-500 text-teal-400 bg-navy/20'
                  : 'border-transparent text-gray-500 hover:text-gray-300'
              }`}
            >
              Palette
            </button>
            <button
              onClick={() => setLeftTab('attacks')}
              className={`flex-1 py-2.5 text-center transition-colors cursor-pointer border-b-2 ${
                leftTab === 'attacks'
                  ? 'border-teal-500 text-teal-400 bg-navy/20'
                  : 'border-transparent text-gray-500 hover:text-gray-300'
              }`}
            >
              Attacks
            </button>
          </div>

          <div className="flex-1 min-h-0">
            {leftTab === 'templates' && <TemplateSelector />}
            {leftTab === 'palette' && <DevicePalette />}
            {leftTab === 'attacks' && <AttackLibrary />}
          </div>
        </aside>

        {/* MIDDLE SECTION */}
        <div className="flex-1 flex flex-col overflow-hidden bg-navy relative">
          {/* Canvas Wrapper */}
          <div className="flex-1 relative">
            <CanvasWrapper
              packets={packets}
              spawnPacket={spawnPacket}
              setCanaryPanelDeviceId={setCanaryPanelDeviceId}
            />
          </div>

          {/* BOTTOM PANEL (220px) */}
          <section className="h-[220px] border-t border-border/80 bg-[var(--color-surface)]/40 flex flex-col shrink-0">
            <div className="flex items-center justify-between border-b border-border/40 bg-[var(--color-surface)] px-4 shrink-0 select-none">
              <div className="flex text-[10px] font-bold uppercase tracking-wider">
                <button
                  onClick={() => setBottomTab('timeline')}
                  className={`py-3 px-4 border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${
                    bottomTab === 'timeline'
                      ? 'border-teal-500 text-teal-400'
                      : 'border-transparent text-gray-500 hover:text-gray-300'
                  }`}
                >
                  <Activity size={12} />
                  Timeline
                </button>
                <button
                  onClick={() => setBottomTab('alerts')}
                  className={`py-3 px-4 border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${
                    bottomTab === 'alerts'
                      ? 'border-teal-500 text-teal-400'
                      : 'border-transparent text-gray-500 hover:text-gray-300'
                  }`}
                >
                  <AlertOctagon size={12} />
                  Alerts
                  {unreadAlertsCount > 0 && (
                    <span className="bg-red-500 text-white font-bold text-[8px] px-1.5 py-0.5 rounded-full threat-pulse">
                      {unreadAlertsCount}
                    </span>
                  )}
                </button>
                <button
                  onClick={() => setBottomTab('logs')}
                  className={`py-3 px-4 border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${
                    bottomTab === 'logs'
                      ? 'border-teal-500 text-teal-400'
                      : 'border-transparent text-gray-500 hover:text-gray-300'
                  }`}
                >
                  <Terminal size={12} />
                  Logs
                </button>
              </div>

              <div className="text-[10px] font-mono text-gray-500">
                Active scenario: <span className="text-teal-400">{activeScenario || 'None'}</span>
              </div>
            </div>

            <div className="flex-1 min-h-0 overflow-hidden">
              {bottomTab === 'timeline' && <TimelinePanel />}
              {bottomTab === 'alerts' && <AlertsPanel />}
              {bottomTab === 'logs' && (
                <div className="w-full h-full p-4 overflow-y-auto font-mono text-[10px] text-teal-400 bg-navy/80 space-y-1">
                  <div>[SOC LOGS] Deception agent telemetry active.</div>
                  {events.length === 0 ? (
                    <div className="text-gray-600">[SOC LOGS] System in standby. Waiting for threat events...</div>
                  ) : (
                    events.map((e) => (
                      <div key={e.id} className="text-gray-400">
                        [{new Date(e.time_ms).toLocaleTimeString()}] Severity:
                        <span className={e.severity === 'CRITICAL' ? 'text-red-400' : e.severity === 'WARNING' ? 'text-amber-400' : 'text-teal-400'}>
                          {' '}{e.severity}{' '}
                        </span>
                        | Event: {e.event} | Source: {e.source} | Payload: {e.payload_preview}
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </section>
        </div>

        {/* RIGHT SIDEBAR (280px) */}
        <aside className="w-[280px] border-l border-border/80 bg-[var(--color-surface)]/40 flex flex-col shrink-0">
          {/* Right Tabs */}
          <div className="flex border-b border-border/40 bg-[var(--color-surface)] text-[10px] font-bold uppercase tracking-wider">
            <button
              onClick={() => setRightTab('metrics')}
              className={`flex-1 py-2.5 text-center transition-colors cursor-pointer border-b-2 ${
                rightTab === 'metrics'
                  ? 'border-teal-500 text-teal-400 bg-navy/20'
                  : 'border-transparent text-gray-500 hover:text-gray-300'
              }`}
            >
              Metrics
            </button>
            <button
              id="tab-canary"
              onClick={() => setRightTab('canary')}
              className={`flex-1 py-2.5 text-center transition-colors cursor-pointer border-b-2 ${
                rightTab === 'canary'
                  ? 'border-teal-500 text-teal-400 bg-navy/20'
                  : 'border-transparent text-gray-500 hover:text-gray-300'
              }`}
            >
              Canary Deploy
            </button>
            <button
              onClick={() => setRightTab('inspector')}
              className={`flex-1 py-2.5 text-center transition-colors cursor-pointer border-b-2 ${
                rightTab === 'inspector'
                  ? 'border-teal-500 text-teal-400 bg-navy/20'
                  : 'border-transparent text-gray-500 hover:text-gray-300'
              }`}
            >
              Inspector
            </button>
          </div>

          <div className="flex-1 min-h-0 flex flex-col">
            {/* Render selected component */}
            <div className="flex-1 min-h-0">
              {rightTab === 'metrics' && <MetricsPanel />}
              {rightTab === 'canary' && <CanaryDeployPanel deviceId={canaryPanelDeviceId} />}
              {rightTab === 'inspector' && <PacketInspector />}
            </div>

            {/* AI Assistant - Docked below Right Tabs as split panel */}
            <div className="h-[260px] border-t border-border/80 flex flex-col bg-[#0A1628] shrink-0">
              <AIAssistant />
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}

export default LabShell
