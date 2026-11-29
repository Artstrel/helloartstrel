import * as React from "react"
import AsciiText from "./AsciiText"
import { COLORS, PALETTE_RGB } from "../styles/palette"
/**
 * AsciiBentoGrid (FocusGrid) — Auto-Height Per Instance + Zero-Jitter Ghost Layout + Interactive Affordance
 *
 * @framerSupportedLayoutWidth any
 * @framerSupportedLayoutHeight any
 * @framerIntrinsicWidth 1200
 * @framerIntrinsicHeight 800
 */

const COLS = 12
const INTRINSIC = 900
const MOBILE_VERTICAL_BUFFER = 32 // 16px сверху + 16px снизу
const MOBILE_VERTICAL_BUFFER_WITH_HINT = 56 // запас под верхний правый бейдж
const EASE = "cubic-bezier(0.22, 1, 0.36, 1)"
const SANS =
    '"Mluvka", system-ui, -apple-system, sans-serif'
const MONO =
    '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace'

const ASCII_GLITCH_CHARS = "01#?*+=%Xz$!/~_"
const GLITCH_LEN = ASCII_GLITCH_CHARS.length

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
const num = (v: any, d: number) => {
    if (typeof v === "number" && Number.isFinite(v)) return v
    if (typeof v === "string") {
        const parsed = parseFloat(v)
        if (Number.isFinite(parsed)) return parsed
    }
    return d
}

function resolveColorString(raw: any, fallback: string = COLORS.inkMuted): string {
    if (!raw) return fallback
    if (typeof raw === "object") {
        if (raw.value) return resolveColorString(raw.value, fallback)
        if (raw.light) return resolveColorString(raw.light, fallback)
        if (raw.dark) return resolveColorString(raw.dark, fallback)
    }
    let s = String(raw).trim()
    if (!s) return fallback
    if (s.startsWith("var(")) {
        const match = s.match(/,\s*([^)]+)\)/)
        if (match && match[1])
            return resolveColorString(match[1].trim(), fallback)
    }
    if (/^[0-9a-fA-F]{3,8}$/.test(s)) return `#${s}`
    return s
}

function parseColorToRgba(
    colorStr: any,
    fallback: [number, number, number, number] = [99, 102, 241, 1]
): [number, number, number, number] {
    const s = resolveColorString(colorStr)
    const rgbMatch = s.match(
        /rgba?\s*\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?/i
    )
    if (rgbMatch) {
        return [
            parseInt(rgbMatch[1], 10),
            parseInt(rgbMatch[2], 10),
            parseInt(rgbMatch[3], 10),
            rgbMatch[4] !== undefined ? parseFloat(rgbMatch[4]) : 1,
        ]
    }
    let hex = s.replace("#", "").trim()
    if (hex.length === 3)
        hex = hex
            .split("")
            .map((x) => x + x)
            .join("")
    if (hex.length === 6 || hex.length === 8) {
        const r = parseInt(hex.slice(0, 2), 16)
        const g = parseInt(hex.slice(2, 4), 16)
        const b = parseInt(hex.slice(4, 6), 16)
        const a = hex.length === 8 ? parseInt(hex.slice(6, 8), 16) / 255 : 1
        if (!isNaN(r) && !isNaN(g) && !isNaN(b)) {
            return [r, g, b, isNaN(a) ? 1 : a]
        }
    }
    return fallback
}

function parseBullets(raw: string): string[] {
    if (!raw) return []
    const hasNewlines = raw.includes("\n")
    const parts = hasNewlines ? raw.split(/\r?\n/) : raw.split(";")

    return parts
        .map((line) =>
            line.replace(/^(\s*[-•*>▪—–]|\s*\d+[.)])\s*/, "").trim()
        )
        .filter((line) => line.length > 0)
}

function getBulletMarker(
    style: "ascii" | "dash" | "dot" | "square" | "index",
    idx: number
): string {
    switch (style) {
        case "ascii":
            return ">"
        case "dash":
            return "—"
        case "square":
            return "▪"
        case "index":
            return `${idx + 1 < 10 ? "0" : ""}${idx + 1}.`
        case "dot":
        default:
            return "•"
    }
}

// ---------------------------------------------------------------------------
// 1. Оптимизированный ScrambleText (Single String + Ghost Sizer Lock)
// ---------------------------------------------------------------------------
interface ScrambleTextProps {
    text: string
    active: boolean
    duration?: number
    enabled?: boolean
    style?: React.CSSProperties
    className?: string
    lockDimensions?: boolean
}

const ScrambleText: React.FC<ScrambleTextProps> = React.memo(
    ({
        text,
        active,
        duration = 460,
        enabled = true,
        style,
        className,
        lockDimensions = true,
    }) => {
        const spanRef = React.useRef<HTMLSpanElement>(null)
        const animRef = React.useRef<number | null>(null)

        React.useEffect(() => {
            const el = spanRef.current
            if (!el) return

            if (!enabled || !active) {
                el.textContent = text
                return
            }

            const len = text.length
            if (len === 0) {
                el.textContent = ""
                return
            }

            const startTime = performance.now()
            let lastUpdate = 0
            const FRAME_INTERVAL = 32

            const tick = (now: number) => {
                const elapsed = now - startTime
                const linear = Math.min(1, elapsed / duration)

                if (now - lastUpdate >= FRAME_INTERVAL || linear >= 1) {
                    lastUpdate = now
                    const resolvedCount = Math.floor(linear * len)

                    if (linear >= 1) {
                        el.textContent = text
                        animRef.current = null
                        return
                    }

                    let str = ""
                    for (let i = 0; i < len; i++) {
                        const char = text[i]
                        if (
                            i < resolvedCount ||
                            char === " " ||
                            char === "\n" ||
                            char === "." ||
                            char === "," ||
                            char === "-" ||
                            char === ":"
                        ) {
                            str += char
                        } else {
                            const rIdx = (Math.random() * GLITCH_LEN) | 0
                            str += ASCII_GLITCH_CHARS[rIdx]
                        }
                    }
                    el.textContent = str
                }

                if (linear < 1) {
                    animRef.current = requestAnimationFrame(tick)
                }
            }

            animRef.current = requestAnimationFrame(tick)
            return () => {
                if (animRef.current) cancelAnimationFrame(animRef.current)
            }
        }, [active, text, duration, enabled])

        if (!lockDimensions) {
            return (
                <span ref={spanRef} style={style} className={className}>
                    {text}
                </span>
            )
        }

        return (
            <span
                className={className}
                style={{
                    display: "inline-grid",
                    verticalAlign: "bottom",
                    width: "100%",
                    ...style,
                }}
            >
                <span
                    aria-hidden="true"
                    style={{
                        gridArea: "1 / 1",
                        visibility: "hidden",
                        pointerEvents: "none",
                        userSelect: "none",
                        overflowWrap: "break-word",
                        wordBreak: "normal",
                        textWrap: "pretty",
                    }}
                >
                    {text}
                </span>
                <span
                    ref={spanRef}
                    style={{
                        gridArea: "1 / 1",
                        overflowWrap: "break-word",
                        wordBreak: "normal",
                        textWrap: "pretty",
                    }}
                >
                    {text}
                </span>
            </span>
        )
    }
)

