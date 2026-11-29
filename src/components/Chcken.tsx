import * as React from "react"
import { COLORS } from "../styles/palette"

/**
 * Dotted Follow Chick Component for Framer (WebGL Dot Matrix + Ball Pickup + Top Clouds with ASCII Decompile + Bottom Grass Tuft + Mobile Tap Look)
 *
 * @framerSupportedLayoutWidth any
 * @framerSupportedLayoutHeight any
 * @framerIntrinsicWidth 320
 * @framerIntrinsicHeight 420
 */

interface ChickBallEventDetail {
    ballId: string
    getRect: () => DOMRect | null
    color: string
    size: number
    onAck: () => void
}

interface DottedFollowChickProps {
    // Размеры и выравнивание
    chickSize: number
    padding: number
    strokeWidth: number
    eyeScale: number
    pupilRatio: number
    showFill: boolean
    verticalAlign: "top" | "center" | "bottom"
    horizontalAlign: "left" | "center" | "right"

    // Облака (активны при verticalAlign === "bottom" на десктопе)
    cloudSpeed?: number
    cloudOpacity?: number

    // Трава (островок под птенцом, десктоп и мобильные)
    showGrass?: boolean
    grassWidthScale?: number
    grassHeight?: number
    grassOpacity?: number
    grassEdgeFade?: number

    // Мобильное поведение
    mobileBreakpoint?: number
    mobileLookDuration?: number

    // Цвета
    outlineColor: any
    fillColor: any
    beakColor: any
    eyeColor: any
    pupilColor: any
    showHighlight: boolean

    // Трекинг курсора
    trackMode: "window" | "container"
    trackingSpeed: number
    trackingRange: number
    enableBlink: boolean
    blinkInterval: number

    // Анимация доставки шарика
    walkSpeed: number
    hopHeight: number
    returnAfterDelivery: boolean
    returnDelay: number

    // Стилизация точек
    density: number
    particleSize: number
    sizeByBrightness: boolean
    glow: boolean
    backgroundColor: any
    offsetX: number
    offsetY: number

    style?: React.CSSProperties
    className?: string
}

type ChickPhase =
    | "idle"
    | "approaching"
    | "pickup"
    | "exiting"
    | "gone"
    | "returning"

interface SyncedFormBounds {
    offsetTop: number
    height: number
}

interface CloudDotSprite {
    width: number
    height: number
    step: number
    outline: Float32Array
    fill: Float32Array
}

interface CloudInstance {
    sprite: CloudDotSprite
    x: number
    y: number
    speedFactor: number
    alpha: number
}

const BOUNDS = {
    minX: -58,
    maxX: 72,
    minY: -100,
    maxY: 100,
}
const BOUNDS_WIDTH = BOUNDS.maxX - BOUNDS.minX // 130
const BOUNDS_HEIGHT = BOUNDS.maxY - BOUNDS.minY // 200
const BOUNDS_CENTER_X = (BOUNDS.minX + BOUNDS.maxX) / 2 // 7

const LEFT_EYE_LOCAL = { x: -35, y: -42 }
const RIGHT_EYE_LOCAL = { x: 11, y: -38 }
const BEAK_HINGE_LOCAL = { x: -4, y: -22 }
const BEAK_TIP_LOCAL = { x: -30, y: -20 }
const BASE_EYE_RADIUS = 13

const ASCII_DECOMPILE_RAMP = [".", ":", "-", "=", "+", "*", "#", "@"]

const VERTICAL_ALIGN_MAP: Record<"top" | "center" | "bottom", string> = {
    top: "flex-start",
    center: "center",
    bottom: "flex-end",
}

const HORIZONTAL_ALIGN_MAP: Record<"left" | "center" | "right", string> = {
    left: "flex-start",
    center: "center",
    right: "flex-end",
}

const VS_SOURCE = `
precision highp float;
attribute vec2 a_origin;
attribute float a_part;

uniform vec2 u_resolution;
uniform vec2 u_left_pupil;
uniform vec2 u_right_pupil;
uniform vec2 u_beak_hinge;
uniform float u_beak_upper_angle;
uniform float u_beak_lower_angle;
uniform float u_pupil_radius;
uniform float u_particle_size;
uniform float u_size_by_brightness;
uniform float u_dpr;

varying vec2 v_pos;
varying float v_part;

void main() {
    vec2 pos = a_origin;
    float radius = u_particle_size;

    if (a_part > 6.5) {
        float angle = (a_part < 8.5) ? u_beak_upper_angle : -u_beak_lower_angle;
        if (abs(angle) > 0.0001) {
            vec2 rel = pos - u_beak_hinge;
            float c = cos(angle);
            float s = sin(angle);
            pos = u_beak_hinge + vec2(rel.x * c - rel.y * s, rel.x * s + rel.y * c);
        }
    } else if (a_part > 4.5) {
        vec2 pupilCenter = (a_part < 5.5) ? u_left_pupil : u_right_pupil;
        float hlRadius = clamp(u_pupil_radius * 0.32, 1.0, u_particle_size * 0.95);
        float maxOffset = max(0.0, (u_pupil_radius - hlRadius - 1.2) * 0.7071);
        float hlOffset = min(u_pupil_radius * 0.28, maxOffset);
        pos = pupilCenter - vec2(hlOffset, hlOffset);
        radius = hlRadius;
    } else if (u_size_by_brightness > 0.5) {
        if (a_part > 2.5) {
            vec2 pupilCenter = (a_part < 3.5) ? u_left_pupil : u_right_pupil;
            float isPupil = (distance(a_origin, pupilCenter) <= u_pupil_radius) ? 1.0 : 0.0;
            radius *= (isPupil > 0.5 ? 0.75 : 1.0);
        } else if (a_part > 0.5 && a_part < 1.5) {
            radius *= 0.8;
        }
    }

    v_pos = pos;
    v_part = a_part;

    vec2 clip = (pos / u_resolution) * 2.0 - 1.0;
    gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
    gl_PointSize = max(1.0, radius * u_dpr * 2.0);
}
`

const FS_SOURCE = `
precision highp float;
varying vec2 v_pos;
varying float v_part;

uniform vec2 u_left_eye_center;
uniform vec2 u_right_eye_center;
uniform vec2 u_left_pupil;
uniform vec2 u_right_pupil;
uniform float u_eye_radius;
uniform float u_pupil_radius;
uniform float u_blink;
uniform float u_show_highlight;

uniform vec4 u_outline_color;
uniform vec4 u_fill_color;
uniform vec4 u_beak_color;
uniform vec4 u_eye_color;
uniform vec4 u_pupil_color;

void main() {
    vec2 coord = gl_PointCoord - vec2(0.5);
    float dist = length(coord);
    if (dist > 0.5) {
        discard;
    }
    float pointEdge = smoothstep(0.5, 0.35, dist);

    vec4 finalColor = u_outline_color;

    if (v_part < 0.5) {
        finalColor = u_outline_color;
    } else if (v_part < 1.5) {
        finalColor = u_fill_color;
    } else if (v_part < 2.5) {
        finalColor = u_beak_color;
    } else if (v_part > 6.5) {
        bool isBeakFill = (v_part > 7.5 && v_part < 8.5) || (v_part > 9.5);
        finalColor = isBeakFill ? u_beak_color : u_outline_color;
    } else if (v_part > 4.5) {
        if (u_show_highlight < 0.5) {
            discard;
        }
        bool isLeft = v_part < 5.5;
        vec2 eyeCenter = isLeft ? u_left_eye_center : u_right_eye_center;
        if (u_blink > 0.001) {
            float openHalfHeight = u_eye_radius * (1.0 - u_blink);
            if (abs(v_pos.y - eyeCenter.y) > openHalfHeight) {
                discard;
            }
        }
        finalColor = vec4(1.0, 1.0, 1.0, 1.0);
    } else {
        bool isLeft = v_part < 3.5;
        vec2 eyeCenter = isLeft ? u_left_eye_center : u_right_eye_center;
        vec2 pupilCenter = isLeft ? u_left_pupil : u_right_pupil;

        bool eyelidClosed = false;
        if (u_blink > 0.001) {
            float openHalfHeight = u_eye_radius * (1.0 - u_blink);
            if (abs(v_pos.y - eyeCenter.y) > openHalfHeight) {
                eyelidClosed = true;
            }
        }

        if (eyelidClosed) {
            if (u_blink > 0.75 && abs(v_pos.y - eyeCenter.y) <= max(2.0, u_eye_radius * 0.16)) {
                finalColor = u_outline_color;
            } else {
                if (u_fill_color.a < 0.01) {
                    discard;
                }
                finalColor = u_fill_color;
            }
        } else {
            finalColor = u_eye_color;
            float distToPupil = distance(v_pos, pupilCenter);
            if (distToPupil <= u_pupil_radius) {
                finalColor = u_pupil_color;
            }
        }
    }

    if (finalColor.a <= 0.001) {
        discard;
    }

    gl_FragColor = vec4(finalColor.rgb, finalColor.a * pointEdge);
}
`

function calcDesktopBendDeg(
    ballCy: number,
    baseTop: number,
    width: number,
    height: number,
    beakTip: { x: number; y: number }
): number {
    const vx = beakTip.x - width / 2
    const vy = beakTip.y - height
    const targetRy = ballCy - (baseTop + height)

    let bestDeg = -45
    let bestErr = Infinity
    for (let deg = -68; deg <= -20; deg += 1) {
        const rad = (deg * Math.PI) / 180
        const ry = vx * Math.sin(rad) + vy * Math.cos(rad)
        const err = Math.abs(ry - targetRy)
        if (err < bestErr) {
            bestErr = err
            bestDeg = deg
        }
    }
    return bestDeg
}

function smoothstep01(t: number): number {
    const c = Math.max(0, Math.min(1, t))
    return c * c * (3 - 2 * c)
}

function calcBeakGripMetrics(
    beakHinge: { x: number; y: number },
    beakTip: { x: number; y: number },
    ballSize: number,
    strokeWidth: number
) {
    const vx = beakTip.x - beakHinge.x
    const vy = beakTip.y - beakHinge.y
    const beakLen = Math.max(1, Math.hypot(vx, vy))
    const ux = vx / beakLen
    const uy = vy / beakLen

    const gripDist = beakLen * 0.85
    const effectiveRadius = ballSize * 0.5 + strokeWidth * 0.35
    const halfAngle = Math.asin(
        Math.max(0.16, Math.min(0.65, effectiveRadius / gripDist))
    )
    const totalGrip = halfAngle * 2

    const gripUpper = Math.min(0.42, totalGrip * 0.45)
    const gripLower = totalGrip - gripUpper

    const wideUpper = Math.min(0.46, Math.max(gripUpper * 1.45, gripUpper + 0.14))
    const wideLower = Math.min(0.78, Math.max(gripLower * 1.65, gripLower + 0.24))

    const bisectorAngle = (gripUpper - gripLower) * 0.5
    const cosB = Math.cos(bisectorAngle)
    const sinB = Math.sin(bisectorAngle)

    const gripCenter = {
        x: beakHinge.x + (ux * cosB - uy * sinB) * gripDist,
        y: beakHinge.y + (ux * sinB + uy * cosB) * gripDist,
    }

    return {
        gripUpper,
        gripLower,
        wideUpper,
        wideLower,
        gripCenter,
    }
}

function hashPoint(x: number, y: number, seed: number): number {
    let h =
        Math.imul(x | 0, 374761393) ^
        Math.imul(y | 0, 668265263) ^
        Math.imul(seed | 0, 1442695041)
    h = Math.imul(h ^ (h >>> 13), 1274126177)
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295
}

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
    if (!colorStr || colorStr === "transparent") return [0, 0, 0, 0]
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
    if (hex.length === 3) {
        hex = hex
            .split("")
            .map((x) => x + x)
            .join("")
    }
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
            "[DottedChick WebGL] Shader error:",
            gl.getShaderInfoLog(shader)
        )
        gl.deleteShader(shader)
        return null
    }
    return shader
}

