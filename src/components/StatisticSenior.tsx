import React, { useEffect, useMemo, useRef, useState } from "react"
import { motion, useInView, useReducedMotion } from "framer-motion"
import { COLORS } from "../styles/palette"
export interface ChartItem {
    label: string
    failure: number
    success: number
}

export interface DivergingBarChartProps {
    items: ChartItem[]
    leftTitle: string
    rightTitle: string
    maxScale: number
    showValues: boolean
    showBorder: boolean
    enableHover: boolean
    padding: number
    failureColor: string
    successColor: string
    backgroundColor: string
    textColor: string
    mutedTextColor: string
    gridColor: string
    axisColor: string
    hoverRowColor: string
    barHeight: number
    barRadius: number
    mobileBreakpoint: number
    duration: number
    stagger: number
    animateOnce: boolean
    asciiEnabled: boolean
    asciiChars: string
    font?: React.CSSProperties
    style?: React.CSSProperties
}

const DEFAULT_ASCII_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#$%&*+=-<>/_"

const DEFAULT_ITEMS: ChartItem[] = [
    { label: "1. Tap (1 finger)", failure: 45, success: 150 },
    { label: "2. Double tap", failure: 305, success: 130 },
    { label: "3. Touch and hold", failure: 30, success: 75 },
    { label: "4. Rotate", failure: 195, success: 45 },
    { label: "5. Pinch", failure: 190, success: 110 },
    { label: "6. Stretch", failure: 95, success: 130 },
    { label: "7. Touch and slide", failure: 205, success: 160 },
    { label: "8. Slide", failure: 115, success: 420 },
    { label: "9. Rotate (2 fingers)", failure: 90, success: 70 },
    { label: "10. Press and drag", failure: 520, success: 85 },
    { label: "11. Separate", failure: 100, success: 150 },
    { label: "12. Join", failure: 140, success: 125 },
    { label: "13. Close fist (1 hand)", failure: 185, success: 85 },
    { label: "14. Spread fingers", failure: 175, success: 65 },
    { label: "15. Stop with hand", failure: 100, success: 60 },
    { label: "16. Move with hand", failure: 340, success: 55 },
    { label: "17. Rotate with hand", failure: 155, success: 35 },
    { label: "18. Spread using both hands", failure: 150, success: 45 },
    { label: "19. Join using both hands", failure: 20, success: 60 },
    { label: "20. Rotate using both hands", failure: 130, success: 75 },
]

const EASE_OUT_EXPO = [0.16, 1, 0.3, 1] as const

interface AsciiTextProps {
    text: string
    trigger: boolean
    delay?: number
    duration?: number
    enabled?: boolean
    reducedMotion?: boolean
    charset?: string
}

function AsciiText({
    text,
    trigger,
    delay = 0,
    duration = 0.45,
    enabled = true,
    reducedMotion = false,
    charset = DEFAULT_ASCII_CHARS,
}: AsciiTextProps) {
    const [display, setDisplay] = useState<string>(text)
    const [visible, setVisible] = useState<boolean>(!enabled || reducedMotion)

    useEffect(() => {
        if (!enabled || reducedMotion) {
            setDisplay(text)
            setVisible(true)
            return
        }

        if (!trigger) {
            setDisplay(text)
            setVisible(false)
            return
        }

        const chars = charset.length > 0 ? charset : DEFAULT_ASCII_CHARS
        const delayMs = Math.max(0, delay * 1000)
        const durationMs = Math.max(120, duration * 1000)
        const stepIntervalMs = 32
        let rafId = 0
        let startTime: number | null = null
        let lastStepTime = 0

        const tick = (now: number) => {
            if (startTime === null) startTime = now
            const elapsed = now - startTime

            if (elapsed < delayMs) {
                rafId = requestAnimationFrame(tick)
                return
            }

            const progress = Math.min(1, (elapsed - delayMs) / durationMs)

            if (progress >= 1) {
                setDisplay(text)
                setVisible(true)
                return
            }

            if (now - lastStepTime >= stepIntervalMs || lastStepTime === 0) {
                lastStepTime = now
                const lockedCount = Math.floor(progress * text.length)
                let next = ""

                for (let i = 0; i < text.length; i++) {
                    const ch = text[i]
                    if (ch === " " || i < lockedCount) {
                        next += ch
                    } else {
                        next += chars[Math.floor(Math.random() * chars.length)]
                    }
                }

                setDisplay(next)
                setVisible(true)
            }

            rafId = requestAnimationFrame(tick)
        }

        rafId = requestAnimationFrame(tick)
        return () => cancelAnimationFrame(rafId)
    }, [text, trigger, delay, duration, enabled, reducedMotion, charset])

    return <span style={{ opacity: visible ? 1 : 0 }}>{display}</span>
}

