"use client"

import { useState } from "react"
import { Dashboard } from "@/components/dashboard"
import { LandingScreen } from "@/components/landing-screen"
import { InfoScreen } from "@/components/info-screen"

type View = "landing" | "info" | "app"

export default function Page() {
  const [view, setView] = useState<View>("landing")

  if (view === "app") return <Dashboard />
  if (view === "info") {
    return <InfoScreen onStart={() => setView("app")} onBack={() => setView("landing")} />
  }
  return <LandingScreen onStart={() => setView("app")} onInfo={() => setView("info")} />
}
