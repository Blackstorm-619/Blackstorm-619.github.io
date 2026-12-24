import { useSyncExternalStore } from 'react'
import { REDUCED_MOTION_QUERY } from '../lib/motion.ts'

function subscribe(onChange: () => void) {
  const query = matchMedia(REDUCED_MOTION_QUERY)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

const getSnapshot = () => matchMedia(REDUCED_MOTION_QUERY).matches

/** True while the visitor asks for reduced motion. Updates live if the OS setting changes. */
export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, () => false)
}
