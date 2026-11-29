import * as React from "react"
import { COLORS, PALETTE_RGB } from "../styles/palette"
/* -------------------------------------------------------------------------- 
0. ASCII ДЕКОМПИЛЯЦИЯ & ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ
-------------------------------------------------------------------------- */
const SCRAMBLE_GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&@$*<>/\\[]{}"
const MATRIX_CHARS = "@#W$9876543210?!abc;:+=-,._ "
const BG_BASE_HEX = COLORS.bgCanvas

interface RGBAColor {
    r: number
    g: number
    b: number
    a: number
}

type TargetKind = "frontier-rect" | "arbitrary-shape"

interface FrontierTarget {
    kind: TargetKind
    rawElement: HTMLElement
    left: number
    top: number
    width: number
    height: number
    solidColor: RGBAColor | null
    alphaMask: Uint8ClampedArray | null
    maskWidth: number
    maskHeight: number
}

interface PreparedTarget extends FrontierTarget {
    cellSize: number
    fontSize: number
    cols: number
    rows: number
    colorData: Uint8ClampedArray | null
}

function pseudoRandom(n: number): number {
    const x = Math.sin((n + 1) * 12.9898) * 43758.5453
    return x - Math.floor(x)
}

const clamp = (value: number, min: number, max: number) =>
    Math.max(min, Math.min(max, value))

function computeAdaptiveCell(
    width: number,
    height: number,
    kind: TargetKind
): { cellSize: number; fontSize: number } {
    if (kind === "arbitrary-shape") {
        const dim = Math.min(width, height)
        const cellSize = clamp(Math.round(dim / 5), 6, 10)
        const fontSize = Math.max(6, Math.round(cellSize * 0.88))
        return { cellSize, fontSize }
    }

    const characteristicDim = Math.sqrt(Math.max(1, width * height))
    const scaleFactor = Math.pow(characteristicDim / 320, 0.4)
    const cellSize = clamp(Math.round(12 * scaleFactor), 8, 20)
    const fontSize = Math.max(7, Math.round(cellSize * 0.88))
    return { cellSize, fontSize }
}

function collectHybridVisualTargets(
    root: HTMLElement,
    hostRect: DOMRect
): FrontierTarget[] {
    const targets: FrontierTarget[] = []
    const all = Array.from(root.querySelectorAll<HTMLElement>("*"))

    for (const el of all) {
        if (el === root) continue
        if (el.tagName === "CANVAS" && el.hasAttribute("data-ascii-canvas"))
            continue
        if (
            el.hasAttribute("data-ascii-ignore") ||
            el.closest("[data-ascii-ignore]")
        )
            continue

        const tag = el.tagName.toLowerCase()
        if (
            tag === "h1" ||
            tag === "h2" ||
            el.hasAttribute("data-ascii-header")
        ) {
            continue
        }

        const style = window.getComputedStyle(el)
        if (
            style.display === "none" ||
            style.visibility === "hidden" ||
            style.opacity === "0"
        )
            continue

        const rect = el.getBoundingClientRect()
        if (rect.width < 12 || rect.height < 12) continue

        if (
            rect.bottom <= hostRect.top ||
            rect.top >= hostRect.bottom ||
            rect.right <= hostRect.left ||
            rect.left >= hostRect.right
        ) {
            continue
        }

        const left = rect.left - hostRect.left
        const top = rect.top - hostRect.top

        const isTargetCard =
            el.hasAttribute("data-ascii-target") ||
            el.classList.contains("bento-card") ||
            el.className.toString().includes("bento-card") ||
            tag === "img"

        if (isTargetCard) {
            targets.push({
                kind: "frontier-rect",
                rawElement: el,
                left,
                top,
                width: rect.width,
                height: rect.height,
                solidColor: { r: 242, g: 240, b: 235, a: 1 },
                alphaMask: null,
                maskWidth: 0,
                maskHeight: 0,
            })
        }
    }

    return targets
}

