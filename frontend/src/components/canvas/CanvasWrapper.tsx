'use client'

import React, { useState, useCallback, useMemo, MouseEvent } from 'react'
import {
  ReactFlow,
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  Node,
  Edge as RFEdge,
  Connection,
  addEdge,
  useReactFlow,
  ReactFlowProvider,
  useNodesState,
  useEdgesState,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'

import { useStore } from '../../store'
import { Device, DeviceStatus } from '../../types'
import DeviceNode from './DeviceNode'
import EdgeStatusComponent from './EdgeStatus'
import PacketOverlay, { usePacketAnimation } from './PacketOverlay'
import { ShieldAlert, Trash, Lock, Play } from 'lucide-react'

const nodeTypes = {
  deviceNode: DeviceNode,
}

const edgeTypes = {
  edgeStatus: EdgeStatusComponent,
}

interface ContextMenuState {
  visible: boolean
  x: number
  y: number
  nodeId: string
}

function CanvasInner({
  packets,
  spawnPacket,
  setCanaryPanelDeviceId,
}: {
  packets: any[]
  spawnPacket: any
  setCanaryPanelDeviceId: (id: string | null) => void
}) {
  const { topology, updateDevicePosition, removeDevice, updateDeviceStatus, addEdge: addEdgeToStore } = useStore()
  const { screenToFlowPosition } = useReactFlow()

  const [menu, setMenu] = useState<ContextMenuState>({
    visible: false,
    x: 0,
    y: 0,
    nodeId: '',
  })

  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([])
  const [edges, setEdges, onEdgesChange] = useEdgesState<RFEdge>([])

  // Sync from store topology to local state
  React.useEffect(() => {
    setNodes(
      topology.devices.map((device) => ({
        id: device.id,
        type: 'deviceNode',
        position: device.position,
        data: device as any,
      }))
    )
  }, [topology.devices, setNodes])

  React.useEffect(() => {
    setEdges(
      topology.edges.map((edge) => ({
        id: edge.id,
        source: edge.source,
        target: edge.target,
        type: 'edgeStatus',
        data: { status: edge.status },
      }))
    )
  }, [topology.edges, setEdges])

  const onNodeDragStop = useCallback(
    (_: any, node: Node) => {
      updateDevicePosition(node.id, node.position)
    },
    [updateDevicePosition]
  )

  const onConnect = useCallback(
    (connection: Connection) => {
      if (!connection.source || !connection.target) return
      addEdgeToStore({
        id: `e-${Math.random().toString(36).substring(7)}`,
        source: connection.source,
        target: connection.target,
        status: 'active',
      })
    },
    [addEdgeToStore]
  )

  const onNodeContextMenu = useCallback(
    (event: MouseEvent, node: Node) => {
      event.preventDefault()
      setMenu({
        visible: true,
        x: event.clientX,
        y: event.clientY,
        nodeId: node.id,
      })
    },
    []
  )

  const closeMenu = useCallback(() => {
    setMenu((m) => (m.visible ? { ...m, visible: false } : m))
  }, [])

  const handleConfigure = () => {
    closeMenu()
    // Trigger configure flow
  }

  const handleDeployCanary = () => {
    closeMenu()
    setCanaryPanelDeviceId(menu.nodeId)
    // Switch active panel tab to Canary Deploy
    const tabBtn = document.getElementById('tab-canary')
    if (tabBtn) tabBtn.click()
  }

  const handleDelete = () => {
    closeMenu()
    removeDevice(menu.nodeId)
  }

  const handleIsolate = () => {
    closeMenu()
    updateDeviceStatus(menu.nodeId, 'isolated')
  }

  // Close context menu on canvas click
  const onPaneClick = useCallback(() => {
    closeMenu()
  }, [closeMenu])

  return (
    <div className="relative w-full h-full flex-1" onClick={onPaneClick}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        onNodeDragStop={onNodeDragStop}
        onConnect={onConnect}
        onNodeContextMenu={onNodeContextMenu}
        fitView
      >
        <Background color="var(--color-border)" gap={24} size={1} variant={BackgroundVariant.Dots} />
        <Controls />
        <MiniMap zoomable pannable />
      </ReactFlow>

      {/* Packet Animation Canvas Layer */}
      <PacketOverlay packets={packets} />

      {/* Custom Context Menu */}
      {menu.visible && (
        <div
          className="context-menu"
          style={{ top: menu.y, left: menu.x }}
          onClick={(e) => e.stopPropagation()}
        >
          <button onClick={handleDeployCanary}>
            <ShieldAlert size={14} className="text-amber-400" />
            Deploy Canary
          </button>
          <button onClick={handleIsolate}>
            <Lock size={14} className="text-gray-400" />
            Isolate Device
          </button>
          <button onClick={handleDelete} className="hover:!bg-red-950 hover:!text-red-400">
            <Trash size={14} className="text-red-500" />
            Delete Device
          </button>
        </div>
      )}
    </div>
  )
}

export function CanvasWrapper({
  packets,
  spawnPacket,
  setCanaryPanelDeviceId,
}: {
  packets: any[]
  spawnPacket: any
  setCanaryPanelDeviceId: (id: string | null) => void
}) {
  return (
    <ReactFlowProvider>
      <CanvasInner
        packets={packets}
        spawnPacket={spawnPacket}
        setCanaryPanelDeviceId={setCanaryPanelDeviceId}
      />
    </ReactFlowProvider>
  )
}

export default CanvasWrapper
