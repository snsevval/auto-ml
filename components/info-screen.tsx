"use client"

import { useEffect, useState } from "react"
import dynamic from "next/dynamic"
import DecryptedText from "@/components/DecryptedText"
import ScrambledText from "@/components/ScrambledText"

const Lanyard = dynamic(() => import("@/components/Lanyard"), {
  ssr: false,
  loading: () => <CanvasNote text="Yükleniyor…" />,
})

interface InfoScreenProps {
  onStart: () => void
  onBack: () => void
}

const FEATURES: { title: string; desc: string }[] = [
  { title: "Sızıntısız Doğrulama", desc: "GroupKFold + otomatik veri sızıntısı (leakage) tespiti." },
  { title: "3-Yöntem Özellik Seçimi", desc: "SHAP, permütasyon ve Elastic Net konsensüsü." },
  { title: "Çok-Modelli Kıyas", desc: "XGBoost, Random Forest, LightGBM, CatBoost, Extra Trees." },
  { title: "Sınıflandırma & Regresyon", desc: "Binary, çok-sınıf ve sürekli hedef desteği." },
  { title: "Otomatik Rapor", desc: "Seçili bölümlerle tek tıkla DOCX çıktısı." },
]

export function InfoScreen({ onStart, onBack }: InfoScreenProps) {
  return (
    <div className="min-h-screen bg-[#111612] text-white">
      {/* top bar */}
      <header className="flex items-center justify-between px-6 py-4">
        <button
          onClick={onBack}
          className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-sm text-white/80 transition hover:bg-white/10"
        >
          ← Geri
        </button>
        <div className="flex items-center gap-2">
          <img src="/alloy_ml_analyzer_logo.svg" alt="ML Analyzer" className="h-7 w-7 object-contain" />
          <span className="text-base font-semibold tracking-tight">ML Analyzer</span>
        </div>
        <button
          onClick={onStart}
          className="rounded-full bg-white px-4 py-1.5 text-sm font-semibold text-[#111612] transition hover:bg-[#E8F2E3]"
        >
          Analize Başla
        </button>
      </header>

      {/* content */}
      <div className="mx-auto grid max-w-6xl gap-8 px-6 py-8 lg:grid-cols-2 lg:items-center">
        {/* left: text */}
        <div>
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
            <DecryptedText
              text="Özellikler & Hakkında"
              animateOn="view"
              sequential
              speed={95}
              revealDirection="start"
              className="text-white"
              encryptedClassName="text-[#647B4B]"
            />
          </h1>
          <ScrambledText
            className="mt-4 max-w-xl text-sm leading-relaxed text-white/70 sm:text-base"
            radius={90}
            duration={1.1}
            speed={0.5}
            scrambleChars=".:"
          >
            ML Analyzer, tablo verilerini otomatik analiz eden; veri sızıntısını eleyip en önemli
            özellikleri seçen, birden çok modeli grup-bazlı çapraz doğrulamayla kıyaslayan ve
            sonuçları raporlayan bir makine öğrenmesi platformudur. Hiçbir ML değeri arayüzde
            hesaplanmaz — her sayı ve grafik analiz motorundan gelir.
          </ScrambledText>

          <ul className="mt-8 space-y-4">
            {FEATURES.map((f) => (
              <li key={f.title} className="border-l-2 border-[#647B4B] pl-4">
                <p className="text-sm font-semibold text-white">{f.title}</p>
                <p className="text-sm text-white/60">{f.desc}</p>
              </li>
            ))}
          </ul>
        </div>

        {/* right: 3D lanyard (or fallback if assets missing) */}
        <div className="h-[520px] w-full">
          <LanyardArea />
        </div>
      </div>
    </div>
  )
}

/** Renders the 3D Lanyard only if its assets exist in /public, else a fallback. */
function LanyardArea() {
  const [ready, setReady] = useState<boolean | null>(null)

  useEffect(() => {
    let alive = true
    Promise.all([
      fetch("/card.glb", { method: "HEAD" }),
      fetch("/lanyard.png", { method: "HEAD" }),
    ])
      .then(([a, b]) => alive && setReady(a.ok && b.ok))
      .catch(() => alive && setReady(false))
    return () => {
      alive = false
    }
  }, [])

  if (ready === null) return <CanvasNote text="Kontrol ediliyor…" />
  if (!ready) return <CardFallback />
  return (
    <Lanyard
      position={[0, 0, 18]}
      gravity={[0, -40, 0]}
      transparent
      frontImage="/card_front.png"
      backImage="/card_front.png"
      imageFit="cover"
      lanyardImage="/band_brand.png"
      lanyardWidth={1.1}
    />
  )
}

function CanvasNote({ text }: { text: string }) {
  return (
    <div className="flex h-full w-full items-center justify-center text-sm text-white/50">{text}</div>
  )
}

/** Static branded card shown when the 3D model assets are not present. */
function CardFallback() {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center">
      <div className="h-10 w-px bg-white/20" />
      <div className="w-56 rounded-2xl border border-white/10 bg-[#1b211d] p-6 text-center shadow-2xl">
        <img src="/alloy_ml_analyzer_logo.svg" alt="ML Analyzer" className="mx-auto h-16 w-16 object-contain" />
        <p className="mt-4 text-base font-bold">ML Analyzer</p>
        <p className="text-xs text-white/50">AI Research Platform</p>
      </div>
      <p className="mt-6 max-w-xs text-center text-xs text-white/40">
        3D kart için <span className="font-mono">card.glb</span> ve{" "}
        <span className="font-mono">lanyard.png</span> dosyalarını <span className="font-mono">public/</span>{" "}
        klasörüne ekleyin.
      </p>
    </div>
  )
}
