'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

export default function IndexPage() {
  const router = useRouter()

  useEffect(() => {
    router.replace('/lab')
  }, [router])

  return (
    <div className="w-screen h-screen bg-[#0A1628] flex items-center justify-center font-mono text-xs text-teal-400">
      Initializing Sentinel Home SOC...
    </div>
  )
}
