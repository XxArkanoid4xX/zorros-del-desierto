import * as T from 'three'
import type { Rig } from './camera'
export function gestures(
  canvas: HTMLCanvasElement,
  rig: Rig,
  invalidate: () => void,
  hit: (p: T.Vector2 | null, click: boolean) => void,
) {
  const controller = new AbortController(),
    signal = controller.signal
  const pointers = new Map<number, T.Vector2>()
  let tap = false,
    down = new T.Vector2()
  const xy = (e: PointerEvent) => new T.Vector2(e.clientX, e.clientY)
  function pointer(e: PointerEvent) {
    const rect = canvas.getBoundingClientRect()
    return new T.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      1 - ((e.clientY - rect.top) / rect.height) * 2,
    )
  }
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      if (e.button !== 0) return
      canvas.setPointerCapture(e.pointerId)
      down = xy(e)
      pointers.set(e.pointerId, down)
      tap = pointers.size === 1
      canvas.style.cursor = 'grabbing'
    },
    { signal },
  )
  canvas.addEventListener(
    'pointermove',
    (e) => {
      const prev = pointers.get(e.pointerId)
      if (!prev) {
        if (e.pointerType === 'mouse') hit(pointer(e), false)
        return
      }
      const current = xy(e)
      if (tap && down.distanceTo(current) < 5) return
      tap = false
      if (pointers.size === 2) {
        const other = [...pointers].find(([n]) => n !== e.pointerId)![1]
        rig.dolly(current.distanceTo(other) / Math.max(1, prev.distanceTo(other)))
      } else rig.rotate(current.x - prev.x, current.y - prev.y)
      pointers.set(e.pointerId, current)
      invalidate()
    },
    { signal },
  )
  canvas.addEventListener(
    'pointerup',
    (e) => {
      if (tap && pointers.has(e.pointerId)) hit(pointer(e), true)
      tap = false
      pointers.delete(e.pointerId)
      canvas.style.cursor = 'grab'
    },
    { signal },
  )
  canvas.addEventListener(
    'pointercancel',
    (e) => {
      pointers.delete(e.pointerId)
      tap = false
    },
    { signal },
  )
  canvas.addEventListener('pointerleave', () => hit(null, false), { signal })
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault()
      rig.dolly(Math.exp(-e.deltaY * (e.deltaMode ? 0.03 : 0.0012)))
      invalidate()
    },
    { passive: false, signal },
  )
  canvas.addEventListener(
    'keydown',
    (e) => {
      if (e.key === '+' || e.key === '-') rig.dolly(e.key === '+' ? 1.2 : 1 / 1.2)
      else if (e.key.startsWith('Arrow'))
        rig.rotate(
          e.key === 'ArrowLeft' ? 36 : e.key === 'ArrowRight' ? -36 : 0,
          e.key === 'ArrowDown' ? -30 : e.key === 'ArrowUp' ? 30 : 0,
        )
      else return
      e.preventDefault()
      invalidate()
    },
    { signal },
  )
  return () => controller.abort()
}
