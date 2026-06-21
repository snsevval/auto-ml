"use client"

import { useEffect, useRef } from "react"
import { gsap } from "gsap"
import { SplitText } from "gsap/SplitText"
import { ScrambleTextPlugin } from "gsap/ScrambleTextPlugin"

gsap.registerPlugin(SplitText, ScrambleTextPlugin)

export interface ScrambledTextProps {
  radius?: number
  duration?: number
  speed?: number
  scrambleChars?: string
  className?: string
  style?: React.CSSProperties
  children: React.ReactNode
}

export default function ScrambledText({
  radius = 100,
  duration = 1.2,
  speed = 0.5,
  scrambleChars = ".:",
  className = "",
  style = {},
  children,
}: ScrambledTextProps) {
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const p = root.querySelector("p")
    if (!p) return

    const split = SplitText.create(p, {
      type: "chars",
      charsClass: "inline-block will-change-transform",
    })
    const chars = split.chars as HTMLElement[]

    chars.forEach((c) => {
      gsap.set(c, { attr: { "data-content": c.innerHTML } })
    })

    const handleMove = (e: PointerEvent) => {
      chars.forEach((c) => {
        const { left, top, width, height } = c.getBoundingClientRect()
        const dx = e.clientX - (left + width / 2)
        const dy = e.clientY - (top + height / 2)
        const dist = Math.hypot(dx, dy)

        if (dist < radius) {
          gsap.to(c, {
            overwrite: true,
            duration: duration * (1 - dist / radius),
            scrambleText: {
              text: c.dataset.content || "",
              chars: scrambleChars,
              speed,
            },
            ease: "none",
          })
        }
      })
    }

    root.addEventListener("pointermove", handleMove)
    return () => {
      root.removeEventListener("pointermove", handleMove)
      split.revert()
    }
  }, [radius, duration, speed, scrambleChars])

  return (
    <div ref={rootRef} className={`font-mono ${className}`} style={style}>
      <p>{children}</p>
    </div>
  )
}
