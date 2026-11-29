import * as React from "react"
import { COLORS, PALETTE_RGB } from "../styles/palette"
/**
 * Image Shader Particles for Framer (v3.7 - Optimized Intro & Upload Pipeline)
 */

interface ImageParticlesProps {
    image?: string | { src: string }
    fit:
    | "cover"
    | "contain"
    | "fillWidth"
    | "fillHeight"
    | "stretch"
    | "center"
    | "repeat"
    imageScale: number
    offsetX: number
    offsetY: number
    padding: number
    backgroundColor: any
    particleColor: any
    colorMode: "custom" | "image" | "tint"
    filterMode:
    | "auto"
    | "dark"
    | "light"
    | "removeBgColor"
    | "alphaOnly"
    | "all"
    density: number
    threshold: number
    maxParticles: number
    particleSize: number
    sizeByBrightness: boolean
    impactRadius: number
    interactionType: "both" | "orbit" | "repel"
    enableOrbit: boolean
    orbitSpeed: number
    scaleOnHover: number
    repelStrength: number
    tapPulseDuration: number
    trackMode: "window" | "container"
    powerSaver: boolean
    glow: boolean
    introDuration: number
    introDelay: number
    introEase: "expo" | "quintic" | "backOut" | "quartic"
    enableAsciiIntro: boolean
    asciiCellSize: number
    asciiWaveThickness: number
    introTriggerOnce: boolean
    introReady?: boolean
    asciiIgnore: boolean
    style?: React.CSSProperties
    className?: string
}

const DEFAULT_FALLBACK_SVG = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240"><defs><linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="%23818cf8"/><stop offset="100%" stop-color="%23c084fc"/></linearGradient></defs><rect width="240" height="240" fill="none"/><polygon points="120,24 216,120 120,216 24,120" fill="none" stroke="url(%23g)" stroke-width="14"/><polygon points="120,60 180,120 120,180 60,120" fill="url(%23g)" opacity="0.85"/><circle cx="120" cy="120" r="22" fill="%23ffffff"/></svg>`
const MATRIX_CHARS = "@#W$9876543210?!abc;:+=-,._ "
const MATRIX_LEN = MATRIX_CHARS.length

function isCompactOrLowEnd(): boolean {
    if (typeof window === "undefined") return false
    const cores = navigator.hardwareConcurrency || 8
    const mem =
        (navigator as unknown as { deviceMemory?: number }).deviceMemory || 8
    return window.innerWidth <= 768 || cores <= 4 || mem <= 4
}

function fastHashUint32(n: number): number {
    let x = (n | 0) ^ 0x9e3779b9
    x = Math.imul(x ^ (x >>> 16), 0x85ebca6b)
    x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35)
    return (x ^ (x >>> 16)) >>> 0
}

function clamp(value: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, value))
}

function calculateEasing(t: number, easeType: string): number {
    const p = clamp(t, 0, 1)
    if (easeType === "expo") {
        return p === 1 ? 1 : 1 - Math.pow(2, -10 * p)
    }
    if (easeType === "quintic") {
        const inv = 1 - p
        return 1 - inv * inv * inv * inv * inv
    }
    if (easeType === "backOut") {
        const c1 = 1.35
        const c3 = c1 + 1
        const p1 = p - 1
        return 1 + c3 * (p1 * p1 * p1) + c1 * (p1 * p1)
    }
    const inv = 1 - p
    return 1 - inv * inv * inv * inv
}

interface ParticleGlyphAtlas {
    canvas: HTMLCanvasElement
    slot: number
    fontSize: number
}

function buildParticleGlyphAtlas(fontSize: number): ParticleGlyphAtlas {
    const slot = Math.ceil(fontSize * 1.4)
    const canvas = document.createElement("canvas")
    canvas.width = slot * MATRIX_LEN
    canvas.height = slot * 2
    const ctx = canvas.getContext("2d")
    if (ctx) {
        ctx.font = `700 ${fontSize}px "JetBrains Mono", monospace`
        ctx.textAlign = "center"
        ctx.textBaseline = "middle"

        ctx.fillStyle = `rgba(${PALETTE_RGB.n200}, 0.9)`
        for (let i = 0; i < MATRIX_LEN; i++) {
            const ch = MATRIX_CHARS[i]
            if (ch !== " ") ctx.fillText(ch, i * slot + slot * 0.5, slot * 0.5)
        }
        ctx.fillStyle = `rgb(${PALETTE_RGB.n400})`
        for (let i = 0; i < MATRIX_LEN; i++) {
            const ch = MATRIX_CHARS[i]
            if (ch !== " ") ctx.fillText(ch, i * slot + slot * 0.5, slot * 1.5)
        }
    }
    return { canvas, slot, fontSize }
}

function lowerBoundByDist(nodes: AsciiNode[], targetDist: number): number {
    let lo = 0
    let hi = nodes.length
    while (lo < hi) {
        const mid = (lo + hi) >>> 1
        if (nodes[mid].distFromCenter <= targetDist) {
            lo = mid + 1
        } else {
            hi = mid
        }
    }
    return lo
}

