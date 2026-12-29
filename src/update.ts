import { useEffect, useState } from 'react'

/** Meldet den Service Worker an und sagt Bescheid, wenn eine neue Version bereitliegt. */
export function useUpdate(): (() => void) | null {
  const [waiting, setWaiting] = useState<ServiceWorker | null>(null)

  useEffect(() => {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
    let reg: ServiceWorkerRegistration | undefined
    const check = () => { if (document.visibilityState === 'visible') reg?.update().catch(() => {}) }
    navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then((r) => {
      reg = r
      // Ohne controller ist es die allererste Installation und keine neue Version.
      const offer = () => { if (r.waiting && navigator.serviceWorker.controller) setWaiting(r.waiting) }
      offer()
      r.addEventListener('updatefound', () => r.installing?.addEventListener('statechange', offer))
    }).catch(() => {})
    document.addEventListener('visibilitychange', check)
    return () => document.removeEventListener('visibilitychange', check)
  }, [])

  return waiting && (() => {
    navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true })
    waiting.postMessage('aktualisieren')
  })
}