ScrambleText.displayName = "ScrambleText"

// ---------------------------------------------------------------------------
// 1b. Оптимизированный ScrambleBulletList (Единый rAF + Ghost Sizer на каждый пункт)
// ---------------------------------------------------------------------------
interface ScrambleBulletListProps {
    items: string[]
    active: boolean
    duration: number
    enabled: boolean
    descStyle: React.CSSProperties
    bulletStyle: "ascii" | "dash" | "dot" | "square" | "index"
    bulletColor: string
    bulletGap: number
}

const ScrambleBulletList: React.FC<ScrambleBulletListProps> = React.memo(
    ({
        items,
        active,
        duration,
        enabled,
        descStyle,
        bulletStyle,
        bulletColor,
        bulletGap,
    }) => {
        const textRefs = React.useRef<(HTMLSpanElement | null)[]>([])
        const animRef = React.useRef<number | null>(null)

        React.useEffect(() => {
            if (!enabled || !active || items.length === 0) {
                for (let i = 0; i < items.length; i++) {
                    const el = textRefs.current[i]
                    if (el) el.textContent = items[i]
                }
                return
            }

            const startTime = performance.now()
            let lastUpdate = 0
            const FRAME_INTERVAL = 32
            const staggerMs = 45

            const tick = (now: number) => {
                const elapsed = now - startTime
                const totalDuration = duration + items.length * staggerMs
                const allDone = elapsed >= totalDuration

                if (now - lastUpdate >= FRAME_INTERVAL || allDone) {
                    lastUpdate = now

                    for (let idx = 0; idx < items.length; idx++) {
                        const el = textRefs.current[idx]
                        if (!el) continue

                        const text = items[idx]
                        const len = text.length
                        const itemElapsed = Math.max(
                            0,
                            elapsed - idx * staggerMs
                        )
                        const linear = Math.min(1, itemElapsed / duration)

                        if (linear >= 1) {
                            if (el.textContent !== text) el.textContent = text
                            continue
                        }

                        const resolvedCount = Math.floor(linear * len)
                        let str = ""
                        for (let i = 0; i < len; i++) {
                            const char = text[i]
                            if (
                                i < resolvedCount ||
                                char === " " ||
                                char === "." ||
                                char === "," ||
                                char === "-" ||
                                char === ":"
                            ) {
                                str += char
                            } else {
                                const rIdx = (Math.random() * GLITCH_LEN) | 0
                                str += ASCII_GLITCH_CHARS[rIdx]
                            }
                        }
                        el.textContent = str
                    }
                }

                if (!allDone) {
                    animRef.current = requestAnimationFrame(tick)
                } else {
                    animRef.current = null
                }
            }

            animRef.current = requestAnimationFrame(tick)
            return () => {
                if (animRef.current) cancelAnimationFrame(animRef.current)
            }
        }, [active, items, duration, enabled])

        return (
            <ul
                style={{
                    listStyle: "none",
                    margin: 0,
                    padding: 0,
                    display: "flex",
                    flexDirection: "column",
                    gap: bulletGap,
                }}
            >
                {items.map((line, i) => (
                    <li
                        key={i}
                        style={{
                            display: "flex",
                            alignItems: "flex-start",
                            gap: 8,
                            margin: 0,
                            padding: 0,
                            ...descStyle,
                        }}
                    >
                        <span
                            style={{
                                fontFamily: MONO,
                                color: bulletColor,
                                fontWeight: 600,
                                flexShrink: 0,
                                userSelect: "none",
                                lineHeight: descStyle.lineHeight,
                                fontSize:
                                    bulletStyle === "index" ||
                                        bulletStyle === "ascii"
                                        ? "0.88em"
                                        : "1em",
                            }}
                        >
                            {getBulletMarker(bulletStyle, i)}
                        </span>
                        <span
                            style={{
                                flex: 1,
                                minWidth: 0,
                                display: "grid",
                            }}
                        >
                            <span
                                aria-hidden="true"
                                style={{
                                    gridArea: "1 / 1",
                                    visibility: "hidden",
                                    pointerEvents: "none",
                                    userSelect: "none",
                                    overflowWrap: "break-word",
                                    wordBreak: "normal",
                                    textWrap: "pretty",
                                }}
                            >
                                {line}
                            </span>
                            <span
                                ref={(el) => {
                                    textRefs.current[i] = el
                                }}
                                style={{
                                    gridArea: "1 / 1",
                                    overflowWrap: "break-word",
                                    wordBreak: "normal",
                                    textWrap: "pretty",
                                    overflow: "hidden",
                                }}
                            >
                                {line}
                            </span>
                        </span>
                    </li>
                ))}
            </ul>
        )
    }
)

ScrambleBulletList.displayName = "ScrambleBulletList"

// ---------------------------------------------------------------------------
// 2. Оптимизированный AsciiDissolveCanvas (Sorted Lookup + Static Caching)
// ---------------------------------------------------------------------------
interface DotCell {
    x: number
    y: number
    fillStyle: string
    baseAlpha: number
    radius: number
    size: number
    diagOrder: number
    charSeed: number
}

interface AsciiDissolveCanvasProps {
    imageSrc: string
    isRevealed: boolean
    colorMode: "custom" | "image" | "monochrome"
    customColor: any
    density: number
    threshold: number
    filterMode: "auto" | "dark" | "light" | "all"
    sizeByBrightness: boolean
    maxParticles: number
    dotSize: number
    invertLuminance: boolean
    revealDuration: number
}

function findStartIndex(cells: DotCell[], target: number): number {
    let low = 0
    let high = cells.length - 1
    let ans = cells.length
    while (low <= high) {
        const mid = (low + high) >>> 1
        if (cells[mid].diagOrder >= target) {
            ans = mid
            high = mid - 1
        } else {
            low = mid + 1
        }
    }
    return ans
}