function useScrambleHeaders(
    containerRef: React.RefObject<HTMLDivElement | null>,
    isInView: boolean
) {
    const hasScrambledRef = React.useRef(false)

    React.useEffect(() => {
        if (!isInView || !containerRef.current || hasScrambledRef.current)
            return
        const root = containerRef.current

        const headingElements = Array.from(
            root.querySelectorAll<HTMLElement>(
                "h1, h2, [data-ascii-header='true']"
            )
        ).filter((el) => {
            const tag = el.tagName.toLowerCase()
            return !(
                tag === "button" ||
                tag === "input" ||
                el.closest("button")
            )
        })

        if (headingElements.length === 0) return
        hasScrambledRef.current = true

        const cleanups: (() => void)[] = []

        headingElements.forEach((el) => {
            let originalText = el.getAttribute("data-original-text")
            if (!originalText) {
                originalText = el.textContent || ""
                if (!originalText.trim()) return
                el.setAttribute("data-original-text", originalText)
            }

            const totalNonSpace = originalText
                .split("")
                .filter((c) => !/\s/.test(c)).length
            const duration = 0.52
            const stagger = 0.02
            const startTime = performance.now()
            let rafId = 0

            const update = (now: number) => {
                const elapsed = (now - startTime) / 1000
                let completed = 0

                const result = originalText!
                    .split("")
                    .map((char, i) => {
                        if (/\s/.test(char)) return char
                        const revealAt = i * stagger
                        if (elapsed >= revealAt + duration) {
                            completed++
                            return char
                        }
                        if (elapsed < revealAt) return " "
                        const seed = Math.floor(elapsed / 0.045) + i
                        return SCRAMBLE_GLYPHS[
                            Math.floor(
                                pseudoRandom(seed) * SCRAMBLE_GLYPHS.length
                            )
                        ]
                    })
                    .join("")

                el.innerText = result

                if (completed < totalNonSpace) {
                    rafId = requestAnimationFrame(update)
                } else {
                    el.innerText = originalText!
                }
            }

            rafId = requestAnimationFrame(update)
            cleanups.push(() => {
                cancelAnimationFrame(rafId)
                el.innerText = originalText!
            })
        })

        return () => cleanups.forEach((c) => c())
    }, [isInView, containerRef])
}

/* -------------------------------------------------------------------------- 
1. ИНТЕРФЕЙСЫ
-------------------------------------------------------------------------- */
type CellValueType = "check" | "cross" | "text" | "none"

interface Plan {
    id?: string
    name: string
    isPopular: boolean
}

interface FeatureCell {
    id?: string
    type: CellValueType
    text?: string
}

interface Feature {
    id?: string
    name: string
    cells?: FeatureCell[]
    // Обратная совместимость со старой структурой
    type1?: CellValueType
    text1?: string
    type2?: CellValueType
    text2?: string
    type3?: CellValueType
    text3?: string
    type4?: CellValueType
    text4?: string
    plan1?: boolean
    plan2?: boolean
    plan3?: boolean
    plan4?: boolean
    values?: string[]
}

interface PlanCompareProps {
    // Типографика
    font?: Record<string, any>
    planNameFontSize?: number
    bodyFontSize?: number

    // Внутренние и внешние отступы (Desktop)
    paddingTop?: number
    paddingBottom?: number
    paddingLeft?: number
    paddingRight?: number
    marginTop?: number
    marginBottom?: number

    // Адаптивность
    breakpoint?: number

    // Базовые цвета (Desktop)
    backgroundColor?: string
    cardBackgroundColor?: string
    textColor?: string
    mutedTextColor?: string
    borderColor?: string
    featureBorderColor?: string
    checkColor?: string
    crossColor?: string

    // Настройки выделенной карточки (Highlight)
    highlightBackgroundColor?: string
    highlightTextColor?: string
    highlightMutedColor?: string
    highlightCheckColor?: string
    highlightCrossColor?: string

    // Отдельный блок параметров: Мобильная версия
    enableMobileOverrides?: boolean
    mobilePaddingTop?: number
    mobilePaddingBottom?: number
    mobilePaddingLeft?: number
    mobilePaddingRight?: number
    mobileCardGap?: number
    mobileBackgroundColor?: string
    mobileCardBgColor?: string
    mobileTextColor?: string
    mobileMutedColor?: string
    mobileBorderColor?: string
    mobileHlBgColor?: string
    mobileHlTitleColor?: string
    mobileHlTextColor?: string
    mobileHlMutedColor?: string

    // ASCII Анимация
    enableAsciiAnimation?: boolean

    // Данные
    plans: Plan[]
    features: Feature[]
}

