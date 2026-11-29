import { useState, useEffect, useLayoutEffect, useRef, useId, useCallback, startTransition } from "react"
import type { CSSProperties, KeyboardEvent } from "react"
import { Link as RouterLink } from "react-router-dom"
import { motion } from "framer-motion"
import { COLORS } from "../styles/palette"

/**
 * NR — Link Switcher
 *
 * Minimal navigation switcher with mono index, smooth hover-only label reveal
 * with ASCII scramble transition, hover-tracking sliding hairline/pill indicator,
 * back-to-home button, and client-side link routing.
 */

const ASCII_CHARS = "!<>-_\\/[]{}—=+*^?#"

const EXPAND_TRANSITION = {
    duration: 0.34,
    ease: [0.22, 1, 0.36, 1] as const,
}

const INDICATOR_TRANSITION = {
    duration: 0.34,
    ease: [0.22, 1, 0.36, 1] as const,
}

type FontValue = {
    fontFamily?: string
    fontSize?: number
    fontWeight?: number | string
    fontStyle?: string
    letterSpacing?: string
    lineHeight?: string
}

const THEMES = {
    light: {
        background: "transparent",
        text: COLORS.inkDark,
        muted: COLORS.inkDarkMuted,
        hairline: COLORS.borderLight,
    },
    dark: {
        background: "transparent",
        text: COLORS.inkPrimary,
        muted: COLORS.inkMuted,
        hairline: COLORS.borderSubtle,
    },
}

type Palette = {
    background: string
    text: string
    muted: string
    hairline: string
}

type TabItem = {
    label?: string
    link?: string
    newTab?: boolean
    meta?: string
}

type LayoutSpec = {
    paddingX: number
    paddingY: number
    tabGap: number
    tabPaddingX: number
    tabPaddingY: number
    indexGap: number
}

const DEFAULT_LAYOUT: LayoutSpec = {
    paddingX: 0,
    paddingY: 0,
    tabGap: 24,
    tabPaddingX: 0,
    tabPaddingY: 10,
    indexGap: 12,
}

const DEFAULT_LABEL_FONT: FontValue = {
    fontFamily: '"JetBrains Mono", ui-monospace, monospace',
    fontSize: 12,
    fontWeight: 400,
    letterSpacing: "0.08em",
    lineHeight: "1.4em",
}

const DEFAULT_MONO_FONT: FontValue = {
    fontFamily: '"JetBrains Mono", ui-monospace, monospace',
    fontSize: 12,
    fontWeight: 400,
    letterSpacing: "0.08em",
    lineHeight: "1.4em",
}

export type NRLinkSwitcherProps = {
    items?: TabItem[]
    showBackButton?: boolean
    backLabel?: string
    backLink?: string
    backAlwaysShowLabel?: boolean
    backNewTab?: boolean
    orientation?: "horizontal" | "vertical"
    defaultIndex?: number
    activation?: "auto" | "manual"
    theme?: "light" | "dark" | "custom"
    colors?: Palette
    accent?: string
    indexColor?: string
    indicator?: "underline" | "pill" | "none"
    indicatorSize?: number
    showIndex?: boolean
    showMeta?: boolean
    showDivider?: boolean
    showFrame?: boolean
    equalWidth?: boolean
    align?: "left" | "center" | "right"
    minWidth?: number
    maxWidth?: number
    sideMargin?: number
    fixedHeight?: boolean
    heightValue?: number
    labelFont?: FontValue
    monoFont?: FontValue
    labelUppercase?: boolean
    asciiTransition?: boolean
    asciiDuration?: number
    mobileCompact?: boolean
    mobileBreakpoint?: number
    layout?: Partial<LayoutSpec>
    style?: CSSProperties
}

function pad(n: number): string {
    return String(n + 1).padStart(2, "0")
}

function normalizeLink(value?: string): string {
    if (typeof value !== "string") return ""
    return value.trim()
}