const AsciiDissolveCanvas: React.FC<AsciiDissolveCanvasProps> = React.memo(
    ({
        imageSrc,
        isRevealed,
        colorMode,
        customColor,
        density,
        threshold,
        filterMode,
        sizeByBrightness,
        maxParticles,
        dotSize,
        invertLuminance,
        revealDuration,
    }) => {
        const containerRef = React.useRef<HTMLDivElement>(null)
        const canvasRef = React.useRef<HTMLCanvasElement>(null)
        const ctxRef = React.useRef<CanvasRenderingContext2D | null>(null)
        const staticCanvasRef = React.useRef<HTMLCanvasElement | null>(null)
        const loadedImgRef = React.useRef<HTMLImageElement | null>(null)
        const cellsRef = React.useRef<DotCell[]>([])
        const dimsRef = React.useRef({ width: 0, height: 0, dpr: 1 })

        const progressRef = React.useRef(0)
        const animStateRef = React.useRef<{
            startTime: number
            fromProgress: number
            toProgress: number
            rafId: number | null
        }>({
            startTime: 0,
            fromProgress: 0,
            toProgress: 0,
            rafId: null,
        })

        const buildStaticBuffer = React.useCallback(
            (w: number, h: number, dpr: number, cells: DotCell[]) => {
                if (!staticCanvasRef.current) {
                    staticCanvasRef.current = document.createElement("canvas")
                }
                const sCanvas = staticCanvasRef.current
                sCanvas.width = w * dpr
                sCanvas.height = h * dpr
                const sCtx = sCanvas.getContext("2d")
                if (!sCtx) return

                sCtx.clearRect(0, 0, sCanvas.width, sCanvas.height)
                sCtx.save()
                sCtx.scale(dpr, dpr)

                const total = cells.length
                const isSingleColor = colorMode !== "image"
                if (isSingleColor && total > 0) {
                    sCtx.fillStyle = cells[0].fillStyle
                }

                for (let i = 0; i < total; i++) {
                    const cell = cells[i]
                    if (!isSingleColor) sCtx.fillStyle = cell.fillStyle
                    sCtx.globalAlpha = cell.baseAlpha

                    if (cell.radius <= 1.8) {
                        sCtx.fillRect(
                            cell.x - cell.radius,
                            cell.y - cell.radius,
                            cell.size,
                            cell.size
                        )
                    } else {
                        sCtx.beginPath()
                        sCtx.arc(cell.x, cell.y, cell.radius, 0, Math.PI * 2)
                        sCtx.fill()
                    }
                }
                sCtx.restore()
            },
            [colorMode]
        )

        const sampleImage = React.useCallback(
            (img: HTMLImageElement, w: number, h: number, dpr: number) => {
                if (w <= 0 || h <= 0 || !img.complete) return

                const isCompact =
                    typeof window !== "undefined" &&
                    (window.innerWidth <= 768 ||
                        (navigator.hardwareConcurrency || 8) <= 4 ||
                        ((navigator as unknown as { deviceMemory?: number })
                            .deviceMemory || 8) <= 4)

                const effectiveMax = isCompact
                    ? Math.min(maxParticles, 4500)
                    : maxParticles

                let step = Math.max(isCompact ? 3 : 2, Math.round(density))
                const rawEst = (w / step) * (h / step) * 0.6
                if (rawEst > effectiveMax) {
                    step = Math.ceil(Math.sqrt((w * h * 0.6) / effectiveMax))
                }

                // Downscaled offscreen canvas: reduces getImageData pixel readback by step^2
                const gridW = Math.max(1, Math.ceil(w / step))
                const gridH = Math.max(1, Math.ceil(h / step))
                const invStep = 1 / step

                const offscreen = document.createElement("canvas")
                offscreen.width = gridW
                offscreen.height = gridH
                const ctx = offscreen.getContext("2d", {
                    willReadFrequently: true,
                })
                if (!ctx) return

                const imgW = img.naturalWidth || img.width
                const imgH = img.naturalHeight || img.height
                const scale = Math.max(w / imgW, h / imgH)
                const drawW = imgW * scale
                const drawH = imgH * scale
                const posX = (w - drawW) / 2
                const posY = (h - drawH) / 2

                try {
                    ctx.setTransform(invStep, 0, 0, invStep, 0, 0)
                    ctx.drawImage(img, posX, posY, drawW, drawH)
                    const data = ctx.getImageData(0, 0, gridW, gridH).data

                    let hasTransparency = false
                    const checkStep = Math.max(1, Math.floor(gridW / 24))
                    for (let cy = 0; cy < gridH; cy += checkStep) {
                        const rowOff = cy * gridW
                        for (let cx = 0; cx < gridW; cx += checkStep) {
                            if (data[(rowOff + cx) * 4 + 3] < 200) {
                                hasTransparency = true
                                break
                            }
                        }
                        if (hasTransparency) break
                    }

                    const cutoff = (threshold / 100) * 255
                    const [cr, cg, cb, ca] = parseColorToRgba(
                        customColor,
                        [99, 102, 241, 1]
                    )
                    const customFill = `rgb(${cr},${cg},${cb})`
                    const cells: DotCell[] = []
                    const halfStep = step * 0.5

                    for (let gy = 0; gy < gridH; gy++) {
                        const y = gy * step + halfStep
                        if (y >= h) continue
                        const rowOff = gy * gridW
                        for (let gx = 0; gx < gridW; gx++) {
                            const x = gx * step + halfStep
                            if (x >= w) continue
                            const idx = (rowOff + gx) * 4
                            const a = data[idx + 3]
                            if (a < 15) continue

                            const r = data[idx]
                            const g = data[idx + 1]
                            const b = data[idx + 2]

                            let brightness =
                                (r * 0.299 + g * 0.587 + b * 0.114) / 255
                            if (invertLuminance) brightness = 1 - brightness

                            const b255 = brightness * 255
                            if (filterMode === "auto") {
                                if (hasTransparency) {
                                    if (a < cutoff) continue
                                } else {
                                    if (b255 < cutoff) continue
                                }
                            } else if (filterMode === "dark") {
                                if (b255 < cutoff) continue
                            } else if (filterMode === "light") {
                                if (b255 > 255 - cutoff) continue
                            }

                            let fillStyle = ""
                            let baseAlpha = 1

                            if (colorMode === "custom") {
                                fillStyle = customFill
                                baseAlpha =
                                    (a / 255) * ca * (0.25 + 0.75 * brightness)
                            } else if (colorMode === "image") {
                                fillStyle = `rgb(${r},${g},${b})`
                                baseAlpha = (a / 255) * (0.3 + 0.7 * brightness)
                            } else {
                                fillStyle = COLORS.inkPrimary
                                baseAlpha = (a / 255) * brightness
                            }

                            const baseR = dotSize / 2
                            const radius = sizeByBrightness
                                ? Math.max(
                                    0.6,
                                    baseR * (0.25 + 0.75 * brightness)
                                )
                                : Math.max(0.6, baseR)

                            const diag = (y / h) * 0.65 + (x / w) * 0.35
                            const diagOrder = clamp(
                                diag + (Math.random() * 0.1 - 0.05),
                                0,
                                1
                            )

                            cells.push({
                                x,
                                y,
                                fillStyle,
                                baseAlpha,
                                radius,
                                size: radius * 2,
                                diagOrder,
                                charSeed: (Math.random() * GLITCH_LEN) | 0,
                            })
                        }
                    }

                    cells.sort((a, b) => a.diagOrder - b.diagOrder)
                    cellsRef.current = cells
                    buildStaticBuffer(w, h, dpr, cells)
                } catch (error) {
                    console.warn(
                        "AsciiDissolveCanvas: Не удалось прочитать пиксели (CORS):",
                        error
                    )
                    cellsRef.current = []
                }
            },
            [
                density,
                threshold,
                filterMode,
                sizeByBrightness,
                maxParticles,
                dotSize,
                customColor,
                colorMode,
                invertLuminance,
                buildStaticBuffer,
            ]
        )

        const draw = React.useCallback(() => {
            const canvas = canvasRef.current
            if (!canvas) return
            const ctx = ctxRef.current ?? canvas.getContext("2d")
            if (!ctx) return
            ctxRef.current = ctx

            const { width: w, height: h, dpr } = dimsRef.current
            if (w === 0 || h === 0) return

            const progress = progressRef.current

            if (progress >= 0.999) {
                ctx.clearRect(0, 0, canvas.width, canvas.height)
                return
            }

            if (progress <= 0.001 && staticCanvasRef.current) {
                ctx.clearRect(0, 0, canvas.width, canvas.height)
                ctx.drawImage(staticCanvasRef.current, 0, 0)
                return
            }

            ctx.clearRect(0, 0, canvas.width, canvas.height)
            ctx.save()
            ctx.scale(dpr, dpr)

            const cells = cellsRef.current
            const total = cells.length
            if (total === 0) {
                ctx.restore()
                return
            }

            const SCRAMBLE_BAND = 0.28
            const waveFront = progress * (1.0 + SCRAMBLE_BAND)

            const minVisibleOrder = waveFront - SCRAMBLE_BAND
            const startIdx = findStartIndex(cells, minVisibleOrder)
            const staticStartIdx = findStartIndex(cells, waveFront)

            const isSingleColor = colorMode !== "image"
            if (isSingleColor) {
                ctx.fillStyle = cells[0].fillStyle
            }

            ctx.font = `600 ${Math.max(8, dotSize * 3.6)}px ${MONO}`
            ctx.textAlign = "center"
            ctx.textBaseline = "middle"

            const frameJitter = (progress * 30) | 0

            for (let i = startIdx; i < staticStartIdx; i++) {
                const cell = cells[i]
                const delta = waveFront - cell.diagOrder
                const life = 1 - delta / SCRAMBLE_BAND

                if (!isSingleColor) ctx.fillStyle = cell.fillStyle
                ctx.globalAlpha = cell.baseAlpha * life

                const charIdx = (cell.charSeed + frameJitter) % GLITCH_LEN
                ctx.fillText(ASCII_GLITCH_CHARS[charIdx], cell.x, cell.y)
            }

            for (let i = staticStartIdx; i < total; i++) {
                const cell = cells[i]
                if (!isSingleColor) ctx.fillStyle = cell.fillStyle
                ctx.globalAlpha = cell.baseAlpha

                if (cell.radius <= 2.2) {
                    ctx.fillRect(
                        cell.x - cell.radius,
                        cell.y - cell.radius,
                        cell.size,
                        cell.size
                    )
                } else {
                    ctx.beginPath()
                    ctx.arc(cell.x, cell.y, cell.radius, 0, Math.PI * 2)
                    ctx.fill()
                }
            }

            ctx.restore()
        }, [dotSize, colorMode])

        React.useEffect(() => {
            const target = isRevealed ? 1 : 0
            if (Math.abs(progressRef.current - target) < 0.001) return

            const state = animStateRef.current
            if (state.rafId) cancelAnimationFrame(state.rafId)

            state.startTime = performance.now()
            state.fromProgress = progressRef.current
            state.toProgress = target

            const duration = Math.max(250, revealDuration)

            const tick = (now: number) => {
                const elapsed = now - state.startTime
                const linear = Math.min(1, elapsed / duration)
                const eased = 1 - Math.pow(1 - linear, 3)

                progressRef.current =
                    state.fromProgress +
                    (state.toProgress - state.fromProgress) * eased

                draw()

                if (linear < 1) {
                    state.rafId = requestAnimationFrame(tick)
                } else {
                    progressRef.current = state.toProgress
                    draw()
                    state.rafId = null
                }
            }

            state.rafId = requestAnimationFrame(tick)
            return () => {
                if (state.rafId) cancelAnimationFrame(state.rafId)
            }
        }, [isRevealed, revealDuration, draw])

        React.useEffect(() => {
            let mounted = true
            if (!imageSrc) return

            const img = new Image()
            img.crossOrigin = "anonymous"
            img.src = imageSrc

            img.onload = () => {
                if (!mounted) return
                loadedImgRef.current = img
                const { width, height, dpr } = dimsRef.current
                if (width > 0 && height > 0) {
                    sampleImage(img, width, height, dpr)
                    draw()
                }
            }
            return () => {
                mounted = false
            }
        }, [imageSrc, sampleImage, draw])

        React.useEffect(() => {
            const container = containerRef.current
            const canvas = canvasRef.current
            if (!container || !canvas) return

            ctxRef.current = canvas.getContext("2d")
            const isCompact =
                typeof window !== "undefined" &&
                (window.innerWidth <= 768 ||
                    (navigator.hardwareConcurrency || 8) <= 4 ||
                    ((navigator as unknown as { deviceMemory?: number })
                        .deviceMemory || 8) <= 4)
            const dpr = Math.min(
                typeof window !== "undefined"
                    ? window.devicePixelRatio || 1
                    : 1,
                isCompact ? 1 : 1.5
            )

            let resizeTimer: number | undefined
            const applyResize = () => {
                const w = container.clientWidth
                const h = container.clientHeight
                if (w === 0 || h === 0) return

                if (
                    dimsRef.current.width === w &&
                    dimsRef.current.height === h
                ) {
                    return
                }

                dimsRef.current = { width: w, height: h, dpr }
                canvas.width = Math.round(w * dpr)
                canvas.height = Math.round(h * dpr)
                canvas.style.width = `${w}px`
                canvas.style.height = `${h}px`

                if (loadedImgRef.current) {
                    sampleImage(loadedImgRef.current, w, h, dpr)
                }
                draw()
            }

            applyResize()
            const ro = new ResizeObserver(() => {
                window.clearTimeout(resizeTimer)
                resizeTimer = window.setTimeout(applyResize, 80)
            })
            ro.observe(container)
            return () => {
                window.clearTimeout(resizeTimer)
                ro.disconnect()
                if (staticCanvasRef.current) {
                    staticCanvasRef.current.width = 0
                    staticCanvasRef.current.height = 0
                    staticCanvasRef.current = null
                }
            }
        }, [sampleImage, draw])

        return (
            <div
                ref={containerRef}
                style={{
                    position: "absolute",
                    inset: 0,
                    width: "100%",
                    height: "100%",
                    pointerEvents: "none",
                    contain: "strict",
                }}
            >
                <canvas
                    ref={canvasRef}
                    style={{
                        display: "block",
                        width: "100%",
                        height: "100%",
                    }}
                />
            </div>
        )
    }
)