const CheckIcon = ({ color }: { color: string }) => (
    <svg
        width="20"
        height="20"
        viewBox="0 0 20 20"
        fill="none"
        style={{ display: "inline-block", verticalAlign: "middle" }}
    >
        <path
            d="M16.6666 5L7.49992 14.1667L3.33325 10"
            stroke={color}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
        />
    </svg>
)

const CrossIcon = ({ color }: { color: string }) => (
    <svg
        width="20"
        height="20"
        viewBox="0 0 20 20"
        fill="none"
        style={{ display: "inline-block", verticalAlign: "middle" }}
    >
        <path
            d="M15 5L5 15M5 5L15 15"
            stroke={color}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
        />
    </svg>
)

/* -------------------------------------------------------------------------- 
2. ОСНОВНОЙ КОМПОНЕНТ
-------------------------------------------------------------------------- */
export default function PlanCompare(props: PlanCompareProps) {
    const {
        font,
        planNameFontSize = 18,
        bodyFontSize = 14,

        paddingTop = 0,
        paddingBottom = 0,
        paddingLeft = 0,
        paddingRight = 0,
        marginTop = 0,
        marginBottom = 0,

        breakpoint = 768,

        backgroundColor = "transparent",
        cardBackgroundColor = "transparent",
        textColor = COLORS.inkPrimary,
        mutedTextColor = COLORS.inkMuted,
        borderColor = COLORS.borderSubtle,
        featureBorderColor,
        checkColor = COLORS.inkPrimary,
        crossColor = COLORS.inkSubtle,

        highlightBackgroundColor = COLORS.bgCard,
        highlightTextColor = COLORS.inkPrimary,
        highlightMutedColor = COLORS.inkSecondary,
        highlightCheckColor = COLORS.inkPrimary,
        highlightCrossColor = COLORS.inkSoft,

        enableMobileOverrides = false,
        mobilePaddingTop = 24,
        mobilePaddingBottom = 24,
        mobilePaddingLeft = 0,
        mobilePaddingRight = 0,
        mobileCardGap = 20,
        mobileBackgroundColor = "transparent",
        mobileCardBgColor = "transparent",
        mobileTextColor = COLORS.inkPrimary,
        mobileMutedColor = COLORS.inkMuted,
        mobileBorderColor = COLORS.borderSubtle,
        mobileHlBgColor = COLORS.bgCard,
        mobileHlTitleColor = COLORS.inkPrimary,
        mobileHlTextColor,
        mobileHlMutedColor,

        enableAsciiAnimation = true,

        plans = [],
        features = [],
    } = props

    const containerRef = React.useRef<HTMLDivElement>(null)
    const canvasRef = React.useRef<HTMLCanvasElement>(null)
    const [isMobile, setIsMobile] = React.useState(false)
    const [isInView, setIsInView] = React.useState(false)
    const hasAnimatedRef = React.useRef(false)
    const maxFrontierRef = React.useRef(0)
    const currentFrontierRef = React.useRef(0)

    React.useEffect(() => {
        const updateLayout = () => {
            if (containerRef.current) {
                setIsMobile(containerRef.current.offsetWidth < breakpoint)
            }
        }
        updateLayout()
        const resizeObserver = new ResizeObserver(updateLayout)
        if (containerRef.current) resizeObserver.observe(containerRef.current)
        return () => resizeObserver.disconnect()
    }, [breakpoint])

    // Отслеживание зоны видимости для ASCII через IntersectionObserver (без scroll listener)
    React.useEffect(() => {
        if (!enableAsciiAnimation) return
        const wrapper = containerRef.current
        if (!wrapper) return

        if (
            typeof window !== "undefined" &&
            window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
        ) {
            hasAnimatedRef.current = true
            return
        }

        const io = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting && !hasAnimatedRef.current) {
                    setIsInView(true)
                    io.disconnect()
                }
            },
            { rootMargin: "120px 0px", threshold: 0.01 }
        )
        io.observe(wrapper)
        return () => io.disconnect()
    }, [enableAsciiAnimation])

    useScrambleHeaders(containerRef, isInView && enableAsciiAnimation)

    // Рендерер ASCII фронта волны
    React.useEffect(() => {
        if (!enableAsciiAnimation || !isInView || hasAnimatedRef.current) return
        const canvas = canvasRef.current
        const wrapper = containerRef.current
        if (!canvas || !wrapper) return

        const ctx = canvas.getContext("2d")
        if (!ctx) return

        const hostRect = wrapper.getBoundingClientRect()
        const targetWidth = Math.max(1, Math.round(hostRect.width))
        const targetHeight = Math.max(1, Math.round(hostRect.height))

        const isCompact =
            window.innerWidth <= 768 ||
            (navigator.hardwareConcurrency || 8) <= 4 ||
            ((navigator as unknown as { deviceMemory?: number }).deviceMemory ||
                8) <= 4
        const frameInterval = isCompact ? 36 : 24
        const dpr = Math.min(window.devicePixelRatio || 1, isCompact ? 1 : 1.5)
        canvas.style.left = "0px"
        canvas.style.top = "0px"
        canvas.style.width = `${targetWidth}px`
        canvas.style.height = `${targetHeight}px`
        canvas.width = Math.max(1, Math.floor(targetWidth * dpr))
        canvas.height = Math.max(1, Math.floor(targetHeight * dpr))
        ctx.setTransform(1, 0, 0, 1, 0, 0)
        ctx.scale(dpr, dpr)

        const targets = collectHybridVisualTargets(wrapper, hostRect)
        targets.sort((a, b) => b.width * b.height - a.width * a.height)

        const preparedTargets: PreparedTarget[] = targets.map((t) => {
            const { cellSize, fontSize } = computeAdaptiveCell(
                t.width,
                t.height,
                t.kind
            )
            const cols = Math.ceil(t.width / cellSize)
            const rows = Math.ceil(t.height / cellSize)
            return {
                ...t,
                cellSize,
                fontSize,
                cols,
                rows,
                colorData: null,
            }
        })

        let animId = 0
        const startTime = performance.now()
        let lastDrawTime = 0
        canvas.style.opacity = "1"
        canvas.style.display = "block"

        const frontierWaveHeight = 110
        const totalScanDistance = targetHeight + frontierWaveHeight

        const render = (now: number) => {
            if (hasAnimatedRef.current) return

            if (now - lastDrawTime < frameInterval) {
                animId = requestAnimationFrame(render)
                return
            }
            lastDrawTime = now

            const currentHostRect = wrapper.getBoundingClientRect()
            const vh = window.innerHeight
            const visiblePx = vh - currentHostRect.top
            const targetY = clamp(visiblePx + 24, 0, totalScanDistance + 24)

            if (targetY > maxFrontierRef.current) {
                maxFrontierRef.current = targetY
            }

            const diff = maxFrontierRef.current - currentFrontierRef.current
            if (diff > 0) {
                currentFrontierRef.current += Math.max(diff * 0.28, 4)
                if (currentFrontierRef.current > maxFrontierRef.current) {
                    currentFrontierRef.current = maxFrontierRef.current
                }
            }

            const isFinished = currentFrontierRef.current >= totalScanDistance
            const currentFrontierY = currentFrontierRef.current
            ctx.clearRect(0, 0, targetWidth, targetHeight)

            if (!isFinished) {
                ctx.textBaseline = "middle"
                ctx.textAlign = "center"

                const elapsed = now - startTime
                const churnSeed = Math.floor(elapsed / 34)

                for (let tIdx = 0; tIdx < preparedTargets.length; tIdx++) {
                    const target = preparedTargets[tIdx]
                    ctx.font = `700 ${target.fontSize}px "JetBrains Mono", monospace`

                    for (let r = 0; r < target.rows; r++) {
                        const cellTop = target.top + r * target.cellSize
                        const cellH = Math.min(
                            target.cellSize,
                            target.height - r * target.cellSize
                        )
                        if (cellH <= 0) continue

                        const cellCenterY = cellTop + cellH / 2
                        const dist = currentFrontierY - cellCenterY

                        if (dist >= frontierWaveHeight) continue

                        const inWave = dist > 0

                        if (!inWave) {
                            ctx.fillStyle = BG_BASE_HEX
                            ctx.fillRect(
                                target.left,
                                cellTop,
                                target.width,
                                cellH
                            )
                            continue
                        }

                        const norm = dist / frontierWaveHeight
                        const curtainAlpha = Math.pow(1 - norm, 1.4)
                        const glyphAlpha = Math.sin(norm * Math.PI) * 0.95

                        for (let c = 0; c < target.cols; c++) {
                            const cellLeft = target.left + c * target.cellSize
                            const cellW = Math.min(
                                target.cellSize,
                                target.width - c * target.cellSize
                            )
                            if (cellW <= 0) continue

                            ctx.fillStyle = `rgba(${PALETTE_RGB.n950}, ${curtainAlpha})`
                            ctx.fillRect(cellLeft, cellTop, cellW, cellH)

                            if (glyphAlpha > 0.05) {
                                const seed =
                                    churnSeed +
                                    tIdx * 1009 +
                                    r * target.cols +
                                    c
                                const charIndex = Math.floor(
                                    pseudoRandom(seed) * MATRIX_CHARS.length
                                )
                                const isGlitch = pseudoRandom(seed + 17) > 0.88

                                ctx.fillStyle = isGlitch
                                    ? `rgba(${PALETTE_RGB.n100}, ${glyphAlpha})`
                                    : `rgba(${PALETTE_RGB.n200}, ${glyphAlpha * 0.85})`

                                ctx.fillText(
                                    MATRIX_CHARS[charIndex],
                                    cellLeft + cellW / 2,
                                    cellTop + cellH / 2
                                )
                            }
                        }
                    }
                }

                animId = requestAnimationFrame(render)
            } else {
                hasAnimatedRef.current = true
                canvas.style.opacity = "0"
                canvas.style.display = "none"
                ctx.clearRect(0, 0, targetWidth, targetHeight)
                canvas.width = 0
                canvas.height = 0
            }
        }

        animId = requestAnimationFrame(render)

        return () => {
            cancelAnimationFrame(animId)
            ctx.clearRect(0, 0, targetWidth, targetHeight)
        }
    }, [isInView, enableAsciiAnimation])

    // Разрешение параметров под активное устройство
    const useMobileStyles = isMobile && enableMobileOverrides

    const activeBgColor = useMobileStyles
        ? mobileBackgroundColor
        : backgroundColor
    const activeTextColor = useMobileStyles ? mobileTextColor : textColor
    const activeMutedColor = useMobileStyles ? mobileMutedColor : mutedTextColor
    const activeBorderColor = useMobileStyles ? mobileBorderColor : borderColor
    const activeFeatureBorderColor = featureBorderColor ?? activeBorderColor
    const activeCardBgColor = useMobileStyles
        ? mobileCardBgColor
        : cardBackgroundColor
    const activeHlBgColor = useMobileStyles
        ? mobileHlBgColor
        : highlightBackgroundColor
    const activeHlTextColor = useMobileStyles
        ? mobileHlTextColor || mobileHlTitleColor || highlightTextColor
        : highlightTextColor
    const activeHlMutedColor = useMobileStyles
        ? mobileHlMutedColor || highlightMutedColor
        : highlightMutedColor

    const activePaddingTop = useMobileStyles ? mobilePaddingTop : paddingTop
    const activePaddingBottom = useMobileStyles
        ? mobilePaddingBottom
        : paddingBottom
    const activePaddingLeft = useMobileStyles ? mobilePaddingLeft : paddingLeft
    const activePaddingRight = useMobileStyles
        ? mobilePaddingRight
        : paddingRight

    const resolveCell = (
        feature: Feature,
        planIdx: number,
        isHighlight: boolean
    ) => {
        const cellTextColor = isHighlight ? activeHlTextColor : activeTextColor
        const cellMutedColor = isHighlight
            ? activeHlMutedColor
            : activeMutedColor
        const activeCheckColor = isHighlight ? highlightCheckColor : checkColor
        const activeCrossColor = isHighlight ? highlightCrossColor : crossColor

        const renderText = (value: string) => (
            <span
                data-ascii-header="true"
                style={{
                    fontWeight: isHighlight ? 600 : 500,
                    color: isHighlight ? cellTextColor : cellMutedColor,
                    fontSize: bodyFontSize,
                    lineHeight: "20px",
                }}
            >
                {value}
            </span>
        )

        // Приоритетная логика: динамический массив cells (без ограничения количества планов)
        if (Array.isArray(feature.cells) && feature.cells[planIdx]) {
            const cell = feature.cells[planIdx]
            if (cell.type === "check")
                return <CheckIcon color={activeCheckColor} />
            if (cell.type === "cross")
                return <CrossIcon color={activeCrossColor} />
            if (cell.type === "none")
                return <span style={{ color: cellMutedColor }}>—</span>
            if (cell.type === "text") {
                return typeof cell.text === "string" &&
                    cell.text.trim() !== "" ? (
                    renderText(cell.text)
                ) : (
                    <span style={{ color: cellMutedColor }}>—</span>
                )
            }
        }

        // Fallback для обратной совместимости со старой структурой type1..type4
        const planNum = planIdx + 1
        const record = feature as Record<string, any>
        const cellType = record[`type${planNum}`] as CellValueType | undefined
        const customText = record[`text${planNum}`]

        if (cellType) {
            if (cellType === "check")
                return <CheckIcon color={activeCheckColor} />
            if (cellType === "cross")
                return <CrossIcon color={activeCrossColor} />
            if (cellType === "none")
                return <span style={{ color: cellMutedColor }}>—</span>
            if (cellType === "text") {
                return typeof customText === "string" &&
                    customText.trim() !== "" ? (
                    renderText(customText)
                ) : (
                    <span style={{ color: cellMutedColor }}>—</span>
                )
            }
        }

        if (typeof customText === "string" && customText.trim() !== "") {
            return renderText(customText)
        }

        const boolVal = record[`plan${planNum}`]
        if (typeof boolVal === "boolean") {
            return boolVal ? (
                <CheckIcon color={activeCheckColor} />
            ) : (
                <CrossIcon color={activeCrossColor} />
            )
        }

        if (feature.values && feature.values[planIdx] !== undefined) {
            const raw = String(feature.values[planIdx]).trim()
            const lower = raw.toLowerCase()
            if (lower === "true" || lower === "yes" || lower === "check")
                return <CheckIcon color={activeCheckColor} />
            if (lower === "false" || lower === "no" || lower === "cross")
                return <CrossIcon color={activeCrossColor} />
            if (raw !== "") return renderText(raw)
        }

        return <span style={{ color: cellMutedColor }}>—</span>
    }

    const fontStyles =
        font && typeof font === "object"
            ? { ...font }
            : {
                fontFamily:
                    "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
            }

    return (
        <div
            ref={containerRef}
            style={{
                ...fontStyles,
                position: "relative",
                width: "100%",
                backgroundColor: activeBgColor,
                color: activeTextColor,
                fontSize: bodyFontSize,
                paddingTop: activePaddingTop,
                paddingBottom: activePaddingBottom,
                paddingLeft: activePaddingLeft,
                paddingRight: activePaddingRight,
                marginTop,
                marginBottom,
                boxSizing: "border-box",
            }}
        >
            {enableAsciiAnimation && (
                <canvas
                    ref={canvasRef}
                    data-ascii-canvas="true"
                    style={{
                        position: "absolute",
                        pointerEvents: "none",
                        zIndex: 35,
                        opacity: 0,
                        display: "none",
                    }}
                />
            )}

            {!isMobile ? (
                /* Режим Desktop */
                <div style={{ overflowX: "auto", width: "100%" }}>
                    <table
                        style={{
                            width: "100%",
                            borderCollapse: "separate",
                            borderSpacing: 0,
                        }}
                    >
                        <thead>
                            <tr>
                                <th
                                    style={{
                                        width: "28%",
                                        textAlign: "left",
                                        padding: "24px 20px",
                                        borderBottom: `1px solid ${activeFeatureBorderColor}`,
                                        verticalAlign: "middle",
                                    }}
                                />
                                {plans.map((plan, idx) => {
                                    const isHighlight = plan.isPopular
                                    const currentTextColor = isHighlight
                                        ? activeHlTextColor
                                        : activeTextColor

                                    return (
                                        <th
                                            key={`th-${idx}`}
                                            data-ascii-target="true"
                                            style={{
                                                width: `${72 / Math.max(1, plans.length)}%`,
                                                textAlign: "center",
                                                padding: "24px 20px",
                                                verticalAlign: "middle",
                                                position: "relative",
                                                backgroundColor: isHighlight
                                                    ? activeHlBgColor
                                                    : activeCardBgColor,
                                                borderRadius: 0,
                                                borderLeft: "none",
                                                borderRight: "none",
                                                borderTop: "none",
                                                borderBottom: `1px solid ${activeFeatureBorderColor}`,
                                                boxShadow: "none",
                                            }}
                                        >
                                            <div
                                                data-ascii-header="true"
                                                style={{
                                                    fontSize: planNameFontSize,
                                                    fontWeight: 700,
                                                    margin: 0,
                                                    color: currentTextColor,
                                                }}
                                            >
                                                {plan.name}
                                            </div>
                                        </th>
                                    )
                                })}
                            </tr>
                        </thead>
                        <tbody>
                            {features.map((feature, fIdx) => (
                                <tr key={`f-${fIdx}`}>
                                    <td
                                        data-ascii-target="true"
                                        style={{
                                            padding: "16px 20px",
                                            borderBottom: `1px solid ${activeFeatureBorderColor}`,
                                            fontSize: bodyFontSize,
                                            fontWeight: 500,
                                            color: activeTextColor,
                                        }}
                                    >
                                        <span data-ascii-header="true">
                                            {feature.name}
                                        </span>
                                    </td>
                                    {plans.map((plan, pIdx) => {
                                        const isHighlight = plan.isPopular
                                        const isLast =
                                            fIdx === features.length - 1
                                        return (
                                            <td
                                                key={`cell-${fIdx}-${pIdx}`}
                                                data-ascii-target="true"
                                                style={{
                                                    textAlign: "center",
                                                    padding: "16px 20px",
                                                    backgroundColor: isHighlight
                                                        ? activeHlBgColor
                                                        : activeCardBgColor,
                                                    borderBottom:
                                                        isLast && isHighlight
                                                            ? "none"
                                                            : `1px solid ${activeFeatureBorderColor}`,
                                                    borderLeft: "none",
                                                    borderRight: "none",
                                                    borderRadius: 0,
                                                }}
                                            >
                                                {resolveCell(
                                                    feature,
                                                    pIdx,
                                                    isHighlight
                                                )}
                                            </td>
                                        )
                                    })}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            ) : (
                /* Режим Mobile */
                <div
                    style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: mobileCardGap,
                        width: "100%",
                    }}
                >
                    {plans.map((plan, pIdx) => {
                        const isHighlight = plan.isPopular
                        const currentCardTitleColor = isHighlight
                            ? activeHlTextColor
                            : activeTextColor
                        const currentMutedColor = isHighlight
                            ? activeHlMutedColor
                            : activeMutedColor

                        return (
                            <div
                                key={`m-card-${pIdx}`}
                                data-ascii-target="true"
                                style={{
                                    backgroundColor: isHighlight
                                        ? activeHlBgColor
                                        : activeCardBgColor,
                                    borderRadius: 0,
                                    padding: 24,
                                    boxSizing: "border-box",
                                    border: isHighlight
                                        ? "none"
                                        : `1px solid ${activeBorderColor}`,
                                    boxShadow: "none",
                                    position: "relative",
                                }}
                            >
                                <div
                                    data-ascii-header="true"
                                    style={{
                                        fontSize: planNameFontSize + 2,
                                        fontWeight: 700,
                                        marginBottom: 16,
                                        color: currentCardTitleColor,
                                    }}
                                >
                                    {plan.name}
                                </div>

                                <div
                                    style={{
                                        borderTop: `1px solid ${activeFeatureBorderColor}`,
                                        paddingTop: 12,
                                    }}
                                >
                                    {features.map((feature, fIdx) => (
                                        <div
                                            key={`m-f-${fIdx}`}
                                            style={{
                                                display: "flex",
                                                justifyContent: "space-between",
                                                alignItems: "center",
                                                padding: "10px 0",
                                                borderBottom:
                                                    fIdx === features.length - 1
                                                        ? "none"
                                                        : `1px solid ${activeFeatureBorderColor}`,
                                                fontSize: bodyFontSize,
                                            }}
                                        >
                                            <span
                                                data-ascii-header="true"
                                                style={{
                                                    color: currentMutedColor,
                                                    paddingRight: 12,
                                                }}
                                            >
                                                {feature.name}
                                            </span>
                                            <div>
                                                {resolveCell(
                                                    feature,
                                                    pIdx,
                                                    isHighlight
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )
                    })}
                </div>
            )}
        </div>
    )
}

/* -------------------------------------------------------------------------- 
3. FRAMER PROPERTY CONTROLS
-------------------------------------------------------------------------- */

