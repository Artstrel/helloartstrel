import React, { useState, useEffect, useRef } from "react"
import { motion, useInView, useReducedMotion } from "framer-motion"
import { COLORS } from "../styles/palette"

interface FlowProps {
    accentColor: string
    bgCanvas: string
    bgCard: string
    bgDecision: string
    borderColor: string
    textColor: string
    subtextColor: string
    breakpoint: number
    enableAnimation: boolean
    enableFlowPulse: boolean
    animationSpeed: number
}

const EASE: [number, number, number, number] = [0.16, 1, 0.3, 1]

export default function KadoktorUserFlow(props: FlowProps) {
    const {
        accentColor = COLORS.accentStrong,
        bgCanvas = COLORS.bgCanvas,
        bgCard = COLORS.bgCard,
        bgDecision = COLORS.bgElevated,
        borderColor = COLORS.borderStrong,
        textColor = COLORS.inkPrimary,
        subtextColor = COLORS.inkSoft,
        breakpoint = 640,
        enableAnimation = true,
        enableFlowPulse = true,
        animationSpeed = 1,
    } = props

    const containerRef = useRef<HTMLDivElement>(null)
    const [isMobile, setIsMobile] = useState(false)
    const prefersReducedMotion = useReducedMotion()
    const isInView = useInView(containerRef, { once: true, amount: 0.2 })

    const animateActive = enableAnimation && !prefersReducedMotion
    const shouldShow = !animateActive || isInView
    const speed = Math.max(0.25, animationSpeed)
    const step = (n: number) => (n * 0.16) / speed
    const lineDur = 0.28 / speed
    const nodeDur = 0.26 / speed

    useEffect(() => {
        const handleResize = () => {
            if (containerRef.current) {
                setIsMobile(containerRef.current.offsetWidth < breakpoint)
            }
        }
        handleResize()

        const observer = new ResizeObserver(handleResize)
        if (containerRef.current) observer.observe(containerRef.current)
        return () => observer.disconnect()
    }, [breakpoint])

    const nodeMotion = (stage: number) => ({
        initial: animateActive ? { opacity: 0, y: 6 } : false,
        animate: shouldShow ? { opacity: 1, y: 0 } : { opacity: 0, y: 6 },
        transition: {
            duration: nodeDur,
            delay: animateActive ? step(stage) : 0,
            ease: EASE,
        },
    })

    const pulsePaths = [
        "M 120 160 L 174 160",
        "M 215 130 L 215 75 L 264 75",
        "M 215 190 L 215 245 L 264 245",
        "M 395 75 L 435 75 L 435 160 L 464 160",
        "M 395 245 L 435 245 L 435 160 L 464 160",
        "M 585 160 L 639 160",
        "M 680 130 L 680 85 L 729 85",
        "M 680 190 L 680 235 L 729 235",
        "M 855 85 L 890 85 L 890 160 L 919 160",
        "M 855 235 L 890 235 L 890 160 L 919 160",
        "M 1040 160 L 1069 160",
    ]

    return (
        <div
            ref={containerRef}
            style={{
                width: "100%",
                height: "100%",
                background: bgCanvas,
                boxSizing: "border-box",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: isMobile ? "20px 16px" : "16px",
                overflow: "hidden",
            }}
        >
            {!isMobile ? (
                /* ================= DESKTOP VIEW (SCALABLE SVG CANVAS) ================= */
                <svg
                    viewBox="0 0 1180 320"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    style={{
                        width: "100%",
                        height: "auto",
                        maxHeight: "100%",
                        display: "block",
                    }}
                >
                    {/* CONNECTOR PATHS */}
                    {/* Step 1 (x=120) -> Decision 1 (x=175) */}
                    <FlowConnector
                        d="M 120 160 L 170 160"
                        arrowTip={[174, 160]}
                        color={borderColor}
                        delay={step(0.6)}
                        duration={lineDur}
                        animateActive={animateActive}
                        shouldShow={shouldShow}
                    />

                    {/* Decision 1 (215,130 / 215,190) -> Branch 1 (x=265) */}
                    <FlowConnector
                        d="M 215 130 L 215 75 L 260 75"
                        arrowTip={[264, 75]}
                        color={borderColor}
                        delay={step(1.8)}
                        duration={lineDur}
                        animateActive={animateActive}
                        shouldShow={shouldShow}
                    />
                    <FlowConnector
                        d="M 215 190 L 215 245 L 260 245"
                        arrowTip={[264, 245]}
                        color={borderColor}
                        delay={step(1.8)}
                        duration={lineDur}
                        animateActive={animateActive}
                        shouldShow={shouldShow}
                    />

                    {/* Branch 1 (x=395) -> Merge (435,160) -> Node 2 (x=465) */}
                    <FlowConnector
                        d="M 395 75 L 435 75 L 435 160"
                        color={borderColor}
                        delay={step(3)}
                        duration={lineDur}
                        animateActive={animateActive}
                        shouldShow={shouldShow}
                    />
                    <FlowConnector
                        d="M 395 245 L 435 245 L 435 160"
                        color={borderColor}
                        delay={step(3)}
                        duration={lineDur}
                        animateActive={animateActive}
                        shouldShow={shouldShow}
                    />
                    <FlowConnector
                        d="M 435 160 L 460 160"
                        arrowTip={[464, 160]}
                        color={borderColor}
                        delay={step(3.6)}
                        duration={lineDur * 0.65}
                        animateActive={animateActive}
                        shouldShow={shouldShow}
                    />

                    {/* Node 2 (x=585) -> Decision 2 (x=640) */}
                    <FlowConnector
                        d="M 585 160 L 635 160"
                        arrowTip={[639, 160]}
                        color={borderColor}
                        delay={step(4.6)}
                        duration={lineDur}
                        animateActive={animateActive}
                        shouldShow={shouldShow}
                    />

                    {/* Decision 2 (680,130 / 680,190) -> Branch 2 (x=730) */}
                    <FlowConnector
                        d="M 680 130 L 680 85 L 725 85"
                        arrowTip={[729, 85]}
                        color={borderColor}
                        delay={step(5.8)}
                        duration={lineDur}
                        animateActive={animateActive}
                        shouldShow={shouldShow}
                    />
                    <FlowConnector
                        d="M 680 190 L 680 235 L 725 235"
                        arrowTip={[729, 235]}
                        color={borderColor}
                        delay={step(5.8)}
                        duration={lineDur}
                        animateActive={animateActive}
                        shouldShow={shouldShow}
                    />

                    {/* Branch 2 (x=855) -> Merge (890,160) -> Node 3 Engine (x=920) */}
                    <FlowConnector
                        d="M 855 85 L 890 85 L 890 160"
                        color={borderColor}
                        delay={step(7)}
                        duration={lineDur}
                        animateActive={animateActive}
                        shouldShow={shouldShow}
                    />
                    <FlowConnector
                        d="M 855 235 L 890 235 L 890 160"
                        color={borderColor}
                        delay={step(7)}
                        duration={lineDur}
                        animateActive={animateActive}
                        shouldShow={shouldShow}
                    />
                    <FlowConnector
                        d="M 890 160 L 915 160"
                        arrowTip={[919, 160]}
                        color={borderColor}
                        delay={step(7.6)}
                        duration={lineDur * 0.65}
                        animateActive={animateActive}
                        shouldShow={shouldShow}
                    />

                    {/* Node 3 Engine (x=1040) -> Node 4 Terminal (x=1070) */}
                    <FlowConnector
                        d="M 1040 160 L 1065 160"
                        arrowTip={[1069, 160]}
                        color={borderColor}
                        delay={step(8.6)}
                        duration={lineDur * 0.75}
                        animateActive={animateActive}
                        shouldShow={shouldShow}
                    />

                    {/* AMBIENT FLOW PULSE OVERLAY */}
                    {animateActive && enableFlowPulse && shouldShow && (
                        <g style={{ pointerEvents: "none" }}>
                            {pulsePaths.map((d, idx) => (
                                <motion.path
                                    key={idx}
                                    d={d}
                                    stroke={accentColor}
                                    strokeWidth="1.5"
                                    strokeLinecap="square"
                                    fill="none"
                                    strokeDasharray="10 140"
                                    initial={{
                                        strokeDashoffset: 150,
                                        opacity: 0,
                                    }}
                                    animate={{
                                        strokeDashoffset: [150, 0],
                                        opacity: [0, 0.55, 0],
                                    }}
                                    transition={{
                                        duration: 2.6 / speed,
                                        delay: step(9.5) + (idx % 5) * 0.25,
                                        repeat: Infinity,
                                        repeatDelay: 1.4 / speed,
                                        ease: "linear",
                                    }}
                                />
                            ))}
                        </g>
                    )}

                    {/* NODES */}
                    {/* Node 1: Entry */}
                    <motion.g {...nodeMotion(0)}>
                        <rect
                            x="10"
                            y="132"
                            width="110"
                            height="56"
                            fill={bgCard}
                            stroke={borderColor}
                            strokeWidth="1.5"
                            rx="0"
                        />
                        <text
                            x="65"
                            y="157"
                            fill={textColor}
                            fontFamily='"Mluvka", system-ui, sans-serif'
                            fontSize="11"
                            fontWeight="600"
                            textAnchor="middle"
                        >
                            Entry Screen
                        </text>
                        <text
                            x="65"
                            y="172"
                            fill={subtextColor}
                            fontFamily='"Mluvka", system-ui, sans-serif'
                            fontSize="9"
                            textAnchor="middle"
                        >
                            Home / Access
                        </text>
                    </motion.g>

                    {/* Decision 1: Exists? */}
                    <motion.g {...nodeMotion(1.2)}>
                        <polygon
                            points="215,130 255,160 215,190 175,160"
                            fill={bgDecision}
                            stroke={borderColor}
                            strokeWidth="1.5"
                        />
                        <text
                            x="215"
                            y="163"
                            fill={textColor}
                            fontFamily='"Mluvka", system-ui, sans-serif'
                            fontSize="9.5"
                            fontWeight="500"
                            textAnchor="middle"
                        >
                            Exists?
                        </text>
                    </motion.g>

                    {/* Branch 1 Top: Search */}
                    <motion.g {...nodeMotion(2.4)}>
                        <rect
                            x="265"
                            y="47"
                            width="130"
                            height="56"
                            fill={bgCard}
                            stroke={borderColor}
                            strokeWidth="1.5"
                            rx="0"
                        />
                        <text
                            x="330"
                            y="72"
                            fill={textColor}
                            fontFamily='"Mluvka", system-ui, sans-serif'
                            fontSize="11"
                            fontWeight="600"
                            textAnchor="middle"
                        >
                            Search Patient
                        </text>
                        <text
                            x="330"
                            y="87"
                            fill={subtextColor}
                            fontFamily='"Mluvka", system-ui, sans-serif'
                            fontSize="9"
                            textAnchor="middle"
                        >
                            Lookup by ID / Bio
                        </text>
                    </motion.g>

                    {/* Branch 1 Bottom: Create */}
                    <motion.g {...nodeMotion(2.4)}>
                        <rect
                            x="265"
                            y="217"
                            width="130"
                            height="56"
                            fill={bgCard}
                            stroke={borderColor}
                            strokeWidth="1.5"
                            rx="0"
                        />
                        <text
                            x="330"
                            y="242"
                            fill={textColor}
                            fontFamily='"Mluvka", system-ui, sans-serif'
                            fontSize="11"
                            fontWeight="600"
                            textAnchor="middle"
                        >
                            Register Patient
                        </text>
                        <text
                            x="330"
                            y="257"
                            fill={subtextColor}
                            fontFamily='"Mluvka", system-ui, sans-serif'
                            fontSize="9"
                            textAnchor="middle"
                        >
                            Direct Form Input
                        </text>
                    </motion.g>

                    {/* Node 2: Overview */}
                    <motion.g {...nodeMotion(4)}>
                        <rect
                            x="465"
                            y="132"
                            width="120"
                            height="56"
                            fill={bgCard}
                            stroke={borderColor}
                            strokeWidth="1.5"
                            rx="0"
                        />
                        <text
                            x="525"
                            y="157"
                            fill={textColor}
                            fontFamily='"Mluvka", system-ui, sans-serif'
                            fontSize="11"
                            fontWeight="600"
                            textAnchor="middle"
                        >
                            Patient Page
                        </text>
                        <text
                            x="525"
                            y="172"
                            fill={subtextColor}
                            fontFamily='"Mluvka", system-ui, sans-serif'
                            fontSize="9"
                            textAnchor="middle"
                        >
                            Record Overview
                        </text>
                    </motion.g>

                    {/* Decision 2: Case? */}
                    <motion.g {...nodeMotion(5.2)}>
                        <polygon
                            points="680,130 720,160 680,190 640,160"
                            fill={bgDecision}
                            stroke={borderColor}
                            strokeWidth="1.5"
                        />
                        <text
                            x="680"
                            y="163"
                            fill={textColor}
                            fontFamily='"Mluvka", system-ui, sans-serif'
                            fontSize="9.5"
                            fontWeight="500"
                            textAnchor="middle"
                        >
                            Case Exists?
                        </text>
                    </motion.g>

                    {/* Branch 2 Top: Review Case */}
                    <motion.g {...nodeMotion(6.4)}>
                        <rect
                            x="730"
                            y="57"
                            width="125"
                            height="56"
                            fill={bgCard}
                            stroke={borderColor}
                            strokeWidth="1.5"
                            rx="0"
                        />
                        <text
                            x="792"
                            y="82"
                            fill={textColor}
                            fontFamily='"Mluvka", system-ui, sans-serif'
                            fontSize="11"
                            fontWeight="600"
                            textAnchor="middle"
                        >
                            Review Case
                        </text>
                        <text
                            x="792"
                            y="97"
                            fill={subtextColor}
                            fontFamily='"Mluvka", system-ui, sans-serif'
                            fontSize="9"
                            textAnchor="middle"
                        >
                            Append Evidence
                        </text>
                    </motion.g>

                    {/* Branch 2 Bottom: New Case */}
                    <motion.g {...nodeMotion(6.4)}>
                        <rect
                            x="730"
                            y="207"
                            width="125"
                            height="56"
                            fill={bgCard}
                            stroke={borderColor}
                            strokeWidth="1.5"
                            rx="0"
                        />
                        <text
                            x="792"
                            y="232"
                            fill={textColor}
                            fontFamily='"Mluvka", system-ui, sans-serif'
                            fontSize="11"
                            fontWeight="600"
                            textAnchor="middle"
                        >
                            Add New Case
                        </text>
                        <text
                            x="792"
                            y="247"
                            fill={subtextColor}
                            fontFamily='"Mluvka", system-ui, sans-serif'
                            fontSize="9"
                            textAnchor="middle"
                        >
                            Initial Assessment
                        </text>
                    </motion.g>

                    {/* Node 3: Engine */}
                    <motion.g {...nodeMotion(8)}>
                        <rect
                            x="920"
                            y="132"
                            width="120"
                            height="56"
                            fill={COLORS.bgCanvas}
                            stroke={accentColor}
                            strokeWidth="1.5"
                            rx="0"
                        />
                        <text
                            x="980"
                            y="157"
                            fill={accentColor}
                            fontFamily='"Mluvka", system-ui, sans-serif'
                            fontSize="11"
                            fontWeight="600"
                            textAnchor="middle"
                        >
                            Codoctor Core
                        </text>
                        <text
                            x="980"
                            y="172"
                            fill={subtextColor}
                            fontFamily='"Mluvka", system-ui, sans-serif'
                            fontSize="9"
                            textAnchor="middle"
                        >
                            Diagnostic Run
                        </text>
                    </motion.g>

                    {/* Node 4: Terminal */}
                    <motion.g {...nodeMotion(9)}>
                        <rect
                            x="1070"
                            y="132"
                            width="100"
                            height="56"
                            fill={COLORS.inkPrimary}
                            stroke={COLORS.inkPrimary}
                            strokeWidth="1.5"
                            rx="0"
                        />
                        <text
                            x="1120"
                            y="157"
                            fill={COLORS.bgCanvas}
                            fontFamily='"Mluvka", system-ui, sans-serif'
                            fontSize="11"
                            fontWeight="700"
                            textAnchor="middle"
                        >
                            Probability
                        </text>
                        <text
                            x="1120"
                            y="172"
                            fill={COLORS.inkDarkMuted}
                            fontFamily='"Mluvka", system-ui, sans-serif'
                            fontSize="9"
                            textAnchor="middle"
                        >
                            Output Report
                        </text>
                    </motion.g>
                </svg>
            ) : (
                /* ================= MOBILE VIEW (VERTICAL ADAPTIVE STACK) ================= */
                <div
                    style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: "10px",
                        width: "100%",
                        maxWidth: "380px",
                    }}
                >
                    <motion.div
                        {...nodeMotion(0)}
                        style={mobileCardStyle(bgCard, borderColor)}
                    >
                        <span style={mobileTitleStyle(textColor)}>
                            Entry Screen
                        </span>
                        <span style={mobileSubStyle(subtextColor)}>
                            Home / Access
                        </span>
                    </motion.div>

                    <MobileArrow
                        stroke={borderColor}
                        delay={step(0.5)}
                        animateActive={animateActive}
                        shouldShow={shouldShow}
                    />

                    {/* Decision Branch 1 */}
                    <motion.div
                        {...nodeMotion(1)}
                        style={{
                            borderLeft: `1.5px solid ${borderColor}`,
                            paddingLeft: "12px",
                            display: "flex",
                            flexDirection: "column",
                            gap: "8px",
                        }}
                    >
                        <span
                            style={{
                                fontSize: "9px",
                                letterSpacing: "0.08em",
                                color: subtextColor,
                            }}
                        >
                            CONDITION: PATIENT STATUS
                        </span>
                        <div style={mobileCardStyle(bgCard, borderColor)}>
                            <span style={mobileTitleStyle(textColor)}>
                                Lookup: Existing Patient
                            </span>
                            <span style={mobileSubStyle(subtextColor)}>
                                Search Database / ID
                            </span>
                        </div>
                        <div style={mobileCardStyle(bgCard, borderColor)}>
                            <span style={mobileTitleStyle(textColor)}>
                                Action: Register Profile
                            </span>
                            <span style={mobileSubStyle(subtextColor)}>
                                Direct intake form
                            </span>
                        </div>
                    </motion.div>

                    <MobileArrow
                        stroke={borderColor}
                        delay={step(1.8)}
                        animateActive={animateActive}
                        shouldShow={shouldShow}
                    />

                    <motion.div
                        {...nodeMotion(2.2)}
                        style={mobileCardStyle(bgCard, borderColor)}
                    >
                        <span style={mobileTitleStyle(textColor)}>
                            Patient Dashboard
                        </span>
                        <span style={mobileSubStyle(subtextColor)}>
                            Record Overview
                        </span>
                    </motion.div>

                    <MobileArrow
                        stroke={borderColor}
                        delay={step(2.8)}
                        animateActive={animateActive}
                        shouldShow={shouldShow}
                    />

                    {/* Decision Branch 2 */}
                    <motion.div
                        {...nodeMotion(3.2)}
                        style={{
                            borderLeft: `1.5px solid ${borderColor}`,
                            paddingLeft: "12px",
                            display: "flex",
                            flexDirection: "column",
                            gap: "8px",
                        }}
                    >
                        <span
                            style={{
                                fontSize: "9px",
                                letterSpacing: "0.08em",
                                color: subtextColor,
                            }}
                        >
                            CONDITION: CASE HISTORY
                        </span>
                        <div style={mobileCardStyle(bgCard, borderColor)}>
                            <span style={mobileTitleStyle(textColor)}>
                                Review Case
                            </span>
                            <span style={mobileSubStyle(subtextColor)}>
                                Append examination data
                            </span>
                        </div>
                        <div style={mobileCardStyle(bgCard, borderColor)}>
                            <span style={mobileTitleStyle(textColor)}>
                                Add New Case
                            </span>
                            <span style={mobileSubStyle(subtextColor)}>
                                Initiate new protocol
                            </span>
                        </div>
                    </motion.div>

                    <MobileArrow
                        stroke={borderColor}
                        delay={step(4)}
                        animateActive={animateActive}
                        shouldShow={shouldShow}
                    />

                    <motion.div
                        {...nodeMotion(4.4)}
                        style={mobileCardStyle(COLORS.bgCanvas, accentColor)}
                    >
                        <span style={mobileTitleStyle(accentColor)}>
                            Kadoktor Core
                        </span>
                        <span style={mobileSubStyle(subtextColor)}>
                            Diagnostic Run
                        </span>
                    </motion.div>

                    <MobileArrow
                        stroke={borderColor}
                        delay={step(5)}
                        animateActive={animateActive}
                        shouldShow={shouldShow}
                    />

                    <motion.div
                        {...nodeMotion(5.4)}
                        style={mobileCardStyle(COLORS.inkPrimary, COLORS.inkPrimary)}
                    >
                        <span style={mobileTitleStyle(COLORS.inkDark)}>
                            Probability Matrix
                        </span>
                        <span style={mobileSubStyle(COLORS.inkDarkMuted)}>
                            Clinical Output
                        </span>
                    </motion.div>
                </div>
            )}
        </div>
    )
}

