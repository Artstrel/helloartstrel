import {
    Fragment,
    startTransition,
    useEffect,
    useId,
    useMemo,
    useRef,
    useState,
    type CSSProperties,
} from "react"
import { motion, useInView } from "framer-motion"
import { COLORS, PALETTE_RGB } from "../styles/palette"
import { usePreloader } from "../context/PreloaderContext"


type SplitBy = "character" | "word" | "line"
type Easing = "spring" | "bounce" | "smooth" | "snappy" | "gentle"
type Trigger =
    | "onView"
    | "onMount"
    | "hover"
    | "loop"
    | "onScroll"
    | "sectionInView"
    | "manual"
type Order = "forward" | "reverse" | "center" | "random"
type Origin = "center" | "top" | "bottom" | "left" | "right"
type TextTransform = "none" | "uppercase" | "lowercase" | "capitalize"
type TextAlign = "left" | "center" | "right"


type EffectKind =
    | "transform"
    | "scramble"
    | "type"
    | "ascii"
    | "liquid"
    | "dissolve"
    | "chroma"
    | "shine"
    | "neon"
    | "wipe"
    | "melt"


type Preset =
    | "fade"
    | "rise"
    | "drop"
    | "slide"
    | "split"
    | "blur"
    | "focus"
    | "mask"
    | "curtain"
    | "unfold"
    | "wipe"
    | "roll"
    | "pop"
    | "punch"
    | "zoom"
    | "shrink"
    | "stretch"
    | "flip"
    | "swivel"
    | "tilt"
    | "spin"
    | "shear"
    | "glitch"
    | "wave"
    | "cascade"
    | "scatter"
    | "scramble"
    | "type"
    | "ascii"
    | "liquid"
    | "dissolve"
    | "chroma"
    | "shine"
    | "neon"
    | "explode"
    | "vortex"
    | "warp"
    | "melt"
    | "custom"


type AsciiMode = "lead" | "decode" | "ramp"
type AsciiCharset =
    | "standard"
    | "matrix"
    | "dense"
    | "binary"
    | "minimal"
    | "glitch"
    | "custom"


interface Motion {
    splitBy: SplitBy
    effect: EffectKind
    amount: number
    detail: number
    settle: number
    chaos: number
    z: number
    x: number
    y: number
    opacity: number
    blur: number
    scale: number
    scaleX: number
    scaleY: number
    rotate: number
    rotateX: number
    rotateY: number
    skewX: number
    origin: Origin
    clip: boolean
    order: Order
    duration: number
    stagger: number
    easing: Easing
}


const BASE: Motion = {
    splitBy: "word",
    effect: "transform",
    amount: 0,
    detail: 10,
    settle: 1.8,
    chaos: 0,
    z: 0,
    x: 0,
    y: 0,
    opacity: 0,
    blur: 0,
    scale: 1,
    scaleX: 1,
    scaleY: 1,
    rotate: 0,
    rotateX: 0,
    rotateY: 0,
    skewX: 0,
    origin: "center",
    clip: false,
    order: "forward",
    duration: 0.7,
    stagger: 0.03,
    easing: "smooth",
}


const PRESETS: Record<Exclude<Preset, "custom">, Partial<Motion>> = {
    fade: { y: 18, duration: 0.6, stagger: 0.04 },
    rise: {
        splitBy: "line",
        y: 80,
        duration: 0.8,
        stagger: 0.12,
        easing: "spring",
    },
    drop: {
        splitBy: "character",
        y: -60,
        duration: 0.7,
        stagger: 0.02,
        easing: "spring",
    },
    slide: { x: -60, duration: 0.7, stagger: 0.05 },
    split: {
        splitBy: "character",
        y: 48,
        blur: 8,
        duration: 0.7,
        stagger: 0.02,
        easing: "spring",
    },
    blur: { blur: 14, duration: 0.9, stagger: 0.06 },
    focus: {
        splitBy: "character",
        blur: 18,
        scale: 1.15,
        duration: 0.8,
        stagger: 0.02,
    },
    mask: {
        splitBy: "line",
        clip: true,
        y: 100,
        duration: 0.9,
        stagger: 0.12,
        easing: "snappy",
    },
    curtain: {
        clip: true,
        y: 100,
        duration: 0.7,
        stagger: 0.05,
        easing: "snappy",
    },
    unfold: {
        splitBy: "line",
        rotateX: -80,
        origin: "top",
        duration: 0.9,
        stagger: 0.1,
        easing: "gentle",
    },
    wipe: {
        splitBy: "line",
        effect: "wipe",
        amount: 22,
        opacity: 1,
        duration: 0.9,
        stagger: 0.12,
        easing: "snappy",
    },
    roll: {
        splitBy: "character",
        clip: true,
        y: 100,
        rotateX: -90,
        origin: "bottom",
        duration: 0.7,
        stagger: 0.03,
        easing: "snappy",
    },
    pop: {
        splitBy: "character",
        scale: 0.4,
        duration: 0.6,
        stagger: 0.025,
        easing: "snappy",
    },
    punch: {
        splitBy: "line",
        scale: 0.8,
        y: 20,
        duration: 0.5,
        stagger: 0.08,
        easing: "bounce",
    },
    zoom: {
        splitBy: "line",
        scale: 1.6,
        blur: 10,
        duration: 0.9,
        stagger: 0.1,
    },
    shrink: {
        splitBy: "character",
        scale: 2.2,
        duration: 0.6,
        stagger: 0.02,
        easing: "snappy",
    },
    stretch: {
        splitBy: "character",
        scaleX: 0.3,
        scaleY: 1.8,
        duration: 0.7,
        stagger: 0.025,
        easing: "spring",
    },
    flip: { rotateX: 90, duration: 0.8, stagger: 0.06, easing: "gentle" },
    swivel: { rotateY: 90, duration: 0.8, stagger: 0.06, easing: "gentle" },
    tilt: {
        splitBy: "character",
        rotate: -12,
        y: 30,
        duration: 0.7,
        stagger: 0.025,
        easing: "spring",
    },
    spin: {
        splitBy: "character",
        rotate: 180,
        scale: 0.5,
        duration: 0.7,
        stagger: 0.03,
        easing: "snappy",
    },
    shear: { skewX: 20, x: 30, duration: 0.6, stagger: 0.05, easing: "snappy" },
    glitch: {
        splitBy: "character",
        x: 14,
        skewX: -18,
        duration: 0.35,
        stagger: 0.012,
        easing: "snappy",
        order: "random",
    },
    wave: {
        splitBy: "character",
        y: 30,
        duration: 0.7,
        stagger: 0.035,
        easing: "spring",
        order: "center",
    },
    cascade: {
        splitBy: "character",
        y: 40,
        duration: 0.7,
        stagger: 0.025,
        order: "reverse",
    },
    scatter: {
        splitBy: "character",
        y: 40,
        x: 20,
        rotate: 20,
        duration: 0.8,
        stagger: 0.03,
        easing: "spring",
        order: "random",
    },
    scramble: {
        splitBy: "character",
        effect: "scramble",
        opacity: 1,
        duration: 0.4,
        stagger: 0.035,
    },
    type: {
        splitBy: "character",
        effect: "type",
        opacity: 1,
        duration: 0.01,
        stagger: 0.045,
    },
    ascii: {
        splitBy: "character",
        effect: "ascii",
        opacity: 1,
        duration: 0.6,
        stagger: 0.03,
        easing: "snappy",
    },
    liquid: {
        splitBy: "line",
        effect: "liquid",
        amount: 70,
        detail: 10,
        settle: 1.3,
        duration: 2.4,
        stagger: 0.18,
    },
    dissolve: {
        effect: "dissolve",
        amount: 150,
        detail: 76,
        settle: 2.2,
        duration: 1.2,
        stagger: 0.06,
    },
    chroma: {
        splitBy: "character",
        effect: "chroma",
        amount: 14,
        duration: 0.7,
        stagger: 0.02,
        easing: "snappy",
    },
    shine: {
        splitBy: "character",
        effect: "shine",
        amount: 2.8,
        duration: 0.5,
        stagger: 0.03,
    },
    neon: { effect: "neon", amount: 18, duration: 0.9, stagger: 0.07 },
    explode: {
        splitBy: "character",
        chaos: 1,
        scale: 0.3,
        blur: 4,
        duration: 1.1,
        stagger: 0.015,
        easing: "spring",
        order: "random",
    },
    vortex: {
        splitBy: "character",
        chaos: 0.55,
        rotate: 720,
        scale: 0,
        duration: 1.2,
        stagger: 0.03,
        easing: "spring",
    },
    warp: {
        z: -900,
        rotateY: 65,
        blur: 12,
        duration: 1,
        stagger: 0.08,
        origin: "left",
    },
    melt: {
        splitBy: "line",
        effect: "melt",
        amount: 95,
        detail: 6,
        settle: 1.2,
        duration: 2.3,
        stagger: 0.15,
    },
}