const VS_SOURCE = `
precision highp float;

attribute vec2 a_origin;
attribute vec4 a_color;
attribute vec4 a_orbit;
attribute float a_brightness;

uniform vec2 u_resolution;
uniform float u_time;
uniform vec2 u_mouse;
uniform float u_mouse_active;
uniform float u_impact_radius;
uniform float u_repel_strength;
uniform float u_orbit_speed;
uniform float u_enable_orbit;
uniform float u_interaction_type;
uniform float u_particle_size;
uniform float u_size_by_brightness;
uniform float u_scale_on_hover;
uniform float u_dpr;

uniform float u_intro_eased_progress;
uniform float u_wave_thickness;

varying vec4 v_color;
varying float v_brightness;
varying float v_activation;
varying float v_intro_scale;

void main() {
    float introScale = 1.0;

    if (u_intro_eased_progress < 0.9999) {
        vec2 center = u_resolution * 0.5;
        float distToCenter = distance(a_origin, center);
        float maxRadius = length(center);

        float rnd = fract(sin(dot(a_origin, vec2(12.9898, 78.233))) * 43758.5453);
        float jitteredDist = distToCenter + (rnd - 0.5) * 36.0;

        float totalTravel = maxRadius + u_wave_thickness;
        float currentRadius = u_intro_eased_progress * totalTravel;
        float delta = currentRadius - jitteredDist;

        float localP = clamp(delta / max(1.0, u_wave_thickness), 0.0, 1.0);
        introScale = clamp(localP * 1.6, 0.0, 1.0);

        if (introScale <= 0.001) {
            gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
            gl_PointSize = 0.0;
            v_intro_scale = 0.0;
            return;
        }
    }

    v_intro_scale = introScale;

    float activation = 0.0;
    vec2 repel = vec2(0.0);

    if (u_mouse_active > 0.001) {
        float mouseDist = distance(u_mouse, a_origin);
        if (mouseDist < u_impact_radius) {
            float norm = 1.0 - (mouseDist / u_impact_radius);
            activation = norm * norm * (3.0 - 2.0 * norm) * u_mouse_active;
            if (u_interaction_type > 0.5) {
                vec2 diff = a_origin - u_mouse;
                float len = length(diff);
                vec2 dir = (len > 0.001) ? (diff / len) : vec2(0.0, 1.0);
                repel = dir * activation * u_repel_strength;
            }
        }
    }

    vec2 orbit = vec2(0.0);
    float depth = 0.0;
    if (activation > 0.001 && u_enable_orbit > 0.5 && (u_interaction_type < 0.5 || u_interaction_type > 1.5)) {
        float inc = a_orbit.x;
        float asc = a_orbit.y;
        float phase = a_orbit.z;
        float maxR = a_orbit.w;
        float theta = u_time * u_orbit_speed + phase;
        float curR = maxR * activation;

        float u = curR * cos(theta);
        float v = curR * sin(theta);
        float cosInc = cos(inc);
        float sinInc = sin(inc);
        float cosAsc = cos(asc);
        float sinAsc = sin(asc);

        float x3D = u * cosAsc - v * cosInc * sinAsc;
        float y3D = u * sinAsc + v * cosInc * cosAsc;
        float z3D = v * sinInc;

        float camDist = 320.0;
        float pers = camDist / (camDist + z3D);
        orbit = vec2(x3D * pers, y3D * pers);
        depth = z3D;
    }

    vec2 finalPos = a_origin + repel + orbit;
    vec2 clip = (finalPos / u_resolution) * 2.0 - 1.0;
    gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);

    float baseRadius = u_particle_size;
    if (u_size_by_brightness > 0.5) {
        baseRadius *= (0.35 + 0.65 * a_brightness);
    }

    float hoverScale = 1.0 + (u_scale_on_hover - 1.0) * activation;
    float depthScale = 1.0 - depth * 0.003;

    gl_PointSize = baseRadius * hoverScale * depthScale * u_dpr * 2.0 * introScale;

    v_color = a_color;
    v_brightness = a_brightness;
    v_activation = activation;
}
`

const FS_SOURCE = `
precision mediump float;

varying vec4 v_color;
varying float v_brightness;
varying float v_activation;
varying float v_intro_scale;

uniform vec4 u_particle_color;
uniform float u_color_mode;

void main() {
    if (v_intro_scale <= 0.001) {
        discard;
    }

    vec2 coord = gl_PointCoord - vec2(0.5);
    float distSq = dot(coord, coord);
    if (distSq > 0.25) {
        discard;
    }

    float edge = smoothstep(0.25, 0.1225, distSq);
    vec4 finalColor = vec4(1.0);

    if (u_color_mode < 0.5) {
        float alpha = v_color.a * min(1.0, 0.35 + 0.65 * v_brightness + 0.3 * v_activation);
        finalColor = vec4(u_particle_color.rgb, u_particle_color.a * alpha);
    } else if (u_color_mode < 1.5) {
        finalColor = v_color;
    } else {
        float alpha = v_color.a * (0.2 + 0.8 * v_brightness);
        finalColor = vec4(u_particle_color.rgb, u_particle_color.a * alpha);
    }

    float introAlpha = min(1.0, v_intro_scale * 1.5);
    gl_FragColor = vec4(finalColor.rgb, finalColor.a * edge * introAlpha);
}
`

function extractVarFallbackBalanced(str: string): string {
    if (!str || typeof str !== "string") return ""
    const trimmed = str.trim()
    if (!trimmed.startsWith("var(")) return trimmed

    let depth = 0
    let commaIndex = -1
    for (let i = 0; i < trimmed.length; i++) {
        if (trimmed[i] === "(") depth++
        else if (trimmed[i] === ")") depth--
        else if (trimmed[i] === "," && depth === 1) {
            commaIndex = i
            break
        }
    }

    if (commaIndex !== -1) {
        const lastParen = trimmed.lastIndexOf(")")
        if (lastParen > commaIndex) {
            const innerFallback = trimmed
                .slice(commaIndex + 1, lastParen)
                .trim()
            return extractVarFallbackBalanced(innerFallback)
        }
    }
    return ""
}

function resolveLiveColor(
    raw: any,
    probeEl: HTMLElement | null,
    fallback: string
): string {
    if (!raw) return fallback
    let str =
        typeof raw === "object"
            ? raw.value || raw.light || raw.dark || ""
            : String(raw)
    str = str.trim()
    if (!str) return fallback

    if (/^[0-9a-fA-F]{3,8}$/.test(str)) {
        str = `#${str}`
    }

    if (probeEl) {
        try {
            probeEl.style.color = str
            const comp = getComputedStyle(probeEl).color
            if (
                comp &&
                comp !== "" &&
                comp !== "transparent" &&
                comp !== "rgba(0, 0, 0, 0)"
            ) {
                return comp
            }
        } catch (_) { }
    }

    if (str.startsWith("var(")) {
        const extracted = extractVarFallbackBalanced(str)
        if (extracted) {
            let cleaned = extracted.trim()
            if (/^[0-9a-fA-F]{3,8}$/.test(cleaned)) cleaned = `#${cleaned}`
            if (probeEl) {
                try {
                    probeEl.style.color = cleaned
                    const comp = getComputedStyle(probeEl).color
                    if (comp && comp !== "") return comp
                } catch (_) { }
            }
            return cleaned
        }
    }
    return str || fallback
}

function parseToRgbNorm(colorStr: string): [number, number, number, number] {
    if (!colorStr) return [17 / 255, 17 / 255, 17 / 255, 1]
    let s = String(colorStr).trim()
    const rgbMatch = s.match(
        /rgba?\s*\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?/i
    )
    if (rgbMatch) {
        const a = rgbMatch[4] !== undefined ? parseFloat(rgbMatch[4]) : 1.0
        return [
            parseInt(rgbMatch[1], 10) / 255,
            parseInt(rgbMatch[2], 10) / 255,
            parseInt(rgbMatch[3], 10) / 255,
            isNaN(a) ? 1.0 : a,
        ]
    }

    if (/^[0-9a-fA-F]{3,8}$/.test(s)) s = `#${s}`
    let hex = s.replace("#", "").trim()
    if (hex.length === 3)
        hex = hex
            .split("")
            .map((x) => x + x)
            .join("")

    const num = parseInt(hex.slice(0, 6), 16)
    if (!isNaN(num)) {
        return [
            ((num >> 16) & 255) / 255,
            ((num >> 8) & 255) / 255,
            (num & 255) / 255,
            1.0,
        ]
    }
    return [17 / 255, 17 / 255, 17 / 255, 1]
}

