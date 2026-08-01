"use client"

import { motion, useTransform } from "framer-motion"
import { Atmosphere } from "@/components/atmosphere"
import { GeometricCursor } from "@/components/geometric-cursor"
import { HeaderHud } from "@/components/header-hud"
import { RadarNav } from "@/components/radar-nav"
import { SpatialProvider, useSpatial, WORLDS } from "@/components/spatial-provider"
import { VaultModal } from "@/components/vault-modal"
import { WorldFloor } from "@/components/world-floor"
import { WorldHero } from "@/components/world-hero"
import { WorldRing } from "@/components/world-ring"
import { WorldVault } from "@/components/world-vault"
import { TravelRail } from "@/components/travel-rail"
import { useDeviceCapabilities } from "@/hooks/use-device-capabilities"

/** Depth between two neighbouring worlds, in px of Z space. */
const WORLD_GAP = 1500

/**
 * One slab of the universe. Sits at its own Z depth and is flown through
 * by the camera rather than scrolled.
 */
function WorldSlab({
  depth,
  active,
  mobile,
  reducedMotion,
  children,
}: {
  depth: number
  active: boolean
  mobile: boolean
  reducedMotion: boolean
  children: React.ReactNode
}) {
  const behind = depth < 0
  const distance = mobile ? 760 : WORLD_GAP

  return (
    <motion.div
      aria-hidden={!active}
      className="absolute inset-0 origin-center [contain:layout_paint]"
      style={{ transformStyle: "preserve-3d", pointerEvents: active ? "auto" : "none" }}
      animate={reducedMotion ? {
        opacity: active ? 1 : 0,
        z: depth * 10,
      } : {
        z: depth * distance,
        x: active ? 0 : mobile ? (behind ? "-13%" : "13%") : 0,
        rotateZ: active ? 0 : mobile ? (behind ? -2.5 : 2.5) : 0,
        opacity: active ? 1 : behind ? 0 : mobile ? 0.08 : 0.16,
        scale: active ? 1 : behind ? (mobile ? 1.18 : 1.42) : mobile ? 0.82 : 0.88,
        clipPath: active ? "inset(0% 0% 0% 0%)" : mobile ? "inset(8% 8% 8% 8%)" : "inset(0% 0% 0% 0%)",
        filter: mobile ? "none" : active ? "blur(0px)" : `blur(${behind ? 22 : 10}px)`,
      }}
      transition={reducedMotion
        ? { duration: 0.18 }
        : { type: "spring", stiffness: mobile ? 150 : 92, damping: mobile ? 20 : 17, mass: mobile ? 0.72 : 0.85 }}
    >
      {children}
    </motion.div>
  )
}

function Universe() {
  const { index, px, py } = useSpatial()
  const { mobile, reducedMotion, finePointer } = useDeviceCapabilities()

  // Desktop keeps the deep pointer field; touch devices stay perfectly stable.
  const rotateY = useTransform(px, [-0.5, 0.5], finePointer ? [9, -9] : [0, 0])
  const rotateX = useTransform(py, [-0.5, 0.5], finePointer ? [-6, 6] : [0, 0])

  return (
    <main className="fixed inset-0 overflow-hidden bg-background">
      <Atmosphere />

      <div className="absolute inset-0" style={{ perspective: "1600px", perspectiveOrigin: "50% 50%" }}>
        <motion.div
          className="absolute inset-0"
          style={{ transformStyle: "preserve-3d", rotateX, rotateY }}
        >
          <WorldSlab depth={0 - index} active={index === 0} mobile={mobile} reducedMotion={reducedMotion}>
            <WorldHero active={index === 0} />
          </WorldSlab>
          <WorldSlab depth={1 - index} active={index === 1} mobile={mobile} reducedMotion={reducedMotion}>
            <WorldRing active={index === 1} />
          </WorldSlab>
          <WorldSlab depth={2 - index} active={index === 2} mobile={mobile} reducedMotion={reducedMotion}>
            <WorldFloor active={index === 2} />
          </WorldSlab>
          <WorldSlab depth={3 - index} active={index === 3} mobile={mobile} reducedMotion={reducedMotion}>
            <WorldVault active={index === 3} />
          </WorldSlab>
        </motion.div>
      </div>

      <HeaderHud />
      <RadarNav />
      <TravelRail />
      <VaultModal />
      <GeometricCursor />

      <h1 className="sr-only">
        RechargeTN — over the counter crypto to Tunisian dinar settlement desk
      </h1>
      <p className="sr-only">
        {`This experience is arranged as ${WORLDS.length} spatial worlds. Use the arrow keys, page keys, or the radar navigator to travel between them.`}
      </p>
    </main>
  )
}

export default function Page() {
  return (
    <SpatialProvider>
      <Universe />
    </SpatialProvider>
  )
}
