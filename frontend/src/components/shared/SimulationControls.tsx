'use client'

import React from 'react'
import { useStore } from '../../store'
import { Play, Pause, RotateCcw, FastForward } from 'lucide-react'
import { useSimulation } from '../../hooks/useSimulation'

export function SimulationControls() {
  const {
    simulationStatus,
    speed,
    activeSeed,
    events,
    activeScenario,
    setSpeed,
    setActiveSeed,
    clearEvents,
  } = useStore()

  const sim = useSimulation()

  const handleStart = () => {
    if (!activeScenario) return
    sim.start(activeScenario)
  }

  const handlePause = () => {
    sim.pause()
  }

  const handleResume = () => {
    sim.resume()
  }

  const handleReset = () => {
    sim.reset()
  }

  const speeds = [0.5, 1, 2, 5]

  const isIdle = simulationStatus === 'idle'
  const isRunning = simulationStatus === 'running'
  const isPaused = simulationStatus === 'paused'
  const isComplete = simulationStatus === 'complete'

  return (
    <div className="flex items-center gap-6 bg-[var(--color-surface)] border border-border rounded-xl px-4 py-2 text-xs">
      {/* Simulation Controls */}
      <div className="flex items-center gap-2 border-r border-border/30 pr-4">
        {/* Start / Resume */}
        {(isIdle || isComplete) ? (
          <button
            onClick={handleStart}
            disabled={!activeScenario}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-500 text-navy font-bold hover:bg-teal-400 transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <Play size={14} fill="currentColor" />
            {isComplete ? 'Replay' : 'Start'}
          </button>
        ) : isRunning ? (
          <button
            onClick={handlePause}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 text-navy font-bold hover:bg-amber-400 transition-colors cursor-pointer"
          >
            <Pause size={14} fill="currentColor" />
            Pause
          </button>
        ) : (
          <button
            onClick={handleResume}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-500 text-navy font-bold hover:bg-teal-400 transition-colors cursor-pointer"
          >
            <Play size={14} fill="currentColor" />
            Resume
          </button>
        )}

        {/* Reset */}
        <button
          onClick={handleReset}
          disabled={isIdle && events.length === 0}
          className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[var(--color-surface)] text-gray-400 hover:text-white border border-border hover:bg-navy transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
        >
          <RotateCcw size={13} />
          Reset
        </button>
      </div>

      {/* Speed Controls */}
      <div className="flex items-center gap-2 border-r border-border/30 pr-4">
        <span className="text-gray-500 font-semibold select-none">Speed:</span>
        <div className="flex bg-navy p-0.5 rounded-lg border border-border/30">
          {speeds.map((s) => (
            <button
              key={s}
              onClick={() => setSpeed(s)}
              className={`px-2 py-1 rounded-md font-bold text-[10px] transition-colors cursor-pointer ${
                speed === s
                  ? 'bg-teal-500 text-navy'
                  : 'text-gray-500 hover:text-gray-300'
              }`}
            >
              {s}x
            </button>
          ))}
        </div>
      </div>

      {/* Seed Input */}
      <div className="flex items-center gap-2">
        <span className="text-gray-500 font-semibold select-none">Seed:</span>
        <input
          type="number"
          value={activeSeed}
          onChange={(e) => setActiveSeed(Number(e.target.value) || 1)}
          className="w-16 bg-navy border border-border/80 text-gray-200 text-center rounded px-2 py-1 font-mono focus:outline-none focus:border-teal-500"
          min="1"
          max="9999"
          title="Same seed = identical replay sequence"
        />
      </div>
    </div>
  )
}

export default SimulationControls