const PRESET_OPTIONS: Preset[] = [
    "fade",
    "rise",
    "drop",
    "slide",
    "split",
    "blur",
    "focus",
    "mask",
    "curtain",
    "unfold",
    "wipe",
    "roll",
    "pop",
    "punch",
    "zoom",
    "shrink",
    "stretch",
    "flip",
    "swivel",
    "tilt",
    "spin",
    "shear",
    "glitch",
    "wave",
    "cascade",
    "scatter",
    "scramble",
    "type",
    "ascii",
    "liquid",
    "dissolve",
    "chroma",
    "shine",
    "neon",
    "explode",
    "vortex",
    "warp",
    "melt",
    "custom",
]


const titleCase = (s: string) => {
    if (s === "ascii") return "ASCII"
    return s.charAt(0).toUpperCase() + s.slice(1)
}


const PRESET_TITLES = PRESET_OPTIONS.map(titleCase)
const DEMO_PRESETS = PRESET_OPTIONS.filter(
    (p): p is Exclude<Preset, "custom"> => p !== "custom"
)


const EASING: Record<Easing, object> = {
    spring: { type: "spring", bounce: 0 },
    bounce: { type: "spring", bounce: 0.55 },
    smooth: { ease: [0.22, 1, 0.36, 1] },
    snappy: { ease: [0.16, 1, 0.3, 1] },
    gentle: { ease: [0.4, 0, 0.2, 1] },
}


const ORIGIN: Record<Origin, string> = {
    center: "50% 50%",
    top: "50% 0%",
    bottom: "50% 100%",
    left: "0% 50%",
    right: "100% 50%",
}


type DemoAlign = "left" | "center" | "right"
type DemoPosition = "below" | "above"


const DEMO_ALIGN_SELF: Record<DemoAlign, CSSProperties["alignSelf"]> = {
    left: "flex-start",
    center: "center",
    right: "flex-end",
}
const DEMO_JUSTIFY: Record<DemoAlign, CSSProperties["justifyContent"]> = {
    left: "flex-start",
    center: "center",
    right: "flex-end",
}


const MONOSPACE_STACK =
    "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"


export type TextMotionTag = "div" | "h1" | "h2" | "h3" | "h4" | "p" | "span"

export interface TextMotionProps {
    text: string
    as?: TextMotionTag
    className?: string
    active?: boolean
    preset?: Preset
    splitBy?: SplitBy | "auto"
    x?: number
    y?: number
    opacity?: number
    blur?: number
    scale?: number
    rotate?: number
    rotateX?: number
    rotateY?: number
    skewX?: number
    origin?: Origin | "auto"
    clip?: boolean
    order?: Order | "auto"
    duration?: number
    stagger?: number
    easing?: Easing | "auto"
    trigger?: Trigger
    delay?: number
    replay?: boolean
    threshold?: number
    loopDelay?: number
    effect?: EffectKind | "auto"
    amount?: number
    detail?: number
    settle?: number
    chaos?: number
    z?: number
    intensity?: number
    scaleX?: number
    scaleY?: number
    asciiMode?: AsciiMode
    asciiCharset?: AsciiCharset
    asciiCustomChars?: string
    asciiColor?: string
    asciiSpeed?: number
    asciiLeadDuration?: number
    asciiMonospace?: boolean
    demoPanel?: boolean
    demoAutoPlay?: boolean
    demoAutoInterval?: number
    demoDotSize?: number
    demoGap?: number
    demoSpacing?: number
    demoColor?: string
    demoInactiveOpacity?: number
    demoAlign?: DemoAlign
    demoPosition?: DemoPosition
    useCustomFont?: boolean
    font?: CSSProperties
    textColor?: string
    textTransform?: TextTransform
    textAlign?: TextAlign
    wordSpacing?: number
    fitText?: boolean
    wordsDesktop?: number
    wordsMobile?: number
    mobileBreakpoint?: number
    madeByKollinaStudio?: string
    style?: CSSProperties
}


function preventOrphans(input: string): string {
    return input
        .split("\n")
        .map((line) => {
            const match = line.match(/^(.*\S) (\S+)\s*$/)
            if (!match) return line
            const prefix = match[1]
            const lastWord = match[2]
            const prevWordMatch = prefix.match(/(\S+)$/)
            const prevWord = prevWordMatch ? prevWordMatch[1] : ""
            if (prevWord.length + 1 + lastWord.length <= 24) {
                return `${prefix}\u00A0${lastWord}`
            }
            return line
        })
        .join("\n")
}

function tokenizeLines(rawLines: string[], splitBy: SplitBy): string[][] {
    if (splitBy === "line") {
        return rawLines.map((line) => [line])
    }
    return rawLines.map((line) => {
        const trimmed = line.trim()
        if (!trimmed) return []
        return trimmed.split(/([ \t]+)/).filter((t) => t.length > 0)
    })
}


function pseudoRandom(n: number): number {
    const x = Math.sin((n + 1) * 12.9898) * 43758.5453
    return x - Math.floor(x)
}


function staggerIndex(i: number, total: number, order: Order): number {
    switch (order) {
        case "reverse":
            return total - 1 - i
        case "center":
            return Math.abs(i - (total - 1) / 2)
        case "random":
            return pseudoRandom(i) * total
        default:
            return i
    }
}


interface CharToken {
    c: string
    index: number
    intraOffset: number
    tokenId: number
}


interface Unit {
    unit: string
    index: number
    tokenId: number
    isSpace: boolean
    chars: CharToken[] | null
}


interface FlatTokenMeta {
    content: string
    index: number
    intraOffset: number
    isWhitespace: boolean
}


