import * as React from "react"
import { motion, useInView } from "framer-motion"
import { COLORS } from "../styles/palette"

interface DiagramProps {
    layoutMode: "auto" | "desktop" | "mobile"
    mobileBreakpoint: number
    mobilePadding: number
    titleFont: {
        fontFamily?: string
        fontSize?: number
        fontWeight?: number | string
        fontStyle?: string
    }
    bodyFont: {
        fontFamily?: string
        fontSize?: number
        fontWeight?: number | string
        fontStyle?: string
    }
    titleColor: string
    bodyColor: string
    valueColorDark: string
    valueColorLight: string

    lineMode: "stretch" | "fixed"
    fixedLineLength: number
    dotSize: number
    textColumnWidth: number

    // Параметры ASCII-перехода и таймингов
    asciiCharset: string
    asciiDuration: number
    stageDelay: number
    itemStagger: number
    animateOnce: boolean
    viewportAmount: number

    // Координаты точек на кругах (Desktop)
    p1X: number
    p1Y: number
    p2X: number
    p2Y: number
    p3X: number
    p3Y: number
    p4X: number
    p4Y: number

    // Контент
    item1Title: string
    item1Desc1: string
    item1Desc2: string
    item2Title: string
    item2Desc1: string
    item2Desc2: string
    item3Title: string
    item3Desc1: string
    item3Desc2: string
    item4Title: string
    item4Desc1: string
    item4Desc2: string
}

interface AsciiTextProps {
    text: string
    active: boolean
    delay: number
    duration: number
    charset: string
}

function AsciiText({ text, active, delay, duration, charset }: AsciiTextProps) {
    const [display, setDisplay] = React.useState("")

    React.useEffect(() => {
        if (!active) {
            setDisplay("")
            return
        }

        const chars =
            charset && charset.length > 0 ? charset : "!<>-_\\/[]{}—=+*^?#01"
        let rafId = 0
        const timeoutId = setTimeout(() => {
            const startTime = performance.now()
            const durationMs = Math.max(duration * 1000, 16)

            const update = (now: number) => {
                const progress = Math.min((now - startTime) / durationMs, 1)
                const revealedCount = Math.floor(progress * text.length)

                let result = ""
                for (let i = 0; i < text.length; i++) {
                    if (text[i] === " ") {
                        result += " "
                    } else if (i < revealedCount) {
                        result += text[i]
                    } else {
                        result +=
                            chars[Math.floor(Math.random() * chars.length)]
                    }
                }

                setDisplay(result)

                if (progress < 1) {
                    rafId = requestAnimationFrame(update)
                } else {
                    setDisplay(text)
                }
            }

            rafId = requestAnimationFrame(update)
        }, delay * 1000)

        return () => {
            clearTimeout(timeoutId)
            cancelAnimationFrame(rafId)
        }
    }, [active, text, delay, duration, charset])

    return <>{display}</>
}

