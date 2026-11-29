import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from "react"
import { useLocation, type Location } from "react-router-dom"
import { FONT_DESCRIPTORS, getRouteAssets, normalizeRoutePath } from "../data/assetManifest"

export type PreloaderPhase =
  | "entering"
  | "loading"
  | "revealing-media"
  | "revealing-ui"
  | "done"

interface PreloaderContextValue {
  phase: PreloaderPhase
  mediaReady: boolean
  uiReady: boolean
  isDone: boolean
  reducedMotion: boolean
  displayedLocation: Location
}

const PreloaderContext = createContext<PreloaderContextValue>({
  phase: "done",
  mediaReady: true,
  uiReady: true,
  isDone: true,
  reducedMotion: false,
  displayedLocation: {
    pathname: "/",
    search: "",
    hash: "",
    state: null,
    key: "default",
  },
})

const PreloaderProgressContext = createContext<number>(100)

const CURTAIN_ENTER_MS = 280
const MIN_INITIAL_LOAD_MS = 1100
const MIN_ROUTE_TRANSITION_MS = 600
const ASSET_TIMEOUT_MS = 8000
const COUNTER_EXIT_MS = 220
const MEDIA_TO_UI_MS = 540
const MEDIA_REVEAL_TOTAL_MS = 960

function preloadImage(src: string, timeoutMs: number): Promise<void> {
  return new Promise((resolve) => {
    let settled = false
    const finish = () => {
      if (settled) return
      settled = true
      window.clearTimeout(timer)
      resolve()
    }

    const timer = window.setTimeout(finish, timeoutMs)
    const img = new Image()
    img.decoding = "async"
    img.onload = () => {
      if (typeof img.decode === "function") {
        img.decode().then(finish, finish)
      } else {
        finish()
      }
    }
    img.onerror = finish
    img.src = src
    if (img.complete) {
      finish()
    }
  })
}

function preloadFonts(timeoutMs: number): Promise<void> {
  if (typeof document === "undefined" || !("fonts" in document)) {
    return Promise.resolve()
  }

  return new Promise((resolve) => {
    let settled = false
    const finish = () => {
      if (settled) return
      settled = true
      window.clearTimeout(timer)
      resolve()
    }

    const timer = window.setTimeout(finish, timeoutMs)
    const loads = FONT_DESCRIPTORS.map((desc) =>
      document.fonts.load(desc).catch(() => undefined)
    )

    Promise.all([...loads, document.fonts.ready]).then(finish, finish)
  })
}

function isConstrainedNetwork(): boolean {
  if (typeof navigator === "undefined") return false
  const conn = (
    navigator as unknown as {
      connection?: { saveData?: boolean; effectiveType?: string }
    }
  ).connection
  if (!conn) return false
  if (conn.saveData) return true
  const eff = conn.effectiveType
  return eff === "slow-2g" || eff === "2g" || eff === "3g"
}

function warmBackgroundAssets(urls: string[]): () => void {
  if (urls.length === 0 || isConstrainedNetwork()) return () => {}

  let cancelled = false
  let idleId: number | null = null
  let timerId: number | null = null

  const start = () => {
    if (cancelled) return
    let idx = 0
    const next = () => {
      if (cancelled || idx >= urls.length) return
      const src = urls[idx++]
      const img = new Image()
      img.decoding = "async"
      img.onload = () => {
        if (!cancelled) timerId = window.setTimeout(next, 60)
      }
      img.onerror = () => {
        if (!cancelled) timerId = window.setTimeout(next, 60)
      }
      img.src = src
    }
    next()
  }

  const win = window as unknown as {
    requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number
    cancelIdleCallback?: (id: number) => void
  }

  if (typeof win.requestIdleCallback === "function") {
    idleId = win.requestIdleCallback(start, { timeout: 2500 })
  } else {
    timerId = window.setTimeout(start, 600)
  }

  return () => {
    cancelled = true
    if (idleId !== null && typeof win.cancelIdleCallback === "function") {
      win.cancelIdleCallback(idleId)
    }
    if (timerId !== null) {
      window.clearTimeout(timerId)
    }
  }
}