const SCRAMBLE_GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&@$*<>/\\[]{}"
const ASCII_CHARSETS: Record<Exclude<AsciiCharset, "custom">, string> = {
    standard: ".,:;~+i!lI?[]{}1()|/\\*#$@%&",
    matrix: "0123456789ABCDEF$#@%&*:+=-><",
    dense: "░▒▓█@%#*+=-:. ",
    binary: "01",
    minimal: ".:-=+*#%@",
    glitch: "!<>-_\\/[]{}—=+*^?#________",
}
const ASCII_RAMP = " .:-=+*#%@"


interface TokenCustom {
    i: number
    seed: number
}


function presetEffect(
    p: Preset | undefined,
    propEffect?: EffectKind
): EffectKind {
    if (!p) return "transform"
    if (p === "custom") return propEffect ?? "transform"
    return (PRESETS[p]?.effect as EffectKind) ?? "transform"
}


const usesTurbulenceEffect = (e: EffectKind) =>
    e === "liquid" || e === "dissolve" || e === "melt"


function detailToFrequency(detail: number, effect: EffectKind): string {
    const f = Math.max(Math.pow(detail / 100, 2) * 1.2, 0.0005)
    if (effect === "liquid") return `${f.toFixed(4)} ${(f * 1.8).toFixed(4)}`
    if (effect === "melt")
        return `${(f * 0.25).toFixed(4)} ${(f * 6).toFixed(4)}`
    return `${f.toFixed(4)} ${f.toFixed(4)}`
}


function filterString(
    blurPx: number,
    brightness: number,
    glowPx: number,
    glowColor: string
): string {
    if (blurPx === 0 && brightness === 1 && glowPx === 0) return "none"
    return `blur(${blurPx}px) brightness(${brightness}) drop-shadow(0 0 ${glowPx}px ${glowColor})`
}


function chromaShadow(offset: number, alpha: number): string {
    return `${offset}px 0 0 rgba(${PALETTE_RGB.n400},${alpha}), ${-offset}px 0 0 rgba(${PALETTE_RGB.n100},${alpha})`
}


function wipeClip(progress: 0 | 1, skew: number): string {
    return progress === 0
        ? `polygon(0% 0%, 0% 0%, ${-skew}% 100%, 0% 100%)`
        : `polygon(0% 0%, ${100 + skew}% 0%, 100% 100%, 0% 100%)`
}


function applyTextTransform(text: string, transform?: TextTransform): string {
    if (!transform || transform === "none") return text
    if (transform === "uppercase") return text.toUpperCase()
    if (transform === "lowercase") return text.toLowerCase()
    if (transform === "capitalize") {
        return text.replace(/(?:^|\s)\S/g, (c) => c.toUpperCase())
    }
    return text
}


let sharedCanvas: HTMLCanvasElement | null = null