function createShader(
    gl: WebGLRenderingContext,
    type: number,
    source: string
): WebGLShader | null {
    const shader = gl.createShader(type)
    if (!shader) return null
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        console.warn(
            "[ImageParticles WebGL] Compile error:",
            gl.getShaderInfoLog(shader)
        )
        gl.deleteShader(shader)
        return null
    }
    return shader
}

interface AsciiNode {
    x: number
    y: number
    color: string
    distFromCenter: number
}

export default function ImageParticles(props: ImageParticlesProps) {
    const {
        image,
        fit = "cover",
        imageScale = 1.0,
        offsetX = 0,
        offsetY = 0,
        padding = 10,
        backgroundColor = COLORS.bgCanvas,
        particleColor = COLORS.inkMuted,
        colorMode = "custom",
        filterMode = "auto",
        density = 5,
        threshold = 15,
        maxParticles = 60000,
        particleSize = 2.2,
        sizeByBrightness = true,
        impactRadius = 140,
        interactionType = "both",
        enableOrbit = true,
        orbitSpeed = 1.2,
        scaleOnHover = 1.6,
        repelStrength = 25,
        tapPulseDuration = 0.75,
        trackMode = "window",
        powerSaver = true,
        glow = false,
        introDuration = 0.85,
        introDelay = 0.02,
        introEase = "expo",
        enableAsciiIntro = true,
        asciiCellSize = 14,
        asciiWaveThickness = 140,
        introTriggerOnce = true,
        introReady = true,
        asciiIgnore = true,
        style,
        className,
    } = props

    const containerRef = React.useRef<HTMLDivElement>(null)
    const canvasRef = React.useRef<HTMLCanvasElement>(null)
    const asciiCanvasRef = React.useRef<HTMLCanvasElement>(null)
    const asciiCtxRef = React.useRef<CanvasRenderingContext2D | null>(null)
    const asciiAtlasRef = React.useRef<ParticleGlyphAtlas | null>(null)
    const offscreenCanvasRef = React.useRef<HTMLCanvasElement | null>(null)
    const bgProbeRef = React.useRef<HTMLSpanElement>(null)
    const particleProbeRef = React.useRef<HTMLSpanElement>(null)
    const glRef = React.useRef<WebGLRenderingContext | null>(null)
    const programRef = React.useRef<WebGLProgram | null>(null)

    const buffersRef = React.useRef<{
        origin: WebGLBuffer | null
        color: WebGLBuffer | null
        orbit: WebGLBuffer | null
        brightness: WebGLBuffer | null
    }>({ origin: null, color: null, orbit: null, brightness: null })

    const attribsRef = React.useRef<{ [key: string]: number }>({})
    const uniformsRef = React.useRef<{
        [key: string]: WebGLUniformLocation | null
    }>({})

    const particleCountRef = React.useRef<number>(0)
    const asciiGridRef = React.useRef<AsciiNode[]>([])
    const animFrameIdRef = React.useRef<number | null>(null)
    const dimensionsRef = React.useRef<{ width: number; height: number }>({
        width: 0,
        height: 0,
    })
    const cachedRectRef = React.useRef<DOMRect | null>(null)
    const dprRef = React.useRef<number>(1)
    const loadedImageRef = React.useRef<HTMLImageElement | null>(null)
    const lastSampleKeyRef = React.useRef<string>("")

    const isInViewportRef = React.useRef<boolean>(true)
    const isTabActiveRef = React.useRef<boolean>(true)
    const isRunningRef = React.useRef<boolean>(false)
    const startLoopRef = React.useRef<(() => void) | null>(null)

    const startTimeRef = React.useRef<number>(performance.now())
    const introStartTimeRef = React.useRef<number | null>(null)
    const introCompletedRef = React.useRef<boolean>(false)

    const touchDownRef = React.useRef<{
        id: number
        x: number
        y: number
        time: number
    } | null>(null)
    const tapPulseRef = React.useRef<{
        active: boolean
        startTime: number
    }>({ active: false, startTime: 0 })

    const bgRgbaRef = React.useRef<[number, number, number, number]>([
        17 / 255,
        17 / 255,
        17 / 255,
        1,
    ])
    const particleRgbaRef = React.useRef<[number, number, number, number]>([
        99 / 255,
        102 / 255,
        241 / 255,
        1,
    ])

    const runtimeRef = React.useRef({
        colorMode,
        particleSize,
        sizeByBrightness,
        impactRadius,
        enableOrbit,
        orbitSpeed,
        scaleOnHover,
        interactionType,
        repelStrength,
        tapPulseDuration,
        glow,
        powerSaver,
        introDuration,
        introDelay,
        introEase,
        enableAsciiIntro,
        asciiCellSize,
        asciiWaveThickness,
        introTriggerOnce,
        introReady,
    })

    runtimeRef.current = {
        colorMode,
        particleSize,
        sizeByBrightness,
        impactRadius,
        enableOrbit,
        orbitSpeed,
        scaleOnHover,
        interactionType,
        repelStrength,
        tapPulseDuration,
        glow,
        powerSaver,
        introDuration,
        introDelay,
        introEase,
        enableAsciiIntro,
        asciiCellSize,
        asciiWaveThickness,
        introTriggerOnce,
        introReady,
    }

    React.useEffect(() => {
        if (introReady && !introCompletedRef.current) {
            introStartTimeRef.current = null
            startLoopRef.current?.()
        }
    }, [introReady])

    const mouseTargetRef = React.useRef<{
        x: number
        y: number
        active: boolean
    }>({ x: -9999, y: -9999, active: false })

    const mouseCurrentRef = React.useRef<{
        x: number
        y: number
        activeValue: number
    }>({ x: -9999, y: -9999, activeValue: 0 })

    const imageUrl = React.useMemo(() => {
        if (!image) return DEFAULT_FALLBACK_SVG
        if (typeof image === "string") return image
        if (typeof image === "object" && image.src) return image.src
        return DEFAULT_FALLBACK_SVG
    }, [image])

    // Предварительный прогрев атласа ASCII-глифов вне первого кадра анимации
    React.useEffect(() => {
        if (!enableAsciiIntro) return
        const fontSize = Math.max(7, Math.round(asciiCellSize * 0.88))
        if (
            !asciiAtlasRef.current ||
            asciiAtlasRef.current.fontSize !== fontSize
        ) {
            asciiAtlasRef.current = buildParticleGlyphAtlas(fontSize)
        }
    }, [enableAsciiIntro, asciiCellSize])

    React.useEffect(() => {
        const liveBg = resolveLiveColor(
            backgroundColor,
            bgProbeRef.current,
            COLORS.bgCanvas
        )
        bgRgbaRef.current = parseToRgbNorm(liveBg)

        const liveParticle = resolveLiveColor(
            particleColor,
            particleProbeRef.current,
            COLORS.inkMuted
        )
        particleRgbaRef.current = parseToRgbNorm(liveParticle)
        startLoopRef.current?.()
    }, [backgroundColor, particleColor])

    const handleTouchDown = React.useCallback(
        (e: PointerEvent | React.PointerEvent) => {
            if (e.pointerType !== "touch") return
            touchDownRef.current = {
                id: e.pointerId,
                x: e.clientX,
                y: e.clientY,
                time: performance.now(),
            }
        },
        []
    )

    const handleTouchUp = React.useCallback(
        (e: PointerEvent | React.PointerEvent) => {
            if (e.pointerType !== "touch") return
            const down = touchDownRef.current
            touchDownRef.current = null
            if (!down || down.id !== e.pointerId) return

            const moveDist = Math.hypot(e.clientX - down.x, e.clientY - down.y)
            const elapsed = performance.now() - down.time
            if (moveDist > 12 || elapsed > 400) return

            const container = containerRef.current
            if (!container) return
            const rect = container.getBoundingClientRect()
            cachedRectRef.current = rect

            const x = e.clientX - rect.left
            const y = e.clientY - rect.top
            if (x < 0 || x > rect.width || y < 0 || y > rect.height) return

            mouseTargetRef.current.x = x
            mouseTargetRef.current.y = y
            mouseTargetRef.current.active = false
            mouseCurrentRef.current.x = x
            mouseCurrentRef.current.y = y

            tapPulseRef.current = {
                active: true,
                startTime: performance.now(),
            }
            startLoopRef.current?.()
        },
        []
    )

    const handleTouchCancel = React.useCallback(
        (e: PointerEvent | React.PointerEvent) => {
            if (e.pointerType !== "touch") return
            if (touchDownRef.current?.id === e.pointerId) {
                touchDownRef.current = null
            }
        },
        []
    )

    const initWebGL = React.useCallback(() => {
        const canvas = canvasRef.current
        if (!canvas) return false

        const gl = canvas.getContext("webgl", {
            alpha: true,
            antialias: false,
            powerPreference: "high-performance",
            depth: false,
            stencil: false,
            preserveDrawingBuffer: false,
        })

        if (!gl) {
            console.warn("[ImageParticles] WebGL is not supported.")
            return false
        }

        glRef.current = gl
        const vs = createShader(gl, gl.VERTEX_SHADER, VS_SOURCE)
        const fs = createShader(gl, gl.FRAGMENT_SHADER, FS_SOURCE)
        if (!vs || !fs) return false

        const program = gl.createProgram()
        if (!program) return false

        gl.attachShader(program, vs)
        gl.attachShader(program, fs)
        gl.linkProgram(program)
        gl.deleteShader(vs)
        gl.deleteShader(fs)

        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
            console.warn(
                "[ImageParticles] Link error:",
                gl.getProgramInfoLog(program)
            )
            gl.deleteProgram(program)
            return false
        }

        programRef.current = program
        gl.useProgram(program)

        attribsRef.current = {
            a_origin: gl.getAttribLocation(program, "a_origin"),
            a_color: gl.getAttribLocation(program, "a_color"),
            a_orbit: gl.getAttribLocation(program, "a_orbit"),
            a_brightness: gl.getAttribLocation(program, "a_brightness"),
        }

        uniformsRef.current = {
            u_resolution: gl.getUniformLocation(program, "u_resolution"),
            u_time: gl.getUniformLocation(program, "u_time"),
            u_mouse: gl.getUniformLocation(program, "u_mouse"),
            u_mouse_active: gl.getUniformLocation(program, "u_mouse_active"),
            u_impact_radius: gl.getUniformLocation(program, "u_impact_radius"),
            u_repel_strength: gl.getUniformLocation(
                program,
                "u_repel_strength"
            ),
            u_orbit_speed: gl.getUniformLocation(program, "u_orbit_speed"),
            u_enable_orbit: gl.getUniformLocation(program, "u_enable_orbit"),
            u_interaction_type: gl.getUniformLocation(
                program,
                "u_interaction_type"
            ),
            u_particle_size: gl.getUniformLocation(program, "u_particle_size"),
            u_size_by_brightness: gl.getUniformLocation(
                program,
                "u_size_by_brightness"
            ),
            u_scale_on_hover: gl.getUniformLocation(
                program,
                "u_scale_on_hover"
            ),
            u_dpr: gl.getUniformLocation(program, "u_dpr"),
            u_particle_color: gl.getUniformLocation(
                program,
                "u_particle_color"
            ),
            u_color_mode: gl.getUniformLocation(program, "u_color_mode"),
            u_intro_eased_progress: gl.getUniformLocation(
                program,
                "u_intro_eased_progress"
            ),
            u_wave_thickness: gl.getUniformLocation(
                program,
                "u_wave_thickness"
            ),
        }

        buffersRef.current = {
            origin: gl.createBuffer(),
            color: gl.createBuffer(),
            orbit: gl.createBuffer(),
            brightness: gl.createBuffer(),
        }

        gl.enable(gl.BLEND)
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
        return true
    }, [])

    const renderAsciiOverlay = React.useCallback(
        (easedProgress: number, now: number) => {
            const asciiCanvas = asciiCanvasRef.current
            const ctx = asciiCtxRef.current
            if (!asciiCanvas || !ctx) return
            const { width, height } = dimensionsRef.current
            if (width <= 0 || height <= 0) return

            const cfg = runtimeRef.current

            if (
                easedProgress <= 0.0001 ||
                easedProgress >= 1.0 ||
                !cfg.enableAsciiIntro
            ) {
                if (asciiCanvas.style.display !== "none") {
                    ctx.clearRect(0, 0, width, height)
                    asciiCanvas.style.display = "none"
                }
                return
            }

            const grid = asciiGridRef.current
            if (grid.length === 0) return

            if (asciiCanvas.style.display !== "block") {
                asciiCanvas.style.display = "block"
            }
            ctx.clearRect(0, 0, width, height)

            const maxRadius = Math.hypot(width * 0.5, height * 0.5)
            const waveThickness = cfg.asciiWaveThickness
            const totalTravel = maxRadius + waveThickness
            const currentRadius = easedProgress * totalTravel
            const minDist = currentRadius - waveThickness

            const startIndex = lowerBoundByDist(grid, minDist)
            if (startIndex >= grid.length) return

            const fontSize = Math.max(7, Math.round(cfg.asciiCellSize * 0.88))
            if (
                !asciiAtlasRef.current ||
                asciiAtlasRef.current.fontSize !== fontSize
            ) {
                asciiAtlasRef.current = buildParticleGlyphAtlas(fontSize)
            }
            const atlas = asciiAtlasRef.current
            const slot = atlas.slot
            const halfSlot = slot * 0.5

            const useAtlasOnly = cfg.colorMode === "custom"
            if (!useAtlasOnly) {
                ctx.font = `700 ${fontSize}px "JetBrains Mono", monospace`
                ctx.textBaseline = "middle"
                ctx.textAlign = "center"
            }

            const churnSeed = (now * 0.03125) | 0
            const invWaveThickness = 1 / waveThickness

            for (let i = startIndex; i < grid.length; i++) {
                const node = grid[i]
                if (node.distFromCenter >= currentRadius) break

                const delta = currentRadius - node.distFromCenter
                const glyphAlpha =
                    Math.sin(delta * invWaveThickness * Math.PI) * 0.95
                if (glyphAlpha < 0.05) continue

                const h = fastHashUint32(churnSeed + i * 17)
                const charIndex = h % MATRIX_LEN
                if (charIndex === MATRIX_LEN - 1) continue

                const isGlitch = ((h >>> 8) & 255) > 217

                ctx.globalAlpha = glyphAlpha
                if (isGlitch || useAtlasOnly) {
                    ctx.drawImage(
                        atlas.canvas,
                        charIndex * slot,
                        isGlitch ? slot : 0,
                        slot,
                        slot,
                        node.x - halfSlot,
                        node.y - halfSlot,
                        slot,
                        slot
                    )
                } else {
                    ctx.fillStyle = node.color
                    ctx.fillText(MATRIX_CHARS[charIndex], node.x, node.y)
                }
            }
            ctx.globalAlpha = 1
        },
        []
    )

    const renderFrameWithProgress = React.useCallback(
        (easedProgress: number, timeVal: number) => {
            const gl = glRef.current
            const program = programRef.current
            const count = particleCountRef.current
            const { width, height } = dimensionsRef.current

            if (!gl || !program || width <= 0 || height <= 0) return

            const cfg = runtimeRef.current
            const dpr = dprRef.current

            gl.viewport(0, 0, Math.floor(width * dpr), Math.floor(height * dpr))

            const [bgR, bgG, bgB, bgA] = bgRgbaRef.current
            gl.clearColor(bgR, bgG, bgB, bgA)
            gl.clear(gl.COLOR_BUFFER_BIT)

            if (count === 0 || easedProgress <= 0.0001) return

            if (cfg.glow) {
                gl.blendFunc(gl.SRC_ALPHA, gl.ONE)
            } else {
                gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
            }

            const uniforms = uniformsRef.current
            const mouseCurrent = mouseCurrentRef.current

            gl.uniform2f(uniforms.u_resolution, width, height)
            gl.uniform1f(uniforms.u_time, timeVal)
            gl.uniform2f(uniforms.u_mouse, mouseCurrent.x, mouseCurrent.y)
            gl.uniform1f(uniforms.u_mouse_active, mouseCurrent.activeValue)
            gl.uniform1f(uniforms.u_impact_radius, cfg.impactRadius)
            gl.uniform1f(uniforms.u_repel_strength, cfg.repelStrength)
            gl.uniform1f(uniforms.u_orbit_speed, cfg.orbitSpeed)
            gl.uniform1f(uniforms.u_enable_orbit, cfg.enableOrbit ? 1 : 0)

            const itype =
                cfg.interactionType === "orbit"
                    ? 0
                    : cfg.interactionType === "repel"
                        ? 1
                        : 2
            gl.uniform1f(uniforms.u_interaction_type, itype)
            gl.uniform1f(uniforms.u_particle_size, cfg.particleSize)
            gl.uniform1f(
                uniforms.u_size_by_brightness,
                cfg.sizeByBrightness ? 1 : 0
            )
            gl.uniform1f(uniforms.u_scale_on_hover, cfg.scaleOnHover)
            gl.uniform1f(uniforms.u_dpr, dpr)

            gl.uniform1f(uniforms.u_intro_eased_progress, easedProgress)
            gl.uniform1f(uniforms.u_wave_thickness, cfg.asciiWaveThickness)

            const [pR, pG, pB, pA] = particleRgbaRef.current
            gl.uniform4f(uniforms.u_particle_color, pR, pG, pB, pA)

            const cmode =
                cfg.colorMode === "custom"
                    ? 0
                    : cfg.colorMode === "image"
                        ? 1
                        : 2
            gl.uniform1f(uniforms.u_color_mode, cmode)

            gl.drawArrays(gl.POINTS, 0, count)
        },
        []
    )

    const sampleAndUpload = React.useCallback(
        (img: HTMLImageElement, width: number, height: number) => {
            const gl = glRef.current
            if (
                !gl ||
                width <= 0 ||
                height <= 0 ||
                !img.complete ||
                img.naturalWidth === 0
            )
                return

            const bgKey =
                filterMode === "removeBgColor"
                    ? bgRgbaRef.current.join(",")
                    : ""
            const sampleKey = `${img.src}|${width}x${height}|${fit}|${imageScale}|${offsetX}|${offsetY}|${padding}|${density}|${threshold}|${maxParticles}|${filterMode}|${asciiCellSize}|${bgKey}`
            if (lastSampleKeyRef.current === sampleKey) return
            lastSampleKeyRef.current = sampleKey

            const compact = isCompactOrLowEnd()
            const effectiveMaxParticles = compact
                ? Math.min(maxParticles, 18000)
                : maxParticles

            let step = Math.max(compact ? 3 : 2, Math.round(density))
            const rawEstCount = (width / step) * (height / step) * 0.4
            if (rawEstCount > effectiveMaxParticles) {
                step = Math.ceil(
                    Math.sqrt((width * height * 0.4) / effectiveMaxParticles)
                )
            }

            // Downscaled offscreen canvas: сокращает объём getImageData в step^2 раз
            const gridW = Math.max(1, Math.ceil(width / step))
            const gridH = Math.max(1, Math.ceil(height / step))
            const invStep = 1 / step

            let offscreen = offscreenCanvasRef.current
            if (!offscreen) {
                offscreen = document.createElement("canvas")
                offscreenCanvasRef.current = offscreen
            }
            if (offscreen.width !== gridW || offscreen.height !== gridH) {
                offscreen.width = gridW
                offscreen.height = gridH
            }

            const offCtx = offscreen.getContext("2d", {
                willReadFrequently: true,
            })
            if (!offCtx) return

            offCtx.setTransform(1, 0, 0, 1, 0, 0)
            offCtx.clearRect(0, 0, gridW, gridH)
            offCtx.setTransform(invStep, 0, 0, invStep, 0, 0)

            const isPaddedMode = fit === "contain" || fit === "center"
            const padFrac = isPaddedMode
                ? Math.max(0, Math.min(40, padding)) / 100
                : 0

            const availW = width * (1 - padFrac * 2)
            const availH = height * (1 - padFrac * 2)
            const userScale = Math.max(0.1, imageScale)
            const userOffX = (offsetX / 100) * width
            const userOffY = (offsetY / 100) * height

            const imgW = img.naturalWidth || img.width || 1
            const imgH = img.naturalHeight || img.height || 1

            let drawW = width
            let drawH = height
            let posX = userOffX
            let posY = userOffY

            if (fit === "repeat") {
                const pattern = offCtx.createPattern(img, "repeat")
                if (pattern) {
                    offCtx.save()
                    offCtx.translate(userOffX, userOffY)
                    offCtx.scale(userScale, userScale)
                    offCtx.fillStyle = pattern
                    offCtx.fillRect(
                        -userOffX / userScale,
                        -userOffY / userScale,
                        width / userScale,
                        height / userScale
                    )
                    offCtx.restore()
                }
            } else {
                if (fit === "cover") {
                    const scale =
                        Math.max(width / imgW, height / imgH) * userScale
                    drawW = Math.ceil(imgW * scale)
                    drawH = Math.ceil(imgH * scale)
                } else if (fit === "fillWidth") {
                    const scale = (width / imgW) * userScale
                    drawW = Math.ceil(imgW * scale)
                    drawH = Math.ceil(imgH * scale)
                } else if (fit === "fillHeight") {
                    const scale = (height / imgH) * userScale
                    drawW = Math.ceil(imgW * scale)
                    drawH = Math.ceil(imgH * scale)
                } else if (fit === "stretch") {
                    drawW = Math.ceil(width * userScale)
                    drawH = Math.ceil(height * userScale)
                } else if (fit === "center") {
                    drawW = Math.ceil(imgW * userScale)
                    drawH = Math.ceil(imgH * userScale)
                } else {
                    const scale =
                        Math.min(availW / imgW, availH / imgH) * userScale
                    drawW = Math.ceil(imgW * scale)
                    drawH = Math.ceil(imgH * scale)
                }

                posX = Math.round((width - drawW) / 2 + userOffX)
                posY = Math.round((height - drawH) / 2 + userOffY)
                offCtx.drawImage(img, posX, posY, drawW, drawH)
            }

            const data = offCtx.getImageData(0, 0, gridW, gridH).data

            let hasTransparency = false
            const checkStep = Math.max(1, Math.floor(gridW / 24))
            for (let cy = 0; cy < gridH; cy += checkStep) {
                const rowOffset = cy * gridW
                for (let cx = 0; cx < gridW; cx += checkStep) {
                    if (data[(rowOffset + cx) * 4 + 3] < 200) {
                        hasTransparency = true
                        break
                    }
                }
                if (hasTransparency) break
            }

            const [bgR, bgG, bgB] = bgRgbaRef.current
            const cutoff = (threshold / 100) * 255
            const bgCutoffSq = Math.pow((cutoff / 255) * 1.5, 2)
            const inv255 = 1 / 255
            const TWO_PI = Math.PI * 2

            const maxCap = gridW * gridH
            const originArr = new Float32Array(maxCap * 2)
            const colorArr = new Float32Array(maxCap * 4)
            const orbitArr = new Float32Array(maxCap * 4)
            const brightnessArr = new Float32Array(maxCap)
            const asciiNodes: AsciiNode[] = []

            const centerX = width * 0.5
            const centerY = height * 0.5
            const aStepGrid = Math.max(
                1,
                Math.round(Math.max(10, Math.round(asciiCellSize)) / step)
            )
            const collectAscii = runtimeRef.current.enableAsciiIntro

            let count = 0
            let o2 = 0
            let o4 = 0

            for (let gy = 0; gy < gridH; gy++) {
                const y = gy * step
                const rowOffset = gy * gridW
                const isAsciiRow = collectAscii && gy % aStepGrid === 0

                for (let gx = 0; gx < gridW; gx++) {
                    const idx = (rowOffset + gx) * 4
                    const a = data[idx + 3]
                    if (a < 20) continue

                    const r = data[idx]
                    const g = data[idx + 1]
                    const b = data[idx + 2]
                    const brightness = r * 0.299 + g * 0.587 + b * 0.114

                    if (filterMode === "auto") {
                        if (hasTransparency) {
                            if (a < cutoff) continue
                        } else {
                            if (brightness < cutoff) continue
                        }
                    } else if (filterMode === "dark") {
                        if (brightness < cutoff) continue
                    } else if (filterMode === "light") {
                        if (brightness > 255 - cutoff) continue
                    } else if (filterMode === "removeBgColor") {
                        const dr = r * inv255 - bgR
                        const dg = g * inv255 - bgG
                        const db = b * inv255 - bgB
                        if (dr * dr + dg * dg + db * db < bgCutoffSq) continue
                    } else if (filterMode === "alphaOnly") {
                        if (a < cutoff) continue
                    }

                    const x = gx * step

                    originArr[o2] = x
                    originArr[o2 + 1] = y

                    colorArr[o4] = r * inv255
                    colorArr[o4 + 1] = g * inv255
                    colorArr[o4 + 2] = b * inv255
                    colorArr[o4 + 3] = a * inv255

                    orbitArr[o4] = Math.random() * Math.PI
                    orbitArr[o4 + 1] = Math.random() * TWO_PI
                    orbitArr[o4 + 2] = Math.random() * TWO_PI
                    orbitArr[o4 + 3] = 8 + Math.random() * 24

                    brightnessArr[count] = brightness * inv255

                    count++
                    o2 += 2
                    o4 += 4

                    if (isAsciiRow && gx % aStepGrid === 0) {
                        const dx = x - centerX
                        const dy = y - centerY
                        asciiNodes.push({
                            x,
                            y,
                            color: `rgb(${r},${g},${b})`,
                            distFromCenter: Math.sqrt(dx * dx + dy * dy),
                        })
                    }
                }
            }

            if (asciiNodes.length > 1) {
                asciiNodes.sort((a, b) => a.distFromCenter - b.distFromCenter)
            }
            asciiGridRef.current = asciiNodes
            particleCountRef.current = count
            if (count === 0) return

            const buffers = buffersRef.current
            const attribs = attribsRef.current

            gl.bindBuffer(gl.ARRAY_BUFFER, buffers.origin)
            gl.bufferData(
                gl.ARRAY_BUFFER,
                originArr.subarray(0, o2),
                gl.STATIC_DRAW
            )
            gl.enableVertexAttribArray(attribs.a_origin)
            gl.vertexAttribPointer(attribs.a_origin, 2, gl.FLOAT, false, 0, 0)

            gl.bindBuffer(gl.ARRAY_BUFFER, buffers.color)
            gl.bufferData(
                gl.ARRAY_BUFFER,
                colorArr.subarray(0, o4),
                gl.STATIC_DRAW
            )
            gl.enableVertexAttribArray(attribs.a_color)
            gl.vertexAttribPointer(attribs.a_color, 4, gl.FLOAT, false, 0, 0)

            gl.bindBuffer(gl.ARRAY_BUFFER, buffers.orbit)
            gl.bufferData(
                gl.ARRAY_BUFFER,
                orbitArr.subarray(0, o4),
                gl.STATIC_DRAW
            )
            gl.enableVertexAttribArray(attribs.a_orbit)
            gl.vertexAttribPointer(attribs.a_orbit, 4, gl.FLOAT, false, 0, 0)

            gl.bindBuffer(gl.ARRAY_BUFFER, buffers.brightness)
            gl.bufferData(
                gl.ARRAY_BUFFER,
                brightnessArr.subarray(0, count),
                gl.STATIC_DRAW
            )
            gl.enableVertexAttribArray(attribs.a_brightness)
            gl.vertexAttribPointer(
                attribs.a_brightness,
                1,
                gl.FLOAT,
                false,
                0,
                0
            )

            // Фиксируем старт интро на первом реальном rAF-кадре после загрузки буферов
            introStartTimeRef.current = null
            introCompletedRef.current = false
            startLoopRef.current?.()
        },
        [
            fit,
            imageScale,
            offsetX,
            offsetY,
            padding,
            density,
            threshold,
            maxParticles,
            filterMode,
            asciiCellSize,
        ]
    )

    const sampleAndUploadRef = React.useRef(sampleAndUpload)
    sampleAndUploadRef.current = sampleAndUpload

    React.useEffect(() => {
        let isMounted = true
        const img = new Image()
        img.crossOrigin = "anonymous"
        img.src = imageUrl
        img.onload = () => {
            if (!isMounted) return
            loadedImageRef.current = img
            const { width, height } = dimensionsRef.current
            if (width > 0 && height > 0) {
                sampleAndUploadRef.current(img, width, height)
            }
        }
        return () => {
            isMounted = false
        }
    }, [imageUrl])

    React.useEffect(() => {
        const img = loadedImageRef.current
        const { width, height } = dimensionsRef.current
        if (img && width > 0 && height > 0) {
            sampleAndUpload(img, width, height)
        }
    }, [sampleAndUpload])

    // Инициализация WebGL, ResizeObserver, IntersectionObserver и rAF-цикла (единожды на mount)
    React.useEffect(() => {
        const initialized = initWebGL()
        if (!initialized) return

        const container = containerRef.current
        const canvas = canvasRef.current
        const asciiCanvas = asciiCanvasRef.current
        if (!container || !canvas || !asciiCanvas) return

        asciiCtxRef.current = asciiCanvas.getContext("2d")

        const refreshRect = () => {
            if (containerRef.current) {
                cachedRectRef.current =
                    containerRef.current.getBoundingClientRect()
            }
        }

        const applyResize = () => {
            if (!container || !canvas || !asciiCanvas) return
            const w = container.clientWidth
            const h = container.clientHeight
            if (w === 0 || h === 0) return

            refreshRect()

            const prev = dimensionsRef.current
            if (Math.abs(w - prev.width) < 2 && Math.abs(h - prev.height) < 2) {
                return
            }

            dimensionsRef.current = { width: w, height: h }
            const maxDpr = isCompactOrLowEnd() ? 1.25 : 1.75
            const dpr = Math.min(window.devicePixelRatio || 1, maxDpr)
            dprRef.current = dpr

            canvas.width = Math.floor(w * dpr)
            canvas.height = Math.floor(h * dpr)
            canvas.style.width = `${w}px`
            canvas.style.height = `${h}px`

            asciiCanvas.width = w
            asciiCanvas.height = h
            asciiCanvas.style.width = `${w}px`
            asciiCanvas.style.height = `${h}px`

            if (loadedImageRef.current) {
                sampleAndUploadRef.current(loadedImageRef.current, w, h)
            } else {
                renderFrameWithProgress(0, 0)
            }
        }

        applyResize()

        let resizeTimer: number | undefined
        const ro = new ResizeObserver(() => {
            window.clearTimeout(resizeTimer)
            resizeTimer = window.setTimeout(applyResize, 80)
        })
        ro.observe(container)

        const tick = (now: number) => {
            if (!isInViewportRef.current || !isTabActiveRef.current) {
                isRunningRef.current = false
                return
            }

            const cfg = runtimeRef.current
            const time = (now - startTimeRef.current) * 0.001
            const mouseTarget = mouseTargetRef.current
            const mouseCurrent = mouseCurrentRef.current
            const tapPulse = tapPulseRef.current

            let isTapPulsing = false

            if (tapPulse.active) {
                const pulseDurMs = Math.max(150, cfg.tapPulseDuration * 1000)
                const p = (now - tapPulse.startTime) / pulseDurMs
                if (p >= 1.0) {
                    tapPulse.active = false
                    mouseCurrent.activeValue = 0
                } else {
                    isTapPulsing = true
                    const attackEnd = 0.18
                    if (p < attackEnd) {
                        const a = p / attackEnd
                        mouseCurrent.activeValue = 1 - Math.pow(1 - a, 3)
                    } else {
                        const d = (p - attackEnd) / (1 - attackEnd)
                        mouseCurrent.activeValue = Math.pow(1 - d, 2.2)
                    }
                }
            } else {
                mouseCurrent.x += (mouseTarget.x - mouseCurrent.x) * 0.28
                mouseCurrent.y += (mouseTarget.y - mouseCurrent.y) * 0.28
                const targetActive = mouseTarget.active ? 1.0 : 0.0
                mouseCurrent.activeValue +=
                    (targetActive - mouseCurrent.activeValue) * 0.15
            }

            let rawProgress = 1.0
            let isIntroRunning = false

            if (particleCountRef.current === 0 || !cfg.introReady) {
                rawProgress = 0.0
                if (!cfg.introReady) {
                    introStartTimeRef.current = null
                }
            } else if (!introCompletedRef.current) {
                if (introStartTimeRef.current === null) {
                    introStartTimeRef.current = now
                }
                const elapsedSec = (now - introStartTimeRef.current) * 0.001
                const activeTime = elapsedSec - Math.max(0, cfg.introDelay)

                if (activeTime <= 0) {
                    rawProgress = 0.0
                    isIntroRunning = true
                } else {
                    const dur = Math.max(0.05, cfg.introDuration)
                    rawProgress = Math.min(1.0, activeTime / dur)
                    if (rawProgress >= 1.0) {
                        introCompletedRef.current = true
                        rawProgress = 1.0
                    } else {
                        isIntroRunning = true
                    }
                }
            }

            const easedProgress = calculateEasing(rawProgress, cfg.introEase)
            renderAsciiOverlay(easedProgress, now)

            if (
                cfg.powerSaver &&
                !isIntroRunning &&
                !isTapPulsing &&
                !mouseTarget.active &&
                mouseCurrent.activeValue < 0.001
            ) {
                mouseCurrent.activeValue = 0
                renderFrameWithProgress(
                    particleCountRef.current > 0 ? 1.0 : 0.0,
                    time
                )
                isRunningRef.current = false
                return
            }

            renderFrameWithProgress(easedProgress, time)
            animFrameIdRef.current = requestAnimationFrame(tick)
        }

        const startLoop = () => {
            if (isRunningRef.current) return
            isRunningRef.current = true
            animFrameIdRef.current = requestAnimationFrame(tick)
        }
        startLoopRef.current = startLoop

        const stopLoop = () => {
            isRunningRef.current = false
            if (animFrameIdRef.current) {
                cancelAnimationFrame(animFrameIdRef.current)
                animFrameIdRef.current = null
            }
        }

        const io = new IntersectionObserver(
            ([entry]) => {
                const visible = entry.isIntersecting
                isInViewportRef.current = visible

                if (visible) {
                    refreshRect()
                    if (
                        !runtimeRef.current.introTriggerOnce &&
                        introCompletedRef.current
                    ) {
                        introStartTimeRef.current = null
                        introCompletedRef.current = false
                    }
                    startLoop()
                } else {
                    stopLoop()
                }
            },
            { threshold: 0.01 }
        )

        io.observe(container)

        const handleVisibilityChange = () => {
            const active = !document.hidden
            isTabActiveRef.current = active
            if (active && isInViewportRef.current) {
                startLoop()
            } else {
                stopLoop()
            }
        }

        document.addEventListener("visibilitychange", handleVisibilityChange)
        startLoop()

        return () => {
            stopLoop()
            window.clearTimeout(resizeTimer)
            ro.disconnect()
            io.disconnect()
            document.removeEventListener(
                "visibilitychange",
                handleVisibilityChange
            )

            const gl = glRef.current
            if (gl) {
                const b = buffersRef.current
                if (b.origin) gl.deleteBuffer(b.origin)
                if (b.color) gl.deleteBuffer(b.color)
                if (b.orbit) gl.deleteBuffer(b.orbit)
                if (b.brightness) gl.deleteBuffer(b.brightness)
                if (programRef.current) gl.deleteProgram(programRef.current)
            }
            glRef.current = null
            programRef.current = null
            lastSampleKeyRef.current = ""
        }
    }, [initWebGL, renderFrameWithProgress, renderAsciiOverlay])

    // Глобальные слушатели указателя изолированы от WebGL-инициализации
    React.useEffect(() => {
        if (trackMode !== "window") return

        const handleGlobalPointer = (e: PointerEvent) => {
            if (e.pointerType === "touch") return

            const rect = cachedRectRef.current
            if (!rect) return
            const x = e.clientX - rect.left
            const y = e.clientY - rect.top
            const isInside =
                x >= 0 && x <= rect.width && y >= 0 && y <= rect.height

            if (isInside) {
                tapPulseRef.current.active = false
                if (mouseCurrentRef.current.activeValue < 0.05) {
                    mouseCurrentRef.current.x = x
                    mouseCurrentRef.current.y = y
                }
                mouseTargetRef.current.x = x
                mouseTargetRef.current.y = y
                mouseTargetRef.current.active = true
                startLoopRef.current?.()
            } else if (mouseTargetRef.current.active) {
                mouseTargetRef.current.active = false
            }
        }

        const handleGlobalLeave = (e: PointerEvent) => {
            if (e.pointerType === "touch") return
            mouseTargetRef.current.active = false
        }

        let scrollRectRaf: number | null = null
        const handleScrollRect = () => {
            if (scrollRectRaf !== null) return
            scrollRectRaf = requestAnimationFrame(() => {
                scrollRectRaf = null
                if (containerRef.current) {
                    cachedRectRef.current =
                        containerRef.current.getBoundingClientRect()
                }
            })
        }

        window.addEventListener("pointermove", handleGlobalPointer, {
            passive: true,
        })
        window.addEventListener("pointerleave", handleGlobalLeave, {
            passive: true,
        })
        window.addEventListener("pointerdown", handleTouchDown, {
            passive: true,
        })
        window.addEventListener("pointerup", handleTouchUp, {
            passive: true,
        })
        window.addEventListener("pointercancel", handleTouchCancel, {
            passive: true,
        })
        window.addEventListener("scroll", handleScrollRect, {
            passive: true,
        })

        return () => {
            if (scrollRectRaf !== null) cancelAnimationFrame(scrollRectRaf)
            window.removeEventListener("pointermove", handleGlobalPointer)
            window.removeEventListener("pointerleave", handleGlobalLeave)
            window.removeEventListener("pointerdown", handleTouchDown)
            window.removeEventListener("pointerup", handleTouchUp)
            window.removeEventListener("pointercancel", handleTouchCancel)
            window.removeEventListener("scroll", handleScrollRect)
        }
    }, [trackMode, handleTouchDown, handleTouchUp, handleTouchCancel])

    const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
        if (trackMode === "window" || e.pointerType === "touch") return
        const rect =
            cachedRectRef.current ||
            containerRef.current?.getBoundingClientRect()
        if (!rect) return
        const x = e.clientX - rect.left
        const y = e.clientY - rect.top

        tapPulseRef.current.active = false
        if (mouseCurrentRef.current.activeValue < 0.05) {
            mouseCurrentRef.current.x = x
            mouseCurrentRef.current.y = y
        }
        mouseTargetRef.current.x = x
        mouseTargetRef.current.y = y
        mouseTargetRef.current.active = true
        startLoopRef.current?.()
    }

    const handlePointerLeave = (e: React.PointerEvent<HTMLDivElement>) => {
        if (trackMode === "window" || e.pointerType === "touch") return
        mouseTargetRef.current.active = false
    }

    return (
        <div
            ref={containerRef}
            data-ascii-ignore={asciiIgnore ? "true" : undefined}
            onPointerMove={handlePointerMove}
            onPointerLeave={handlePointerLeave}
            onPointerDown={
                trackMode === "container" ? handleTouchDown : undefined
            }
            onPointerUp={trackMode === "container" ? handleTouchUp : undefined}
            onPointerCancel={
                trackMode === "container" ? handleTouchCancel : undefined
            }
            style={{
                width: "100%",
                height: "100%",
                position: "relative",
                overflow: "hidden",
                cursor: "crosshair",
                ...style,
            }}
            className={className}
        >
            <span
                ref={bgProbeRef}
                style={{
                    position: "absolute",
                    display: "none",
                    visibility: "hidden",
                    pointerEvents: "none",
                }}
            />
            <span
                ref={particleProbeRef}
                style={{
                    position: "absolute",
                    display: "none",
                    visibility: "hidden",
                    pointerEvents: "none",
                }}
            />
            <canvas
                ref={canvasRef}
                style={{
                    display: "block",
                    width: "100%",
                    height: "100%",
                }}
            />
            <canvas
                ref={asciiCanvasRef}
                style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    width: "100%",
                    height: "100%",
                    pointerEvents: "none",
                    zIndex: 2,
                    display: "none",
                }}
            />
        </div>
    )
}