export default function ConfigurableNestedDiagram(props: DiagramProps) {
    const {
        layoutMode,
        mobileBreakpoint,
        mobilePadding,
        titleFont,
        bodyFont,
        titleColor,
        bodyColor,
        valueColorDark,
        valueColorLight,
        lineMode,
        fixedLineLength,
        dotSize,
        textColumnWidth,
        asciiCharset,
        asciiDuration,
        stageDelay,
        itemStagger,
        animateOnce,
        viewportAmount,
        p1X,
        p1Y,
        p2X,
        p2Y,
        p3X,
        p3Y,
        p4X,
        p4Y,
        item1Title,
        item1Desc1,
        item1Desc2,
        item2Title,
        item2Desc1,
        item2Desc2,
        item3Title,
        item3Desc1,
        item3Desc2,
        item4Title,
        item4Desc1,
        item4Desc2,
    } = props

    const containerRef = React.useRef<HTMLDivElement>(null)
    const [containerWidth, setContainerWidth] = React.useState<number>(1024)

    React.useEffect(() => {
        const el = containerRef.current
        if (!el) return

        const updateWidth = () => {
            const width = el.getBoundingClientRect().width
            if (width > 0) setContainerWidth(width)
        }

        updateWidth()

        if (typeof ResizeObserver !== "undefined") {
            const observer = new ResizeObserver((entries) => {
                for (const entry of entries) {
                    if (entry.contentRect.width > 0) {
                        setContainerWidth(entry.contentRect.width)
                    }
                }
            })
            observer.observe(el)
            return () => observer.disconnect()
        }
    }, [])

    const isMobile =
        layoutMode === "mobile" ||
        (layoutMode === "auto" && containerWidth < mobileBreakpoint)

    const isInView = useInView(containerRef, {
        once: animateOnce,
        amount: viewportAmount,
    })

    const items = [
        {
            value: "$150K",
            title: item1Title,
            desc1: item1Desc1,
            desc2: item1Desc2,
            fill: COLORS.chartStep1,
            valColor: valueColorLight,
            startX: p1X,
            startY: p1Y,
        },
        {
            value: "$150K",
            title: item2Title,
            desc1: item2Desc1,
            desc2: item2Desc2,
            fill: COLORS.chartStep2,
            valColor: valueColorLight,
            startX: p2X,
            startY: p2Y,
        },
        {
            value: "$200K",
            title: item3Title,
            desc1: item3Desc1,
            desc2: item3Desc2,
            fill: COLORS.chartStep3,
            valColor: valueColorDark,
            startX: p3X,
            startY: p3Y,
        },
        {
            value: "$100 K",
            title: item4Title,
            desc1: item4Desc1,
            desc2: item4Desc2,
            fill: COLORS.chartStep4,
            valColor: valueColorDark,
            startX: p4X,
            startY: p4Y,
        },
    ]

    const circles = [
        { r: 200, cy: 220, labelY: 60 },
        { r: 165, cy: 255, labelY: 125 },
        { r: 130, cy: 290, labelY: 195 },
        { r: 95, cy: 325, labelY: 340 },
    ]

    const diagramWidth = 400
    const diagramHeight = 440
    const easeOutExpo: [number, number, number, number] = [0.22, 1, 0.36, 1]

    const renderSvgDiagram = (mobile: boolean) => (
        <svg
            viewBox={`0 0 ${diagramWidth} ${diagramHeight}`}
            style={
                mobile
                    ? {
                        width: "100%",
                        maxWidth: "340px",
                        height: "auto",
                        display: "block",
                        pointerEvents: "none",
                    }
                    : {
                        position: "absolute",
                        left: 0,
                        top: 0,
                        width: `${diagramWidth}px`,
                        height: `${diagramHeight}px`,
                        flexShrink: 0,
                        pointerEvents: "none",
                        zIndex: 1,
                    }
            }
        >
            {circles.map((c, i) => {
                const circleDelay = i * itemStagger
                return (
                    <motion.circle
                        key={`c-${i}`}
                        cx={200}
                        cy={c.cy}
                        r={c.r}
                        fill={items[i].fill}
                        initial={{ opacity: 0, scale: 0.85 }}
                        animate={
                            isInView
                                ? { opacity: 1, scale: 1 }
                                : { opacity: 0, scale: 0.85 }
                        }
                        transition={{
                            duration: 0.45,
                            delay: circleDelay,
                            ease: easeOutExpo,
                        }}
                        style={{
                            transformBox: "fill-box",
                            transformOrigin: "center",
                        }}
                    />
                )
            })}

            {circles.map((c, i) => {
                const valDelay = i * itemStagger + 0.1
                return (
                    <motion.text
                        key={`val-${i}`}
                        x={200}
                        y={c.labelY}
                        fill={items[i].valColor}
                        fontSize={16}
                        fontWeight="700"
                        textAnchor="middle"
                        alignmentBaseline="middle"
                        initial={{ opacity: 0 }}
                        animate={isInView ? { opacity: 1 } : { opacity: 0 }}
                        transition={{
                            duration: 0.2,
                            delay: valDelay,
                        }}
                        style={{
                            fontFamily: titleFont?.fontFamily || "sans-serif",
                        }}
                    >
                        <AsciiText
                            text={items[i].value}
                            active={isInView}
                            delay={valDelay}
                            duration={asciiDuration * 0.7}
                            charset={asciiCharset}
                        />
                    </motion.text>
                )
            })}
        </svg>
    )

    if (isMobile) {
        return (
            <div
                ref={containerRef}
                style={{
                    width: "100%",
                    height: "auto",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: "24px",
                    boxSizing: "border-box",
                    padding: `${mobilePadding}px`,
                    position: "relative",
                }}
            >
                {/* 1. Адаптивная SVG-диаграмма */}
                <div
                    style={{
                        width: "100%",
                        display: "flex",
                        justifyContent: "center",
                    }}
                >
                    {renderSvgDiagram(true)}
                </div>

                {/* 2. Вертикальный список легенды */}
                <div
                    style={{
                        width: "100%",
                        display: "flex",
                        flexDirection: "column",
                        gap: "16px",
                    }}
                >
                    {items.map((item, idx) => {
                        const textDelay = stageDelay + idx * itemStagger
                        const desc1Delay = textDelay + 0.08
                        const desc2Delay = textDelay + 0.16

                        return (
                            <motion.div
                                key={`mobile-item-${idx}`}
                                initial={{ opacity: 0, y: 8 }}
                                animate={
                                    isInView
                                        ? { opacity: 1, y: 0 }
                                        : { opacity: 0, y: 8 }
                                }
                                transition={{
                                    duration: 0.3,
                                    delay: textDelay,
                                    ease: easeOutExpo,
                                }}
                                style={{
                                    display: "flex",
                                    flexDirection: "column",
                                    gap: "6px",
                                    paddingLeft: "12px",
                                    borderLeft: `3px solid ${item.fill}`,
                                }}
                            >
                                <div
                                    style={{
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "space-between",
                                        gap: "8px",
                                        flexWrap: "wrap",
                                    }}
                                >
                                    <div
                                        style={{
                                            fontFamily:
                                                titleFont?.fontFamily ||
                                                "inherit",
                                            fontSize: `${Math.max(
                                                (titleFont?.fontSize || 18) - 2,
                                                14
                                            )}px`,
                                            fontWeight:
                                                titleFont?.fontWeight || "700",
                                            fontStyle:
                                                titleFont?.fontStyle ||
                                                "normal",
                                            color: titleColor,
                                            lineHeight: 1.25,
                                        }}
                                    >
                                        <AsciiText
                                            text={item.title}
                                            active={isInView}
                                            delay={textDelay}
                                            duration={asciiDuration}
                                            charset={asciiCharset}
                                        />
                                    </div>

                                    <span
                                        style={{
                                            fontFamily:
                                                titleFont?.fontFamily ||
                                                "inherit",
                                            fontSize: "12px",
                                            fontWeight: 700,
                                            color: item.valColor,
                                            backgroundColor: item.fill,
                                            padding: "2px 8px",
                                            borderRadius: "999px",
                                            flexShrink: 0,
                                            border:
                                                item.fill === COLORS.chartStep4
                                                    ? `1px solid ${COLORS.borderLight}`
                                                    : "none",
                                        }}
                                    >
                                        {item.value}
                                    </span>
                                </div>

                                <div
                                    style={{
                                        fontFamily:
                                            bodyFont?.fontFamily || "inherit",
                                        fontSize: `${bodyFont?.fontSize || 13
                                            }px`,
                                        fontWeight:
                                            bodyFont?.fontWeight || "400",
                                        fontStyle:
                                            bodyFont?.fontStyle || "normal",
                                        color: bodyColor,
                                        lineHeight: 1.4,
                                        display: "flex",
                                        flexDirection: "column",
                                        gap: "3px",
                                    }}
                                >
                                    <div>
                                        •{" "}
                                        <AsciiText
                                            text={item.desc1}
                                            active={isInView}
                                            delay={desc1Delay}
                                            duration={asciiDuration}
                                            charset={asciiCharset}
                                        />
                                    </div>
                                    <div>
                                        •{" "}
                                        <AsciiText
                                            text={item.desc2}
                                            active={isInView}
                                            delay={desc2Delay}
                                            duration={asciiDuration}
                                            charset={asciiCharset}
                                        />
                                    </div>
                                </div>
                            </motion.div>
                        )
                    })}
                </div>
            </div>
        )
    }

    // Desktop-версия (оригинальная логика)
    return (
        <div
            ref={containerRef}
            style={{
                width: "100%",
                height: "100%",
                display: "flex",
                alignItems: "center",
                justifyContent: "flex-start",
                boxSizing: "border-box",
                padding: "24px",
                position: "relative",
            }}
        >
            <div
                style={{
                    position: "relative",
                    width: "100%",
                    height: `${diagramHeight}px`,
                    display: "flex",
                }}
            >
                {/* 1. SVG-слой: концентрические круги и значения */}
                {renderSvgDiagram(false)}

                {/* 2. Текстовая колонка: ASCII-декодирование заголовков и описаний */}
                <div
                    style={{
                        position: "absolute",
                        right: 0,
                        top: 0,
                        bottom: 0,
                        width:
                            lineMode === "stretch"
                                ? `${textColumnWidth}px`
                                : "auto",
                        pointerEvents: "none",
                        zIndex: 3,
                    }}
                >
                    {items.map((item, idx) => {
                        const textDelay = stageDelay * 2 + idx * itemStagger
                        const desc1Delay = textDelay + 0.08
                        const desc2Delay = textDelay + 0.16

                        return (
                            <div
                                key={`text-col-${idx}`}
                                style={{
                                    position: "absolute",
                                    top: `${item.startY}px`,
                                    transform: "translateY(-50%)",
                                    left:
                                        lineMode === "stretch"
                                            ? "16px"
                                            : `${fixedLineLength + 16}px`,
                                    display: "flex",
                                    flexDirection: "column",
                                    gap: "2px",
                                    whiteSpace: "nowrap",
                                }}
                            >
                                <motion.div
                                    initial={{ opacity: 0 }}
                                    animate={
                                        isInView
                                            ? { opacity: 1 }
                                            : { opacity: 0 }
                                    }
                                    transition={{
                                        duration: 0.15,
                                        delay: textDelay,
                                    }}
                                    style={{
                                        fontFamily:
                                            titleFont?.fontFamily || "inherit",
                                        fontSize: `${titleFont?.fontSize || 18
                                            }px`,
                                        fontWeight:
                                            titleFont?.fontWeight || "700",
                                        fontStyle:
                                            titleFont?.fontStyle || "normal",
                                        color: titleColor,
                                        lineHeight: 1.2,
                                    }}
                                >
                                    <AsciiText
                                        text={item.title}
                                        active={isInView}
                                        delay={textDelay}
                                        duration={asciiDuration}
                                        charset={asciiCharset}
                                    />
                                </motion.div>
                                <div
                                    style={{
                                        fontFamily:
                                            bodyFont?.fontFamily || "inherit",
                                        fontSize: `${bodyFont?.fontSize || 13
                                            }px`,
                                        fontWeight:
                                            bodyFont?.fontWeight || "400",
                                        fontStyle:
                                            bodyFont?.fontStyle || "normal",
                                        color: bodyColor,
                                        lineHeight: 1.35,
                                    }}
                                >
                                    <motion.div
                                        initial={{ opacity: 0 }}
                                        animate={
                                            isInView
                                                ? { opacity: 1 }
                                                : { opacity: 0 }
                                        }
                                        transition={{
                                            duration: 0.15,
                                            delay: desc1Delay,
                                        }}
                                    >
                                        •{" "}
                                        <AsciiText
                                            text={item.desc1}
                                            active={isInView}
                                            delay={desc1Delay}
                                            duration={asciiDuration}
                                            charset={asciiCharset}
                                        />
                                    </motion.div>
                                    <motion.div
                                        initial={{ opacity: 0 }}
                                        animate={
                                            isInView
                                                ? { opacity: 1 }
                                                : { opacity: 0 }
                                        }
                                        transition={{
                                            duration: 0.15,
                                            delay: desc2Delay,
                                        }}
                                    >
                                        •{" "}
                                        <AsciiText
                                            text={item.desc2}
                                            active={isInView}
                                            delay={desc2Delay}
                                            duration={asciiDuration}
                                            charset={asciiCharset}
                                        />
                                    </motion.div>
                                </div>
                            </div>
                        )
                    })}
                </div>

                {/* 3. Линии: поэтапная отрисовка точек и пунктирного отрезка */}
                <div
                    style={{
                        position: "absolute",
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        zIndex: 2,
                        pointerEvents: "none",
                    }}
                >
                    {items.map((item, idx) => {
                        const lineDelay = stageDelay + idx * itemStagger

                        return (
                            <div
                                key={`line-row-${idx}`}
                                style={{
                                    position: "absolute",
                                    top: `${item.startY}px`,
                                    left: `${item.startX}px`,
                                    right:
                                        lineMode === "stretch"
                                            ? `${textColumnWidth}px`
                                            : "auto",
                                    transform: "translateY(-50%)",
                                    display: "flex",
                                    alignItems: "center",
                                }}
                            >
                                {/* Начальная точка на диаграмме */}
                                <motion.div
                                    initial={{ scale: 0, opacity: 0 }}
                                    animate={
                                        isInView
                                            ? { scale: 1, opacity: 1 }
                                            : { scale: 0, opacity: 0 }
                                    }
                                    transition={{
                                        duration: 0.2,
                                        delay: lineDelay,
                                        ease: easeOutExpo,
                                    }}
                                    style={{
                                        width: `${dotSize * 2}px`,
                                        height: `${dotSize * 2}px`,
                                        borderRadius: "50%",
                                        backgroundColor: COLORS.inkPrimary,
                                        flexShrink: 0,
                                    }}
                                />

                                {/* Пунктирный отрезок */}
                                <motion.div
                                    initial={{ scaleX: 0, opacity: 0 }}
                                    animate={
                                        isInView
                                            ? { scaleX: 1, opacity: 1 }
                                            : { scaleX: 0, opacity: 0 }
                                    }
                                    transition={{
                                        duration: 0.35,
                                        delay: lineDelay + 0.08,
                                        ease: easeOutExpo,
                                    }}
                                    style={{
                                        flex:
                                            lineMode === "stretch"
                                                ? "1 1 0%"
                                                : "none",
                                        width:
                                            lineMode === "fixed"
                                                ? `${fixedLineLength}px`
                                                : "auto",
                                        minWidth: "10px",
                                        height: "1px",
                                        borderBottom: `1px dashed ${COLORS.borderStrong}`,
                                        transformOrigin: "left center",
                                    }}
                                />

                                {/* Конечная точка отрезка */}
                                <motion.div
                                    initial={{ scale: 0, opacity: 0 }}
                                    animate={
                                        isInView
                                            ? { scale: 1, opacity: 1 }
                                            : { scale: 0, opacity: 0 }
                                    }
                                    transition={{
                                        duration: 0.2,
                                        delay: lineDelay + 0.35,
                                        ease: easeOutExpo,
                                    }}
                                    style={{
                                        width: `${(dotSize + 1) * 2}px`,
                                        height: `${(dotSize + 1) * 2}px`,
                                        borderRadius: "50%",
                                        backgroundColor: COLORS.inkPrimary,
                                        flexShrink: 0,
                                    }}
                                />
                            </div>
                        )
                    })}
                </div>
            </div>
        </div>
    )
}