/**
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 */
export default function DivergingBarChart(props: DivergingBarChartProps) {
    const {
        items = DEFAULT_ITEMS,
        leftTitle = "Failure cases",
        rightTitle = "Success cases",
        maxScale = 0,
        showValues = false,
        showBorder = false,
        enableHover = false,
        padding = 0,
        failureColor = COLORS.chartFailure,
        successColor = COLORS.chartSuccess,
        backgroundColor = COLORS.bgCanvas,
        textColor = COLORS.inkPrimary,
        mutedTextColor = COLORS.inkMuted,
        gridColor = COLORS.chartGrid,
        axisColor = COLORS.chartAxis,
        hoverRowColor = COLORS.bgHoverRow,
        barHeight = 12,
        barRadius = 2,
        mobileBreakpoint = 640,
        duration = 0.55,
        stagger = 0.03,
        animateOnce = true,
        asciiEnabled = true,
        asciiChars = DEFAULT_ASCII_CHARS,
        font,
        style,
    } = props

    const containerRef = useRef<HTMLDivElement>(null)
    const [containerWidth, setContainerWidth] = useState<number>(800)
    const [activeIndex, setActiveIndex] = useState<number | null>(null)

    const prefersReducedMotion = Boolean(useReducedMotion())
    const isInView = useInView(containerRef, {
        once: animateOnce,
        amount: 0.1,
    })

    useEffect(() => {
        if (!enableHover) setActiveIndex(null)
    }, [enableHover])

    useEffect(() => {
        const node = containerRef.current
        if (!node || typeof ResizeObserver === "undefined") return

        const observer = new ResizeObserver((entries) => {
            for (const entry of entries) {
                if (entry.contentRect.width > 0) {
                    setContainerWidth(entry.contentRect.width)
                }
            }
        })
        observer.observe(node)
        setContainerWidth(node.getBoundingClientRect().width || 800)

        return () => observer.disconnect()
    }, [])

    const isMobile = containerWidth < mobileBreakpoint

    const safeItems = useMemo(
        () =>
            (items || []).map((item) => ({
                label: item?.label ?? "",
                failure: Math.max(0, Number(item?.failure) || 0),
                success: Math.max(0, Number(item?.success) || 0),
            })),
        [items]
    )

    const effectiveMax = useMemo(() => {
        if (maxScale > 0) return maxScale
        const rawMax = safeItems.reduce(
            (acc, item) => Math.max(acc, item.failure, item.success),
            0
        )
        if (rawMax <= 0) return 100
        return Math.ceil(rawMax / 100) * 100
    }, [safeItems, maxScale])

    const ticks = useMemo(() => {
        const steps = isMobile ? 2 : 4
        return Array.from({ length: steps }, (_, i) =>
            Math.round(((i + 1) / steps) * effectiveMax)
        )
    }, [effectiveMax, isMobile])

    const shouldReveal = prefersReducedMotion || isInView
    const structureDelay = prefersReducedMotion ? 0 : 0.15

    const makeTransition = (d: number, delay = 0) =>
        prefersReducedMotion
            ? { duration: 0, delay: 0 }
            : { duration: d, delay, ease: EASE_OUT_EXPO }

    const baseFontStyle: React.CSSProperties = {
        fontFamily:
            'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        ...font,
    }

    return (
        <div
            ref={containerRef}
            role="region"
            aria-label={`${leftTitle} vs ${rightTitle}`}
            style={{
                width: "100%",
                boxSizing: "border-box",
                backgroundColor,
                color: textColor,
                padding: `${padding}px`,
                borderRadius: showBorder ? "12px" : "0px",
                border: showBorder ? `1px solid ${gridColor}` : "none",
                fontVariantNumeric: "tabular-nums",
                ...baseFontStyle,
                ...style,
            }}
        >
            {enableHover && (
                <style>{`
                    .dbc-row:focus-visible {
                        outline: 2px solid ${successColor};
                        outline-offset: -2px;
                    }
                `}</style>
            )}

            {/* Заголовки колонок (легенда) */}
            <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{
                    opacity: shouldReveal ? 1 : 0,
                    y: shouldReveal ? 0 : -6,
                }}
                transition={makeTransition(Math.min(duration, 0.45), 0)}
                style={{
                    display: "grid",
                    gridTemplateColumns: isMobile
                        ? "1fr"
                        : "minmax(0, 1fr) minmax(180px, 240px)",
                    gap: isMobile ? "8px" : "16px",
                    marginBottom: "12px",
                    alignItems: "center",
                }}
            >
                <div
                    style={{
                        display: "grid",
                        gridTemplateColumns: "1fr 1fr",
                        gap: "12px",
                        fontSize: "13px",
                        fontWeight: 600,
                        lineHeight: 1.3,
                    }}
                >
                    <div
                        style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: isMobile
                                ? "flex-start"
                                : "flex-end",
                            gap: "8px",
                        }}
                    >
                        <span
                            aria-hidden="true"
                            style={{
                                width: "10px",
                                height: "10px",
                                borderRadius: "2px",
                                backgroundColor: failureColor,
                                flexShrink: 0,
                            }}
                        />
                        <AsciiText
                            text={leftTitle}
                            trigger={shouldReveal}
                            delay={0}
                            duration={Math.min(duration, 0.45)}
                            enabled={asciiEnabled}
                            reducedMotion={prefersReducedMotion}
                            charset={asciiChars}
                        />
                    </div>
                    <div
                        style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: isMobile
                                ? "flex-end"
                                : "flex-start",
                            gap: "8px",
                        }}
                    >
                        <span
                            aria-hidden="true"
                            style={{
                                width: "10px",
                                height: "10px",
                                borderRadius: "2px",
                                backgroundColor: successColor,
                                flexShrink: 0,
                            }}
                        />
                        <AsciiText
                            text={rightTitle}
                            trigger={shouldReveal}
                            delay={0.05}
                            duration={Math.min(duration, 0.45)}
                            enabled={asciiEnabled}
                            reducedMotion={prefersReducedMotion}
                            charset={asciiChars}
                        />
                    </div>
                </div>
                {!isMobile && <div aria-hidden="true" />}
            </motion.div>

            {/* Область диаграммы */}
            <div style={{ position: "relative" }}>
                {/* Анимированная вертикальная сетка и центральная ось (десктоп) */}
                {!isMobile && (
                    <div
                        aria-hidden="true"
                        style={{
                            position: "absolute",
                            inset: 0,
                            display: "grid",
                            gridTemplateColumns:
                                "minmax(0, 1fr) minmax(180px, 240px)",
                            gap: "16px",
                            pointerEvents: "none",
                        }}
                    >
                        <div
                            style={{
                                position: "relative",
                                display: "grid",
                                gridTemplateColumns: "1fr 1fr",
                            }}
                        >
                            {/* Левая сетка */}
                            <div style={{ position: "relative" }}>
                                {ticks.map((tick, i) => {
                                    const pct = (tick / effectiveMax) * 100
                                    return (
                                        <motion.div
                                            key={`l-grid-${tick}`}
                                            initial={{ scaleY: 0, opacity: 0 }}
                                            animate={{
                                                scaleY: shouldReveal ? 1 : 0,
                                                opacity: shouldReveal ? 1 : 0,
                                            }}
                                            transition={makeTransition(
                                                duration,
                                                0.04 * (i + 1)
                                            )}
                                            style={{
                                                position: "absolute",
                                                top: 0,
                                                bottom: 0,
                                                right: `${pct}%`,
                                                width: "1px",
                                                backgroundColor: gridColor,
                                                transformOrigin: "top center",
                                            }}
                                        />
                                    )
                                })}
                            </div>

                            {/* Правая сетка */}
                            <div style={{ position: "relative" }}>
                                {ticks.map((tick, i) => {
                                    const pct = (tick / effectiveMax) * 100
                                    return (
                                        <motion.div
                                            key={`r-grid-${tick}`}
                                            initial={{ scaleY: 0, opacity: 0 }}
                                            animate={{
                                                scaleY: shouldReveal ? 1 : 0,
                                                opacity: shouldReveal ? 1 : 0,
                                            }}
                                            transition={makeTransition(
                                                duration,
                                                0.04 * (i + 1)
                                            )}
                                            style={{
                                                position: "absolute",
                                                top: 0,
                                                bottom: 0,
                                                left: `${pct}%`,
                                                width: "1px",
                                                backgroundColor: gridColor,
                                                transformOrigin: "top center",
                                            }}
                                        />
                                    )
                                })}
                            </div>

                            {/* Центральная ось 0 */}
                            <motion.div
                                initial={{ scaleY: 0 }}
                                animate={{ scaleY: shouldReveal ? 1 : 0 }}
                                transition={makeTransition(duration, 0)}
                                style={{
                                    position: "absolute",
                                    top: 0,
                                    bottom: 0,
                                    left: "50%",
                                    width: "1.5px",
                                    marginLeft: "-0.75px",
                                    backgroundColor: axisColor,
                                    transformOrigin: "top center",
                                    zIndex: 2,
                                }}
                            />
                        </div>
                        <div />
                    </div>
                )}

                {/* Строки данных */}
                <div
                    role="list"
                    style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: isMobile ? "8px" : "2px",
                        position: "relative",
                        zIndex: 3,
                    }}
                >
                    {safeItems.map((item, index) => {
                        const failPct = Math.min(
                            100,
                            (item.failure / effectiveMax) * 100
                        )
                        const succPct = Math.min(
                            100,
                            (item.success / effectiveMax) * 100
                        )
                        const isActive = enableHover && activeIndex === index
                        const isDimmed =
                            enableHover &&
                            activeIndex !== null &&
                            activeIndex !== index

                        const rowDelay = structureDelay + index * stagger
                        const barDelay =
                            rowDelay + (prefersReducedMotion ? 0 : 0.06)
                        const barTransition = makeTransition(duration, barDelay)
                        const labelTransition = makeTransition(
                            Math.min(duration, 0.4),
                            rowDelay
                        )

                        const showRowValues = showValues || isActive

                        const interactionProps = enableHover
                            ? {
                                tabIndex: 0,
                                className: "dbc-row",
                                onMouseEnter: () => setActiveIndex(index),
                                onMouseLeave: () => setActiveIndex(null),
                                onFocus: () => setActiveIndex(index),
                                onBlur: () => setActiveIndex(null),
                            }
                            : {}

                        if (isMobile) {
                            return (
                                <motion.div
                                    key={`${item.label}-${index}`}
                                    role="listitem"
                                    aria-label={`${item.label}: ${leftTitle} ${item.failure}, ${rightTitle} ${item.success}`}
                                    initial={{ opacity: 0, y: 6 }}
                                    animate={{
                                        opacity: shouldReveal
                                            ? isDimmed
                                                ? 0.55
                                                : 1
                                            : 0,
                                        y: shouldReveal ? 0 : 6,
                                    }}
                                    transition={labelTransition}
                                    {...interactionProps}
                                    style={{
                                        minHeight: "44px",
                                        padding: enableHover ? "8px" : "6px 0",
                                        borderRadius: "6px",
                                        backgroundColor: isActive
                                            ? hoverRowColor
                                            : "transparent",
                                        transition: enableHover
                                            ? "background-color 150ms ease"
                                            : undefined,
                                        display: "flex",
                                        flexDirection: "column",
                                        justifyContent: "center",
                                        gap: "6px",
                                    }}
                                >
                                    <div
                                        style={{
                                            display: "flex",
                                            justifyContent: "space-between",
                                            alignItems: "baseline",
                                            gap: "8px",
                                            fontSize: "13px",
                                            lineHeight: 1.35,
                                        }}
                                    >
                                        <span style={{ fontWeight: 500 }}>
                                            <AsciiText
                                                text={item.label}
                                                trigger={shouldReveal}
                                                delay={rowDelay}
                                                duration={Math.min(
                                                    duration,
                                                    0.45
                                                )}
                                                enabled={asciiEnabled}
                                                reducedMotion={
                                                    prefersReducedMotion
                                                }
                                                charset={asciiChars}
                                            />
                                        </span>
                                        <span
                                            style={{
                                                fontSize: "12px",
                                                color: mutedTextColor,
                                                flexShrink: 0,
                                                whiteSpace: "nowrap",
                                            }}
                                        >
                                            <strong
                                                style={{ color: failureColor }}
                                            >
                                                <AsciiText
                                                    text={String(item.failure)}
                                                    trigger={shouldReveal}
                                                    delay={barDelay}
                                                    duration={0.35}
                                                    enabled={asciiEnabled}
                                                    reducedMotion={
                                                        prefersReducedMotion
                                                    }
                                                    charset={asciiChars}
                                                />
                                            </strong>
                                            {" / "}
                                            <strong
                                                style={{ color: successColor }}
                                            >
                                                <AsciiText
                                                    text={String(item.success)}
                                                    trigger={shouldReveal}
                                                    delay={barDelay}
                                                    duration={0.35}
                                                    enabled={asciiEnabled}
                                                    reducedMotion={
                                                        prefersReducedMotion
                                                    }
                                                    charset={asciiChars}
                                                />
                                            </strong>
                                        </span>
                                    </div>

                                    <motion.div
                                        initial={{ scaleX: 0 }}
                                        animate={{
                                            scaleX: shouldReveal ? 1 : 0,
                                        }}
                                        transition={makeTransition(
                                            Math.min(duration, 0.45),
                                            rowDelay
                                        )}
                                        style={{
                                            position: "relative",
                                            display: "grid",
                                            gridTemplateColumns: "1fr 1fr",
                                            alignItems: "center",
                                            height: `${Math.max(barHeight, 10)}px`,
                                            backgroundColor: `${gridColor}55`,
                                            borderRadius: `${barRadius}px`,
                                            transformOrigin: "center",
                                        }}
                                    >
                                        <div
                                            style={{
                                                display: "flex",
                                                justifyContent: "flex-end",
                                                height: "100%",
                                            }}
                                        >
                                            <motion.div
                                                initial={{ scaleX: 0 }}
                                                animate={{
                                                    scaleX: shouldReveal
                                                        ? 1
                                                        : 0,
                                                }}
                                                transition={barTransition}
                                                style={{
                                                    width: `${failPct}%`,
                                                    height: "100%",
                                                    backgroundColor:
                                                        failureColor,
                                                    transformOrigin:
                                                        "right center",
                                                    borderTopLeftRadius: `${barRadius}px`,
                                                    borderBottomLeftRadius: `${barRadius}px`,
                                                }}
                                            />
                                        </div>
                                        <div
                                            style={{
                                                display: "flex",
                                                justifyContent: "flex-start",
                                                height: "100%",
                                            }}
                                        >
                                            <motion.div
                                                initial={{ scaleX: 0 }}
                                                animate={{
                                                    scaleX: shouldReveal
                                                        ? 1
                                                        : 0,
                                                }}
                                                transition={barTransition}
                                                style={{
                                                    width: `${succPct}%`,
                                                    height: "100%",
                                                    backgroundColor:
                                                        successColor,
                                                    transformOrigin:
                                                        "left center",
                                                    borderTopRightRadius: `${barRadius}px`,
                                                    borderBottomRightRadius: `${barRadius}px`,
                                                }}
                                            />
                                        </div>
                                        <div
                                            aria-hidden="true"
                                            style={{
                                                position: "absolute",
                                                top: "-2px",
                                                bottom: "-2px",
                                                left: "50%",
                                                width: "1.5px",
                                                transform: "translateX(-50%)",
                                                backgroundColor: axisColor,
                                            }}
                                        />
                                    </motion.div>
                                </motion.div>
                            )
                        }

                        return (
                            <div
                                key={`${item.label}-${index}`}
                                role="listitem"
                                aria-label={`${item.label}: ${leftTitle} ${item.failure}, ${rightTitle} ${item.success}`}
                                {...interactionProps}
                                style={{
                                    display: "grid",
                                    gridTemplateColumns:
                                        "minmax(0, 1fr) minmax(180px, 240px)",
                                    gap: "16px",
                                    alignItems: "center",
                                    padding: enableHover ? "4px 6px" : "4px 0",
                                    margin: enableHover ? "0 -6px" : "0",
                                    borderRadius: "4px",
                                    backgroundColor: isActive
                                        ? hoverRowColor
                                        : "transparent",
                                    opacity: isDimmed ? 0.55 : 1,
                                    transition: enableHover
                                        ? "background-color 150ms ease, opacity 150ms ease"
                                        : undefined,
                                    cursor: "default",
                                }}
                            >
                                <div
                                    style={{
                                        display: "grid",
                                        gridTemplateColumns: "1fr 1fr",
                                        alignItems: "center",
                                    }}
                                >
                                    {/* Левый столбец (Failure) */}
                                    <div
                                        style={{
                                            display: "flex",
                                            justifyContent: "flex-end",
                                            alignItems: "center",
                                            gap: "6px",
                                            paddingRight: "1px",
                                        }}
                                    >
                                        {showRowValues && (
                                            <span
                                                style={{
                                                    fontSize: "11px",
                                                    fontWeight: 600,
                                                    color: mutedTextColor,
                                                    lineHeight: 1,
                                                }}
                                            >
                                                <AsciiText
                                                    text={String(item.failure)}
                                                    trigger={shouldReveal}
                                                    delay={
                                                        isActive ? 0 : barDelay
                                                    }
                                                    duration={0.35}
                                                    enabled={asciiEnabled}
                                                    reducedMotion={
                                                        prefersReducedMotion
                                                    }
                                                    charset={asciiChars}
                                                />
                                            </span>
                                        )}
                                        <motion.div
                                            initial={{ scaleX: 0 }}
                                            animate={{
                                                scaleX: shouldReveal ? 1 : 0,
                                            }}
                                            transition={barTransition}
                                            style={{
                                                width: `${failPct}%`,
                                                height: `${barHeight}px`,
                                                backgroundColor: failureColor,
                                                transformOrigin: "right center",
                                                borderTopLeftRadius: `${barRadius}px`,
                                                borderBottomLeftRadius: `${barRadius}px`,
                                            }}
                                        />
                                    </div>

                                    {/* Правый столбец (Success) */}
                                    <div
                                        style={{
                                            display: "flex",
                                            justifyContent: "flex-start",
                                            alignItems: "center",
                                            gap: "6px",
                                            paddingLeft: "1px",
                                        }}
                                    >
                                        <motion.div
                                            initial={{ scaleX: 0 }}
                                            animate={{
                                                scaleX: shouldReveal ? 1 : 0,
                                            }}
                                            transition={barTransition}
                                            style={{
                                                width: `${succPct}%`,
                                                height: `${barHeight}px`,
                                                backgroundColor: successColor,
                                                transformOrigin: "left center",
                                                borderTopRightRadius: `${barRadius}px`,
                                                borderBottomRightRadius: `${barRadius}px`,
                                            }}
                                        />
                                        {showRowValues && (
                                            <span
                                                style={{
                                                    fontSize: "11px",
                                                    fontWeight: 600,
                                                    color: mutedTextColor,
                                                    lineHeight: 1,
                                                }}
                                            >
                                                <AsciiText
                                                    text={String(item.success)}
                                                    trigger={shouldReveal}
                                                    delay={
                                                        isActive ? 0 : barDelay
                                                    }
                                                    duration={0.35}
                                                    enabled={asciiEnabled}
                                                    reducedMotion={
                                                        prefersReducedMotion
                                                    }
                                                    charset={asciiChars}
                                                />
                                            </span>
                                        )}
                                    </div>
                                </div>

                                {/* Подпись категории справа с ASCII-проявлением */}
                                <div
                                    style={{
                                        fontSize: "13px",
                                        lineHeight: 1.35,
                                        fontWeight: isActive ? 600 : 400,
                                        whiteSpace: "nowrap",
                                        overflow: "hidden",
                                        textOverflow: "ellipsis",
                                    }}
                                    title={item.label}
                                >
                                    <AsciiText
                                        text={item.label}
                                        trigger={shouldReveal}
                                        delay={rowDelay}
                                        duration={Math.min(duration, 0.45)}
                                        enabled={asciiEnabled}
                                        reducedMotion={prefersReducedMotion}
                                        charset={asciiChars}
                                    />
                                </div>
                            </div>
                        )
                    })}
                </div>
            </div>

            {/* Нижняя ось X с анимацией линии и делений */}
            <div
                aria-hidden="true"
                style={{
                    position: "relative",
                    display: "grid",
                    gridTemplateColumns: isMobile
                        ? "1fr"
                        : "minmax(0, 1fr) minmax(180px, 240px)",
                    gap: isMobile ? "0px" : "16px",
                    marginTop: "12px",
                    paddingTop: "8px",
                    fontSize: "12px",
                    color: mutedTextColor,
                }}
            >
                {/* Горизонтальная линия оси X */}
                <motion.div
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: shouldReveal ? 1 : 0 }}
                    transition={makeTransition(duration, 0.05)}
                    style={{
                        position: "absolute",
                        top: 0,
                        left: 0,
                        right: 0,
                        height: "1px",
                        backgroundColor: axisColor,
                        transformOrigin: "center",
                    }}
                />

                <div
                    style={{
                        position: "relative",
                        display: "grid",
                        gridTemplateColumns: "1fr 1fr",
                        height: "18px",
                    }}
                >
                    {/* Левые деления */}
                    <div style={{ position: "relative" }}>
                        {ticks.map((tick, i) => {
                            const pct = (tick / effectiveMax) * 100
                            return (
                                <span
                                    key={`l-tick-${tick}`}
                                    style={{
                                        position: "absolute",
                                        right: `${pct}%`,
                                        transform: "translateX(50%)",
                                        whiteSpace: "nowrap",
                                    }}
                                >
                                    <AsciiText
                                        text={String(tick)}
                                        trigger={shouldReveal}
                                        delay={0.1 + 0.04 * (i + 1)}
                                        duration={0.35}
                                        enabled={asciiEnabled}
                                        reducedMotion={prefersReducedMotion}
                                        charset={asciiChars}
                                    />
                                </span>
                            )
                        })}
                    </div>

                    {/* Правые деления */}
                    <div style={{ position: "relative" }}>
                        {ticks.map((tick, i) => {
                            const pct = (tick / effectiveMax) * 100
                            return (
                                <span
                                    key={`r-tick-${tick}`}
                                    style={{
                                        position: "absolute",
                                        left: `${pct}%`,
                                        transform: "translateX(-50%)",
                                        whiteSpace: "nowrap",
                                    }}
                                >
                                    <AsciiText
                                        text={String(tick)}
                                        trigger={shouldReveal}
                                        delay={0.1 + 0.04 * (i + 1)}
                                        duration={0.35}
                                        enabled={asciiEnabled}
                                        reducedMotion={prefersReducedMotion}
                                        charset={asciiChars}
                                    />
                                </span>
                            )
                        })}
                    </div>

                    {/* Нулевая отметка */}
                    <span
                        style={{
                            position: "absolute",
                            left: "50%",
                            transform: "translateX(-50%)",
                            fontWeight: 600,
                            color: textColor,
                        }}
                    >
                        <AsciiText
                            text="0"
                            trigger={shouldReveal}
                            delay={0.1}
                            duration={0.25}
                            enabled={asciiEnabled}
                            reducedMotion={prefersReducedMotion}
                            charset={asciiChars}
                        />
                    </span>
                </div>
                {!isMobile && <div />}
            </div>
        </div>
    )
}