AsciiDissolveCanvas.displayName = "AsciiDissolveCanvas"

// ---------------------------------------------------------------------------
// 3. Оптимизированный BentoCard (Авто-замер высоты текста + Интерактивный аффорданс)
// ---------------------------------------------------------------------------
interface HintProps {
    show: boolean
    animation: "sheen" | "none" | string
    mobileText: string
    desktopText: string
    accentRgb: string
}

interface BentoCardProps {
    cardIndex: number
    item: any
    place: any
    tokens: any
    dotProps: any
    cardTypography: any
    hintProps: HintProps
    isMobile: boolean
    mobileCardHeight: number
    isMobileActive: boolean
    onMobileToggle: () => void
    onMeasureMobileContent: (index: number, height: number) => void
    uniqueClass: string
}

const BentoCard: React.FC<BentoCardProps> = React.memo(
    ({
        cardIndex,
        item,
        place,
        tokens,
        dotProps,
        cardTypography,
        hintProps,
        isMobile,
        mobileCardHeight,
        isMobileActive,
        onMobileToggle,
        onMeasureMobileContent,
        uniqueClass,
    }) => {
        const [isHovered, setIsHovered] = React.useState(false)
        const isRevealed = isHovered || isMobileActive

        const contentWrapRef = React.useRef<HTMLDivElement>(null)
        const descWrapRef = React.useRef<HTMLDivElement>(null)
        const [measuredDescHeight, setMeasuredDescHeight] =
            React.useState<number>(0)

        // Замер высоты раскрываемого блока описания
        React.useLayoutEffect(() => {
            const el = descWrapRef.current
            if (!el) return

            const updateHeight = () => {
                const h = Math.ceil(el.getBoundingClientRect().height)
                setMeasuredDescHeight((prev) => (prev !== h ? h : prev))
            }

            updateHeight()

            if (typeof ResizeObserver !== "undefined") {
                const ro = new ResizeObserver(updateHeight)
                ro.observe(el)
                return () => ro.disconnect()
            }
        }, [
            item.description,
            item.bullets,
            item.contentMode,
            cardTypography.descStyle,
            cardTypography.bulletGap,
            cardTypography.bulletStyle,
            isMobile,
        ])

        // Замер полной высоты контента карточки в мобильном режиме для синхронизации высоты всех карточек
        React.useLayoutEffect(() => {
            if (!isMobile) return
            const el = contentWrapRef.current
            if (!el) return

            const reportHeight = () => {
                const h = Math.ceil(el.offsetHeight)
                if (h > 0) {
                    onMeasureMobileContent(cardIndex, h)
                }
            }

            reportHeight()

            if (typeof ResizeObserver !== "undefined") {
                const ro = new ResizeObserver(reportHeight)
                ro.observe(el)
                return () => ro.disconnect()
            }
        }, [
            isMobile,
            cardIndex,
            onMeasureMobileContent,
            item.title,
            item.description,
            item.bullets,
            item.contentMode,
            cardTypography,
        ])

        const handleClick = (e: React.MouseEvent) => {
            const isTouch =
                isMobile ||
                (typeof window !== "undefined" &&
                    (window.matchMedia("(pointer: coarse)").matches ||
                        "ontouchstart" in window))

            if (isTouch) {
                e.stopPropagation()
                onMobileToggle()
            }
        }

        const handleKeyDown = (e: React.KeyboardEvent) => {
            if (e.key === "Enter" || e.key === " ") {
                e.preventDefault()
                e.stopPropagation()
                if (isMobile) {
                    onMobileToggle()
                } else {
                    setIsHovered((prev) => !prev)
                }
            }
        }

        // 21px — точная высота разделительной линии (1px) + её вертикальные margin (10px сверху + 10px снизу)
        const idleTranslateY = measuredDescHeight + 21
        const showAsBullets =
            item.contentMode === "bullets" && item.bullets.length > 0

        const enableSheen = hintProps.show && hintProps.animation !== "none"
        const hintLabel = isMobile
            ? hintProps.mobileText
            : hintProps.desktopText
        const staggerDelay = `${((cardIndex * 0.9) % 5.4).toFixed(2)}s`
        const hintIconColor = cardTypography.titleStyle.color

        return (
            <div
                className={`bento-card-${uniqueClass}`}
                role="button"
                tabIndex={0}
                aria-expanded={isRevealed}
                aria-label={`${item.title} — ${isRevealed ? "скрыть подробности" : "показать подробности"}`}
                onClick={handleClick}
                onKeyDown={handleKeyDown}
                onPointerEnter={() => !isMobile && setIsHovered(true)}
                onPointerLeave={() => !isMobile && setIsHovered(false)}
                style={{
                    gridColumn: isMobile
                        ? undefined
                        : `${place.colStart} / span ${place.colSpan}`,
                    gridRow: isMobile
                        ? undefined
                        : `${place.rowStart} / span ${place.rowSpan}`,
                    width: isMobile ? "100%" : undefined,
                    minHeight: isMobile ? mobileCardHeight : 0,
                    height: isMobile ? mobileCardHeight : "100%",
                    position: "relative",
                    display: "block",
                    padding: 0,
                    margin: 0,
                    borderRadius: tokens.radius,
                    background: tokens.tileBg,
                    border: "none",
                    overflow: "hidden",
                    cursor: "pointer",
                    boxShadow: tokens.shadow,
                    contain: "layout paint",
                    minWidth: 0,
                    outline: "none",
                }}
            >
                <AsciiDissolveCanvas
                    imageSrc={item.src}
                    isRevealed={isRevealed}
                    colorMode={dotProps.colorMode}
                    customColor={dotProps.customColor}
                    density={dotProps.density}
                    threshold={dotProps.threshold}
                    filterMode={dotProps.filterMode}
                    sizeByBrightness={dotProps.sizeByBrightness}
                    maxParticles={dotProps.maxParticles}
                    dotSize={dotProps.dotSize}
                    invertLuminance={dotProps.invertLuminance}
                    revealDuration={dotProps.revealDuration}
                />

                {/* Периодический скан-блик (сигнал интерактивности, не зависит от длины контента) */}
                {enableSheen && (
                    <div
                        aria-hidden="true"
                        style={{
                            position: "absolute",
                            inset: 0,
                            overflow: "hidden",
                            pointerEvents: "none",
                            zIndex: 1,
                            opacity: isRevealed ? 0 : 1,
                            transition: `opacity 300ms ${EASE}`,
                        }}
                    >
                        <div
                            className={`bento-sheen-${uniqueClass}`}
                            style={{
                                position: "absolute",
                                top: 0,
                                left: 0,
                                width: "55%",
                                height: "100%",
                                background: `linear-gradient(90deg, transparent 0%, rgba(${hintProps.accentRgb}, 0.14) 50%, transparent 100%)`,
                                animationDelay: staggerDelay,
                                willChange: "transform, opacity",
                            }}
                        />
                    </div>
                )}

                <div
                    style={{
                        position: "absolute",
                        inset: 0,
                        background:
                            `linear-gradient(to top, rgba(${PALETTE_RGB.n950},0.88) 0%, rgba(${PALETTE_RGB.n950},0.35) 45%, transparent 75%)`,
                        opacity: isRevealed ? 0 : 1,
                        transition: `opacity 400ms ${EASE}`,
                        willChange: "opacity",
                        pointerEvents: "none",
                    }}
                />

                {/* Верхний правый индикатор интерактивности (+ / ×) с фоном карточки */}
                {hintProps.show && (
                    <div
                        aria-hidden="true"
                        style={{
                            position: "absolute",
                            top: 14,
                            right: 14,
                            zIndex: 3,
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 6,
                            height: 28,
                            padding:
                                !isRevealed && hintLabel ? "0 10px" : "0 9px",
                            borderRadius: 999,
                            background: tokens.tileBg,
                            border: "none",
                            pointerEvents: "none",
                            userSelect: "none",
                            opacity: isRevealed && !isMobile ? 0.5 : 1,
                            transition: `opacity 280ms ${EASE}, padding 280ms ${EASE}`,
                        }}
                    >
                        {!isRevealed && hintLabel && (
                            <span
                                style={{
                                    fontFamily: MONO,
                                    fontSize: 10,
                                    fontWeight: 600,
                                    letterSpacing: "0.1em",
                                    textTransform: "uppercase",
                                    color: hintIconColor,
                                    opacity: 0.85,
                                    lineHeight: 1,
                                    whiteSpace: "nowrap",
                                }}
                            >
                                {hintLabel}
                            </span>
                        )}

                        <span
                            style={{
                                position: "relative",
                                width: 10,
                                height: 10,
                                display: "inline-block",
                                flexShrink: 0,
                                opacity: isRevealed ? 1 : 0.85,
                                transform: isRevealed
                                    ? "rotate(45deg)"
                                    : "rotate(0deg)",
                                transition: `transform 320ms ${EASE}, opacity 280ms ${EASE}`,
                            }}
                        >
                            <span
                                style={{
                                    position: "absolute",
                                    top: "50%",
                                    left: 0,
                                    right: 0,
                                    height: 1.5,
                                    marginTop: -0.75,
                                    borderRadius: 1,
                                    background: hintIconColor,
                                }}
                            />
                            <span
                                style={{
                                    position: "absolute",
                                    left: "50%",
                                    top: 0,
                                    bottom: 0,
                                    width: 1.5,
                                    marginLeft: -0.75,
                                    borderRadius: 1,
                                    background: hintIconColor,
                                }}
                            />
                        </span>
                    </div>
                )}

                <div
                    ref={contentWrapRef}
                    style={{
                        position: "absolute",
                        left: 0,
                        right: 0,
                        bottom: 0,
                        padding: isMobile ? "18px 20px" : "20px 22px",
                        display: "flex",
                        flexDirection: "column",
                        zIndex: 2,
                        pointerEvents: "none",
                        background: "transparent",
                        boxSizing: "border-box",
                        transform: isRevealed
                            ? "translate3d(0, 0, 0)"
                            : `translate3d(0, ${idleTranslateY}px, 0)`,
                        transition: `transform 420ms ${EASE}`,
                        willChange: "transform",
                    }}
                >
                    {cardTypography.showBadge && (
                        <div
                            style={{
                                ...cardTypography.badgeStyle,
                                marginBottom: 4,
                                opacity: isRevealed ? 1 : 0.7,
                                transition: `opacity 300ms ${EASE}`,
                            }}
                        >
                            <ScrambleText
                                text={`[0${place.displayIndex + 1}]`}
                                active={isRevealed}
                                duration={320}
                                enabled={cardTypography.enableTextScramble}
                                lockDimensions={false}
                            />
                        </div>
                    )}

                    <h3
                        style={{
                            margin: 0,
                            ...cardTypography.titleStyle,
                        }}
                    >
                        <ScrambleText
                            text={item.title}
                            active={isRevealed}
                            duration={380}
                            enabled={cardTypography.enableTextScramble}
                        />
                    </h3>

                    <div
                        style={{
                            height: 1,
                            width: 40,
                            background: resolveColorString(
                                dotProps.customColor,
                                `rgba(${PALETTE_RGB.n100},0.3)`
                            ),
                            margin: "10px 0",
                            transformOrigin: "left center",
                            transform: isRevealed ? "scaleX(1)" : "scaleX(0)",
                            opacity: isRevealed ? 1 : 0,
                            transition: `transform 400ms ${EASE}, opacity 400ms ${EASE}`,
                            willChange: "transform, opacity",
                        }}
                    />

                    <div
                        ref={descWrapRef}
                        style={{
                            width: "100%",
                            height: "auto",
                            opacity: isRevealed ? 1 : 0,
                            transition: `opacity 350ms ${EASE}`,
                            willChange: "opacity",
                            position: "relative",
                        }}
                    >
                        {showAsBullets ? (
                            <ScrambleBulletList
                                items={item.bullets}
                                active={isRevealed}
                                duration={dotProps.revealDuration}
                                enabled={cardTypography.enableTextScramble}
                                descStyle={cardTypography.descStyle}
                                bulletStyle={cardTypography.bulletStyle}
                                bulletColor={cardTypography.bulletColor}
                                bulletGap={cardTypography.bulletGap}
                            />
                        ) : (
                            <p
                                style={{
                                    margin: 0,
                                    ...cardTypography.descStyle,
                                }}
                            >
                                <ScrambleText
                                    text={
                                        item.description ||
                                        "Подробное описание услуги."
                                    }
                                    active={isRevealed}
                                    duration={dotProps.revealDuration}
                                    enabled={cardTypography.enableTextScramble}
                                />
                            </p>
                        )}
                    </div>
                </div>
            </div>
        )
    }
)