interface FlowConnectorProps {
    d: string
    arrowTip?: [number, number]
    color: string
    delay: number
    duration: number
    animateActive: boolean
    shouldShow: boolean
}

function FlowConnector({
    d,
    arrowTip,
    color,
    delay,
    duration,
    animateActive,
    shouldShow,
}: FlowConnectorProps) {
    return (
        <g>
            <motion.path
                d={d}
                stroke={color}
                strokeWidth="1.5"
                strokeLinecap="square"
                strokeLinejoin="miter"
                fill="none"
                initial={
                    animateActive ? { pathLength: 0, opacity: 0.4 } : false
                }
                animate={
                    shouldShow
                        ? { pathLength: 1, opacity: 1 }
                        : { pathLength: 0, opacity: 0 }
                }
                transition={{
                    duration,
                    delay: animateActive ? delay : 0,
                    ease: EASE,
                }}
            />
            {arrowTip && (
                <motion.path
                    d={`M ${arrowTip[0] - 6} ${arrowTip[1] - 3.5} L ${arrowTip[0]} ${arrowTip[1]} L ${arrowTip[0] - 6} ${arrowTip[1] + 3.5} Z`}
                    fill={color}
                    initial={animateActive ? { opacity: 0 } : false}
                    animate={shouldShow ? { opacity: 1 } : { opacity: 0 }}
                    transition={{
                        duration: 0.12,
                        delay: animateActive ? delay + duration * 0.78 : 0,
                        ease: EASE,
                    }}
                />
            )}
        </g>
    )
}