export const PreloaderProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation()

  const [reducedMotion] = useState<boolean>(() => {
    if (typeof window === "undefined") return false
    return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false
  })

  const [displayedLocation, setDisplayedLocation] = useState<Location>(location)
  const [phase, setPhase] = useState<PreloaderPhase>("loading")
  const [progress, setProgress] = useState<number>(0)
  const [runId, setRunId] = useState<number>(0)

  const isFirstRunRef = useRef<boolean>(true)
  const backgroundWarmedRef = useRef<boolean>(false)
  const enterTimerRef = useRef<number | null>(null)

  // Handle route changes with a smooth curtain-in before swapping displayedLocation
  useEffect(() => {
    const targetRoute = normalizeRoutePath(location.pathname)
    const currentRoute = normalizeRoutePath(displayedLocation.pathname)

    if (targetRoute === currentRoute) {
      if (location.key !== displayedLocation.key || location.hash !== displayedLocation.hash) {
        setDisplayedLocation(location)
      }
      return
    }

    if (enterTimerRef.current !== null) {
      window.clearTimeout(enterTimerRef.current)
      enterTimerRef.current = null
    }

    if (reducedMotion) {
      setDisplayedLocation(location)
      setProgress(100)
      setPhase("done")
      return
    }

    setPhase("entering")
    enterTimerRef.current = window.setTimeout(() => {
      enterTimerRef.current = null
      window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior })
      setDisplayedLocation(location)
      setProgress(0)
      setPhase("loading")
      setRunId((n) => n + 1)
    }, CURTAIN_ENTER_MS)

    return () => {
      if (enterTimerRef.current !== null) {
        window.clearTimeout(enterTimerRef.current)
        enterTimerRef.current = null
      }
    }
  }, [location, displayedLocation, reducedMotion])

  // Run preloader progress & reveal choreography for each load / route swap
  useEffect(() => {
    const isInitialLoad = isFirstRunRef.current
    isFirstRunRef.current = false

    const routePath = normalizeRoutePath(displayedLocation.pathname)
    const minDuration = isInitialLoad ? MIN_INITIAL_LOAD_MS : MIN_ROUTE_TRANSITION_MS
    const { critical, background } = getRouteAssets(routePath)

    let cancelled = false
    let cleanupBackground: (() => void) | null = null
    const timers: number[] = []

    const totalUnits = critical.length + (isInitialLoad ? 1 : 0)
    let completedUnits = 0
    let targetProgress = totalUnits === 0 ? 100 : 0
    let assetsFinished = totalUnits === 0
    const startTime = performance.now()

    const markUnitDone = () => {
      completedUnits += 1
      if (totalUnits > 0) {
        targetProgress = Math.min(100, Math.round((completedUnits / totalUnits) * 100))
      }
    }

    const tasks: Promise<void>[] = []
    if (isInitialLoad) {
      tasks.push(preloadFonts(ASSET_TIMEOUT_MS).then(markUnitDone))
    }
    for (const url of critical) {
      tasks.push(preloadImage(url, ASSET_TIMEOUT_MS).then(markUnitDone))
    }

    Promise.all(tasks).then(() => {
      assetsFinished = true
      targetProgress = 100
    })

    const hardTimeout = window.setTimeout(() => {
      assetsFinished = true
      targetProgress = 100
    }, ASSET_TIMEOUT_MS + 500)
    timers.push(hardTimeout)

    const triggerBackgroundWarm = () => {
      if (backgroundWarmedRef.current) return
      backgroundWarmedRef.current = true
      cleanupBackground = warmBackgroundAssets(background)
    }

    if (reducedMotion) {
      Promise.all(tasks).then(() => {
        if (cancelled) return
        setProgress(100)
        setPhase("done")
        triggerBackgroundWarm()
      })

      return () => {
        cancelled = true
        timers.forEach((id) => window.clearTimeout(id))
        cleanupBackground?.()
      }
    }

    let displayed = 0
    let lastCommittedInt = -1
    let rafId = 0

    const tick = (now: number) => {
      if (cancelled) return

      const elapsed = now - startTime
      const minFraction = Math.min(1, elapsed / minDuration)

      const allowedMax =
        assetsFinished && minFraction >= 1
          ? 100
          : Math.min(99, Math.max(targetProgress * minFraction, minFraction * 95))

      const easingFactor = isInitialLoad ? 0.14 : 0.22
      const minStep = isInitialLoad ? 0.35 : 0.7
      const step = (allowedMax - displayed) * easingFactor
      displayed = Math.min(allowedMax, displayed + Math.max(step, minStep))

      const nextInt = Math.min(100, Math.floor(displayed))
      if (nextInt !== lastCommittedInt) {
        lastCommittedInt = nextInt
        setProgress(nextInt)
      }

      if (assetsFinished && minFraction >= 1 && displayed >= 99.4) {
        setProgress(100)

        const t1 = window.setTimeout(() => {
          if (cancelled) return
          setPhase("revealing-media")

          const t2 = window.setTimeout(() => {
            if (cancelled) return
            setPhase("revealing-ui")
          }, MEDIA_TO_UI_MS)

          const t3 = window.setTimeout(() => {
            if (cancelled) return
            setPhase("done")
            triggerBackgroundWarm()
          }, MEDIA_REVEAL_TOTAL_MS)

          timers.push(t2, t3)
        }, COUNTER_EXIT_MS)

        timers.push(t1)
        return
      }

      rafId = window.requestAnimationFrame(tick)
    }

    rafId = window.requestAnimationFrame(tick)

    return () => {
      cancelled = true
      window.cancelAnimationFrame(rafId)
      timers.forEach((id) => window.clearTimeout(id))
      cleanupBackground?.()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runId, reducedMotion])

  // Lock page scroll while preloader is active
  useEffect(() => {
    if (typeof document === "undefined") return
    const locked = phase === "entering" || phase === "loading" || phase === "revealing-media"
    if (locked) {
      document.documentElement.classList.add("preloader-lock")
      document.body.classList.add("preloader-lock")
    } else {
      document.documentElement.classList.remove("preloader-lock")
      document.body.classList.remove("preloader-lock")
    }
    return () => {
      document.documentElement.classList.remove("preloader-lock")
      document.body.classList.remove("preloader-lock")
    }
  }, [phase])

  const value = useMemo<PreloaderContextValue>(
    () => ({
      phase,
      mediaReady: phase === "revealing-media" || phase === "revealing-ui" || phase === "done",
      uiReady: phase === "revealing-ui" || phase === "done",
      isDone: phase === "done",
      reducedMotion,
      displayedLocation,
    }),
    [phase, reducedMotion, displayedLocation]
  )

  return (
    <PreloaderContext.Provider value={value}>
      <PreloaderProgressContext.Provider value={progress}>
        {children}
      </PreloaderProgressContext.Provider>
    </PreloaderContext.Provider>
  )
}

export function usePreloader(): PreloaderContextValue {
  return useContext(PreloaderContext)
}

export function usePreloaderProgress(): number {
  return useContext(PreloaderProgressContext)
}