function drawCloudPath(ctx: CanvasRenderingContext2D, variant: 0 | 1) {
    ctx.beginPath()
    if (variant === 0) {
        ctx.moveTo(-36, 16)
        ctx.lineTo(36, 16)
        ctx.bezierCurveTo(48, 16, 52, 2, 42, -5)
        ctx.bezierCurveTo(40, -16, 26, -20, 18, -14)
        ctx.bezierCurveTo(14, -29, -12, -30, -18, -15)
        ctx.bezierCurveTo(-28, -21, -44, -14, -42, -2)
        ctx.bezierCurveTo(-52, 2, -48, 16, -36, 16)
    } else {
        ctx.moveTo(-26, 14)
        ctx.lineTo(26, 14)
        ctx.bezierCurveTo(37, 14, 39, 0, 29, -5)
        ctx.bezierCurveTo(28, -18, 10, -23, 2, -13)
        ctx.bezierCurveTo(-6, -22, -26, -18, -28, -4)
        ctx.bezierCurveTo(-39, -1, -37, 14, -26, 14)
    }
    ctx.closePath()
}

function buildCloudDotSprite(
    variant: 0 | 1,
    scale: number,
    strokeWidth: number,
    density: number,
    showFill: boolean
): CloudDotSprite {
    const baseW = variant === 0 ? 114 : 88
    const baseH = variant === 0 ? 58 : 48
    const pad = Math.ceil(strokeWidth + 6)
    const width = Math.ceil(baseW * scale + pad * 2)
    const height = Math.ceil(baseH * scale + pad * 2)
    const step = Math.max(2, Math.round(density))

    const offscreen = document.createElement("canvas")
    offscreen.width = width
    offscreen.height = height
    const ctx = offscreen.getContext("2d", { willReadFrequently: true })
    if (!ctx) {
        return {
            width,
            height,
            step,
            outline: new Float32Array(0),
            fill: new Float32Array(0),
        }
    }

    ctx.save()
    ctx.translate(width / 2, height * 0.62)
    ctx.scale(scale, scale)
    ctx.lineCap = "round"
    ctx.lineJoin = "round"

    const localStroke = Math.max(1.5, (strokeWidth * 0.85) / scale)

    if (showFill) {
        ctx.fillStyle = "rgb(0, 255, 0)"
        drawCloudPath(ctx, variant)
        ctx.fill()
    }

    ctx.strokeStyle = "rgb(255, 0, 0)"
    ctx.lineWidth = localStroke
    drawCloudPath(ctx, variant)
    ctx.stroke()
    ctx.restore()

    const imgData = ctx.getImageData(0, 0, width, height).data
    const outlineList: number[] = []
    const fillList: number[] = []

    for (let y = 0; y < height; y += step) {
        for (let x = 0; x < width; x += step) {
            const idx = (y * width + x) * 4
            if (imgData[idx + 3] < 100) continue
            const r = imgData[idx]
            const g = imgData[idx + 1]
            if (r >= g && r > 90) {
                outlineList.push(x, y)
            } else if (g > 90 && showFill) {
                fillList.push(x, y)
            }
        }
    }

    return {
        width,
        height,
        step,
        outline: new Float32Array(outlineList),
        fill: new Float32Array(fillList),
    }
}

function buildGrassDotPoints(
    width: number,
    height: number,
    strokeWidth: number,
    density: number
): Float32Array {
    if (width <= 0 || height <= 0) return new Float32Array(0)

    const step = Math.max(2, Math.round(density))
    const offscreen = document.createElement("canvas")
    offscreen.width = Math.ceil(width)
    offscreen.height = Math.ceil(height)
    const ctx = offscreen.getContext("2d", { willReadFrequently: true })
    if (!ctx) return new Float32Array(0)

    const centerX = width / 2
    const baseY = height - Math.max(2, strokeWidth * 0.4)
    const bladeStroke = Math.max(2, strokeWidth * 0.68)

    ctx.strokeStyle = "rgb(255, 0, 0)"
    ctx.lineCap = "round"
    ctx.lineJoin = "round"
    ctx.lineWidth = bladeStroke

    const bladeCount = Math.max(7, Math.min(19, Math.round(width / 18)))
    const maxSpreadX = width * 0.44
    const maxBladeH = Math.max(8, baseY - 3)

    for (let i = 0; i < bladeCount; i++) {
        const norm = bladeCount > 1 ? (i / (bladeCount - 1)) * 2 - 1 : 0
        const r1 = hashPoint(i, 1, 101)
        const r2 = hashPoint(i, 2, 211)

        const endX = centerX + norm * maxSpreadX * (0.85 + r1 * 0.25)
        const heightFactor = 1 - Math.abs(norm) * 0.42
        const bladeH = maxBladeH * heightFactor * (0.72 + r2 * 0.28)
        const endY = Math.max(2, baseY - bladeH)

        const ctrlX = centerX + (endX - centerX) * 0.35
        const ctrlY = baseY - bladeH * 0.72

        ctx.beginPath()
        ctx.moveTo(centerX, baseY)
        ctx.quadraticCurveTo(ctrlX, ctrlY, endX, endY)
        ctx.stroke()
    }

    const imgData = ctx.getImageData(
        0,
        0,
        offscreen.width,
        offscreen.height
    ).data
    const pts: number[] = []
    for (let y = 0; y < offscreen.height; y += step) {
        for (let x = 0; x < offscreen.width; x += step) {
            const pIdx = (y * offscreen.width + x) * 4
            if (imgData[pIdx + 3] >= 90 && imgData[pIdx] > 90) {
                pts.push(x, y)
            }
        }
    }

    return new Float32Array(pts)
}

function drawSolidLeg(
    ctx: CanvasRenderingContext2D,
    topX: number,
    topY: number,
    localStroke: number
) {
    const legW = Math.max(6.5, localStroke * 1.45)
    const toeW = Math.max(4.5, localStroke * 1.1)

    ctx.strokeStyle = "rgb(255, 0, 0)"
    ctx.lineCap = "round"
    ctx.lineJoin = "round"
    ctx.lineWidth = legW

    const ankleX = topX - 5
    const ankleY = topY + 21

    ctx.beginPath()
    ctx.moveTo(topX, topY)
    ctx.lineTo(ankleX, ankleY)
    ctx.stroke()

    ctx.lineWidth = toeW
    ctx.beginPath()
    ctx.moveTo(ankleX, ankleY - 1)
    ctx.lineTo(ankleX - 14, ankleY + 3)
    ctx.moveTo(ankleX + 1, ankleY + 1)
    ctx.lineTo(ankleX - 10, ankleY + 7)
    ctx.stroke()
}

function drawChickMask(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    scale: number,
    strokeWidth: number,
    eyeScale: number,
    showFill: boolean
) {
    ctx.save()
    ctx.translate(cx, cy)
    ctx.scale(scale, scale)
    ctx.lineCap = "round"
    ctx.lineJoin = "round"

    const localStroke = Math.max(1.5, strokeWidth / scale)
    const eyeR = BASE_EYE_RADIUS * eyeScale

    const buildBodyPath = () => {
        ctx.beginPath()
        ctx.moveTo(-32, -2)
        ctx.bezierCurveTo(-48, 28, -32, 72, 10, 72)
        ctx.bezierCurveTo(36, 72, 48, 56, 52, 46)
        ctx.bezierCurveTo(46, 24, 38, 8, 32, -2)
        ctx.closePath()
    }

    const buildLeftWingPath = () => {
        ctx.beginPath()
        ctx.moveTo(-32, 2)
        ctx.bezierCurveTo(-48, 16, -47, 46, -26, 56)
        ctx.bezierCurveTo(-36, 38, -37, 18, -32, 2)
        ctx.closePath()
    }

    const buildRightWingPath = () => {
        ctx.beginPath()
        ctx.moveTo(31, 0)
        ctx.bezierCurveTo(44, 18, 56, 36, 68, 50)
        ctx.bezierCurveTo(44, 62, 14, 54, 8, 28)
        ctx.bezierCurveTo(5, 16, 8, 6, 12, 2)
    }

    drawSolidLeg(ctx, -11, 68, localStroke)
    drawSolidLeg(ctx, 25, 67, localStroke)

    if (showFill) {
        ctx.fillStyle = "rgb(0, 255, 0)"
        buildLeftWingPath()
        ctx.fill()
        buildBodyPath()
        ctx.fill()
    }

    ctx.strokeStyle = "rgb(255, 0, 0)"
    ctx.lineWidth = localStroke

    buildLeftWingPath()
    ctx.stroke()

    buildBodyPath()
    ctx.stroke()

    if (showFill) {
        ctx.fillStyle = "rgb(0, 255, 0)"
        buildRightWingPath()
        ctx.lineTo(31, 0)
        ctx.closePath()
        ctx.fill()
    }
    buildRightWingPath()
    ctx.stroke()

    if (showFill) {
        ctx.fillStyle = "rgb(0, 255, 0)"
        ctx.beginPath()
        ctx.arc(0, -42, 54, 0, Math.PI * 2)
        ctx.fill()
    }
    ctx.beginPath()
    ctx.arc(0, -42, 54, 0, Math.PI * 2)
    ctx.stroke()

    ctx.beginPath()
    ctx.arc(
        LEFT_EYE_LOCAL.x,
        LEFT_EYE_LOCAL.y,
        eyeR + localStroke * 0.35,
        0,
        Math.PI * 2
    )
    ctx.stroke()

    ctx.beginPath()
    ctx.arc(
        RIGHT_EYE_LOCAL.x,
        RIGHT_EYE_LOCAL.y,
        eyeR + localStroke * 0.35,
        0,
        Math.PI * 2
    )
    ctx.stroke()

    ctx.restore()
}

function drawBeakHalfMask(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    scale: number,
    strokeWidth: number,
    showFill: boolean,
    half: "upper" | "lower"
) {
    ctx.save()
    ctx.translate(cx, cy)
    ctx.scale(scale, scale)
    ctx.lineCap = "round"
    ctx.lineJoin = "round"

    const localStroke = Math.max(1.5, strokeWidth / scale)

    const buildHalfPath = () => {
        ctx.beginPath()
        if (half === "upper") {
            ctx.moveTo(-30, -20)
            ctx.quadraticCurveTo(-16, -33, -4, -22)
            ctx.quadraticCurveTo(-15, -21, -30, -20)
        } else {
            ctx.moveTo(-30, -20)
            ctx.quadraticCurveTo(-15, -21, -4, -22)
            ctx.quadraticCurveTo(-15, -11, -30, -20)
        }
        ctx.closePath()
    }

    if (showFill) {
        ctx.fillStyle = "rgb(0, 0, 255)"
        buildHalfPath()
        ctx.fill()
    }

    ctx.strokeStyle = "rgb(255, 0, 0)"
    ctx.lineWidth = localStroke
    buildHalfPath()
    ctx.stroke()

    ctx.restore()
}

function findPartnerFormBox(): HTMLElement | null {
    if (typeof document === "undefined") return null
    const formEl = document.querySelector('[class*="dtf-root-"] form')
    return (formEl?.parentElement as HTMLElement | null) ?? null
}