BentoCard.displayName = "BentoCard"

const P = (
    i: number,
    c: number,
    cs: number,
    r: number,
    rs: number,
    featured = false
) => ({
    displayIndex: i,
    colStart: c,
    colSpan: cs,
    rowStart: r,
    rowSpan: rs,
    featured,
})

function wideFeaturedLeft(n: number) {
    if (n === 1) return { tiles: [P(0, 1, 12, 1, 3, true)], rows: 3 }
    if (n === 2)
        return { tiles: [P(0, 1, 8, 1, 2, true), P(1, 9, 4, 1, 2)], rows: 2 }
    if (n === 3)
        return {
            tiles: [P(0, 1, 8, 1, 4, true), P(1, 9, 4, 1, 2), P(2, 9, 4, 3, 2)],
            rows: 4,
        }
    if (n === 4)
        return {
            tiles: [
                P(0, 1, 8, 1, 2, true),
                P(1, 9, 4, 1, 2),
                P(2, 1, 6, 3, 2),
                P(3, 7, 6, 3, 2),
            ],
            rows: 4,
        }
    return {
        tiles: [
            P(0, 1, 8, 1, 2, true),
            P(1, 9, 4, 1, 2),
            P(2, 1, 4, 3, 2),
            P(3, 5, 4, 3, 2),
            P(4, 9, 4, 3, 2),
        ],
        rows: 4,
    }
}

