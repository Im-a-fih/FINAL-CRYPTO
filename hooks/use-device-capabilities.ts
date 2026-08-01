"use client"

import { useEffect, useState } from "react"

export function useDeviceCapabilities() {
  const [capabilities, setCapabilities] = useState({ mobile: false, reducedMotion: false, finePointer: false })

  useEffect(() => {
    const mobile = window.matchMedia("(max-width: 767px)")
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)")
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)")
    const update = () => setCapabilities({
      mobile: mobile.matches,
      reducedMotion: reducedMotion.matches,
      finePointer: finePointer.matches,
    })
    update()
    mobile.addEventListener("change", update)
    reducedMotion.addEventListener("change", update)
    finePointer.addEventListener("change", update)
    return () => {
      mobile.removeEventListener("change", update)
      reducedMotion.removeEventListener("change", update)
      finePointer.removeEventListener("change", update)
    }
  }, [])

  return capabilities
}