function isInternalRoute(href: string): boolean {
    return href.startsWith("/") && !href.startsWith("//")
}

type AsciiTextProps = {
    text: string
    enabled: boolean
    duration: number
    triggerKey: number
    isStatic: boolean
    style?: CSSProperties
}

function AsciiText({
    text,
    enabled,
    duration,
    triggerKey,
    isStatic,
    style,
}: AsciiTextProps) {
    const [display, setDisplay] = useState(text)

    useEffect(() => {
        if (isStatic || !enabled || !text || triggerKey === 0) {
            setDisplay(text)
            return
        }

        let rafId = 0
        const start = performance.now()
        let lastScramble = 0
        const totalDuration = Math.max(duration, 60)

        const frame = (now: number) => {
            const elapsed = now - start
            const progress = Math.min(elapsed / totalDuration, 1)

            if (progress >= 1) {
                setDisplay(text)
                return
            }

            if (now - lastScramble >= 32) {
                lastScramble = now
                const revealed = Math.floor(progress * text.length)
                let next = ""
                for (let i = 0; i < text.length; i++) {
                    const ch = text[i]
                    if (i < revealed || ch === " ") {
                        next += ch
                    } else {
                        next +=
                            ASCII_CHARS[
                                Math.floor(Math.random() * ASCII_CHARS.length)
                            ]
                    }
                }
                setDisplay(next)
            }

            rafId = requestAnimationFrame(frame)
        }

        rafId = requestAnimationFrame(frame)
        return () => cancelAnimationFrame(rafId)
    }, [text, triggerKey, enabled, duration, isStatic])

    return <span style={style}>{display}</span>
}