function wideBalanced(n: number) {
    const cols = 3
    const span = Math.floor(COLS / cols)
    const tiles: any[] = []
    let row = 1
    for (let i = 0; i < n; i += cols) {
        const inRow = Math.min(cols, n - i)
        const rowSpanCols = inRow === cols ? span : Math.floor(COLS / inRow)
        for (let k = 0; k < inRow; k++) {
            tiles.push(
                P(i + k, 1 + k * rowSpanCols, rowSpanCols, row, 2, i + k === 0)
            )
        }
        row += 2
    }
    return { tiles, rows: row - 1 }
}

function getLayoutSpec(count: number, preset: string) {
    if (count <= 0) return { tiles: [], rows: 0 }
    if (preset === "balanced") return wideBalanced(count)
    return wideFeaturedLeft(count)
}

function normalizeImages(items: any[]) {
    return (Array.isArray(items) ? items : [])
        .map((it, i) => {
            const rawDesc = String(it?.description ?? it?.caption ?? "").trim()
            const contentMode: "bullets" | "paragraph" =
                it?.contentMode === "paragraph" ? "paragraph" : "bullets"

            return {
                src:
                    it?.image?.src ||
                    (typeof it?.image === "string" ? it?.image : ""),
                title: String(it?.title ?? `Услуга ${i + 1}`).trim(),
                description: rawDesc,
                contentMode,
                bullets: parseBullets(rawDesc),
                sourceIndex: i,
            }
        })
        .filter((x) => !!x.src)
        .slice(0, 12)
}