export default function DottedFollowChick(
    props: Partial<DottedFollowChickProps>
) {
    const {
        chickSize = 260,
        padding = 24,
        strokeWidth = 5,
        eyeScale = 1.0,
        pupilRatio = 0.55,
        showFill = true,
        verticalAlign = "bottom",
        horizontalAlign = "center",
        cloudSpeed = 12,
        cloudOpacity = 0.75,
        showGrass = true,
        grassWidthScale = 1.45,
        grassHeight = 28,
        grassOpacity = 0.75,
        grassEdgeFade = 28,
        mobileBreakpoint = 768,
        mobileLookDuration = 1.5,
        outlineColor = COLORS.inkPrimary,
        fillColor = COLORS.bgCanvas,
        beakColor = COLORS.inkPrimary,
        eyeColor = COLORS.inkPrimary,
        pupilColor = COLORS.bgDeep,
        showHighlight = true,
        trackMode = "window",
        trackingSpeed = 0.15,
        trackingRange = 250,
        enableBlink = true,
        blinkInterval = 3.5,
        walkSpeed = 420,
        hopHeight = 14,
        returnAfterDelivery = false,
        returnDelay = 2.0,
        density = 4,
        particleSize = 1.8,
        sizeByBrightness = false,
        glow = false,
        backgroundColor = "transparent",
        offsetX = 0,
        offsetY = 0,
        style,
        className,
    } = props

    const [isMobile, setIsMobile] = React.useState<boolean>(() => {
        if (typeof window === "undefined") return false
        return window.innerWidth <= mobileBreakpoint
    })
    const isMobileRef = React.useRef<boolean>(isMobile)
    isMobileRef.current = isMobile

    React.useEffect(() => {
        if (typeof window === "undefined") return
        const checkMobile = () => {
            const next = window.innerWidth <= mobileBreakpoint
            setIsMobile(next)
            isMobileRef.current = next
            if (next) {
                mousePosRef.current.active = false
            }
        }
        checkMobile()
        window.addEventListener("resize", checkMobile, { passive: true })
        return () => window.removeEventListener("resize", checkMobile)
    }, [mobileBreakpoint])

    const baseScale = Math.max(40, chickSize) / BOUNDS_HEIGHT
    const safePad = Math.max(0, padding) + strokeWidth + particleSize * 2
    const baseRequiredWidth = Math.ceil(BOUNDS_WIDTH * baseScale + safePad * 2)
    const baseRequiredHeight = Math.ceil(BOUNDS_HEIGHT * baseScale + safePad)

    const isWidthConstrained =
        !style || (style.width !== undefined && style.width !== "auto")
    const isHeightConstrained =
        !style || (style.height !== undefined && style.height !== "auto")

    const [canvasSize, setCanvasSize] = React.useState({
        width: baseRequiredWidth,
        height: baseRequiredHeight,
    })

    const [syncedBounds, setSyncedBounds] =
        React.useState<SyncedFormBounds | null>(null)
    const syncedBoundsRef = React.useRef<SyncedFormBounds | null>(null)
    syncedBoundsRef.current = syncedBounds

    const livePropsRef = React.useRef({
        strokeWidth,
        backgroundColor,
        glow,
        outlineColor,
        fillColor,
        beakColor,
        eyeColor,
        pupilColor,
        showFill,
        pupilRatio,
        particleSize,
        sizeByBrightness,
        showHighlight,
        trackingSpeed,
        trackingRange,
        enableBlink,
        blinkInterval,
        walkSpeed,
        hopHeight,
        returnAfterDelivery,
        returnDelay,
        verticalAlign,
        horizontalAlign,
        cloudSpeed,
        cloudOpacity,
        showGrass,
        grassWidthScale,
        grassHeight,
        grassOpacity,
        grassEdgeFade,
        mobileLookDuration,
    })
    livePropsRef.current = {
        strokeWidth,
        backgroundColor,
        glow,
        outlineColor,
        fillColor,
        beakColor,
        eyeColor,
        pupilColor,
        showFill,
        pupilRatio,
        particleSize,
        sizeByBrightness,
        showHighlight,
        trackingSpeed,
        trackingRange,
        enableBlink,
        blinkInterval,
        walkSpeed,
        hopHeight,
        returnAfterDelivery,
        returnDelay,
        verticalAlign,
        horizontalAlign,
        cloudSpeed,
        cloudOpacity,
        showGrass,
        grassWidthScale,
        grassHeight,
        grassOpacity,
        grassEdgeFade,
        mobileLookDuration,
    }

    const containerRef = React.useRef<HTMLDivElement>(null)
    const alignBoxRef = React.useRef<HTMLDivElement>(null)
    const actorRef = React.useRef<HTMLDivElement>(null)
    const canvasRef = React.useRef<HTMLCanvasElement>(null)
    const cloudCanvasRef = React.useRef<HTMLCanvasElement>(null)
    const grassCanvasRef = React.useRef<HTMLCanvasElement>(null)
    const carriedBallRef = React.useRef<HTMLDivElement>(null)

    const bgProbeRef = React.useRef<HTMLSpanElement>(null)
    const outlineProbeRef = React.useRef<HTMLSpanElement>(null)
    const fillProbeRef = React.useRef<HTMLSpanElement>(null)
    const beakProbeRef = React.useRef<HTMLSpanElement>(null)
    const eyeProbeRef = React.useRef<HTMLSpanElement>(null)
    const pupilProbeRef = React.useRef<HTMLSpanElement>(null)

    const glRef = React.useRef<WebGLRenderingContext | null>(null)
    const programRef = React.useRef<WebGLProgram | null>(null)
    const buffersRef = React.useRef<{
        origin: WebGLBuffer | null
        part: WebGLBuffer | null
    }>({ origin: null, part: null })

    const attribsRef = React.useRef<{ [key: string]: number }>({})
    const uniformsRef = React.useRef<{
        [key: string]: WebGLUniformLocation | null
    }>({})
    const particleCountRef = React.useRef<number>(0)
    const dimensionsRef = React.useRef<{ width: number; height: number }>({
        width: 0,
        height: 0,
    })

    const eyeGeoRef = React.useRef({
        leftCenter: { x: 0, y: 0 },
        rightCenter: { x: 0, y: 0 },
        beakHinge: { x: 0, y: 0 },
        beakTip: { x: 0, y: 0 },
        eyeRadius: 12,
    })

    const beakRef = React.useRef({
        upperAngle: 0,
        lowerAngle: 0,
    })

    const pupilsRef = React.useRef({
        leftCurrent: { x: 0, y: 0 },
        leftTarget: { x: 0, y: 0 },
        rightCurrent: { x: 0, y: 0 },
        rightTarget: { x: 0, y: 0 },
    })

    const blinkRef = React.useRef({
        isBlinking: false,
        blinkStart: 0,
        nextBlinkTime: performance.now() + 2000,
        value: 0,
    })

    const mousePosRef = React.useRef<{ x: number; y: number; active: boolean }>(
        {
            x: -9999,
            y: -9999,
            active: false,
        }
    )

    const deliveryRef = React.useRef<{
        phase: ChickPhase
        ballId: string
        ballPicked: boolean
        bendDeg: number
        mobileMode: boolean
        getBallRect: (() => DOMRect | null) | null
        ballColor: string
        ballSize: number
        baseLeft: number
        baseTop: number
        tx: number
        ty: number
        facing: -1 | 1
        walkCycle: number
        phaseStart: number
        lastTick: number
    }>({
        phase: "idle",
        ballId: "",
        ballPicked: false,
        bendDeg: -45,
        mobileMode: false,
        getBallRect: null,
        ballColor: COLORS.inkSecondary,
        ballSize: 18,
        baseLeft: 0,
        baseTop: 0,
        tx: 0,
        ty: 0,
        facing: -1,
        walkCycle: 0,
        phaseStart: 0,
        lastTick: 0,
    })

    const isRunningRef = React.useRef<boolean>(false)
    const isInViewportRef = React.useRef<boolean>(false)
    const isTabActiveRef = React.useRef<boolean>(true)
    const animFrameIdRef = React.useRef<number | null>(null)
    const blinkWakeTimeoutRef = React.useRef<number | null>(null)
    const returnTimeoutRef = React.useRef<number | null>(null)
    const mobileLookResetTimeoutRef = React.useRef<number | null>(null)

    const renderFrame = React.useCallback(() => {
        const gl = glRef.current
        const program = programRef.current
        const count = particleCountRef.current
        const { width, height } = dimensionsRef.current
        if (!gl || !program || count === 0 || width <= 0 || height <= 0) return

        const lp = livePropsRef.current

        gl.useProgram(program)
        const dpr = Math.min(window.devicePixelRatio || 1, 2)
        gl.viewport(0, 0, Math.round(width * dpr), Math.round(height * dpr))

        const isWalking = deliveryRef.current.phase !== "idle"
        if (isWalking) {
            gl.clearColor(0, 0, 0, 0)
        } else {
            const [bgR, bgG, bgB, bgA] = parseToRgbNorm(
                resolveLiveColor(
                    lp.backgroundColor,
                    bgProbeRef.current,
                    "transparent"
                )
            )
            gl.clearColor(bgR, bgG, bgB, bgA)
        }
        gl.clear(gl.COLOR_BUFFER_BIT)

        if (lp.glow) {
            gl.blendFunc(gl.SRC_ALPHA, gl.ONE)
        } else {
            gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
        }

        const [oR, oG, oB, oA] = parseToRgbNorm(
            resolveLiveColor(
                lp.outlineColor,
                outlineProbeRef.current,
                COLORS.inkPrimary
            )
        )
        const [fR, fG, fB, fA] = parseToRgbNorm(
            resolveLiveColor(lp.fillColor, fillProbeRef.current, COLORS.bgCanvas)
        )
        const [bR, bG, bB, bA] = parseToRgbNorm(
            resolveLiveColor(lp.beakColor, beakProbeRef.current, COLORS.inkPrimary)
        )
        const [eR, eG, eB, eA] = parseToRgbNorm(
            resolveLiveColor(lp.eyeColor, eyeProbeRef.current, COLORS.inkPrimary)
        )
        const [pR, pG, pB, pA] = parseToRgbNorm(
            resolveLiveColor(lp.pupilColor, pupilProbeRef.current, COLORS.bgDeep)
        )

        const eyeRadius = eyeGeoRef.current.eyeRadius
        const clampedPupilRadius = Math.max(
            2,
            Math.min(eyeRadius - 1.5, eyeRadius * lp.pupilRatio)
        )

        const u = uniformsRef.current
        gl.uniform2f(u.u_resolution, width, height)
        gl.uniform2f(
            u.u_left_eye_center,
            eyeGeoRef.current.leftCenter.x,
            eyeGeoRef.current.leftCenter.y
        )
        gl.uniform2f(
            u.u_right_eye_center,
            eyeGeoRef.current.rightCenter.x,
            eyeGeoRef.current.rightCenter.y
        )
        gl.uniform2f(
            u.u_left_pupil,
            pupilsRef.current.leftCurrent.x,
            pupilsRef.current.leftCurrent.y
        )
        gl.uniform2f(
            u.u_right_pupil,
            pupilsRef.current.rightCurrent.x,
            pupilsRef.current.rightCurrent.y
        )
        gl.uniform2f(
            u.u_beak_hinge,
            eyeGeoRef.current.beakHinge.x,
            eyeGeoRef.current.beakHinge.y
        )
        gl.uniform1f(u.u_beak_upper_angle, beakRef.current.upperAngle)
        gl.uniform1f(u.u_beak_lower_angle, beakRef.current.lowerAngle)
        gl.uniform1f(u.u_eye_radius, eyeRadius)
        gl.uniform1f(u.u_pupil_radius, clampedPupilRadius)
        gl.uniform1f(u.u_blink, blinkRef.current.value)
        gl.uniform1f(u.u_particle_size, lp.particleSize)
        gl.uniform1f(u.u_size_by_brightness, lp.sizeByBrightness ? 1.0 : 0.0)
        gl.uniform1f(u.u_dpr, dpr)
        gl.uniform4f(u.u_outline_color, oR, oG, oB, oA)
        gl.uniform4f(u.u_fill_color, fR, fG, fB, lp.showFill ? fA : 0.0)
        gl.uniform4f(u.u_beak_color, bR, bG, bB, lp.showFill ? bA : 0.0)
        gl.uniform4f(u.u_eye_color, eR, eG, eB, eA)
        gl.uniform4f(u.u_pupil_color, pR, pG, pB, pA)
        gl.uniform1f(u.u_show_highlight, lp.showHighlight ? 1.0 : 0.0)

        const attribs = attribsRef.current
        const buffers = buffersRef.current

        gl.bindBuffer(gl.ARRAY_BUFFER, buffers.origin)
        gl.enableVertexAttribArray(attribs.a_origin)
        gl.vertexAttribPointer(attribs.a_origin, 2, gl.FLOAT, false, 0, 0)

        gl.bindBuffer(gl.ARRAY_BUFFER, buffers.part)
        gl.enableVertexAttribArray(attribs.a_part)
        gl.vertexAttribPointer(attribs.a_part, 1, gl.FLOAT, false, 0, 0)

        gl.drawArrays(gl.POINTS, 0, count)
    }, [])

    const rebuildGrid = React.useCallback(
        (width: number, height: number, effectiveScale: number) => {
            const gl = glRef.current
            if (!gl || width <= 0 || height <= 0) return

            const edgeMargin = particleSize
            const cx =
                width / 2 -
                BOUNDS_CENTER_X * effectiveScale +
                (offsetX / 100) * width

            let cy: number
            if (verticalAlign === "top") {
                cy =
                    edgeMargin -
                    BOUNDS.minY * effectiveScale +
                    (offsetY / 100) * height
            } else if (verticalAlign === "center") {
                cy = height / 2 + (offsetY / 100) * height
            } else {
                cy =
                    height -
                    edgeMargin -
                    BOUNDS.maxY * effectiveScale +
                    (offsetY / 100) * height
            }

            const leftEyeX = cx + LEFT_EYE_LOCAL.x * effectiveScale
            const leftEyeY = cy + LEFT_EYE_LOCAL.y * effectiveScale
            const rightEyeX = cx + RIGHT_EYE_LOCAL.x * effectiveScale
            const rightEyeY = cy + RIGHT_EYE_LOCAL.y * effectiveScale
            const beakHingeX = cx + BEAK_HINGE_LOCAL.x * effectiveScale
            const beakHingeY = cy + BEAK_HINGE_LOCAL.y * effectiveScale
            const beakX = cx + BEAK_TIP_LOCAL.x * effectiveScale
            const beakY = cy + BEAK_TIP_LOCAL.y * effectiveScale
            const eyeRadius = Math.max(
                4,
                BASE_EYE_RADIUS * eyeScale * effectiveScale
            )

            eyeGeoRef.current = {
                leftCenter: { x: leftEyeX, y: leftEyeY },
                rightCenter: { x: rightEyeX, y: rightEyeY },
                beakHinge: { x: beakHingeX, y: beakHingeY },
                beakTip: { x: beakX, y: beakY },
                eyeRadius,
            }

            pupilsRef.current.leftCurrent = { x: leftEyeX, y: leftEyeY }
            pupilsRef.current.leftTarget = { x: leftEyeX, y: leftEyeY }
            pupilsRef.current.rightCurrent = { x: rightEyeX, y: rightEyeY }
            pupilsRef.current.rightTarget = { x: rightEyeX, y: rightEyeY }

            const offscreen = document.createElement("canvas")
            offscreen.width = Math.ceil(width)
            offscreen.height = Math.ceil(height)
            const ctx = offscreen.getContext("2d", {
                willReadFrequently: true,
            })
            if (!ctx) return

            drawChickMask(
                ctx,
                cx,
                cy,
                effectiveScale,
                strokeWidth,
                eyeScale,
                showFill
            )

            const imgData = ctx.getImageData(
                0,
                0,
                offscreen.width,
                offscreen.height
            ).data

            const step = Math.max(2, Math.round(density))
            const originList: number[] = []
            const partList: number[] = []

            for (let y = 0; y < offscreen.height; y += step) {
                for (let x = 0; x < offscreen.width; x += step) {
                    if (Math.hypot(x - leftEyeX, y - leftEyeY) <= eyeRadius) {
                        originList.push(x, y)
                        partList.push(3.0)
                        continue
                    }
                    if (Math.hypot(x - rightEyeX, y - rightEyeY) <= eyeRadius) {
                        originList.push(x, y)
                        partList.push(4.0)
                        continue
                    }

                    const idx = (y * offscreen.width + x) * 4
                    const a = imgData[idx + 3]
                    if (a < 100) continue

                    const r = imgData[idx]
                    const g = imgData[idx + 1]
                    const b = imgData[idx + 2]

                    if (r >= g && r >= b && r > 90) {
                        originList.push(x, y)
                        partList.push(0.0)
                    } else if (b > g && b > 90) {
                        if (showFill) {
                            originList.push(x, y)
                            partList.push(2.0)
                        }
                    } else if (g > 90 && showFill) {
                        originList.push(x, y)
                        partList.push(1.0)
                    }
                }
            }

            const sampleBeakHalf = (
                half: "upper" | "lower",
                outlinePart: number,
                fillPart: number
            ) => {
                ctx.clearRect(0, 0, offscreen.width, offscreen.height)
                drawBeakHalfMask(
                    ctx,
                    cx,
                    cy,
                    effectiveScale,
                    strokeWidth,
                    showFill,
                    half
                )
                const halfData = ctx.getImageData(
                    0,
                    0,
                    offscreen.width,
                    offscreen.height
                ).data
                for (let y = 0; y < offscreen.height; y += step) {
                    for (let x = 0; x < offscreen.width; x += step) {
                        const idx = (y * offscreen.width + x) * 4
                        if (halfData[idx + 3] < 100) continue
                        const r = halfData[idx]
                        const b = halfData[idx + 2]
                        if (r >= b && r > 90) {
                            originList.push(x, y)
                            partList.push(outlinePart)
                        } else if (b > 90 && showFill) {
                            originList.push(x, y)
                            partList.push(fillPart)
                        }
                    }
                }
            }

            sampleBeakHalf("upper", 7.0, 8.0)
            sampleBeakHalf("lower", 9.0, 10.0)

            originList.push(leftEyeX, leftEyeY)
            partList.push(5.0)
            originList.push(rightEyeX, rightEyeY)
            partList.push(6.0)

            const count = originList.length / 2
            particleCountRef.current = count
            if (count === 0) return

            const buffers = buffersRef.current
            gl.bindBuffer(gl.ARRAY_BUFFER, buffers.origin)
            gl.bufferData(
                gl.ARRAY_BUFFER,
                new Float32Array(originList),
                gl.STATIC_DRAW
            )

            gl.bindBuffer(gl.ARRAY_BUFFER, buffers.part)
            gl.bufferData(
                gl.ARRAY_BUFFER,
                new Float32Array(partList),
                gl.STATIC_DRAW
            )

            renderFrame()
        },
        [
            strokeWidth,
            particleSize,
            eyeScale,
            showFill,
            density,
            offsetX,
            offsetY,
            verticalAlign,
            renderFrame,
        ]
    )

    const applyActorTransform = React.useCallback(
        (
            tx: number,
            ty: number,
            facing: -1 | 1,
            tiltDeg: number,
            visible: boolean
        ) => {
            const actor = actorRef.current
            if (!actor) return
            const scaleX = facing === 1 ? -1 : 1
            actor.style.opacity = visible ? "1" : "0"
            actor.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) scaleX(${scaleX}) rotate(${tiltDeg.toFixed(2)}deg)`
        },
        []
    )

    const setCarriedBallVisible = React.useCallback(
        (visible: boolean, color?: string, size?: number) => {
            const el = carriedBallRef.current
            if (!el) return
            if (!visible) {
                el.style.display = "none"
                return
            }
            const s = size ?? deliveryRef.current.ballSize
            const { beakHinge, beakTip } = eyeGeoRef.current
            const { gripCenter } = calcBeakGripMetrics(
                beakHinge,
                beakTip,
                s,
                livePropsRef.current.strokeWidth
            )
            el.style.display = "block"
            el.style.width = `${s}px`
            el.style.height = `${s}px`
            el.style.backgroundColor = color ?? deliveryRef.current.ballColor
            el.style.left = `${gripCenter.x - s / 2}px`
            el.style.top = `${gripCenter.y - s / 2}px`
        },
        []
    )

    const getRestingPosition = React.useCallback(() => {
        const rect =
            alignBoxRef.current?.getBoundingClientRect() ??
            containerRef.current?.getBoundingClientRect()
        const { width, height } = dimensionsRef.current
        if (!rect) return null

        const { horizontalAlign: hAlign, verticalAlign: vAlign } =
            livePropsRef.current

        let left = rect.left + (rect.width - width) / 2
        if (hAlign === "left") left = rect.left
        else if (hAlign === "right") left = rect.right - width

        let top = rect.bottom - height
        if (vAlign === "top") top = rect.top
        else if (vAlign === "center")
            top = rect.top + (rect.height - height) / 2

        return { left, top }
    }, [])

    const startLoop = React.useCallback(() => {
        if (blinkWakeTimeoutRef.current !== null) {
            window.clearTimeout(blinkWakeTimeoutRef.current)
            blinkWakeTimeoutRef.current = null
        }
        if (
            deliveryRef.current.phase === "idle" &&
            (!isInViewportRef.current || !isTabActiveRef.current)
        ) {
            return
        }
        if (isRunningRef.current) return
        isRunningRef.current = true
        deliveryRef.current.lastTick = performance.now()

        const tick = (now: number) => {
            const d = deliveryRef.current
            const lp = livePropsRef.current
            const dt = Math.min(
                0.05,
                Math.max(0.001, (now - d.lastTick) / 1000)
            )
            d.lastTick = now

            const { width, height } = dimensionsRef.current
            const { leftCenter, rightCenter, beakHinge, beakTip, eyeRadius } =
                eyeGeoRef.current
            const beakGrip = calcBeakGripMetrics(
                beakHinge,
                beakTip,
                d.ballSize,
                lp.strokeWidth
            )

            let lookTarget: { x: number; y: number } | null = null

            if (d.phase === "approaching") {
                const ballRect = d.getBallRect?.()
                if (!ballRect) {
                    d.phase = "idle"
                    beakRef.current.upperAngle = 0
                    beakRef.current.lowerAngle = 0
                    const actor = actorRef.current
                    if (actor) {
                        actor.style.position = "relative"
                        actor.style.left = ""
                        actor.style.top = ""
                        actor.style.width = ""
                        actor.style.height = ""
                        actor.style.zIndex = "1"
                        actor.style.pointerEvents = ""
                        actor.style.transform = ""
                    }
                } else if (d.mobileMode) {
                    const ballCx = ballRect.left + ballRect.width / 2
                    const ballCy = ballRect.top + ballRect.height / 2

                    const currentCenterX = d.baseLeft + d.tx + width / 2
                    d.facing = ballCx > currentCenterX ? 1 : -1

                    const beakLocalX =
                        d.facing === 1
                            ? width - beakGrip.gripCenter.x
                            : beakGrip.gripCenter.x
                    const targetTx = ballCx - d.baseLeft - beakLocalX
                    const targetTy = ballCy - d.baseTop - beakGrip.gripCenter.y

                    const dx = targetTx - d.tx
                    const dy = targetTy - d.ty
                    const dist = Math.hypot(dx, dy)
                    const stepDist = Math.max(80, lp.walkSpeed) * dt

                    const worldXInActor = ballCx - (d.baseLeft + d.tx)
                    lookTarget = {
                        x:
                            d.facing === 1
                                ? width - worldXInActor
                                : worldXInActor,
                        y: ballCy - (d.baseTop + d.ty),
                    }

                    const approachOpen = smoothstep01(1 - dist / 120)
                    beakRef.current.upperAngle =
                        beakGrip.wideUpper * approachOpen
                    beakRef.current.lowerAngle =
                        beakGrip.wideLower * approachOpen

                    if (dist <= stepDist + 4) {
                        d.tx = targetTx
                        d.ty = targetTy
                        d.phase = "pickup"
                        d.phaseStart = now
                        d.ballPicked = true
                        d.walkCycle = 0
                        beakRef.current.upperAngle = beakGrip.wideUpper
                        beakRef.current.lowerAngle = beakGrip.wideLower

                        window.dispatchEvent(
                            new CustomEvent("chick-form:ball-picked", {
                                detail: { ballId: d.ballId },
                            })
                        )
                        setCarriedBallVisible(true, d.ballColor, d.ballSize)
                        applyActorTransform(d.tx, d.ty, d.facing, -10, true)
                    } else {
                        d.tx += (dx / dist) * stepDist
                        d.ty += (dy / dist) * stepDist
                        d.walkCycle += dt * 14
                        const hopY =
                            -Math.abs(Math.sin(d.walkCycle)) * lp.hopHeight
                        const tilt = Math.sin(d.walkCycle) * 5
                        applyActorTransform(
                            d.tx,
                            d.ty + hopY,
                            d.facing,
                            tilt,
                            true
                        )
                    }
                } else {
                    const ballCx = ballRect.left + ballRect.width / 2
                    const ballCy = ballRect.top + ballRect.height / 2

                    const currentCenterX = d.baseLeft + d.tx + width / 2
                    d.facing = ballCx > currentCenterX ? 1 : -1

                    const bendDeg = calcDesktopBendDeg(
                        ballCy,
                        d.baseTop,
                        width,
                        height,
                        beakGrip.gripCenter
                    )
                    d.bendDeg = bendDeg

                    const rad = (bendDeg * Math.PI) / 180
                    const vx = beakGrip.gripCenter.x - width / 2
                    const vy = beakGrip.gripCenter.y - height
                    const rx = vx * Math.cos(rad) - vy * Math.sin(rad)
                    const scaleX = d.facing === 1 ? -1 : 1
                    const bentBeakLocalX = width / 2 + scaleX * rx

                    const targetTx = ballCx - d.baseLeft - bentBeakLocalX
                    const dx = targetTx - d.tx
                    const dist = Math.abs(dx)
                    const stepDist = Math.max(80, lp.walkSpeed) * dt

                    const worldXInActor = ballCx - (d.baseLeft + d.tx)
                    lookTarget = {
                        x:
                            d.facing === 1
                                ? width - worldXInActor
                                : worldXInActor,
                        y: ballCy - d.baseTop,
                    }

                    const approachOpen = smoothstep01(1 - dist / 100) * 0.45
                    beakRef.current.upperAngle =
                        beakGrip.wideUpper * approachOpen
                    beakRef.current.lowerAngle =
                        beakGrip.wideLower * approachOpen

                    if (dist <= stepDist + 4) {
                        d.tx = targetTx
                        d.ty = 0
                        d.phase = "pickup"
                        d.phaseStart = now
                        d.ballPicked = false
                        d.walkCycle = 0
                        beakRef.current.upperAngle = beakGrip.wideUpper * 0.45
                        beakRef.current.lowerAngle = beakGrip.wideLower * 0.45
                        applyActorTransform(d.tx, 0, d.facing, 0, true)
                    } else {
                        d.tx += Math.sign(dx) * stepDist
                        d.ty = 0
                        d.walkCycle += dt * 14
                        const hopY =
                            -Math.abs(Math.sin(d.walkCycle)) * lp.hopHeight
                        const tilt = Math.sin(d.walkCycle) * 5
                        applyActorTransform(d.tx, hopY, d.facing, tilt, true)
                    }
                }
            } else if (d.phase === "pickup") {
                if (d.mobileMode) {
                    const elapsed = now - d.phaseStart
                    const t = Math.min(1, elapsed / 240)
                    const clampT = smoothstep01(t / 0.35)
                    beakRef.current.upperAngle =
                        beakGrip.wideUpper +
                        (beakGrip.gripUpper - beakGrip.wideUpper) * clampT
                    beakRef.current.lowerAngle =
                        beakGrip.wideLower +
                        (beakGrip.gripLower - beakGrip.wideLower) * clampT

                    const nodTilt = -10 * Math.sin(t * Math.PI)
                    lookTarget = { x: beakTip.x, y: beakTip.y }
                    applyActorTransform(d.tx, d.ty, d.facing, nodTilt, true)

                    if (elapsed >= 240) {
                        beakRef.current.upperAngle = beakGrip.gripUpper
                        beakRef.current.lowerAngle = beakGrip.gripLower
                        d.phase = "exiting"
                        d.facing = 1
                        d.walkCycle = 0
                    }
                } else {
                    const duration = 460
                    const elapsed = now - d.phaseStart
                    const t = Math.min(1, elapsed / duration)

                    if (t < 0.4) {
                        const openT = smoothstep01(t / 0.4)
                        const scale = 0.45 + 0.55 * openT
                        beakRef.current.upperAngle = beakGrip.wideUpper * scale
                        beakRef.current.lowerAngle = beakGrip.wideLower * scale
                    } else if (t < 0.56) {
                        const clampT = smoothstep01((t - 0.4) / 0.16)
                        beakRef.current.upperAngle =
                            beakGrip.wideUpper +
                            (beakGrip.gripUpper - beakGrip.wideUpper) * clampT
                        beakRef.current.lowerAngle =
                            beakGrip.wideLower +
                            (beakGrip.gripLower - beakGrip.wideLower) * clampT
                    } else {
                        beakRef.current.upperAngle = beakGrip.gripUpper
                        beakRef.current.lowerAngle = beakGrip.gripLower
                    }

                    const bendAngle = d.bendDeg * Math.sin(t * Math.PI)
                    lookTarget = { x: beakTip.x, y: beakTip.y + 40 }

                    if (!d.ballPicked && t >= 0.5) {
                        d.ballPicked = true
                        window.dispatchEvent(
                            new CustomEvent("chick-form:ball-picked", {
                                detail: { ballId: d.ballId },
                            })
                        )
                        setCarriedBallVisible(true, d.ballColor, d.ballSize)
                    }

                    applyActorTransform(d.tx, 0, d.facing, bendAngle, true)

                    if (elapsed >= duration) {
                        beakRef.current.upperAngle = beakGrip.gripUpper
                        beakRef.current.lowerAngle = beakGrip.gripLower
                        d.phase = "exiting"
                        d.ty = 0
                        d.facing = 1
                        d.walkCycle = 0
                    }
                }
            } else if (d.phase === "exiting") {
                beakRef.current.upperAngle = beakGrip.gripUpper
                beakRef.current.lowerAngle = beakGrip.gripLower
                const speed = Math.max(100, lp.walkSpeed) * 1.1
                d.tx += speed * dt
                if (!d.mobileMode) d.ty = 0
                d.walkCycle += dt * 16
                const hopY = -Math.abs(Math.sin(d.walkCycle)) * lp.hopHeight
                const tilt = Math.sin(d.walkCycle) * 6
                lookTarget = { x: -240, y: leftCenter.y }
                applyActorTransform(d.tx, d.ty + hopY, 1, tilt, true)

                const worldLeft = d.baseLeft + d.tx
                if (worldLeft > window.innerWidth + width + 80) {
                    d.phase = "gone"
                    beakRef.current.upperAngle = 0
                    beakRef.current.lowerAngle = 0
                    setCarriedBallVisible(false)
                    applyActorTransform(d.tx, d.ty, 1, 0, false)

                    window.dispatchEvent(
                        new CustomEvent("chick-form:delivered", {
                            detail: { ballId: d.ballId },
                        })
                    )

                    if (lp.returnAfterDelivery) {
                        returnTimeoutRef.current = window.setTimeout(
                            () => {
                                const rest = getRestingPosition()
                                if (rest) {
                                    d.baseLeft = rest.left
                                    d.baseTop = rest.top
                                    if (actorRef.current) {
                                        actorRef.current.style.left = `${rest.left}px`
                                        actorRef.current.style.top = `${rest.top}px`
                                    }
                                }
                                d.tx =
                                    window.innerWidth - d.baseLeft + width + 40
                                d.ty = 0
                                d.facing = -1
                                d.walkCycle = 0
                                d.phase = "returning"
                                beakRef.current.upperAngle = 0
                                beakRef.current.lowerAngle = 0
                                startLoop()
                            },
                            Math.max(0.5, lp.returnDelay) * 1000
                        )
                    }
                }
            } else if (d.phase === "returning") {
                beakRef.current.upperAngle = 0
                beakRef.current.lowerAngle = 0
                const speed = Math.max(100, lp.walkSpeed)
                const dist = Math.hypot(d.tx, d.ty)
                const stepDist = speed * dt
                lookTarget = { x: -200, y: leftCenter.y }

                if (dist <= stepDist + 2) {
                    d.tx = 0
                    d.ty = 0
                    d.facing = -1
                    d.phase = "idle"
                    const actor = actorRef.current
                    if (actor) {
                        actor.style.position = "relative"
                        actor.style.left = ""
                        actor.style.top = ""
                        actor.style.width = ""
                        actor.style.height = ""
                        actor.style.zIndex = "1"
                        actor.style.pointerEvents = ""
                        actor.style.transform = ""
                        actor.style.opacity = "1"
                    }
                } else {
                    d.tx -= (d.tx / dist) * stepDist
                    d.ty -= (d.ty / dist) * stepDist
                    d.walkCycle += dt * 14
                    const hopY = -Math.abs(Math.sin(d.walkCycle)) * lp.hopHeight
                    const tilt = Math.sin(d.walkCycle) * 5
                    applyActorTransform(d.tx, d.ty + hopY, -1, tilt, true)
                }
            }

            const pupilRadius = Math.max(
                2,
                Math.min(eyeRadius - 1.5, eyeRadius * lp.pupilRatio)
            )
            const maxPupilOffset = Math.max(0, eyeRadius - pupilRadius)
            const activeTarget = lookTarget
                ? { x: lookTarget.x, y: lookTarget.y, active: true }
                : mousePosRef.current

            if (activeTarget.active) {
                const dxL = activeTarget.x - leftCenter.x
                const dyL = activeTarget.y - leftCenter.y
                const distL = Math.hypot(dxL, dyL)
                const angleL = Math.atan2(dyL, dxL)
                const travelL = Math.min(
                    maxPupilOffset,
                    (distL / Math.max(20, lp.trackingRange)) * maxPupilOffset
                )
                pupilsRef.current.leftTarget.x =
                    leftCenter.x + Math.cos(angleL) * travelL
                pupilsRef.current.leftTarget.y =
                    leftCenter.y + Math.sin(angleL) * travelL

                const dxR = activeTarget.x - rightCenter.x
                const dyR = activeTarget.y - rightCenter.y
                const distR = Math.hypot(dxR, dyR)
                const angleR = Math.atan2(dyR, dxR)
                const travelR = Math.min(
                    maxPupilOffset,
                    (distR / Math.max(20, lp.trackingRange)) * maxPupilOffset
                )
                pupilsRef.current.rightTarget.x =
                    rightCenter.x + Math.cos(angleR) * travelR
                pupilsRef.current.rightTarget.y =
                    rightCenter.y + Math.sin(angleR) * travelR
            } else {
                pupilsRef.current.leftTarget.x = leftCenter.x
                pupilsRef.current.leftTarget.y = leftCenter.y
                pupilsRef.current.rightTarget.x = rightCenter.x
                pupilsRef.current.rightTarget.y = rightCenter.y
            }

            const speed = Math.max(0.01, Math.min(0.5, lp.trackingSpeed))
            const p = pupilsRef.current
            p.leftCurrent.x += (p.leftTarget.x - p.leftCurrent.x) * speed
            p.leftCurrent.y += (p.leftTarget.y - p.leftCurrent.y) * speed
            p.rightCurrent.x += (p.rightTarget.x - p.rightCurrent.x) * speed
            p.rightCurrent.y += (p.rightTarget.y - p.rightCurrent.y) * speed

            const b = blinkRef.current
            if (lp.enableBlink && d.phase !== "gone") {
                if (!b.isBlinking && now >= b.nextBlinkTime) {
                    b.isBlinking = true
                    b.blinkStart = now
                    b.nextBlinkTime =
                        now + lp.blinkInterval * 1000 + Math.random() * 1200
                }
                if (b.isBlinking) {
                    const elapsed = now - b.blinkStart
                    const duration = 160
                    if (elapsed >= duration) {
                        b.isBlinking = false
                        b.value = 0
                    } else {
                        b.value = Math.sin((elapsed / duration) * Math.PI)
                    }
                }
            } else {
                b.isBlinking = false
                b.value = 0
            }

            if (d.phase !== "gone") {
                renderFrame()
            }

            const diffL = Math.hypot(
                p.leftTarget.x - p.leftCurrent.x,
                p.leftTarget.y - p.leftCurrent.y
            )
            const diffR = Math.hypot(
                p.rightTarget.x - p.rightCurrent.x,
                p.rightTarget.y - p.rightCurrent.y
            )
            const isIdle =
                (d.phase === "idle" &&
                    !mousePosRef.current.active &&
                    diffL < 0.15 &&
                    diffR < 0.15 &&
                    !b.isBlinking) ||
                d.phase === "gone"

            if (isIdle) {
                isRunningRef.current = false
                animFrameIdRef.current = null
                if (lp.enableBlink && d.phase === "idle") {
                    const waitMs = Math.max(100, b.nextBlinkTime - now)
                    blinkWakeTimeoutRef.current = window.setTimeout(() => {
                        startLoop()
                    }, waitMs)
                }
                return
            }

            animFrameIdRef.current = requestAnimationFrame(tick)
        }

        animFrameIdRef.current = requestAnimationFrame(tick)
    }, [
        renderFrame,
        applyActorTransform,
        setCarriedBallVisible,
        getRestingPosition,
    ])

    // 0. Синхронизация вертикального диапазона с DesignTaskForm
    React.useEffect(() => {
        const container = containerRef.current
        if (!container) return

        let observedFormBox: HTMLElement | null = null
        let formRo: ResizeObserver | null = null
        let domMo: MutationObserver | null = null
        let rafId: number | null = null

        const sync = () => {
            const formBox = findPartnerFormBox()
            if (!formBox) {
                setSyncedBounds((prev) => (prev === null ? prev : null))
                return
            }

            if (formBox !== observedFormBox) {
                if (formRo) formRo.disconnect()
                observedFormBox = formBox
                formRo = new ResizeObserver(sync)
                formRo.observe(formBox)
                if (domMo) {
                    domMo.disconnect()
                    domMo = null
                }
            }

            const containerRect = container.getBoundingClientRect()
            const formRect = formBox.getBoundingClientRect()
            if (formRect.height <= 0 || containerRect.width <= 0) return

            const isSideBySide =
                containerRect.left >= formRect.right - 24 ||
                containerRect.right <= formRect.left + 24

            if (!isSideBySide) {
                setSyncedBounds((prev) => (prev === null ? prev : null))
                return
            }

            const nextHeight = Math.round(formRect.height)
            const nextOffsetTop = Math.round(formRect.top - containerRect.top)

            setSyncedBounds((prev) => {
                if (
                    prev &&
                    Math.abs(prev.height - nextHeight) <= 1 &&
                    Math.abs(prev.offsetTop - nextOffsetTop) <= 1
                ) {
                    return prev
                }
                return { height: nextHeight, offsetTop: nextOffsetTop }
            })
        }

        const containerRo = new ResizeObserver(sync)
        containerRo.observe(container)

        sync()
        rafId = requestAnimationFrame(sync)

        if (!observedFormBox && typeof MutationObserver !== "undefined") {
            domMo = new MutationObserver(sync)
            domMo.observe(document.body, { childList: true, subtree: true })
        }

        window.addEventListener("resize", sync, { passive: true })

        let cancelled = false
        if (typeof document !== "undefined" && document.fonts?.ready) {
            document.fonts.ready.then(() => {
                if (!cancelled) sync()
            })
        }

        return () => {
            cancelled = true
            if (rafId !== null) cancelAnimationFrame(rafId)
            containerRo.disconnect()
            if (formRo) formRo.disconnect()
            if (domMo) domMo.disconnect()
            window.removeEventListener("resize", sync)
        }
    }, [])

    // 1. Однократная инициализация WebGL
    React.useEffect(() => {
        const canvas = canvasRef.current
        if (!canvas) return

        const gl = canvas.getContext("webgl", {
            alpha: true,
            antialias: true,
            preserveDrawingBuffer: true,
            powerPreference: "high-performance",
            depth: false,
        })
        if (!gl) return
        glRef.current = gl

        const vs = createShader(gl, gl.VERTEX_SHADER, VS_SOURCE)
        const fs = createShader(gl, gl.FRAGMENT_SHADER, FS_SOURCE)
        if (!vs || !fs) return

        const program = gl.createProgram()
        if (!program) return
        gl.attachShader(program, vs)
        gl.attachShader(program, fs)
        gl.linkProgram(program)

        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
            gl.deleteProgram(program)
            return
        }
        programRef.current = program
        gl.useProgram(program)

        attribsRef.current = {
            a_origin: gl.getAttribLocation(program, "a_origin"),
            a_part: gl.getAttribLocation(program, "a_part"),
        }

        uniformsRef.current = {
            u_resolution: gl.getUniformLocation(program, "u_resolution"),
            u_left_eye_center: gl.getUniformLocation(
                program,
                "u_left_eye_center"
            ),
            u_right_eye_center: gl.getUniformLocation(
                program,
                "u_right_eye_center"
            ),
            u_left_pupil: gl.getUniformLocation(program, "u_left_pupil"),
            u_right_pupil: gl.getUniformLocation(program, "u_right_pupil"),
            u_beak_hinge: gl.getUniformLocation(program, "u_beak_hinge"),
            u_beak_upper_angle: gl.getUniformLocation(
                program,
                "u_beak_upper_angle"
            ),
            u_beak_lower_angle: gl.getUniformLocation(
                program,
                "u_beak_lower_angle"
            ),
            u_eye_radius: gl.getUniformLocation(program, "u_eye_radius"),
            u_pupil_radius: gl.getUniformLocation(program, "u_pupil_radius"),
            u_blink: gl.getUniformLocation(program, "u_blink"),
            u_particle_size: gl.getUniformLocation(program, "u_particle_size"),
            u_size_by_brightness: gl.getUniformLocation(
                program,
                "u_size_by_brightness"
            ),
            u_dpr: gl.getUniformLocation(program, "u_dpr"),
            u_outline_color: gl.getUniformLocation(program, "u_outline_color"),
            u_fill_color: gl.getUniformLocation(program, "u_fill_color"),
            u_beak_color: gl.getUniformLocation(program, "u_beak_color"),
            u_eye_color: gl.getUniformLocation(program, "u_eye_color"),
            u_pupil_color: gl.getUniformLocation(program, "u_pupil_color"),
            u_show_highlight: gl.getUniformLocation(
                program,
                "u_show_highlight"
            ),
        }

        const originBuf = gl.createBuffer()
        const partBuf = gl.createBuffer()
        buffersRef.current = { origin: originBuf, part: partBuf }
        gl.enable(gl.BLEND)

        return () => {
            if (originBuf) gl.deleteBuffer(originBuf)
            if (partBuf) gl.deleteBuffer(partBuf)
            gl.deleteProgram(program)
            gl.deleteShader(vs)
            gl.deleteShader(fs)
            glRef.current = null
            programRef.current = null
        }
    }, [])

    // 2. Перерисовка при смене цветов/стилей
    React.useEffect(() => {
        renderFrame()
    }, [
        backgroundColor,
        glow,
        outlineColor,
        fillColor,
        beakColor,
        eyeColor,
        pupilColor,
        showFill,
        pupilRatio,
        particleSize,
        sizeByBrightness,
        showHighlight,
        renderFrame,
    ])

    // 3. Отслеживание смены темы
    React.useEffect(() => {
        if (typeof MutationObserver === "undefined") return
        const mo = new MutationObserver(() => {
            renderFrame()
        })
        mo.observe(document.documentElement, {
            attributes: true,
            attributeFilter: ["class", "style", "data-theme"],
        })
        return () => mo.disconnect()
    }, [renderFrame])

    // 4. Подписка на событие появления шарика от формы
    React.useEffect(() => {
        const handleBallReady = (e: Event) => {
            const detail = (e as CustomEvent<ChickBallEventDetail>).detail
            if (!detail) return

            const actor = actorRef.current
            const canvas = canvasRef.current
            if (!actor || !canvas) return

            detail.onAck?.()

            if (returnTimeoutRef.current !== null) {
                window.clearTimeout(returnTimeoutRef.current)
                returnTimeoutRef.current = null
            }

            const d = deliveryRef.current
            const currentRect = actor.getBoundingClientRect()

            if (d.phase === "gone") {
                const rest = getRestingPosition()
                d.baseLeft = rest ? rest.left : currentRect.left
                d.baseTop = rest ? rest.top : currentRect.top
                d.tx =
                    window.innerWidth - d.baseLeft + dimensionsRef.current.width
                d.ty = 0
            } else {
                d.baseLeft = currentRect.left
                d.baseTop = currentRect.top
                d.tx = 0
                d.ty = 0
            }

            actor.style.position = "fixed"
            actor.style.left = `${d.baseLeft}px`
            actor.style.top = `${d.baseTop}px`
            actor.style.width = `${dimensionsRef.current.width}px`
            actor.style.height = `${dimensionsRef.current.height}px`
            actor.style.zIndex = "9999"
            actor.style.pointerEvents = "none"

            d.ballId = detail.ballId
            d.ballPicked = false
            d.mobileMode = isMobileRef.current
            d.getBallRect = detail.getRect
            d.ballColor = detail.color
            d.ballSize = detail.size
            d.walkCycle = 0
            d.phase = "approaching"
            d.lastTick = performance.now()
            beakRef.current.upperAngle = 0
            beakRef.current.lowerAngle = 0

            setCarriedBallVisible(false)
            applyActorTransform(d.tx, d.ty, d.facing, 0, true)
            startLoop()
        }

        window.addEventListener("chick-form:ball-ready", handleBallReady)
        return () => {
            window.removeEventListener("chick-form:ball-ready", handleBallReady)
        }
    }, [
        startLoop,
        applyActorTransform,
        setCarriedBallVisible,
        getRestingPosition,
    ])

    // 5. Геометрия, ResizeObserver и трекинг курсора / тапов
    React.useEffect(() => {
        const container = containerRef.current
        const canvas = canvasRef.current
        if (!container || !canvas || !glRef.current) return

        const dpr = Math.min(window.devicePixelRatio || 1, 2)
        dimensionsRef.current = { width: 0, height: 0 }

        const resize = () => {
            if (!container || !canvas) return
            if (deliveryRef.current.phase !== "idle") return

            const availW = container.clientWidth
            const availH = syncedBoundsRef.current
                ? syncedBoundsRef.current.height
                : container.clientHeight

            const ratioW =
                isWidthConstrained && availW > 0 && availW < baseRequiredWidth
                    ? availW / baseRequiredWidth
                    : 1
            const ratioH =
                isHeightConstrained && availH > 0 && availH < baseRequiredHeight
                    ? availH / baseRequiredHeight
                    : 1

            const ratio = Math.max(0.25, Math.min(ratioW, ratioH))

            const w = Math.max(60, Math.ceil(baseRequiredWidth * ratio))
            const h = Math.max(80, Math.ceil(baseRequiredHeight * ratio))
            const effScale = baseScale * ratio

            if (
                dimensionsRef.current.width === w &&
                dimensionsRef.current.height === h
            ) {
                return
            }

            dimensionsRef.current = { width: w, height: h }
            setCanvasSize((prev) =>
                prev.width === w && prev.height === h
                    ? prev
                    : { width: w, height: h }
            )

            canvas.width = Math.round(w * dpr)
            canvas.height = Math.round(h * dpr)
            canvas.style.width = `${w}px`
            canvas.style.height = `${h}px`

            rebuildGrid(w, h, effScale)
            startLoop()
        }

        resize()
        const ro = new ResizeObserver(resize)
        ro.observe(container)

        const handleGlobalPointerMove = (e: PointerEvent) => {
            if (deliveryRef.current.phase !== "idle") return
            if (!isInViewportRef.current) return
            if (isMobileRef.current || e.pointerType === "touch") return

            const targetCanvas = canvasRef.current
            if (!targetCanvas) return
            const rect = targetCanvas.getBoundingClientRect()
            const x = e.clientX - rect.left
            const y = e.clientY - rect.top

            if (trackMode === "window") {
                mousePosRef.current.x = x
                mousePosRef.current.y = y
                mousePosRef.current.active = true
                startLoop()
            } else {
                const isInside =
                    x >= 0 && x <= rect.width && y >= 0 && y <= rect.height
                if (isInside) {
                    mousePosRef.current.x = x
                    mousePosRef.current.y = y
                    mousePosRef.current.active = true
                    startLoop()
                } else if (mousePosRef.current.active) {
                    mousePosRef.current.active = false
                    startLoop()
                }
            }
        }

        const handleGlobalPointerDown = (e: PointerEvent) => {
            if (deliveryRef.current.phase !== "idle") return
            if (!isInViewportRef.current) return
            if (!isMobileRef.current && e.pointerType !== "touch") return

            const targetCanvas = canvasRef.current
            if (!targetCanvas) return
            const rect = targetCanvas.getBoundingClientRect()
            const x = e.clientX - rect.left
            const y = e.clientY - rect.top

            if (trackMode === "container") {
                const isInside =
                    x >= 0 && x <= rect.width && y >= 0 && y <= rect.height
                if (!isInside) return
            }

            mousePosRef.current.x = x
            mousePosRef.current.y = y
            mousePosRef.current.active = true
            startLoop()

            if (mobileLookResetTimeoutRef.current !== null) {
                window.clearTimeout(mobileLookResetTimeoutRef.current)
            }
            const durationMs =
                Math.max(0.2, livePropsRef.current.mobileLookDuration ?? 1.5) *
                1000
            mobileLookResetTimeoutRef.current = window.setTimeout(() => {
                mousePosRef.current.active = false
                mobileLookResetTimeoutRef.current = null
                startLoop()
            }, durationMs)
        }

        const handleGlobalLeave = () => {
            if (isMobileRef.current) return
            mousePosRef.current.active = false
            startLoop()
        }

        const io = new IntersectionObserver(
            ([entry]) => {
                const visible = entry.isIntersecting
                isInViewportRef.current = visible
                if (visible && isTabActiveRef.current) {
                    startLoop()
                } else if (deliveryRef.current.phase === "idle") {
                    if (animFrameIdRef.current !== null) {
                        cancelAnimationFrame(animFrameIdRef.current)
                        animFrameIdRef.current = null
                    }
                    if (blinkWakeTimeoutRef.current !== null) {
                        window.clearTimeout(blinkWakeTimeoutRef.current)
                        blinkWakeTimeoutRef.current = null
                    }
                    isRunningRef.current = false
                }
            },
            { rootMargin: "160px 0px", threshold: 0.01 }
        )
        io.observe(container)

        const handleVisibilityChange = () => {
            const active = !document.hidden
            isTabActiveRef.current = active
            if (active && isInViewportRef.current) {
                startLoop()
            } else if (!active && deliveryRef.current.phase === "idle") {
                if (animFrameIdRef.current !== null) {
                    cancelAnimationFrame(animFrameIdRef.current)
                    animFrameIdRef.current = null
                }
                if (blinkWakeTimeoutRef.current !== null) {
                    window.clearTimeout(blinkWakeTimeoutRef.current)
                    blinkWakeTimeoutRef.current = null
                }
                isRunningRef.current = false
            }
        }
        document.addEventListener("visibilitychange", handleVisibilityChange)

        window.addEventListener("pointermove", handleGlobalPointerMove, {
            passive: true,
        })
        window.addEventListener("pointerdown", handleGlobalPointerDown, {
            passive: true,
        })
        window.addEventListener("pointerleave", handleGlobalLeave, {
            passive: true,
        })

        return () => {
            io.disconnect()
            document.removeEventListener("visibilitychange", handleVisibilityChange)
            ro.disconnect()
            window.removeEventListener("pointermove", handleGlobalPointerMove)
            window.removeEventListener("pointerdown", handleGlobalPointerDown)
            window.removeEventListener("pointerleave", handleGlobalLeave)
            if (animFrameIdRef.current !== null) {
                cancelAnimationFrame(animFrameIdRef.current)
            }
            if (blinkWakeTimeoutRef.current !== null) {
                window.clearTimeout(blinkWakeTimeoutRef.current)
            }
            if (returnTimeoutRef.current !== null) {
                window.clearTimeout(returnTimeoutRef.current)
            }
            if (mobileLookResetTimeoutRef.current !== null) {
                window.clearTimeout(mobileLookResetTimeoutRef.current)
            }
            isRunningRef.current = false
        }
    }, [
        rebuildGrid,
        startLoop,
        trackMode,
        baseScale,
        baseRequiredWidth,
        baseRequiredHeight,
        isWidthConstrained,
        isHeightConstrained,
        syncedBounds?.height,
    ])

    // 6. Рендер облаков (только десктоп при verticalAlign === "bottom")
    React.useEffect(() => {
        if (verticalAlign !== "bottom" || isMobile) return
        const box = alignBoxRef.current
        const cloudCanvas = cloudCanvasRef.current
        if (!box || !cloudCanvas) return

        const ctx = cloudCanvas.getContext("2d")
        if (!ctx) return

        const lowEnd =
            (navigator.hardwareConcurrency || 8) <= 4 ||
            ((navigator as unknown as { deviceMemory?: number }).deviceMemory ||
                8) <= 4
        const dpr = Math.min(window.devicePixelRatio || 1, lowEnd ? 1.25 : 1.75)
        const minFrameMs = lowEnd ? 33 : 0
        let skyW = 0
        let skyH = 0
        let clouds: CloudInstance[] = []
        let rafId: number | null = null
        let lastTime = performance.now()
        let lastDraw = 0
        let isSkyVisible = false
        let cachedOutlineCss: string = COLORS.inkPrimary
        let cachedOutlineA = 1

        const refreshOutlineColor = () => {
            const [oR, oG, oB, oA] = parseToRgbNorm(
                resolveLiveColor(
                    livePropsRef.current.outlineColor,
                    outlineProbeRef.current,
                    COLORS.inkPrimary
                )
            )
            cachedOutlineCss = `rgb(${Math.round(oR * 255)}, ${Math.round(oG * 255)}, ${Math.round(oB * 255)})`
            cachedOutlineA = oA
        }
        refreshOutlineColor()

        const rebuildClouds = () => {
            const boxW = Math.max(0, Math.floor(box.clientWidth))
            const boxH = Math.max(0, Math.floor(box.clientHeight))
            if (boxW <= 0 || boxH <= 0) {
                skyW = 0
                skyH = 0
                clouds = []
                return
            }

            skyW = boxW
            const freeAboveChick = boxH - canvasSize.height
            skyH = Math.min(boxH, Math.max(76, Math.round(freeAboveChick + 28)))

            cloudCanvas.width = Math.round(skyW * dpr)
            cloudCanvas.height = Math.round(skyH * dpr)
            cloudCanvas.style.width = `${skyW}px`
            cloudCanvas.style.height = `${skyH}px`

            const scaleBase = Math.max(0.5, Math.min(1.15, (skyW / 320) * 0.85))
            const bigSprite = buildCloudDotSprite(
                0,
                scaleBase * 1.0,
                strokeWidth,
                density,
                showFill
            )
            const medSprite = buildCloudDotSprite(
                1,
                scaleBase * 0.88,
                strokeWidth,
                density,
                showFill
            )
            const smallSprite = buildCloudDotSprite(
                1,
                scaleBase * 0.65,
                strokeWidth,
                density,
                showFill
            )

            const maxY = Math.max(8, skyH - bigSprite.height - 6)
            clouds = [
                {
                    sprite: bigSprite,
                    x: skyW * 0.08,
                    y: Math.min(maxY, Math.max(4, skyH * 0.08)),
                    speedFactor: 1.0,
                    alpha: 1.0,
                },
                {
                    sprite: medSprite,
                    x: skyW * 0.58,
                    y: Math.min(
                        Math.max(8, skyH - medSprite.height - 4),
                        Math.max(10, skyH * 0.28)
                    ),
                    speedFactor: 0.72,
                    alpha: 0.85,
                },
                {
                    sprite: smallSprite,
                    x: skyW * 0.32,
                    y: Math.min(
                        Math.max(8, skyH - smallSprite.height - 4),
                        Math.max(6, skyH * 0.5)
                    ),
                    speedFactor: 0.5,
                    alpha: 0.65,
                },
            ]
        }

        const drawClouds = (now: number) => {
            if (skyW <= 0 || skyH <= 0) return
            const lp = livePropsRef.current

            ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
            ctx.clearRect(0, 0, skyW, skyH)

            const oA = cachedOutlineA
            const outlineCss = cachedOutlineCss

            const rOutline = Math.max(0.6, lp.particleSize)
            const rFill = lp.sizeByBrightness ? rOutline * 0.8 : rOutline
            const baseOpacity = Math.max(
                0,
                Math.min(1, lp.cloudOpacity ?? 0.75)
            )

            const edgeZone = Math.max(36, Math.min(78, skyW * 0.24))
            const fontSize = Math.max(
                8,
                Math.min(
                    13,
                    Math.round(Math.max(rOutline * 4.4, density * 1.6))
                )
            )
            const timeBucket = Math.floor(now / 95)
            const rampLen = ASCII_DECOMPILE_RAMP.length

            ctx.globalCompositeOperation = lp.glow ? "lighter" : "source-over"
            ctx.font = `600 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`
            ctx.textAlign = "center"
            ctx.textBaseline = "middle"

            const drawLayer = (
                pts: Float32Array,
                cloud: CloudInstance,
                cloudIndex: number,
                radius: number,
                colorCss: string,
                layerAlpha: number,
                seedOffset: number
            ) => {
                if (pts.length === 0 || layerAlpha <= 0.005) return

                const step = cloud.sprite.step
                const colSkip = Math.max(
                    1,
                    Math.round((fontSize * 0.64) / step)
                )
                const rowSkip = Math.max(
                    1,
                    Math.round((fontSize * 0.82) / step)
                )

                ctx.fillStyle = colorCss
                ctx.globalAlpha = layerAlpha
                ctx.beginPath()

                const asciiQueue: Array<{
                    px: number
                    py: number
                    glyph: string
                    alpha: number
                }> = []

                for (let j = 0; j < pts.length; j += 2) {
                    const lx = pts[j]
                    const ly = pts[j + 1]
                    const px = cloud.x + lx
                    const py = cloud.y + ly

                    if (px < -4 || px > skyW + 4) continue

                    const edgeDist = Math.min(px, skyW - px)
                    const h = hashPoint(lx, ly, cloudIndex * 31 + seedOffset)
                    const jitteredDist = edgeDist + (h - 0.5) * edgeZone * 0.32

                    if (jitteredDist >= edgeZone) {
                        ctx.moveTo(px + radius, py)
                        ctx.arc(px, py, radius, 0, Math.PI * 2)
                    } else {
                        const t = jitteredDist / edgeZone
                        if (t <= 0.04) continue

                        const ix = Math.round(lx / step)
                        const iy = Math.round(ly / step)
                        if (ix % colSkip !== 0 || iy % rowSkip !== 0) continue

                        const flicker = hashPoint(
                            ix + timeBucket,
                            iy - timeBucket,
                            cloudIndex * 17 + seedOffset
                        )
                        const rampPos = Math.max(
                            0,
                            Math.min(
                                rampLen - 1,
                                Math.floor(
                                    t * (rampLen - 1) + (flicker - 0.5) * 2.2
                                )
                            )
                        )
                        asciiQueue.push({
                            px,
                            py,
                            glyph: ASCII_DECOMPILE_RAMP[rampPos],
                            alpha: layerAlpha * (0.22 + 0.78 * Math.min(1, t)),
                        })
                    }
                }

                ctx.fill()

                for (let k = 0; k < asciiQueue.length; k++) {
                    const item = asciiQueue[k]
                    ctx.globalAlpha = item.alpha
                    ctx.fillText(item.glyph, item.px, item.py)
                }
            }

            for (let i = 0; i < clouds.length; i++) {
                const c = clouds[i]
                if (c.x + c.sprite.width < -8 || c.x > skyW + 8) continue

                const cloudAlpha = baseOpacity * c.alpha
                if (cloudAlpha <= 0.005) continue

                if (lp.showFill && oA > 0.01) {
                    drawLayer(
                        c.sprite.fill,
                        c,
                        i,
                        rFill,
                        outlineCss,
                        cloudAlpha * oA,
                        11
                    )
                }

                if (oA > 0.01) {
                    drawLayer(
                        c.sprite.outline,
                        c,
                        i,
                        rOutline,
                        outlineCss,
                        cloudAlpha * oA,
                        23
                    )
                }
            }

            ctx.globalAlpha = 1
            ctx.globalCompositeOperation = "source-over"
        }

        const tick = (now: number) => {
            if (!isSkyVisible || document.hidden) {
                rafId = null
                return
            }

            if (minFrameMs > 0 && now - lastDraw < minFrameMs) {
                rafId = requestAnimationFrame(tick)
                return
            }
            lastDraw = now

            const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000))
            lastTime = now

            const speed = livePropsRef.current.cloudSpeed ?? 12
            if (speed > 0 && skyW > 0) {
                for (let i = 0; i < clouds.length; i++) {
                    const c = clouds[i]
                    c.x += speed * c.speedFactor * dt
                    if (c.x > skyW + 16) {
                        c.x = -c.sprite.width - 16
                    }
                }
            }

            drawClouds(now)

            if (speed > 0) {
                rafId = requestAnimationFrame(tick)
            } else {
                rafId = null
            }
        }

        const startOrRender = () => {
            if (rafId !== null) {
                cancelAnimationFrame(rafId)
                rafId = null
            }
            if (!isSkyVisible || document.hidden) return
            lastTime = performance.now()
            if ((livePropsRef.current.cloudSpeed ?? 12) > 0) {
                rafId = requestAnimationFrame(tick)
            } else {
                drawClouds(lastTime)
            }
        }

        rebuildClouds()

        const skyIo = new IntersectionObserver(
            ([entry]) => {
                isSkyVisible = entry.isIntersecting
                if (isSkyVisible && !document.hidden) {
                    startOrRender()
                } else if (rafId !== null) {
                    cancelAnimationFrame(rafId)
                    rafId = null
                }
            },
            { rootMargin: "160px 0px", threshold: 0.01 }
        )
        skyIo.observe(box)

        const onSkyVisibility = () => {
            if (!document.hidden && isSkyVisible) {
                startOrRender()
            } else if (rafId !== null) {
                cancelAnimationFrame(rafId)
                rafId = null
            }
        }
        document.addEventListener("visibilitychange", onSkyVisibility)

        const ro = new ResizeObserver(() => {
            rebuildClouds()
            startOrRender()
        })
        ro.observe(box)

        let mo: MutationObserver | null = null
        if (typeof MutationObserver !== "undefined") {
            mo = new MutationObserver(() => {
                refreshOutlineColor()
                if (isSkyVisible) drawClouds(performance.now())
            })
            mo.observe(document.documentElement, {
                attributes: true,
                attributeFilter: ["class", "style", "data-theme"],
            })
        }

        return () => {
            if (rafId !== null) cancelAnimationFrame(rafId)
            skyIo.disconnect()
            document.removeEventListener("visibilitychange", onSkyVisibility)
            ro.disconnect()
            if (mo) mo.disconnect()
        }
    }, [
        verticalAlign,
        isMobile,
        density,
        strokeWidth,
        showFill,
        particleSize,
        sizeByBrightness,
        glow,
        outlineColor,
        fillColor,
        cloudSpeed,
        cloudOpacity,
        canvasSize.height,
        syncedBounds?.height,
    ])

    // 7. Рендер точечного островка травы из одной центральной точки с плавным линейным градиентом по бокам
    React.useEffect(() => {
        if (!showGrass) return
        const box = alignBoxRef.current
        const grassCanvas = grassCanvasRef.current
        if (!box || !grassCanvas) return

        const ctx = grassCanvas.getContext("2d")
        if (!ctx) return

        const dpr = Math.min(window.devicePixelRatio || 1, 2)
        let grassW = 0
        let grassH = 0
        let grassPoints: Float32Array = new Float32Array(0)

        const drawGrass = () => {
            if (grassW <= 0 || grassH <= 0) return
            const lp = livePropsRef.current

            ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
            ctx.clearRect(0, 0, grassW, grassH)

            const [oR, oG, oB, oA] = parseToRgbNorm(
                resolveLiveColor(
                    lp.outlineColor,
                    outlineProbeRef.current,
                    COLORS.inkPrimary
                )
            )
            const alpha = Math.max(0, Math.min(1, lp.grassOpacity ?? 0.75)) * oA
            if (alpha <= 0.005 || grassPoints.length === 0) return

            const radius = Math.max(0.6, lp.particleSize)
            ctx.globalCompositeOperation = lp.glow ? "lighter" : "source-over"
            ctx.fillStyle = `rgb(${Math.round(oR * 255)}, ${Math.round(oG * 255)}, ${Math.round(oB * 255)})`
            ctx.globalAlpha = alpha

            ctx.beginPath()
            for (let i = 0; i < grassPoints.length; i += 2) {
                const px = grassPoints[i]
                const py = grassPoints[i + 1]
                ctx.moveTo(px + radius, py)
                ctx.arc(px, py, radius, 0, Math.PI * 2)
            }
            ctx.fill()

            const fadeRatio = Math.max(
                0,
                Math.min(0.48, (lp.grassEdgeFade ?? 28) / 100)
            )
            if (fadeRatio > 0.001) {
                ctx.globalCompositeOperation = "destination-in"
                ctx.globalAlpha = 1
                const grad = ctx.createLinearGradient(0, 0, grassW, 0)
                grad.addColorStop(0, "rgba(0, 0, 0, 0)")
                grad.addColorStop(fadeRatio, "rgba(0, 0, 0, 1)")
                grad.addColorStop(1 - fadeRatio, "rgba(0, 0, 0, 1)")
                grad.addColorStop(1, "rgba(0, 0, 0, 0)")
                ctx.fillStyle = grad
                ctx.fillRect(0, 0, grassW, grassH)
            }

            ctx.globalAlpha = 1
            ctx.globalCompositeOperation = "source-over"
        }

        const rebuildGrass = () => {
            const boxW = Math.max(0, Math.floor(box.clientWidth))
            const h = Math.max(12, Math.round(grassHeight))
            if (boxW <= 0) {
                grassW = 0
                grassH = 0
                grassPoints = new Float32Array(0)
                return
            }

            const targetW = Math.round(
                canvasSize.width *
                Math.max(0.6, livePropsRef.current.grassWidthScale ?? 1.45)
            )
            grassW = Math.min(boxW, Math.max(80, targetW))
            grassH = h

            let chickCenterX = boxW / 2
            if (horizontalAlign === "left") {
                chickCenterX = canvasSize.width / 2
            } else if (horizontalAlign === "right") {
                chickCenterX = boxW - canvasSize.width / 2
            }
            chickCenterX += (offsetX / 100) * canvasSize.width

            const islandLeft = Math.max(
                0,
                Math.min(boxW - grassW, Math.round(chickCenterX - grassW / 2))
            )

            grassCanvas.width = Math.round(grassW * dpr)
            grassCanvas.height = Math.round(grassH * dpr)
            grassCanvas.style.width = `${grassW}px`
            grassCanvas.style.height = `${grassH}px`
            grassCanvas.style.left = `${islandLeft}px`

            grassPoints = buildGrassDotPoints(
                grassW,
                grassH,
                strokeWidth,
                density
            )
            drawGrass()
        }

        rebuildGrass()

        const ro = new ResizeObserver(rebuildGrass)
        ro.observe(box)

        let mo: MutationObserver | null = null
        if (typeof MutationObserver !== "undefined") {
            mo = new MutationObserver(drawGrass)
            mo.observe(document.documentElement, {
                attributes: true,
                attributeFilter: ["class", "style", "data-theme"],
            })
        }

        return () => {
            ro.disconnect()
            if (mo) mo.disconnect()
        }
    }, [
        showGrass,
        grassWidthScale,
        grassHeight,
        grassOpacity,
        grassEdgeFade,
        strokeWidth,
        density,
        particleSize,
        glow,
        outlineColor,
        canvasSize.width,
        horizontalAlign,
        offsetX,
        syncedBounds?.height,
    ])

    const probeStyle: React.CSSProperties = {
        position: "absolute",
        width: 0,
        height: 0,
        overflow: "hidden",
        visibility: "hidden",
        pointerEvents: "none",
    }

    const alignBoxStyle: React.CSSProperties = syncedBounds
        ? {
            position: "absolute",
            top: syncedBounds.offsetTop,
            left: 0,
            right: 0,
            height: syncedBounds.height,
            display: "flex",
            flexDirection: "row",
            alignItems: VERTICAL_ALIGN_MAP[verticalAlign],
            justifyContent: HORIZONTAL_ALIGN_MAP[horizontalAlign],
            overflow: "visible",
            boxSizing: "border-box",
        }
        : {
            position: "relative",
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "row",
            alignItems: VERTICAL_ALIGN_MAP[verticalAlign],
            justifyContent: HORIZONTAL_ALIGN_MAP[horizontalAlign],
            overflow: "visible",
            boxSizing: "border-box",
        }

    return (
        <div
            ref={containerRef}
            style={{
                ...style,
                position: "relative",
                width: isWidthConstrained ? "100%" : "auto",
                height: isHeightConstrained ? "100%" : "auto",
                minWidth: 0,
                minHeight: syncedBounds
                    ? syncedBounds.height
                    : canvasSize.height,
                overflow: "visible",
                boxSizing: "border-box",
                flexShrink: 0,
            }}
            className={className}
        >
            <span ref={bgProbeRef} style={probeStyle} />
            <span ref={outlineProbeRef} style={probeStyle} />
            <span ref={fillProbeRef} style={probeStyle} />
            <span ref={beakProbeRef} style={probeStyle} />
            <span ref={eyeProbeRef} style={probeStyle} />
            <span ref={pupilProbeRef} style={probeStyle} />

            <div ref={alignBoxRef} style={alignBoxStyle}>
                {verticalAlign === "bottom" && !isMobile && (
                    <canvas
                        ref={cloudCanvasRef}
                        style={{
                            position: "absolute",
                            top: 0,
                            left: 0,
                            pointerEvents: "none",
                            zIndex: 0,
                            display: "block",
                        }}
                    />
                )}
                {showGrass && (
                    <canvas
                        ref={grassCanvasRef}
                        style={{
                            position: "absolute",
                            bottom: 0,
                            left: 0,
                            pointerEvents: "none",
                            zIndex: 0,
                            display: "block",
                        }}
                    />
                )}
                <div
                    ref={actorRef}
                    style={{
                        position: "relative",
                        zIndex: 1,
                        display: "inline-block",
                        width: canvasSize.width,
                        height: canvasSize.height,
                        flexShrink: 0,
                        transformOrigin: "center bottom",
                        willChange: "transform, opacity",
                    }}
                >
                    <canvas
                        ref={canvasRef}
                        style={{
                            display: "block",
                            flexShrink: 0,
                        }}
                    />
                    <div
                        ref={carriedBallRef}
                        style={{
                            display: "none",
                            position: "absolute",
                            borderRadius: "50%",
                            pointerEvents: "none",
                        }}
                    />
                </div>
            </div>
        </div>
    )
}

