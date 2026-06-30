'use client'

import React, { useRef, useEffect, useState, useCallback } from 'react'
import { Packet } from '../../types'
import { useReactFlow } from '@xyflow/react'

interface PacketOverlayProps {
  packets: Packet[]
}

export function PacketOverlay({ packets }: PacketOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const { getViewport } = useReactFlow()

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let animationFrameId: number

    const render = () => {
      // Clear canvas
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      
      const { x: tx, y: ty, zoom } = getViewport()
      ctx.save()
      ctx.translate(tx, ty)
      ctx.scale(zoom, zoom)

      // Draw each packet
      packets.forEach((packet) => {
        const { fromXY, toXY, color, progress } = packet

        // Lerp position
        const x = fromXY.x + (toXY.x - fromXY.x) * progress
        const y = fromXY.y + (toXY.y - fromXY.y) * progress

        ctx.save()
        // Glow effect
        ctx.shadowBlur = 16
        ctx.shadowColor = color
        ctx.fillStyle = color

        // Draw outer ring
        ctx.beginPath()
        ctx.arc(x, y, 6, 0, Math.PI * 2)
        ctx.fill()

        // Draw inner core
        ctx.shadowBlur = 0
        ctx.fillStyle = '#FFFFFF'
        ctx.beginPath()
        ctx.arc(x, y, 2.5, 0, Math.PI * 2)
        ctx.fill()

        ctx.restore()
      })

      ctx.restore() // Restore viewport transform

      animationFrameId = requestAnimationFrame(render)
    }

    render()

    return () => {
      cancelAnimationFrame(animationFrameId)
    }
  }, [packets])

  // Handle resizing overlay to parent size
  useEffect(() => {
    const handleResize = () => {
      const canvas = canvasRef.current
      if (!canvas || !canvas.parentElement) return
      canvas.width = canvas.parentElement.clientWidth
      canvas.height = canvas.parentElement.clientHeight
    }

    handleResize()
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 pointer-events-none z-10 w-full h-full"
    />
  )
}

// ─── usePacketAnimation Hook ───────────────────────────────────────────────────

export function usePacketAnimation() {
  const [packets, setPackets] = useState<Packet[]>([])
  const packetsRef = useRef<Packet[]>([])
  const animationFrameId = useRef<number | null>(null)

  const spawnPacket = useCallback(
    (
      fromXY: { x: number; y: number },
      toXY: { x: number; y: number },
      color: string,
      durationMs: number = 1000
    ) => {
      const id = Math.random().toString(36).substring(7)
      const newPacket: Packet = {
        id,
        fromXY,
        toXY,
        color,
        progress: 0,
      }

      const startTime = performance.now()
      packetsRef.current.push(newPacket)

      // Start loop if not already running
      if (!animationFrameId.current) {
        const updatePackets = (now: number) => {
          let hasActive = false
          const currentPackets = packetsRef.current.map((p) => {
            // Find elapsed time
            const elapsed = now - startTime
            const progress = Math.min(1, elapsed / durationMs)
            if (progress < 1) hasActive = true
            return { ...p, progress }
          })

          const filtered = currentPackets.filter((p) => p.progress < 1)
          packetsRef.current = filtered
          setPackets(filtered)

          if (hasActive || filtered.length > 0) {
            animationFrameId.current = requestAnimationFrame(updatePackets)
          } else {
            animationFrameId.current = null
          }
        }

        animationFrameId.current = requestAnimationFrame(updatePackets)
      }
    },
    []
  )

  useEffect(() => {
    return () => {
      if (animationFrameId.current) {
        cancelAnimationFrame(animationFrameId.current)
      }
    }
  }, [])

  return { packets, spawnPacket }
}
export default PacketOverlay
