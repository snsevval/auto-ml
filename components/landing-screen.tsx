"use client"

import FaultyTerminal from "@/components/FaultyTerminal"

interface LandingScreenProps {
  onStart: () => void
  onInfo: () => void
}

export function LandingScreen({ onStart, onInfo }: LandingScreenProps) {
  return (
    <div className="relative min-h-screen overflow-hidden bg-[#111612] text-white">
      {/* animated background */}
      <div className="absolute inset-0">
        <FaultyTerminal
          scale={1.5}
          gridMul={[2, 1]}
          digitSize={1.2}
          timeScale={0.5}
          pause={false}
          scanlineIntensity={0.5}
          glitchAmount={1}
          flickerAmount={1}
          noiseAmp={1}
          chromaticAberration={0}
          dither={0}
          curvature={0.1}
          tint="#A7EF9E"
          mouseReact
          mouseStrength={0.5}
          pageLoadAnimation
          brightness={1}
        />
      </div>

      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#111612]/10 via-[#111612]/20 to-[#111612]/65" />

      {/* top navigation */}
      <header className="pointer-events-none absolute inset-x-0 top-4 z-20 flex justify-center px-4">
        <nav className="pointer-events-auto flex w-full max-w-5xl items-center justify-between rounded-full border border-white/10 bg-[#111612]/60 px-4 py-2.5 backdrop-blur-md">
          <div className="flex items-center gap-2">
            <img src="/alloy_ml_analyzer_logo.svg" alt="ML Analyzer" className="h-7 w-7 object-contain" />
            <span className="text-base font-semibold tracking-tight">ML Analyzer</span>
          </div>
          <div className="flex items-center gap-1 sm:gap-2">
            <button
              onClick={onInfo}
              className="hidden rounded-full px-3 py-1.5 text-sm text-white/70 transition hover:text-white sm:block"
            >
              Hakkında
            </button>
            <button
              onClick={onStart}
              className="rounded-full bg-white px-4 py-1.5 text-sm font-semibold text-[#111612] transition hover:bg-[#E8F2E3]"
            >
              Başla
            </button>
          </div>
        </nav>
      </header>

      {/* hero content */}
      <div className="pointer-events-none relative z-10 flex min-h-screen flex-col items-center justify-center px-6 text-center">
        <span className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-white/10 bg-[#111612]/60 px-2 py-1 text-xs backdrop-blur-md">
          <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-[#111612]">YENİ</span>
          <span className="pr-1 text-white/80">Otomatik leakage tespiti + feature selection</span>
        </span>

        <h1 className="mt-6 max-w-3xl text-4xl font-bold leading-[1.05] tracking-tight sm:text-6xl">
          Verini yükle,
          <br />
          gerisini ML Analyzer halletsin
        </h1>

        <p className="mt-5 max-w-xl text-sm text-white/70 sm:text-base">
          Sızıntısız, çok-modelli otomatik makine öğrenmesi analiz ve raporlama platformu.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <button
            onClick={onStart}
            className="pointer-events-auto rounded-xl bg-white px-7 py-3 text-sm font-bold text-[#111612] shadow-2xl transition hover:scale-[1.03] hover:bg-[#E8F2E3]"
          >
            Analize Başla
          </button>
          <button
            onClick={onInfo}
            className="pointer-events-auto rounded-xl border border-white/15 bg-white/5 px-7 py-3 text-sm font-semibold text-white backdrop-blur-md transition hover:bg-white/10"
          >
            Daha Fazla
          </button>
        </div>
      </div>
    </div>
  )
}
