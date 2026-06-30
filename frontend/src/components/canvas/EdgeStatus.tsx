'use client'

import React from 'react'
import { BaseEdge, EdgeLabelRenderer, EdgeProps, getStraightPath } from '@xyflow/react'
import { EdgeStatus } from '../../types'

export function EdgeStatusComponent({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  style = {},
  markerEnd,
  data,
}: EdgeProps) {
  const [edgePath, labelX, labelY] = getStraightPath({
    sourceX,
    sourceY,
    targetX,
    targetY,
  })

  const status = (data?.status || 'active') as EdgeStatus

  // Stroke color settings
  // active = #00B4D8, under_attack = #FFC857, isolated = #8898A8, inactive = #334155
  const strokeColor = {
    active: '#00B4D8',
    under_attack: '#FFC857',
    isolated: '#8898A8',
    inactive: '#334155',
  }[status]

  // Stroke width: 2 for active/inactive, 3 for under_attack/isolated
  const strokeWidth = status === 'under_attack' || status === 'isolated' ? 3 : 2

  // Animated dashes for under_attack (marching ants at 0.5s interval)
  const isAnimated = status === 'under_attack'
  const finalStyle: React.CSSProperties = {
    ...style,
    stroke: strokeColor,
    strokeWidth,
    transition: 'stroke 0.3s, stroke-width 0.3s',
  }

  if (isAnimated) {
    finalStyle.strokeDasharray = '5, 5'
    finalStyle.animation = 'march 0.5s linear infinite'
  }

  return (
    <>
      <BaseEdge path={edgePath} markerEnd={markerEnd} style={finalStyle} />
      {status !== 'active' && (
        <EdgeLabelRenderer>
          <div
            style={{
              position: 'absolute',
              transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
              pointerEvents: 'all',
            }}
            className="nodrag nopan select-none"
          >
            <div
              className={`px-2 py-0.5 rounded text-[9px] font-bold border uppercase tracking-wider ${
                status === 'under_attack'
                  ? 'bg-amber-950 text-amber-400 border-amber-500 animate-pulse'
                  : status === 'isolated'
                  ? 'bg-navy text-gray-400 border-border'
                  : 'bg-navy text-gray-500 border-border'
              }`}
            >
              {status === 'under_attack' ? 'Under Attack' : status}
            </div>
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  )
}

export default EdgeStatusComponent
