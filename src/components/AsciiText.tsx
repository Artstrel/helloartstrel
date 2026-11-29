import React from "react"
import TextMotion, { type TextMotionProps, type TextMotionTag } from "./TextMotion"
import { COLORS } from "../styles/palette"

export type AsciiTextRole = "h1" | "h2" | "h3" | "lead" | "body" | "meta" | "stat"

const ROLE_CONFIG: Record<
  AsciiTextRole,
  {
    as: TextMotionTag
    duration: number
    delay: number
    asciiMonospace: boolean
    trigger: NonNullable<TextMotionProps["trigger"]>
  }
> = {
  h1: { as: "h1", duration: 0.55, delay: 0, asciiMonospace: true, trigger: "onMount" },
  h2: { as: "h2", duration: 0.5, delay: 0, asciiMonospace: true, trigger: "onView" },
  h3: { as: "h3", duration: 0.45, delay: 0, asciiMonospace: true, trigger: "onView" },
  lead: { as: "p", duration: 0.65, delay: 0.12, asciiMonospace: false, trigger: "onMount" },
  body: { as: "p", duration: 0.65, delay: 0.1, asciiMonospace: false, trigger: "onView" },
  meta: { as: "span", duration: 0.4, delay: 0.22, asciiMonospace: true, trigger: "onMount" },
  stat: { as: "span", duration: 0.45, delay: 0, asciiMonospace: true, trigger: "onView" },
}

export interface AsciiTextProps
  extends Omit<TextMotionProps, "preset" | "asciiMode" | "asciiCharset" | "asciiColor"> {
  role?: AsciiTextRole
  asciiMode?: TextMotionProps["asciiMode"]
  asciiCharset?: TextMotionProps["asciiCharset"]
  asciiColor?: string
}

export const AsciiText: React.FC<AsciiTextProps> = ({
  role = "body",
  as,
  duration,
  delay,
  trigger,
  replay = false,
  threshold = 0.18,
  asciiMode = "lead",
  asciiCharset = "minimal",
  asciiColor = COLORS.borderStrong,
  asciiSpeed = 0.035,
  asciiMonospace,
  ...rest
}) => {
  const cfg = ROLE_CONFIG[role]

  return (
    <TextMotion
      preset="ascii"
      as={as ?? cfg.as}
      duration={duration ?? cfg.duration}
      delay={delay ?? cfg.delay}
      trigger={trigger ?? cfg.trigger}
      replay={replay}
      threshold={threshold}
      asciiMode={asciiMode}
      asciiCharset={asciiCharset}
      asciiColor={asciiColor}
      asciiSpeed={asciiSpeed}
      asciiMonospace={asciiMonospace ?? cfg.asciiMonospace}
      {...rest}
    />
  )
}

export default AsciiText