ConfigurableNestedDiagram.defaultProps = {
    layoutMode: "auto",
    mobileBreakpoint: 768,
    mobilePadding: 16,
    titleColor: COLORS.inkPrimary,
    bodyColor: COLORS.inkMuted,
    valueColorDark: COLORS.inkDark,
    valueColorLight: COLORS.inkPrimary,
    lineMode: "stretch",
    fixedLineLength: 160,
    textColumnWidth: 380,
    dotSize: 3,
    asciiCharset: "!<>-_\\/[]{}—=+*^?#01",
    asciiDuration: 0.6,
    stageDelay: 0.25,
    itemStagger: 0.1,
    animateOnce: true,
    viewportAmount: 0.2,
    p1X: 200,
    p1Y: 65,
    p2X: 240,
    p2Y: 170,
    p3X: 260,
    p3Y: 270,
    p4X: 225,
    p4Y: 375,
    item1Title: "Early GTM & Partnerships",
    item1Desc1: "Sales collateral, pilot training materials",
    item1Desc2: "Reseller and integrator alliance development",
    item2Title: "Infrastructure and certification",
    item2Desc1: "Data infrastructure and integration architecture",
    item2Desc2: "Certification, legal, and administrative support",
    item3Title: "Pilot Launch",
    item3Desc1: "Deploy at two early sites (full-EHR & API workflows)",
    item3Desc2:
        "Track extraction accuracy, time-to-insight, clinician feedback",
    item4Title: "Product & R&D",
    item4Desc1: "Broaden disease/subdomain coverage",
    item4Desc2: "Beta feature polish, model tuning, internal reviews",
}