export default function NRLinkSwitcher(props: NRLinkSwitcherProps) {
    const {
        items = [
            { label: "Overview", link: "#", meta: "01" },
            { label: "Features", link: "#", meta: "02" },
            { label: "Pricing", link: "#", meta: "03" },
        ],
        showBackButton = true,
        backLabel = "Back",
        backLink = "/",
        backAlwaysShowLabel = false,
        backNewTab = false,
        orientation = "horizontal",
        defaultIndex = 0,
        activation = "auto",
        theme = "dark",
        colors = THEMES.dark,
        accent = COLORS.accentStrong,
        indexColor,
        indicator = "underline",
        indicatorSize = 1,
        showIndex = true,
        showMeta = false,
        showDivider = true,
        showFrame = false,
        equalWidth = false,
        align = "left",
        minWidth = 0,
        maxWidth = 0,
        sideMargin = 0,
        fixedHeight = false,
        heightValue = 64,
        labelFont = DEFAULT_LABEL_FONT,
        monoFont = DEFAULT_MONO_FONT,
        labelUppercase = true,
        asciiTransition = true,
        asciiDuration = 320,
        mobileCompact = true,
        mobileBreakpoint = 560,
        layout: layoutOverrides,
        style,
    } = props

    const layout: LayoutSpec = {
        ...DEFAULT_LAYOUT,
        ...layoutOverrides,
    }

    const rawId = useId()
    const uid = rawId.replace(/:/g, "")
    const count = items?.length ?? 0
    const clamp = (i: number) =>
        Math.min(Math.max(i ?? 0, 0), Math.max(count - 1, 0))

    const [active, setActive] = useState(clamp(defaultIndex))
    const [focusIndex, setFocusIndex] = useState(clamp(defaultIndex))
    const [hoveredIndex, setHoveredIndex] = useState<number | null>(null)
    const [asciiTicks, setAsciiTicks] = useState<Record<number, number>>({})
    const [backHovered, setBackHovered] = useState(false)
    const [backAsciiTick, setBackAsciiTick] = useState(0)
    const [isMobile, setIsMobile] = useState(false)
    const [lockedHoverWidth, setLockedHoverWidth] = useState(0)

    const wrapperRef = useRef<HTMLDivElement | null>(null)
    const barRef = useRef<HTMLDivElement | null>(null)
    const navRef = useRef<HTMLElement | null>(null)
    const itemRefs = useRef<(HTMLElement | null)[]>([])
    const indexRefs = useRef<(HTMLSpanElement | null)[]>([])
    const expandInnerRefs = useRef<(HTMLSpanElement | null)[]>([])
    const lastHoverPointerRef = useRef<{ x: number; y: number } | null>(null)
    const lastHoverSwitchTimeRef = useRef(0)
    const isHoverSessionActiveRef = useRef(false)
    const hasMeasuredIndicatorRef = useRef(false)
    const [indicatorRect, setIndicatorRect] = useState<{
        x: number
        width: number
        ready: boolean
    }>({ x: 0, width: 0, ready: false })

    isHoverSessionActiveRef.current = hoveredIndex !== null || backHovered

    useEffect(() => {
        const next = clamp(defaultIndex)
        startTransition(() => {
            setActive(next)
            setFocusIndex(next)
        })
    }, [defaultIndex, count])

    useEffect(() => {
        const el = wrapperRef.current
        if (!el) return

        const update = (width: number) => {
            if (width > 0) {
                setIsMobile(width <= mobileBreakpoint)
            }
        }

        update(el.getBoundingClientRect().width)

        if (typeof ResizeObserver === "undefined") return
        const ro = new ResizeObserver((entries) => {
            const width = entries[0]?.contentRect?.width
            if (typeof width === "number") update(width)
        })
        ro.observe(el)
        return () => ro.disconnect()
    }, [mobileBreakpoint])

    useEffect(() => {
        const barEl = barRef.current
        if (!barEl || typeof ResizeObserver === "undefined") return

        const ro = new ResizeObserver((entries) => {
            if (!isHoverSessionActiveRef.current) return
            const width = entries[0]?.borderBoxSize?.[0]?.inlineSize ?? barEl.getBoundingClientRect().width
            if (width > 0) {
                setLockedHoverWidth((prev) => (width > prev ? width : prev))
            }
        })
        ro.observe(barEl)
        return () => ro.disconnect()
    }, [])

    const handleBarMouseLeave = () => {
        setHoveredIndex(null)
        setBackHovered(false)
        setLockedHoverWidth(0)
        lastHoverPointerRef.current = null
        lastHoverSwitchTimeRef.current = 0
    }

    const handleTabMouseEnter = (i: number, e: React.MouseEvent<HTMLElement>) => {
        if (hoveredIndex === i) return

        const now = performance.now()
        const prevPos = lastHoverPointerRef.current
        if (
            prevPos &&
            now - lastHoverSwitchTimeRef.current < 400 &&
            Math.hypot(e.clientX - prevPos.x, e.clientY - prevPos.y) < 4
        ) {
            return
        }

        const currentBarWidth = barRef.current?.getBoundingClientRect().width ?? 0
        if (currentBarWidth > 0) {
            setLockedHoverWidth((prev) => Math.max(prev, currentBarWidth))
        }

        lastHoverPointerRef.current = { x: e.clientX, y: e.clientY }
        lastHoverSwitchTimeRef.current = now
        setBackHovered(false)
        setHoveredIndex(i)
        bumpAscii(i)
    }

    const palette: Palette =
        theme === "custom" ? colors : (THEMES[theme] ?? THEMES.dark)
    const isVertical = orientation === "vertical"
    const isStatic = false
    const compactMobile = mobileCompact && isMobile && !isVertical
    const highlightedIndex = hoveredIndex ?? active

    const computeIndicatorRect = useCallback(() => {
        if (isVertical || indicator === "none" || count === 0) return

        let x = 0
        for (let k = 0; k < highlightedIndex; k++) {
            const idxW = indexRefs.current[k]?.getBoundingClientRect().width ?? 0
            x += idxW + layout.tabPaddingX * 2 + layout.tabGap
        }

        const targetIdxW =
            indexRefs.current[highlightedIndex]?.getBoundingClientRect().width ?? 0
        const isTargetExpanded = hoveredIndex === highlightedIndex
        const extraW = isTargetExpanded
            ? (expandInnerRefs.current[highlightedIndex]?.getBoundingClientRect().width ?? 0)
            : 0
        const width = targetIdxW + extraW + layout.tabPaddingX * 2

        if (width > 0) {
            setIndicatorRect((prev) =>
                prev.ready && Math.abs(prev.x - x) < 0.25 && Math.abs(prev.width - width) < 0.25
                    ? prev
                    : { x, width, ready: true }
            )
            hasMeasuredIndicatorRef.current = true
        }
    }, [
        isVertical,
        indicator,
        count,
        highlightedIndex,
        hoveredIndex,
        layout.tabPaddingX,
        layout.tabGap,
    ])

    useLayoutEffect(() => {
        computeIndicatorRect()
    }, [computeIndicatorRect])

    useEffect(() => {
        const navEl = navRef.current
        let cancelled = false

        if (typeof document !== "undefined" && document.fonts?.ready) {
            document.fonts.ready.then(() => {
                if (!cancelled) computeIndicatorRect()
            })
        }

        if (!navEl || typeof ResizeObserver === "undefined") {
            return () => {
                cancelled = true
            }
        }

        const ro = new ResizeObserver(() => {
            if (!cancelled) computeIndicatorRect()
        })
        ro.observe(navEl)
        return () => {
            cancelled = true
            ro.disconnect()
        }
    }, [computeIndicatorRect])

    const bumpAscii = (i: number) => {
        if (!asciiTransition || isStatic) return
        setAsciiTicks((prev) => ({ ...prev, [i]: (prev[i] ?? 0) + 1 }))
    }

    const bumpBackAscii = () => {
        if (!asciiTransition || isStatic) return
        setBackAsciiTick((prev) => prev + 1)
    }

    const justify =
        align === "center"
            ? "center"
            : align === "right"
              ? "flex-end"
              : "flex-start"

    const wrapperStyle: CSSProperties = {
        ...style,
        display: "flex",
        justifyContent: justify,
        width: "100%",
        boxSizing: "border-box",
        paddingLeft: sideMargin || undefined,
        paddingRight: sideMargin || undefined,
        height: fixedHeight ? heightValue : undefined,
    }

    const frameStyle: CSSProperties = {
        display: "inline-flex",
        flexDirection: isVertical ? "row" : "column",
        width: isVertical || equalWidth ? "100%" : "fit-content",
        minWidth: compactMobile ? 0 : minWidth || undefined,
        maxWidth: maxWidth ? `min(${maxWidth}px, 100%)` : "100%",
        height: fixedHeight ? heightValue : undefined,
        minHeight: fixedHeight ? heightValue : undefined,
        overflow: fixedHeight ? "hidden" : undefined,
        boxSizing: "border-box",
        padding: `${layout.paddingY}px ${layout.paddingX}px`,
        background: palette.background,
        border: showFrame ? `1px solid ${palette.hairline}` : undefined,
        borderRadius: 0,
    }

    const monoStyle: CSSProperties = {
        fontFamily: monoFont?.fontFamily ?? DEFAULT_MONO_FONT.fontFamily,
        fontWeight: monoFont?.fontWeight ?? DEFAULT_MONO_FONT.fontWeight,
        fontSize: monoFont?.fontSize ?? DEFAULT_MONO_FONT.fontSize,
        fontStyle: monoFont?.fontStyle,
        letterSpacing: monoFont?.letterSpacing ?? DEFAULT_MONO_FONT.letterSpacing,
        lineHeight: monoFont?.lineHeight ?? DEFAULT_MONO_FONT.lineHeight,
        textTransform: "uppercase",
        whiteSpace: "nowrap",
        fontVariantNumeric: "tabular-nums",
    }

    const labelStyle: CSSProperties = {
        fontFamily: labelFont?.fontFamily ?? DEFAULT_LABEL_FONT.fontFamily,
        fontWeight: labelFont?.fontWeight ?? DEFAULT_LABEL_FONT.fontWeight,
        fontSize: labelFont?.fontSize ?? DEFAULT_LABEL_FONT.fontSize,
        fontStyle: labelFont?.fontStyle,
        letterSpacing: labelFont?.letterSpacing ?? DEFAULT_LABEL_FONT.letterSpacing,
        lineHeight: labelFont?.lineHeight ?? DEFAULT_LABEL_FONT.lineHeight,
        textTransform: labelUppercase ? "uppercase" : "none",
        whiteSpace: "nowrap",
    }

    const select = (i: number) => {
        if (i !== active) bumpAscii(i)
        startTransition(() => {
            setActive(i)
            setFocusIndex(i)
        })
    }

    const focusItem = (i: number) => {
        startTransition(() => setFocusIndex(i))
        itemRefs.current[i]?.focus()
    }

    const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
        const last = count - 1
        const prevKey = isVertical ? "ArrowUp" : "ArrowLeft"
        const nextKey = isVertical ? "ArrowDown" : "ArrowRight"

        let next: number | null = null
        if (e.key === nextKey) next = focusIndex === last ? 0 : focusIndex + 1
        else if (e.key === prevKey)
            next = focusIndex === 0 ? last : focusIndex - 1
        else if (e.key === "Home") next = 0
        else if (e.key === "End") next = last
        else return

        e.preventDefault()
        focusItem(next)
        if (activation === "auto") select(next)
    }

    if (count === 0) {
        return null
    }

    const barStyle: CSSProperties = {
        display: "inline-flex",
        flexDirection: isVertical ? "column" : "row",
        alignItems: isVertical ? "stretch" : "center",
        width: isVertical || equalWidth ? "100%" : "fit-content",
        maxWidth: "100%",
        boxSizing: "border-box",
        overflowX: compactMobile ? "auto" : undefined,
        scrollbarWidth: compactMobile ? "none" : undefined,
        ...(showDivider
            ? isVertical
                ? { borderRight: `1px solid ${palette.hairline}` }
                : { borderBottom: `1px solid ${palette.hairline}` }
            : null),
    }

    const tabListStyle: CSSProperties = {
        display: "inline-flex",
        flexDirection: isVertical ? "column" : "row",
        flexWrap: "nowrap",
        alignItems: isVertical ? "stretch" : "center",
        justifyContent:
            isVertical || (equalWidth && !compactMobile)
                ? "flex-start"
                : justify,
        gap: layout.tabGap,
        position: "relative",
        flex: isVertical || equalWidth ? "1 1 0" : "0 0 auto",
        minWidth: 0,
    }

    const indicatorStyle = (): CSSProperties => {
        if (indicator === "pill") {
            return {
                position: "absolute",
                inset: 0,
                background: accent,
                borderRadius: 9999,
                zIndex: 0,
                pointerEvents: "none",
            }
        }
        return isVertical
            ? {
                  position: "absolute",
                  top: 0,
                  bottom: 0,
                  right: -1,
                  width: indicatorSize,
                  background: accent,
                  borderRadius: 0,
                  zIndex: 0,
                  pointerEvents: "none",
              }
            : {
                  position: "absolute",
                  left: 0,
                  right: 0,
                  bottom: -1,
                  height: indicatorSize,
                  background: accent,
                  borderRadius: 0,
                  zIndex: 0,
                  pointerEvents: "none",
              }
    }

    const showBackLabel = backAlwaysShowLabel || backHovered
    const backHref = normalizeLink(backLink) || "/"

    const backButtonStyle: CSSProperties = {
        position: "relative",
        appearance: "none",
        background: "transparent",
        border: "none",
        margin: 0,
        marginRight: !isVertical ? layout.tabGap : 0,
        marginBottom: isVertical ? Math.max(layout.tabGap, 8) : 0,
        boxSizing: "border-box",
        padding: `${layout.tabPaddingY}px ${layout.tabPaddingX}px`,
        cursor: "pointer",
        textAlign: "left",
        textDecoration: "none",
        flex: "0 0 auto",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "flex-start",
        width: isVertical ? "100%" : undefined,
        color: backHovered ? palette.text : palette.muted,
        transition: isStatic ? undefined : "color 180ms ease",
    }

    const backExpandableInner = backLabel ? (
        <span
            style={{
                display: "inline-flex",
                alignItems: "center",
                whiteSpace: "nowrap",
                paddingLeft: layout.indexGap,
            }}
        >
            <AsciiText
                text={backLabel}
                enabled={asciiTransition}
                duration={asciiDuration}
                triggerKey={backAsciiTick}
                isStatic={isStatic}
                style={{
                    ...labelStyle,
                    position: "relative",
                    zIndex: 1,
                }}
            />
        </span>
    ) : null

    const backInner = (
        <>
            <span
                aria-hidden="true"
                style={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    position: "relative",
                    zIndex: 1,
                    flexShrink: 0,
                    color: backHovered ? palette.text : palette.muted,
                    transition: isStatic ? undefined : "color 180ms ease",
                }}
            >
                <svg
                    width="12"
                    height="12"
                    viewBox="0 0 12 12"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    style={{ display: "block" }}
                >
                    <path
                        d="M7.5 2.5L4 6L7.5 9.5"
                        stroke="currentColor"
                        strokeWidth="1.25"
                        strokeLinecap="square"
                    />
                </svg>
            </span>

            {backExpandableInner &&
                (isStatic ? (
                    showBackLabel ? (
                        backExpandableInner
                    ) : null
                ) : (
                    <motion.span
                        aria-hidden={!showBackLabel}
                        initial={false}
                        animate={{
                            width: showBackLabel ? "auto" : 0,
                            opacity: showBackLabel ? 1 : 0,
                        }}
                        transition={EXPAND_TRANSITION}
                        style={{
                            position: "relative",
                            zIndex: 1,
                            display: "inline-flex",
                            alignItems: "center",
                            overflow: "hidden",
                            whiteSpace: "nowrap",
                            pointerEvents: showBackLabel ? "auto" : "none",
                        }}
                    >
                        {backExpandableInner}
                    </motion.span>
                ))}
        </>
    )

    const backHandlers = {
        "aria-label": backLabel || "Back to home",
        onMouseEnter: (e: React.MouseEvent<HTMLElement>) => {
            if (backHovered) return
            const currentBarWidth = barRef.current?.getBoundingClientRect().width ?? 0
            if (currentBarWidth > 0) {
                setLockedHoverWidth((prev) => Math.max(prev, currentBarWidth))
            }
            lastHoverPointerRef.current = { x: e.clientX, y: e.clientY }
            lastHoverSwitchTimeRef.current = performance.now()
            setHoveredIndex(null)
            setBackHovered(true)
            bumpBackAscii()
        },
        onFocus: () => {
            setHoveredIndex(null)
            setBackHovered(true)
            bumpBackAscii()
        },
        onBlur: () => setBackHovered(false),
        style: backButtonStyle,
    }

    return (
        <div ref={wrapperRef} style={wrapperStyle}>
            <div
                onMouseLeave={handleBarMouseLeave}
                style={{
                    ...frameStyle,
                    minWidth:
                        !isVertical && lockedHoverWidth > 0
                            ? Math.max(lockedHoverWidth, compactMobile ? 0 : minWidth || 0)
                            : frameStyle.minWidth,
                }}
            >
                <div ref={barRef} style={barStyle}>
                    {showBackButton &&
                        (isInternalRoute(backHref) && !backNewTab ? (
                            <RouterLink to={backHref} {...backHandlers}>
                                {backInner}
                            </RouterLink>
                        ) : (
                            <a
                                href={backHref}
                                target={backNewTab ? "_blank" : undefined}
                                rel={
                                    backNewTab
                                        ? "noopener noreferrer"
                                        : undefined
                                }
                                {...backHandlers}
                            >
                                {backInner}
                            </a>
                        ))}

                    <nav
                        ref={navRef}
                        aria-label="Case studies"
                        onKeyDown={onKeyDown}
                        style={tabListStyle}
                    >
                        {!isVertical && indicator !== "none" && indicatorRect.ready && (
                            <motion.div
                                aria-hidden="true"
                                initial={false}
                                animate={{
                                    x: indicatorRect.x,
                                    width: indicatorRect.width,
                                }}
                                transition={
                                    hasMeasuredIndicatorRef.current
                                        ? INDICATOR_TRANSITION
                                        : { duration: 0 }
                                }
                                style={{
                                    ...indicatorStyle(),
                                    left: 0,
                                    right: undefined,
                                }}
                            />
                        )}

                        {items.map((item, i) => {
                                const isActive = i === active
                                const isHovered = hoveredIndex === i
                                const isHighlighted = i === highlightedIndex
                                const showLabel = isHovered
                                const showIndexItem = showIndex || !showLabel
                                const hasExpandable =
                                    Boolean(item.label) ||
                                    (showMeta && Boolean(item.meta))

                                const labelColor = isHighlighted
                                    ? indicator === "pill"
                                        ? palette.background
                                        : palette.text
                                    : isActive
                                      ? palette.text
                                      : palette.muted

                                const currentIndexColor = isHovered
                                    ? indicator === "pill"
                                        ? palette.background
                                        : palette.muted
                                    : isHighlighted || isActive
                                      ? indicator === "pill"
                                          ? palette.background
                                          : (indexColor ?? palette.text)
                                      : palette.muted

                                const commonStyles: CSSProperties = {
                                    position: "relative",
                                    appearance: "none",
                                    background: "transparent",
                                    border: "none",
                                    margin: 0,
                                    boxSizing: "border-box",
                                    padding: `${layout.tabPaddingY}px ${layout.tabPaddingX}px`,
                                    cursor: "pointer",
                                    textAlign: "left",
                                    textDecoration: "none",
                                    flex: compactMobile
                                        ? "0 0 auto"
                                        : !isVertical && equalWidth
                                          ? "1 1 0"
                                          : "0 0 auto",
                                    display: "inline-flex",
                                    alignItems: "center",
                                    justifyContent: "flex-start",
                                    gap: 0,
                                    width: isVertical ? "100%" : undefined,
                                    borderRadius:
                                        indicator === "pill" ? 9999 : 0,
                                    color: labelColor,
                                    transition: isStatic
                                        ? undefined
                                        : "color 180ms ease",
                                }

                                const expandableInner = (
                                    <span
                                        ref={(el) => {
                                            expandInnerRefs.current[i] = el
                                        }}
                                        style={{
                                            display: "inline-flex",
                                            alignItems: "center",
                                            whiteSpace: "nowrap",
                                            paddingLeft: showIndexItem
                                                ? layout.indexGap
                                                : 0,
                                        }}
                                    >
                                        {item.label && (
                                            <AsciiText
                                                text={item.label}
                                                enabled={asciiTransition}
                                                duration={asciiDuration}
                                                triggerKey={asciiTicks[i] ?? 0}
                                                isStatic={isStatic}
                                                style={{
                                                    ...labelStyle,
                                                    position: "relative",
                                                    zIndex: 1,
                                                }}
                                            />
                                        )}

                                        {showMeta && item.meta ? (
                                            <span
                                                style={{
                                                    ...monoStyle,
                                                    position: "relative",
                                                    zIndex: 1,
                                                    flexShrink: 0,
                                                    marginLeft: layout.indexGap,
                                                    color: labelColor,
                                                    transition: isStatic
                                                        ? undefined
                                                        : "color 180ms ease",
                                                }}
                                            >
                                                {item.meta}
                                            </span>
                                        ) : null}
                                    </span>
                                )

                                const innerContent = (
                                    <>
                                        {isVertical &&
                                            isHighlighted &&
                                            indicator !== "none" && (
                                                <div style={indicatorStyle()} />
                                            )}

                                        {showIndexItem && (
                                            <span
                                                ref={(el) => {
                                                    indexRefs.current[i] = el
                                                }}
                                                style={{
                                                    ...monoStyle,
                                                    position: "relative",
                                                    zIndex: 1,
                                                    flexShrink: 0,
                                                    color: currentIndexColor,
                                                    transition: isStatic
                                                        ? undefined
                                                        : "color 180ms ease",
                                                }}
                                            >
                                                {pad(i)}
                                            </span>
                                        )}

                                        {hasExpandable &&
                                            (isStatic ? (
                                                showLabel ? (
                                                    expandableInner
                                                ) : null
                                            ) : (
                                                <motion.span
                                                    aria-hidden={!showLabel}
                                                    initial={false}
                                                    animate={{
                                                        width: showLabel
                                                            ? "auto"
                                                            : 0,
                                                        opacity: showLabel
                                                            ? 1
                                                            : 0,
                                                    }}
                                                    transition={
                                                        EXPAND_TRANSITION
                                                    }
                                                    style={{
                                                        position: "relative",
                                                        zIndex: 1,
                                                        display: "inline-flex",
                                                        alignItems: "center",
                                                        overflow: "hidden",
                                                        whiteSpace: "nowrap",
                                                        pointerEvents: showLabel
                                                            ? "auto"
                                                            : "none",
                                                    }}
                                                >
                                                    {expandableInner}
                                                </motion.span>
                                            ))}
                                    </>
                                )

                                const commonProps = {
                                    ref: (el: HTMLElement | null) => {
                                        itemRefs.current[i] = el
                                    },
                                    id: `${uid}-tab-${i}`,
                                    "aria-current": isActive
                                        ? ("page" as const)
                                        : undefined,
                                    "aria-label": !showLabel
                                        ? `${pad(i)} ${item.label ?? ""}`.trim()
                                        : undefined,
                                    onClick: () => select(i),
                                    onMouseEnter: (e: React.MouseEvent<HTMLElement>) =>
                                        handleTabMouseEnter(i, e),
                                    onFocus: () => {
                                        startTransition(() => setFocusIndex(i))
                                        setHoveredIndex(i)
                                        bumpAscii(i)
                                    },
                                    onBlur: () => {
                                        setHoveredIndex((prev) =>
                                            prev === i ? null : prev
                                        )
                                    },
                                    style: commonStyles,
                                }

                                const itemHref = normalizeLink(item.link)
                                const hasLink =
                                    itemHref.length > 0 && itemHref !== "#"

                                if (hasLink) {
                                    if (
                                        isInternalRoute(itemHref) &&
                                        !item.newTab
                                    ) {
                                        return (
                                            <RouterLink
                                                key={i}
                                                to={itemHref}
                                                {...commonProps}
                                            >
                                                {innerContent}
                                            </RouterLink>
                                        )
                                    }

                                    return (
                                        <a
                                            key={i}
                                            href={itemHref}
                                            target={
                                                item.newTab
                                                    ? "_blank"
                                                    : undefined
                                            }
                                            rel={
                                                item.newTab
                                                    ? "noopener noreferrer"
                                                    : undefined
                                            }
                                            {...commonProps}
                                        >
                                            {innerContent}
                                        </a>
                                    )
                                }

                                return (
                                    <button
                                        key={i}
                                        type="button"
                                        {...commonProps}
                                    >
                                        {innerContent}
                                    </button>
                                )
                            })}
                    </nav>
                </div>
            </div>
        </div>
    )
}

NRLinkSwitcher.displayName = "NR — Link Switcher"
