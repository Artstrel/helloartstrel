import React, { useRef } from "react"
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion"
import { withInstantAsciiReveal } from "./Override"

const ParallaxRevealFrame = withInstantAsciiReveal(
  ({ children, className, style }: any) => (
    <div className={className} style={style} data-ascii-ignore="">
      {children}
    </div>
  )
)

interface ParallaxImageProps {
  src: string
  alt: string
  mobileSrc?: string
  mobileAlt?: string
  className?: string
  strength?: number
  bare?: boolean
  priority?: boolean
}

export const ParallaxImage: React.FC<ParallaxImageProps> = ({
  src,
  alt,
  mobileSrc,
  mobileAlt,
  className = "",
  strength = 10,
  bare = false,
  priority = false,
}) => {
  const containerRef = useRef<HTMLDivElement>(null)
  const prefersReducedMotion = useReducedMotion()

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start end", "end start"],
  })

  const y = useTransform(
    scrollYProgress,
    [0, 1],
    [`-${strength}%`, `${strength}%`]
  )

  const imgStyle = prefersReducedMotion
    ? {
        width: "100%",
        height: "100%",
        objectFit: "cover" as const,
        objectPosition: "center",
      }
    : {
        y,
        position: "absolute" as const,
        top: "-16%",
        left: 0,
        width: "100%",
        height: "132%",
        objectFit: "cover" as const,
        objectPosition: "center",
        willChange: "transform",
      }

  return (
    <ParallaxRevealFrame
      className={
        bare
          ? `case-media-parallax ${className}`.trim()
          : `case-media-frame case-media-parallax ${className}`.trim()
      }
      style={
        bare
          ? {
              position: "relative",
              width: "100%",
              height: "100%",
              overflow: "hidden",
            }
          : undefined
      }
    >
      <div
        ref={containerRef}
        data-ascii-ignore=""
        style={{
          position: "relative",
          width: "100%",
          height: "100%",
          overflow: "hidden",
        }}
      >
        {mobileSrc ? (
          <picture style={{ display: "contents" }}>
            <source media="(max-width: 768px)" srcSet={mobileSrc} />
            <motion.img
              src={src}
              alt={alt || mobileAlt}
              loading={priority ? "eager" : "lazy"}
              decoding="async"
              fetchPriority={priority ? "high" : undefined}
              data-ascii-ignore=""
              style={imgStyle}
            />
          </picture>
        ) : (
          <motion.img
            src={src}
            alt={alt}
            loading={priority ? "eager" : "lazy"}
            decoding="async"
            fetchPriority={priority ? "high" : undefined}
            data-ascii-ignore=""
            style={imgStyle}
          />
        )}
      </div>
    </ParallaxRevealFrame>
  )
}

export default ParallaxImage
