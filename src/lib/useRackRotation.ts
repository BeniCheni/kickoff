import { useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { FIRST_HOLD, HOLD, loopFrame, rackLoop } from './rackRotation'
import { benchSpan, inBench, nextFrame, onlineDecoration, posterDecoration, strong } from './decorationFrames'
import type { Motion } from './motion'

/** Global motion starts a new loop. Reader, Pause and visibility suspend the same clock. */
export function useRackRotation(root: RefObject<HTMLDivElement | null>, count: number, rest: number, motion: Motion, paused: boolean) {
  const pass = useMemo(() => rackLoop(count, () => performance.now()), [count, motion])
  const [sample, setSample] = useState<{ pass: typeof pass; frame: ReturnType<typeof loopFrame> } | null>(null)
  const [chosen, setChosen] = useState<{ pass: typeof pass; rest: number; index: number; settled: boolean } | null>(null)
  const [running, setRunning] = useState(false)
  const latestRest = useRef(rest)
  useEffect(() => { latestRest.current = rest }, [rest])

  useEffect(() => {
    if (!onlineDecoration || motion === 'off' || count < 2 || paused) return
    let timer = 0
    let cancelFrame: (() => void) | undefined
    let ticket: ReturnType<typeof strong.request> | undefined
    let waiting = false
    let visible = typeof IntersectionObserver === 'undefined'
    function cancelWakeup() {
      window.clearTimeout(timer)
      cancelFrame?.()
    }
    function stop() {
      cancelWakeup()
      ticket?.cancel(performance.now())
      ticket = undefined
      waiting = false
      pass.suspend()
    }
    function later() {
      cancelFrame = nextFrame(tick)
    }
    function tick() {
      const frame = pass.frame(latestRest.current)
      if (posterDecoration && frame.crossing && (ticket || root.current?.querySelector('.poster-ornament'))) {
        const at = performance.now()
        ticket ??= strong.request('auto', (1-frame.crossing.progress)*1800)
        strong.advance(at)
        if (inBench) benchSpan('ticket', at)
        if (ticket.progress(at) === undefined && !ticket.done()) {
          pass.suspend()
          waiting = true
          later()
          return
        }
        if (waiting) { pass.start(); waiting = false }
      } else if (ticket) {
        ticket.cancel(performance.now())
        ticket = undefined
      }
      if (inBench && frame.crossing) performance.mark('kickoff-bench-sampled')
      setSample({ pass, frame })
      if (frame.done) { pass.suspend(); return }
      if (frame.wait > 0) timer = window.setTimeout(tick, frame.wait)
      else later()
    }
    function sync() {
      const active = visible && !document.hidden
      setRunning(active)
      if (!active) { stop(); return }
      // A fresh visible sample can wake a hold without revoking its crossing ticket.
      cancelWakeup()
      if (!waiting) pass.start()
      tick()
    }
    const observer = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(entries => {
      visible = entries[entries.length - 1]!.isIntersecting
      sync()
    })
    if (root.current) observer?.observe(root.current)
    document.addEventListener('visibilitychange', sync)
    sync()
    return () => { stop(); observer?.disconnect(); document.removeEventListener('visibilitychange', sync) }
  }, [root, pass, count, motion, paused])

  const frame = sample?.pass === pass ? sample.frame : null
  const manual = chosen?.pass === pass && (motion === 'on' || chosen.rest === rest) ? chosen.index : null
  const auto = motion === 'on' && !paused && !frame?.done && count > 1
  const index = manual !== null && (chosen?.settled || frame?.initial) ? manual
    : frame && !frame.initial && !frame.done ? frame.index : rest
  const duration = frame?.initial ? FIRST_HOLD : HOLD
  const hold = auto && frame && frame.wait > 0
    ? { duration, elapsed: duration - frame.wait, running } : null
  function select(index: number) {
    const selected = motion === 'on' ? pass.select(index, rest) : null
    if (selected) setSample({ pass, frame: selected })
    setChosen({ pass, rest, index, settled: selected === null || selected.done })
  }
  return { index, auto, hold, reader: paused || (manual !== null && !auto), crossing: auto ? frame?.crossing : undefined, select }
}