export default function TextMotion(props: TextMotionProps) {
    const {
        text = "Text animations that\nyou’ll gonna remembers.",
        as: Tag = "div",
        className,
        active,
        preset = "split",
        trigger = "onView",
        delay = 0,
        replay = true,
        threshold = 0.4,
        loopDelay = 1.2,
        demoPanel = false,
        demoAutoPlay = false,
        demoAutoInterval = 2,
        demoDotSize = 8,
        demoGap = 5,
        demoSpacing = 34,
        demoColor = COLORS.inkPrimary,
        demoInactiveOpacity = 0.3,
        demoAlign = "center",
        demoPosition = "below",
        useCustomFont = false,
        font,
        textColor,
        textTransform,
        textAlign,
        wordSpacing = 0,
        fitText = false,
        wordsDesktop = 2,
        wordsMobile = 1,
        mobileBreakpoint = 768,
        asciiMode = "lead",
        asciiCharset = "standard",
        asciiCustomChars = "!@#$%^&*()_+-=[]{}|;:,.<>?",
        asciiColor,
        asciiSpeed = 0.04,
        asciiLeadDuration = 0.35,
        asciiMonospace = true,
        style,
    } = props


    const safeDelay = Math.max(delay || 0, 0)

    const [reducedMotion, setReducedMotion] = useState(() =>
        typeof window !== "undefined" && window.matchMedia
            ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
            : false
    )

    useEffect(() => {
        if (typeof window === "undefined" || !window.matchMedia) return
        const mq = window.matchMedia("(prefers-reduced-motion: reduce)")
        const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches)
        setReducedMotion(mq.matches)
        mq.addEventListener?.("change", onChange)
        return () => mq.removeEventListener?.("change", onChange)
    }, [])

    const isStatic = false
    const isCanvas = false
    const shouldFreeze = isStatic || isCanvas || reducedMotion


    const ref = useRef<HTMLDivElement>(null)
    const measurerRef = useRef<HTMLDivElement>(null)


    const [isMobile, setIsMobile] = useState(false)
    const [lineFontSizes, setLineFontSizes] = useState<number[]>([])
    const [lineShifts, setLineShifts] = useState<number[]>([])


    const [hovered, setHovered] = useState(false)
    const [cycle, setCycle] = useState(0)
    const [sectionVisible, setSectionVisible] = useState(false)
    const [scrollTriggered, setScrollTriggered] = useState(false)
    const scrollTriggeredRef = useRef(false)
    const [demoPreset, setDemoPreset] = useState<Preset | null>(null)
    const [manualPlayed, setManualPlayed] = useState(Boolean(active))

    useEffect(() => {
        if (active) {
            setManualPlayed(true)
        } else if (replay) {
            setManualPlayed(false)
        }
    }, [active, replay])


    const inView = useInView(ref, { amount: threshold, once: !replay })
    const activePreset = demoPanel ? (demoPreset ?? preset) : preset


    const handleDemoSelect = (p: Preset) => {
        if (p === activePreset || shouldFreeze) return
        startTransition(() => {
            setDemoPreset(p)
            setCycle((c) => c + 1)
        })
    }


    const initialPresetDuration =
        PRESETS[activePreset as Exclude<Preset, "custom">]?.duration ??
        BASE.duration
    const currentDuration = props.duration ?? initialPresetDuration
    const currentStagger =
        props.stagger ??
        PRESETS[activePreset as Exclude<Preset, "custom">]?.stagger ??
        BASE.stagger
    const activeEffectKind = presetEffect(
        activePreset,
        props.effect as EffectKind
    )


    const textStats = useMemo(() => {
        const words = text.trim().split(/\s+/).filter(Boolean)
        const totalChars = words.reduce((acc, w) => acc + w.length, 0)
        return {
            totalWords: Math.max(words.length, 1),
            totalChars: Math.max(totalChars, 1),
        }
    }, [text])


    const resolvedSplitBy: SplitBy = useMemo(() => {
        if (props.splitBy && props.splitBy !== "auto") {
            if (activeEffectKind === "ascii" && props.splitBy === "character") {
                const requiredMin = 0.12 + (textStats.totalChars - 1) * 0.015
                if (
                    currentDuration < requiredMin &&
                    textStats.totalChars > 14
                ) {
                    return "word"
                }
            }
            return props.splitBy
        }


        if (activeEffectKind === "ascii") {
            const requiredMin = 0.12 + (textStats.totalChars - 1) * 0.018
            return currentDuration >= requiredMin || textStats.totalChars <= 10
                ? "character"
                : "word"
        }


        const presetSplit =
            PRESETS[activePreset as Exclude<Preset, "custom">]?.splitBy
        return presetSplit ?? BASE.splitBy
    }, [
        props.splitBy,
        activeEffectKind,
        textStats,
        currentDuration,
        activePreset,
    ])


    const m: Motion = useMemo(() => {
        const base: Motion =
            activePreset === "custom"
                ? { ...BASE, splitBy: "character", y: 40, easing: "spring" }
                : { ...BASE, ...PRESETS[activePreset] }


        const pick = <T,>(v: T | "auto" | undefined, fallback: T): T =>
            v === undefined || v === "auto" ? fallback : v


        const k = props.intensity ?? 1
        const ratio = (v: number) => 1 + (v - 1) * k


        return {
            splitBy: resolvedSplitBy,
            effect: pick(props.effect, base.effect),
            amount: (props.amount ?? base.amount) * k,
            detail: props.detail ?? base.detail,
            settle: props.settle ?? base.settle,
            chaos: (props.chaos ?? base.chaos) * k,
            z: (props.z ?? base.z) * k,
            x: (props.x ?? base.x) * k,
            y: (props.y ?? base.y) * k,
            opacity: props.opacity ?? base.opacity,
            blur: (props.blur ?? base.blur) * k,
            scale: ratio(props.scale ?? base.scale),
            scaleX: ratio(props.scaleX ?? base.scaleX),
            scaleY: ratio(props.scaleY ?? base.scaleY),
            rotate: (props.rotate ?? base.rotate) * k,
            rotateX: (props.rotateX ?? base.rotateX) * k,
            rotateY: (props.rotateY ?? base.rotateY) * k,
            skewX: (props.skewX ?? base.skewX) * k,
            origin: pick(props.origin, base.origin),
            clip: props.clip ?? base.clip,
            order: pick(props.order, base.order),
            duration: currentDuration,
            stagger: currentStagger,
            easing: pick(props.easing, base.easing),
        }
    }, [
        activePreset,
        resolvedSplitBy,
        props.intensity,
        props.effect,
        props.amount,
        props.detail,
        props.settle,
        props.chaos,
        props.z,
        props.x,
        props.y,
        props.opacity,
        props.blur,
        props.scale,
        props.scaleX,
        props.scaleY,
        props.rotate,
        props.rotateX,
        props.rotateY,
        props.skewX,
        props.origin,
        props.clip,
        props.order,
        currentDuration,
        currentStagger,
        props.easing,
    ])


    const computedLines = useMemo(() => {
        if (!fitText) {
            const prepared = Tag === "p" ? preventOrphans(text) : text
            return prepared.split("\n")
        }
        const words = text.trim().split(/\s+/).filter(Boolean)
        const wordsPerLine = isMobile ? wordsMobile : wordsDesktop
        const count = Math.max(wordsPerLine, 1)


        const result: string[] = []
        for (let i = 0; i < words.length; i += count) {
            result.push(words.slice(i, i + count).join(" "))
        }
        return result.length > 0 ? result : [text]
    }, [fitText, text, Tag, isMobile, wordsDesktop, wordsMobile])


    const lines = useMemo(
        () => tokenizeLines(computedLines, m.splitBy),
        [computedLines, m.splitBy]
    )


    const lastCalculatedWidthRef = useRef<number>(0)


    useEffect(() => {
        if (!fitText || typeof window === "undefined") {
            setLineFontSizes([])
            setLineShifts([])
            return
        }


        const container = ref.current
        const measurer = measurerRef.current
        if (!container || !measurer) return


        const updateFit = () => {
            const compStyle = window.getComputedStyle(container)
            const padLeft = parseFloat(compStyle.paddingLeft) || 0
            const padRight = parseFloat(compStyle.paddingRight) || 0
            const borderLeft = parseFloat(compStyle.borderLeftWidth) || 0
            const borderRight = parseFloat(compStyle.borderRightWidth) || 0


            const rect = container.getBoundingClientRect()
            const containerWidth = Math.max(
                (rect.width || container.clientWidth || container.offsetWidth) -
                    padLeft -
                    padRight -
                    borderLeft -
                    borderRight,
                0
            )


            if (containerWidth <= 0) return


            const mobileState = containerWidth < mobileBreakpoint
            setIsMobile((prev) => (prev !== mobileState ? mobileState : prev))


            const lineElements = Array.from(measurer.children) as HTMLElement[]
            if (lineElements.length === 0) return


            let ctx: CanvasRenderingContext2D | null = null
            try {
                if (!sharedCanvas) {
                    sharedCanvas = document.createElement("canvas")
                }
                ctx = sharedCanvas.getContext("2d")
                if (ctx) {
                    const measurerStyle = window.getComputedStyle(measurer)
                    const fontStyle =
                        measurerStyle.fontStyle === "italic"
                            ? "italic"
                            : "normal"
                    const fontWeight = measurerStyle.fontWeight || "400"
                    const fontFamily = measurerStyle.fontFamily || "sans-serif"
                    ctx.font = `${fontStyle} ${fontWeight} 100px ${fontFamily}`


                    const ls = measurerStyle.letterSpacing
                    if ("letterSpacing" in ctx && ls && ls !== "normal") {
                        try {
                            ctx.letterSpacing = ls
                        } catch {}
                    }
                    const ws = measurerStyle.wordSpacing
                    if ("wordSpacing" in ctx && ws && ws !== "normal") {
                        try {
                            ctx.wordSpacing = ws
                        } catch {}
                    }
                }
            } catch {}


            const nextSizes: number[] = []
            const nextShifts: number[] = []


            for (let i = 0; i < lineElements.length; i++) {
                const el = lineElements[i]
                const domWidth =
                    el.getBoundingClientRect().width ||
                    el.scrollWidth ||
                    el.offsetWidth
                if (domWidth <= 0) {
                    nextSizes.push(46)
                    nextShifts.push(0)
                    continue
                }


                const rawLine = computedLines[i] || ""
                const transformedText = applyTextTransform(
                    rawLine,
                    textTransform
                ).trim()
                let visualWidth = domWidth
                let leftBearing = 0
                let rightBearing = 0


                if (ctx && transformedText) {
                    try {
                        const chars = Array.from(transformedText)
                        const firstChar = chars[0]
                        const lastChar = chars[chars.length - 1]
                        if (firstChar) {
                            const firstM = ctx.measureText(firstChar)
                            if (typeof firstM.actualBoundingBoxLeft === "number") {
                                leftBearing = Math.max(-firstM.actualBoundingBoxLeft, 0)
                            }
                        }
                        if (lastChar) {
                            const lastM = ctx.measureText(lastChar)
                            if (
                                typeof lastM.width === "number" &&
                                typeof lastM.actualBoundingBoxRight === "number"
                            ) {
                                rightBearing = Math.max(
                                    lastM.width - lastM.actualBoundingBoxRight,
                                    0
                                )
                            }
                        }
                        const adjusted = domWidth - leftBearing - rightBearing
                        if (adjusted > domWidth * 0.85 && adjusted <= domWidth) {
                            visualWidth = adjusted
                        }
                    } catch {}
                }


                const targetScale = (containerWidth / visualWidth) * 100
                const fontSize = Math.max(Math.round(targetScale * 10) / 10, 6)
                const shiftX =
                    Math.round(((leftBearing * fontSize) / 100) * 10) / 10


                nextSizes.push(fontSize)
                nextShifts.push(shiftX)
            }


            lastCalculatedWidthRef.current = containerWidth
            setLineFontSizes(nextSizes)
            setLineShifts(nextShifts)
        }


        updateFit()


        if (document.fonts && document.fonts.ready) {
            document.fonts.ready.then(updateFit)
        }


        const ro = new ResizeObserver((entries) => {
            const entry = entries[0]
            if (!entry) return
            const newWidth = entry.contentRect.width
            if (Math.abs(newWidth - lastCalculatedWidthRef.current) >= 1) {
                updateFit()
            }
        })


        ro.observe(container)
        return () => ro.disconnect()
    }, [
        fitText,
        computedLines,
        textTransform,
        useCustomFont,
        font,
        m.splitBy,
        mobileBreakpoint,
        wordSpacing,
    ])


    const { indexed, flatTokens, totalUnits } = useMemo(() => {
        let i = 0
        let tokenId = 0
        const flat: FlatTokenMeta[] = []


        const idx: Unit[][] = lines.map((units) =>
            units.map((unit) => {
                const isSpace = /^[ \t]+$/.test(unit)
                if (isSpace) {
                    return {
                        unit,
                        index: -1,
                        tokenId: -1,
                        isSpace,
                        chars: null,
                    }
                }


                if (m.splitBy === "character") {
                    return {
                        unit,
                        index: -1,
                        tokenId: -1,
                        isSpace,
                        chars: Array.from(unit).map((c) => {
                            const curIdx = i++
                            const curTid = tokenId++
                            flat.push({
                                content: c,
                                index: curIdx,
                                intraOffset: 0,
                                isWhitespace: c.trim() === "",
                            })
                            return {
                                c,
                                index: curIdx,
                                intraOffset: 0,
                                tokenId: curTid,
                            }
                        }),
                    }
                }


                if (m.splitBy === "word") {
                    const wordIdx = i++
                    return {
                        unit,
                        index: wordIdx,
                        tokenId: -1,
                        isSpace,
                        chars: Array.from(unit).map((c, ci) => {
                            const curTid = tokenId++
                            const intra = ci * 0.02
                            flat.push({
                                content: c,
                                index: wordIdx,
                                intraOffset: intra,
                                isWhitespace: c.trim() === "",
                            })
                            return {
                                c,
                                index: wordIdx,
                                intraOffset: intra,
                                tokenId: curTid,
                            }
                        }),
                    }
                }


                const lineIdx = i++
                const curTid = tokenId++
                flat.push({
                    content: unit,
                    index: lineIdx,
                    intraOffset: 0,
                    isWhitespace: unit.trim() === "",
                })
                return {
                    unit,
                    index: lineIdx,
                    tokenId: curTid,
                    isSpace,
                    chars: null,
                }
            })
        )


        return {
            indexed: idx,
            flatTokens: flat,
            totalUnits: Math.max(i, 1),
        }
    }, [lines, m.splitBy])


    const { finalStagger, glitchDuration } = useMemo(() => {
        if (m.effect !== "ascii") {
            return { finalStagger: m.stagger, glitchDuration: m.duration }
        }


        const dur = Math.max(m.duration, 0.1)
        if (totalUnits <= 1) {
            return { finalStagger: 0, glitchDuration: dur }
        }


        const waveBudget = dur * 0.6
        const singleGlitch = Math.max(dur * 0.4, 0.06)
        const calculatedStagger = waveBudget / (totalUnits - 1)
        const boundedStagger = Math.min(m.stagger, calculatedStagger)


        return {
            finalStagger: boundedStagger,
            glitchDuration: singleGlitch,
        }
    }, [m.effect, m.duration, m.stagger, totalUnits])


    const totalAnimationDuration = useMemo(() => {
        const maxStagger = totalUnits > 1 ? (totalUnits - 1) * finalStagger : 0
        const unitsSpan = maxStagger + glitchDuration
        return usesTurbulenceEffect(m.effect)
            ? Math.max(m.duration, unitsSpan)
            : unitsSpan
    }, [m.effect, m.duration, totalUnits, finalStagger, glitchDuration])


    useEffect(() => {
        scrollTriggeredRef.current = scrollTriggered
    }, [scrollTriggered])


    useEffect(() => {
        if (trigger !== "loop" || shouldFreeze) return
        const totalSpan = safeDelay + totalAnimationDuration + loopDelay
        const cycleMs = Math.max(totalSpan * 1000, 50)
        const id = window.setInterval(
            () => startTransition(() => setCycle((c) => c + 1)),
            cycleMs
        )
        return () => window.clearInterval(id)
    }, [trigger, shouldFreeze, safeDelay, totalAnimationDuration, loopDelay])


    useEffect(() => {
        if (trigger !== "sectionInView" || shouldFreeze) return
        if (typeof window === "undefined") return
        const node = ref.current
        if (!node) return


        const sectionLike =
            node.closest(
                "section, main, article, [role='region'], [data-framer-section], [data-framer-name*='Section']"
            ) ?? node


        const observer = new window.IntersectionObserver(
            (entries) => {
                const next = entries[0]?.isIntersecting ?? false
                startTransition(() => setSectionVisible(next))
            },
            { threshold }
        )


        observer.observe(sectionLike)
        return () => observer.disconnect()
    }, [trigger, shouldFreeze, threshold])


    useEffect(() => {
        if (trigger !== "onScroll" || shouldFreeze) return
        if (typeof window === "undefined") return


        let lastTick = 0
        const throttleMs = 200


        const onScroll = () => {
            const now = Date.now()
            if (now - lastTick < throttleMs) return
            lastTick = now


            if (!replay && scrollTriggeredRef.current) return
            scrollTriggeredRef.current = true
            startTransition(() => {
                setScrollTriggered(true)
                setCycle((c) => c + 1)
            })
        }


        window.addEventListener("scroll", onScroll, { passive: true })
        return () => window.removeEventListener("scroll", onScroll)
    }, [trigger, shouldFreeze, replay])


    useEffect(() => {
        if (!demoPanel || shouldFreeze) return
        if (typeof window === "undefined") return


        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return
            const target = e.target as HTMLElement | null
            if (target?.isContentEditable) return
            if (target && /^(input|textarea|select)$/i.test(target.tagName))
                return


            e.preventDefault()
            const delta = e.key === "ArrowRight" ? 1 : -1
            const currentIndex = DEMO_PRESETS.indexOf(
                activePreset as (typeof DEMO_PRESETS)[number]
            )
            const nextIndex =
                (currentIndex + delta + DEMO_PRESETS.length) %
                DEMO_PRESETS.length
            handleDemoSelect(DEMO_PRESETS[nextIndex])
        }


        window.addEventListener("keydown", onKeyDown)
        return () => window.removeEventListener("keydown", onKeyDown)
    }, [demoPanel, shouldFreeze, activePreset])


    const activePresetRef = useRef(activePreset)
    useEffect(() => {
        activePresetRef.current = activePreset
    }, [activePreset])


    useEffect(() => {
        if (!demoPanel || !demoAutoPlay || shouldFreeze) return
        if (typeof window === "undefined") return


        const id = window.setInterval(
            () => {
                const currentIndex = DEMO_PRESETS.indexOf(
                    activePresetRef.current as (typeof DEMO_PRESETS)[number]
                )
                const nextIndex =
                    (currentIndex + 1 + DEMO_PRESETS.length) %
                    DEMO_PRESETS.length
                startTransition(() => {
                    setDemoPreset(DEMO_PRESETS[nextIndex])
                    setCycle((c) => c + 1)
                })
            },
            Math.max(demoAutoInterval, 0.5) * 1000
        )


        return () => window.clearInterval(id)
    }, [demoPanel, demoAutoPlay, shouldFreeze, demoAutoInterval])


    const { uiReady } = usePreloader()

    const playing =
        !shouldFreeze &&
        ((demoPanel && (demoPreset !== null || demoAutoPlay)) ||
            (trigger === "onMount" && uiReady) ||
            trigger === "loop" ||
            (trigger === "manual" && (replay ? Boolean(active) : manualPlayed)) ||
            (trigger === "onScroll" && scrollTriggered) ||
            (trigger === "onView" && inView) ||
            (trigger === "sectionInView" && sectionVisible) ||
            (trigger === "hover" && hovered))


    const isScramble = m.effect === "scramble"
    const isType = m.effect === "type"
    const isAscii = m.effect === "ascii"
    const isTextClock = isScramble || isType || isAscii
    const usesTurbulence = !shouldFreeze && usesTurbulenceEffect(m.effect)
    const [settled, setSettled] = useState(false)

    useEffect(() => {
        setSettled(false)
    }, [text, cycle, activePreset])


    const tokenRefs = useRef<(HTMLSpanElement | null)[]>([])
    const displaceRef = useRef<SVGFEDisplacementMapElement>(null)
    const filterId = `tm-${useId().replace(/:/g, "")}`


    const isChroma = m.effect === "chroma"
    const isShine = m.effect === "shine"
    const isNeon = m.effect === "neon"
    const isWipe = m.effect === "wipe"
    const glowColor = textColor ?? "currentColor"


    const needsMotion =
        m.opacity !== 1 ||
        m.x !== 0 ||
        m.y !== 0 ||
        m.z !== 0 ||
        m.blur !== 0 ||
        m.scale !== 1 ||
        m.scaleX !== 1 ||
        m.scaleY !== 1 ||
        m.rotate !== 0 ||
        m.rotateX !== 0 ||
        m.rotateY !== 0 ||
        m.skewX !== 0 ||
        m.chaos !== 0 ||
        isChroma ||
        isShine ||
        isNeon ||
        isWipe

    const useInlineTokens = !needsMotion && !m.clip && !fitText
    const canSettleToPlainText =
        isTextClock &&
        useInlineTokens &&
        !replay &&
        trigger !== "hover" &&
        trigger !== "loop" &&
        !demoPanel


    const resolvedCharset = useMemo(() => {
        if (asciiCharset === "custom") {
            return asciiCustomChars && asciiCustomChars.length > 0
                ? asciiCustomChars
                : ASCII_CHARSETS.standard
        }
        return ASCII_CHARSETS[asciiCharset] || ASCII_CHARSETS.standard
    }, [asciiCharset, asciiCustomChars])


    // Direct DOM animation loop for ASCII / Scramble / Type (0 React re-renders)
    // Delay and duration are strictly separated on a single rAF clock
    useEffect(() => {
        if (!isTextClock || shouldFreeze || settled) return
        if (typeof window === "undefined") return


        const count = flatTokens.length
        const nodes = tokenRefs.current


        for (let k = 0; k < count; k++) {
            const el = nodes[k]
            const meta = flatTokens[k]
            if (!el || !meta) continue
            if (meta.isWhitespace) {
                el.style.visibility = "visible"
                el.textContent = meta.content
            } else {
                el.style.visibility = "hidden"
                el.style.color = ""
                el.style.fontFamily = ""
                el.textContent = meta.content
            }
        }


        if (!playing) return


        const startTimes = new Float32Array(count)
        const revealTimes = new Float32Array(count)
        const orderIndices = new Float32Array(count)
        const states = new Uint8Array(count)
        const lastGlyphs = new Array<string>(count)


        let maxRevealTime = 0
        for (let k = 0; k < count; k++) {
            const meta = flatTokens[k]
            if (meta.isWhitespace) {
                states[k] = 2
                continue
            }
            const oIdx = staggerIndex(meta.index, totalUnits, m.order)
            const sAt = oIdx * finalStagger + meta.intraOffset
            const rAt = sAt + glitchDuration
            orderIndices[k] = oIdx
            startTimes[k] = sAt
            revealTimes[k] = rAt
            if (rAt > maxRevealTime) maxRevealTime = rAt
        }


        const speed = isAscii ? Math.max(asciiSpeed, 0.02) : 0.045
        const frameIntervalMs = isType ? 16 : Math.max(speed * 1000, 28)
        const start = performance.now()
        let lastFrame = 0
        let raf = 0
        let cancelled = false


        const step = (now: number) => {
            if (cancelled) return
            const t = (now - start) / 1000 - safeDelay


            if (t < 0) {
                raf = window.requestAnimationFrame(step)
                return
            }


            if (now - lastFrame < frameIntervalMs && t < maxRevealTime) {
                raf = window.requestAnimationFrame(step)
                return
            }
            lastFrame = now


            let allDone = true
            const timeBucket = Math.floor(t / speed)


            for (let k = 0; k < count; k++) {
                if (states[k] === 2) continue
                const el = nodes[k]
                if (!el) continue


                const sAt = startTimes[k]
                const rAt = revealTimes[k]


                if (isType) {
                    if (t >= sAt) {
                        el.style.visibility = "visible"
                        states[k] = 2
                    } else {
                        allDone = false
                    }
                    continue
                }


                if (t >= rAt) {
                    el.textContent = flatTokens[k].content
                    el.style.visibility = "visible"
                    if (isAscii) {
                        if (asciiColor) el.style.color = ""
                        if (asciiMonospace) el.style.fontFamily = ""
                    }
                    states[k] = 2
                    continue
                }


                if (t < sAt) {
                    allDone = false
                    continue
                }


                allDone = false
                const oIdx = orderIndices[k]


                if (states[k] === 0) {
                    el.style.visibility = "visible"
                    if (isAscii) {
                        if (asciiColor) el.style.color = asciiColor
                        if (asciiMonospace)
                            el.style.fontFamily = MONOSPACE_STACK
                    }
                    states[k] = 1
                }


                let nextChar = ""
                if (isScramble) {
                    const seed = timeBucket + oIdx
                    nextChar =
                        SCRAMBLE_GLYPHS[
                            Math.floor(
                                pseudoRandom(seed) * SCRAMBLE_GLYPHS.length
                            )
                        ]
                } else if (asciiMode === "ramp") {
                    const progress = Math.min(
                        Math.max((t - sAt) / glitchDuration, 0),
                        1
                    )
                    const rampIdx = Math.min(
                        Math.floor(progress * ASCII_RAMP.length),
                        ASCII_RAMP.length - 1
                    )
                    const seed = timeBucket + oIdx * 11
                    const jitter = pseudoRandom(seed) > 0.6 ? 1 : 0
                    const finalIdx = Math.min(
                        Math.max(rampIdx + jitter, 0),
                        ASCII_RAMP.length - 1
                    )
                    nextChar = ASCII_RAMP[finalIdx] || "."
                } else {
                    const mult = asciiMode === "decode" ? 7 : 13
                    const seed = timeBucket + oIdx * mult
                    nextChar =
                        resolvedCharset[
                            Math.floor(
                                pseudoRandom(seed) * resolvedCharset.length
                            )
                        ]
                }


                if (lastGlyphs[k] !== nextChar) {
                    el.textContent = nextChar
                    lastGlyphs[k] = nextChar
                }
            }


            if (!allDone) {
                raf = window.requestAnimationFrame(step)
            } else if (canSettleToPlainText) {
                setSettled(true)
            }
        }


        raf = window.requestAnimationFrame(step)


        return () => {
            cancelled = true
            if (raf) window.cancelAnimationFrame(raf)
        }
    }, [
        isTextClock,
        shouldFreeze,
        settled,
        canSettleToPlainText,
        playing,
        cycle,
        activePreset,
        flatTokens,
        totalUnits,
        m.order,
        finalStagger,
        glitchDuration,
        safeDelay,
        isAscii,
        isScramble,
        isType,
        asciiMode,
        asciiSpeed,
        asciiColor,
        asciiMonospace,
        resolvedCharset,
    ])


    // Isolated rAF loop for SVG Turbulence (0 React re-renders)
    // Delay and duration are strictly separated on a single rAF clock
    useEffect(() => {
        if (!usesTurbulence || shouldFreeze || !playing) return
        if (typeof window === "undefined") return


        let raf = 0
        let cancelled = false
        const start = performance.now()
        const dur = Math.max(m.duration, 0.01)


        if (displaceRef.current) {
            displaceRef.current.setAttribute("scale", String(m.amount))
        }


        const step = (now: number) => {
            if (cancelled) return
            const t = (now - start) / 1000 - safeDelay
            if (t < 0) {
                raf = window.requestAnimationFrame(step)
                return
            }
            const p = Math.min(t / dur, 1)
            if (displaceRef.current) {
                const eased = Math.pow(1 - p, m.settle)
                displaceRef.current.setAttribute(
                    "scale",
                    String(m.amount * eased)
                )
            }
            if (p < 1) {
                raf = window.requestAnimationFrame(step)
            }
        }


        raf = window.requestAnimationFrame(step)


        return () => {
            cancelled = true
            if (raf) window.cancelAnimationFrame(raf)
        }
    }, [
        usesTurbulence,
        shouldFreeze,
        playing,
        cycle,
        activePreset,
        safeDelay,
        m.duration,
        m.amount,
        m.settle,
    ])


    const spread = (seed: number, salt: number) =>
        (pseudoRandom(seed * 3 + salt) - 0.5) * 2


    const variants = useMemo(
        () => ({
            hidden: ({ seed }: TokenCustom) => ({
                opacity: m.opacity,
                x:
                    m.x +
                    (m.chaos && !m.clip ? spread(seed, 1) * m.chaos * 240 : 0),
                y: m.clip
                    ? `${m.y}%`
                    : m.y + (m.chaos ? spread(seed, 2) * m.chaos * 200 : 0),
                z: m.z,
                scale: m.scale,
                scaleX: m.scaleX,
                scaleY: m.scaleY,
                rotate:
                    m.rotate + (m.chaos ? spread(seed, 3) * m.chaos * 160 : 0),
                rotateX: m.rotateX,
                rotateY: m.rotateY,
                skewX: m.skewX,
                transformPerspective: 800,
                filter: filterString(
                    m.blur,
                    isShine ? m.amount : 1,
                    isNeon ? m.amount : 0,
                    glowColor
                ),
                ...(isChroma
                    ? { textShadow: chromaShadow(m.amount, 0.9) }
                    : null),
                ...(isWipe ? { clipPath: wipeClip(0, m.amount) } : null),
            }),
            visible: ({ i }: TokenCustom) => ({
                opacity: 1,
                x: 0,
                y: m.clip ? "0%" : 0,
                z: 0,
                scale: 1,
                scaleX: 1,
                scaleY: 1,
                rotate: 0,
                rotateX: 0,
                rotateY: 0,
                skewX: 0,
                transformPerspective: 800,
                filter: "none",
                ...(isChroma ? { textShadow: "none" } : null),
                ...(isWipe ? { clipPath: wipeClip(1, m.amount) } : null),
                transition: {
                    ...EASING[m.easing],
                    duration: glitchDuration,
                    delay: safeDelay + i * finalStagger,
                },
            }),
        }),
        [
            m,
            isShine,
            isNeon,
            glowColor,
            isChroma,
            isWipe,
            glitchDuration,
            safeDelay,
            finalStagger,
        ]
    )


    const tokenStyle: CSSProperties = useInlineTokens
        ? { display: "inline" }
        : {
              display: "inline-block",
              transformOrigin: ORIGIN[m.origin],
              verticalAlign: "baseline",
          }


    const clipStyle: CSSProperties = {
        display: "inline-block",
        overflow: "hidden",
        verticalAlign: "bottom",
        paddingBottom: "0.15em",
        marginBottom: "-0.15em",
    }


    const isFilled = style?.width === "100%"
    const turbulenceWrapStyle: CSSProperties = usesTurbulence
        ? { filter: `url(#${filterId})` }
        : {}


    const renderToken = (
        content: string,
        index: number,
        key: number | string,
        tokenId: number
    ) => {
        if (shouldFreeze) {
            return (
                <span key={key} style={tokenStyle}>
                    {content}
                </span>
            )
        }


        const bindRef = isTextClock
            ? (el: HTMLSpanElement | null) => {
                  tokenRefs.current[tokenId] = el
              }
            : undefined


        const initialVisibility: CSSProperties | undefined =
            isTextClock && content.trim() !== ""
                ? { visibility: "hidden" }
                : undefined


        if (!needsMotion) {
            const plainToken = (
                <span
                    key={m.clip ? undefined : key}
                    ref={bindRef}
                    style={{ ...tokenStyle, ...initialVisibility }}
                >
                    {content}
                </span>
            )
            if (!m.clip) return plainToken
            return (
                <span key={key} style={clipStyle}>
                    {plainToken}
                </span>
            )
        }


        const orderIdx = staggerIndex(index, totalUnits, m.order)


        const token = (
            <motion.span
                key={m.clip ? undefined : key}
                ref={bindRef}
                custom={{ i: orderIdx, seed: index }}
                variants={variants}
                initial="hidden"
                animate={playing ? "visible" : "hidden"}
                style={{ ...tokenStyle, ...initialVisibility }}
            >
                {content}
            </motion.span>
        )


        if (!m.clip) return token
        return (
            <span key={key} style={clipStyle}>
                {token}
            </span>
        )
    }


    const demoPanelEl = demoPanel && (
        <div
            key="demo-panel"
            role="group"
            aria-label="Preset demo"
            style={{
                display: "flex",
                flexWrap: "nowrap",
                justifyContent: DEMO_JUSTIFY[demoAlign],
                alignItems: "center",
                gap: demoGap,
                marginTop: demoPosition === "below" ? demoSpacing : 0,
                marginBottom: demoPosition === "above" ? demoSpacing : 0,
                alignSelf: DEMO_ALIGN_SELF[demoAlign],
            }}
        >
            {DEMO_PRESETS.map((p) => {
                const isActive = p === activePreset
                return (
                    <button
                        key={p}
                        type="button"
                        onClick={() => handleDemoSelect(p)}
                        aria-label={titleCase(p)}
                        aria-pressed={isActive}
                        style={{
                            display: "block",
                            flexShrink: 0,
                            width: demoDotSize,
                            height: demoDotSize,
                            padding: 0,
                            margin: 0,
                            border: "none",
                            borderRadius: "50%",
                            background: demoColor,
                            opacity: isActive ? 1 : demoInactiveOpacity,
                            cursor: shouldFreeze ? "default" : "pointer",
                            transition: "opacity 0.2s ease",
                        }}
                    />
                )
            })}
        </div>
    )


    const safeLineHeight = font?.lineHeight
        ? typeof font.lineHeight === "string" && font.lineHeight.endsWith("px")
            ? 1.15
            : font.lineHeight
        : fitText
          ? 1.15
          : "inherit"

    const RootTag = Tag as any

    return (
        <RootTag
            ref={ref}
            data-text-motion="true"
            className={className}
            onMouseEnter={
                shouldFreeze
                    ? undefined
                    : () => startTransition(() => setHovered(true))
            }
            onMouseLeave={
                shouldFreeze
                    ? undefined
                    : () => startTransition(() => setHovered(false))
            }
            style={{
                position: "relative",
                display: Tag === "span" ? "inline-flex" : "flex",
                flexDirection: "column",
                justifyContent: "center",
                ...(useCustomFont ? font : null),
                ...(textTransform !== undefined ? { textTransform } : null),
                ...(textAlign !== undefined ? { textAlign } : null),
                ...(wordSpacing ? { wordSpacing: `${wordSpacing}px` } : null),
                ...(textColor !== undefined ? { color: textColor } : null),
                minWidth: 0,
                maxWidth: style?.maxWidth ?? (className ? undefined : "100%"),
                width: isFilled || fitText ? "100%" : (style?.width ?? undefined),
                overflow: fitText ? "visible" : "hidden",
                ...style,
            }}
        >
            {fitText && (
                <div
                    ref={measurerRef}
                    aria-hidden="true"
                    style={{
                        position: "absolute",
                        top: 0,
                        left: 0,
                        visibility: "hidden",
                        pointerEvents: "none",
                        opacity: 0,
                        zIndex: -1,
                        height: 0,
                        overflow: "hidden",
                        width: "max-content",
                        whiteSpace: "nowrap",
                        textTransform,
                        font: useCustomFont ? undefined : "inherit",
                        ...(useCustomFont ? font : null),
                        fontSize: "100px",
                        lineHeight: safeLineHeight,
                        wordSpacing: wordSpacing
                            ? `${wordSpacing}px`
                            : undefined,
                    }}
                >
                    {computedLines.map((lineStr, li) => (
                        <div
                            key={li}
                            style={{
                                whiteSpace: "nowrap",
                                display: "inline-block",
                            }}
                        >
                            {m.splitBy === "character"
                                ? Array.from(lineStr).map((c, ci) => (
                                      <span
                                          key={ci}
                                          style={{
                                              display:
                                                  c === " "
                                                      ? "inline"
                                                      : "inline-block",
                                              whiteSpace: "pre-wrap",
                                          }}
                                      >
                                          {c}
                                      </span>
                                  ))
                                : lineStr}
                        </div>
                    ))}
                </div>
            )}


            {demoPosition === "above" && demoPanelEl}


            {usesTurbulence && (
                <svg
                    aria-hidden="true"
                    focusable="false"
                    style={{
                        position: "absolute",
                        width: 0,
                        height: 0,
                        pointerEvents: "none",
                    }}
                >
                    <filter id={filterId} colorInterpolationFilters="sRGB">
                        <feTurbulence
                            type="fractalNoise"
                            baseFrequency={detailToFrequency(
                                m.detail,
                                m.effect
                            )}
                            numOctaves={m.effect === "liquid" ? 2 : 1}
                            seed={7}
                            result="noise"
                        />
                        <feDisplacementMap
                            ref={displaceRef}
                            in="SourceGraphic"
                            in2="noise"
                            scale={m.amount}
                            xChannelSelector="R"
                            yChannelSelector="G"
                        />
                    </filter>
                </svg>
            )}


            <div
                style={{
                    ...turbulenceWrapStyle,
                    width: "100%",
                    textAlign,
                    opacity: fitText && lineFontSizes.length === 0 ? 0 : 1,
                    transition: "opacity 0.15s ease",
                }}
            >
                {indexed.map((units, li) => {
                    const lineFontSize =
                        fitText && lineFontSizes[li]
                            ? `${lineFontSizes[li]}px`
                            : undefined
                    const shiftX =
                        fitText && lineShifts[li] ? lineShifts[li] : 0


                    const renderPlain =
                        (settled && canSettleToPlainText) ||
                        (shouldFreeze && useInlineTokens)

                    return (
                        <div
                            key={`${cycle}-${li}`}
                            style={{
                                display: "block",
                                whiteSpace: fitText ? "nowrap" : "normal",
                                textWrap: fitText
                                    ? "nowrap"
                                    : Tag === "p"
                                      ? "pretty"
                                      : useInlineTokens
                                        ? undefined
                                        : "wrap",
                                overflowWrap: "break-word",
                                wordBreak: "normal",
                                textAlign,
                                lineHeight: safeLineHeight,
                                wordSpacing: wordSpacing
                                    ? `${wordSpacing}px`
                                    : undefined,
                                ...(lineFontSize
                                    ? { fontSize: lineFontSize }
                                    : null),
                                ...(shiftX > 0
                                    ? { transform: `translateX(${-shiftX}px)` }
                                    : null),
                                width: "100%",
                            }}
                        >
                            {renderPlain
                                ? computedLines[li]
                                : units.map((u, ui) => {
                                      if (u.isSpace) {
                                          if (fitText) {
                                              return (
                                                  <span
                                                      key={ui}
                                                      style={{
                                                          whiteSpace: "pre",
                                                          display: "inline",
                                                      }}
                                                  >
                                                      {u.unit}
                                                  </span>
                                              )
                                          }
                                          return <Fragment key={ui}> </Fragment>
                                      }
                                      if (u.chars) {
                                          return (
                                              <span
                                                  key={ui}
                                                  style={
                                                      useInlineTokens
                                                          ? {
                                                                whiteSpace:
                                                                    "nowrap",
                                                            }
                                                          : {
                                                                display:
                                                                    "inline-block",
                                                                whiteSpace:
                                                                    "nowrap",
                                                                verticalAlign:
                                                                    "baseline",
                                                            }
                                                  }
                                              >
                                                  {u.chars.map(
                                                      (
                                                          {
                                                              c,
                                                              index,
                                                              tokenId,
                                                          },
                                                          ci
                                                      ) =>
                                                          renderToken(
                                                              c,
                                                              index,
                                                              ci,
                                                              tokenId
                                                          )
                                                  )}
                                              </span>
                                          )
                                      }
                                      return renderToken(
                                          u.unit,
                                          u.index,
                                          ui,
                                          u.tokenId
                                      )
                                  })}
                        </div>
                    )
                })}
            </div>


            {demoPosition === "below" && demoPanelEl}
        </RootTag>
    )
}


const hideUnlessCustom = (p: Partial<TextMotionProps>) => p.preset !== "custom"
const hideUnlessDemo = (p: Partial<TextMotionProps>) => !p.demoPanel
const isAsciiEffect = (p: Partial<TextMotionProps>) =>
    presetEffect(p.preset, p.effect as EffectKind) === "ascii"
const hideUnlessAscii = (p: Partial<TextMotionProps>) => !isAsciiEffect(p)