const mobileCardStyle = (bg: string, border: string): React.CSSProperties => ({
    background: bg,
    border: `1.5px solid ${border}`,
    borderRadius: 0,
    padding: "10px 14px",
    display: "flex",
    flexDirection: "column",
    gap: "2px",
    boxSizing: "border-box",
    width: "100%",
})

const mobileTitleStyle = (color: string): React.CSSProperties => ({
    fontSize: "12px",
    fontWeight: 600,
    color: color,
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
})

const mobileSubStyle = (color: string): React.CSSProperties => ({
    fontSize: "10px",
    color: color,
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
})

function MobileArrow({
    stroke,
    delay,
    animateActive,
    shouldShow,
}: {
    stroke: string
    delay: number
    animateActive: boolean
    shouldShow: boolean
}) {
    return (
        <motion.div
            initial={animateActive ? { opacity: 0, y: -4 } : false}
            animate={shouldShow ? { opacity: 1, y: 0 } : { opacity: 0, y: -4 }}
            transition={{
                duration: 0.2,
                delay: animateActive ? delay : 0,
                ease: EASE,
            }}
            style={{
                display: "flex",
                justifyContent: "center",
                height: "14px",
            }}
        >
            <svg width="10" height="14" viewBox="0 0 10 14" fill="none">
                <path
                    d="M5 0 V12 M5 12 L1.5 8.5 M5 12 L8.5 8.5"
                    stroke={stroke}
                    strokeWidth="1.5"
                />
            </svg>
        </motion.div>
    )
}