export default function AsciiBentoGrid(props: any) {
    const {
        images: imagesProp,
        layout = "auto",
        gap = 14,
        tileRadius = 14,
        paddingTop = 0,
        paddingBottom = 0,
        backgroundColor = COLORS.bgCanvas,
        colorMode = "custom",
        customColor = COLORS.accent,
        invertLuminance = false,

        density = 5,
        threshold = 15,
        filterMode = "auto",
        sizeByBrightness = true,
        maxParticles = 15000,
        dotSize = 2.6,
        revealDuration = 460,

        desktopRowHeight = 135,
        fullScreenHeight = true,

        mobileBreakpoint = 768,
        mobileCardHeight = 250,

        showInteractiveHint = true,
        hintAnimation = "sheen",
        mobileHintText = "TAP",
        desktopHintText = "",

        showSectionHeader = true,
        sectionBadge = "SERVICES",
        sectionTitle = "My Services",
        sectionSubtitle = "Expertise & design disciplines tailored to your needs",
        sectionTitleFont,
        sectionTitleSize = 48,
        sectionTitleColor = COLORS.inkPrimary,
        sectionHeaderSpacing = 24,

        cardTitleFont,
        cardTitleSize = 24,
        cardTitleColor = COLORS.inkPrimary,

        cardDescFont,
        cardDescSize = 16,
        cardDescLineHeight = 1.55,
        cardDescColor = COLORS.inkSecondary,

        bulletStyle = "ascii",
        bulletColor = COLORS.inkSoft,
        bulletGap = 5,

        showCardBadge = true,
        cardBadgeFont,
        cardBadgeSize = 12,
        cardBadgeColor = COLORS.inkMuted,

        enableTextScramble = true,
        style,
    } = props

    const uid = React.useId().replace(/:/g, "")
    const rootRef = React.useRef<HTMLDivElement>(null)

    const [measuredWidth, setMeasuredWidth] = React.useState<number>(() => {
        if (typeof window !== "undefined" && window.innerWidth) {
            return window.innerWidth
        }
        return INTRINSIC
    })

    const [activeMobileCard, setActiveMobileCard] = React.useState<
        number | null
    >(null)

    const mobileHeightsRef = React.useRef<Record<number, number>>({})
    const [maxMobileContentHeight, setMaxMobileContentHeight] =
        React.useState<number>(0)

    React.useEffect(() => {
        const el = rootRef.current
        if (!el || typeof ResizeObserver === "undefined") return
        const ro = new ResizeObserver((entries) => {
            const w = entries[0]?.contentRect?.width
            if (w) {
                const rounded = Math.round(w)
                setMeasuredWidth((prev) =>
                    Math.abs(prev - rounded) > 1 ? rounded : prev
                )
            }
        })
        ro.observe(el)
        return () => ro.disconnect()
    }, [])

    const isMobile = measuredWidth <= mobileBreakpoint
    const items = React.useMemo(() => normalizeImages(imagesProp), [imagesProp])
    const spec = React.useMemo(
        () => getLayoutSpec(items.length, layout),
        [items.length, layout]
    )

    // Очистка устаревших замеров при изменении числа карточек или выходе из мобильного режима
    React.useEffect(() => {
        if (!isMobile) {
            mobileHeightsRef.current = {}
            setMaxMobileContentHeight(0)
            return
        }
        const map = mobileHeightsRef.current
        let changed = false
        for (const key of Object.keys(map)) {
            if (Number(key) >= items.length) {
                delete map[Number(key)]
                changed = true
            }
        }
        if (changed) {
            const vals = Object.values(map)
            const nextMax = vals.length ? Math.max(...vals) : 0
            setMaxMobileContentHeight((prev) =>
                prev !== nextMax ? nextMax : prev
            )
        }
    }, [items.length, isMobile])

    const handleMeasureMobileContent = React.useCallback(
        (index: number, height: number) => {
            const map = mobileHeightsRef.current
            if (map[index] === height) return
            map[index] = height
            const vals = Object.values(map)
            const nextMax = vals.length ? Math.max(...vals) : 0
            setMaxMobileContentHeight((prev) =>
                prev !== nextMax ? nextMax : prev
            )
        },
        []
    )

    const effectiveMobileCardHeight = React.useMemo(() => {
        const baseHeight = num(mobileCardHeight, 250)
        if (!isMobile || maxMobileContentHeight <= 0) return baseHeight
        const buffer = showInteractiveHint
            ? MOBILE_VERTICAL_BUFFER_WITH_HINT
            : MOBILE_VERTICAL_BUFFER
        return Math.max(baseHeight, maxMobileContentHeight + buffer)
    }, [
        isMobile,
        mobileCardHeight,
        maxMobileContentHeight,
        showInteractiveHint,
    ])

    const dotProps = React.useMemo(
        () => ({
            colorMode,
            customColor,
            invertLuminance,
            density,
            threshold,
            filterMode,
            sizeByBrightness,
            maxParticles,
            dotSize,
            revealDuration,
        }),
        [
            colorMode,
            customColor,
            invertLuminance,
            density,
            threshold,
            filterMode,
            sizeByBrightness,
            maxParticles,
            dotSize,
            revealDuration,
        ]
    )

    const hintProps = React.useMemo<HintProps>(() => {
        const [r, g, b] = parseColorToRgba(customColor, [99, 102, 241, 1])
        return {
            show: Boolean(showInteractiveHint),
            animation: hintAnimation,
            mobileText: String(mobileHintText ?? "").trim(),
            desktopText: String(desktopHintText ?? "").trim(),
            accentRgb: `${r}, ${g}, ${b}`,
        }
    }, [
        showInteractiveHint,
        hintAnimation,
        mobileHintText,
        desktopHintText,
        customColor,
    ])

    const cardTypography = React.useMemo(() => {
        const tf = cardTitleFont || {}
        const df = cardDescFont || {}
        const bf = cardBadgeFont || {}

        return {
            showBadge: showCardBadge,
            enableTextScramble,
            bulletStyle,
            bulletColor: resolveColorString(bulletColor, COLORS.inkMuted),
            bulletGap: num(bulletGap, 5),
            titleStyle: {
                fontFamily: tf.fontFamily || SANS,
                fontSize: num(
                    cardTitleSize,
                    tf.fontSize ? parseFloat(tf.fontSize) : 20
                ),
                fontWeight: tf.fontWeight || 600,
                fontStyle: tf.fontStyle || "normal",
                letterSpacing: tf.letterSpacing || "-0.02em",
                color: resolveColorString(cardTitleColor, COLORS.inkPrimary),
                lineHeight: tf.lineHeight || 1.25,
            },
            descStyle: {
                fontFamily: df.fontFamily || SANS,
                fontSize: num(
                    cardDescSize,
                    df.fontSize ? parseFloat(df.fontSize) : 13
                ),
                fontWeight: df.fontWeight || 400,
                fontStyle: df.fontStyle || "normal",
                letterSpacing: df.letterSpacing || "normal",
                color: resolveColorString(
                    cardDescColor,
                    `rgba(${PALETTE_RGB.n100},0.85)`
                ),
                lineHeight: num(cardDescLineHeight, 1.45),
            },
            badgeStyle: {
                fontFamily: bf.fontFamily || MONO,
                fontSize: num(cardBadgeSize, 11),
                fontWeight: bf.fontWeight || 600,
                letterSpacing: "0.14em",
                textTransform: "uppercase" as const,
                color: resolveColorString(cardBadgeColor, COLORS.inkMuted),
            },
        }
    }, [
        cardTitleFont,
        cardTitleSize,
        cardTitleColor,
        cardDescFont,
        cardDescSize,
        cardDescLineHeight,
        cardDescColor,
        bulletStyle,
        bulletColor,
        bulletGap,
        showCardBadge,
        cardBadgeFont,
        cardBadgeSize,
        cardBadgeColor,
        enableTextScramble,
    ])

    const tokens = React.useMemo(
        () => ({
            radius: tileRadius,
            tileBg: backgroundColor,
            shadow: "0 8px 24px rgba(0,0,0,0.4)",
        }),
        [tileRadius, backgroundColor]
    )

    if (!items.length) {
        return (
            <div
                ref={rootRef}
                style={{
                    ...style,
                    width: "100%",
                    padding: 48,
                    textAlign: "center",
                    border: `1px dashed rgba(${PALETTE_RGB.n100},0.2)`,
                    borderRadius: 14,
                    color: `rgba(${PALETTE_RGB.n100},0.5)`,
                    fontFamily: SANS,
                }}
            >
                Добавьте карточки услуг в панели свойств
            </div>
        )
    }

    const currentSectionTitleSize = isMobile
        ? Math.min(sectionTitleSize, 24)
        : sectionTitleSize

    const isFullHeightActive = fullScreenHeight && !isMobile
    const resolvedPaddingTop = num(paddingTop, 0)
    const resolvedPaddingBottom = num(paddingBottom, 0)

    return (
        <div
            ref={rootRef}
            onClick={() => setActiveMobileCard(null)}
            style={{
                ...style,
                width: "100%",
                height: isFullHeightActive ? "100dvh" : style?.height || "auto",
                minHeight: isFullHeightActive ? "100dvh" : undefined,
                maxHeight: isFullHeightActive ? "100dvh" : undefined,
                paddingTop: resolvedPaddingTop,
                paddingBottom: resolvedPaddingBottom,
                position: "relative",
                display: "flex",
                flexDirection: "column",
                boxSizing: "border-box",
                overflow: isFullHeightActive ? "hidden" : undefined,
            }}
        >
            <style>{`
                @keyframes bento-sheen-${uid} {
                    0%, 72% { transform: translateX(-140%) skewX(-20deg); opacity: 0; }
                    78% { opacity: 1; }
                    96% { opacity: 1; }
                    100% { transform: translateX(240%) skewX(-20deg); opacity: 0; }
                }
                .bento-sheen-${uid} {
                    animation: bento-sheen-${uid} 6.4s cubic-bezier(0.22, 1, 0.36, 1) infinite;
                }
                @media (prefers-reduced-motion: reduce) {
                    .bento-sheen-${uid} {
                        animation: none !important;
                        opacity: 0 !important;
                    }
                }
                @media (max-width: ${mobileBreakpoint}px) {
                    .bento-grid-container-${uid} {
                        display: flex !important;
                        flex-direction: column !important;
                        gap: ${gap}px !important;
                        flex: none !important;
                        height: auto !important;
                    }
                    .bento-card-${uid} {
                        grid-column: auto !important;
                        grid-row: auto !important;
                        width: 100% !important;
                        min-height: ${effectiveMobileCardHeight}px !important;
                        height: ${effectiveMobileCardHeight}px !important;
                    }
                }
            `}</style>

            {showSectionHeader && (
                <div
                    style={{
                        display: "flex",
                        alignItems: "flex-end",
                        justifyContent: "space-between",
                        gap: 16,
                        marginBottom: isMobile ? 16 : sectionHeaderSpacing,
                        width: "100%",
                        flexShrink: 0,
                    }}
                >
                    <div>
                        {sectionBadge && (
                            <div
                                style={{
                                    fontSize: 11,
                                    fontWeight: 600,
                                    letterSpacing: "0.14em",
                                    textTransform: "uppercase",
                                    color: resolveColorString(
                                        customColor,
                                        COLORS.inkMuted
                                    ),
                                    marginBottom: 4,
                                    fontFamily: MONO,
                                }}
                            >
                                {sectionBadge}
                            </div>
                        )}
                        <AsciiText
                            role="h2"
                            text={sectionTitle}
                            style={{
                                margin: 0,
                                fontSize: currentSectionTitleSize,
                                fontWeight: 600,
                                letterSpacing: "-0.03em",
                                lineHeight: 1.15,
                                color: sectionTitleColor,
                                ...sectionTitleFont,
                            }}
                        />
                    </div>
                    {sectionSubtitle && !isMobile && (
                        <p
                            style={{
                                margin: 0,
                                fontSize: 13,
                                color: `rgba(${PALETTE_RGB.n100},0.6)`,
                                maxWidth: 320,
                                textAlign: "right",
                                lineHeight: 1.4,
                                fontFamily: SANS,
                            }}
                        >
                            {sectionSubtitle}
                        </p>
                    )}
                </div>
            )}

            <div
                className={`bento-grid-container-${uid}`}
                style={{
                    display: isMobile ? "flex" : "grid",
                    flexDirection: isMobile ? "column" : undefined,
                    gridTemplateColumns: isMobile
                        ? undefined
                        : `repeat(${COLS}, minmax(0, 1fr))`,
                    gridTemplateRows: isMobile
                        ? undefined
                        : isFullHeightActive
                            ? `repeat(${Math.max(1, spec.rows)}, minmax(0, 1fr))`
                            : undefined,
                    gridAutoRows:
                        isMobile || isFullHeightActive
                            ? undefined
                            : `${desktopRowHeight}px`,
                    gap,
                    width: "100%",
                    flex: isFullHeightActive ? "1 1 0%" : undefined,
                    minHeight: 0,
                }}
            >
                {items.map((item: any, idx: number) => {
                    const place = spec.tiles[idx] || P(idx, 1, 12, 1, 2)
                    const isMobileActive = activeMobileCard === idx

                    return (
                        <BentoCard
                            key={idx}
                            cardIndex={idx}
                            item={item}
                            place={place}
                            tokens={tokens}
                            dotProps={dotProps}
                            cardTypography={cardTypography}
                            hintProps={hintProps}
                            isMobile={isMobile}
                            mobileCardHeight={effectiveMobileCardHeight}
                            isMobileActive={isMobileActive}
                            onMobileToggle={() =>
                                setActiveMobileCard(isMobileActive ? null : idx)
                            }
                            onMeasureMobileContent={handleMeasureMobileContent}
                            uniqueClass={uid}
                        />
                    )
                })}
            </div>
        </div>
    )
}

AsciiBentoGrid.displayName = "AsciiBentoGrid"


