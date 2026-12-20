"use client";

import React, { useEffect, useState } from "react";
import { X, Download } from "lucide-react";
import {
  ART_STYLES,
  AUTHOR_PROFILE,
  COLOR_PALETTES,
  COMPOSITIONS,
  GeneratedArtwork,
  LIGHTING_OPTIONS,
} from "@/lib/art-presets";
import { exportArtworkDataUrl } from "@/lib/canvas-engine";

interface ExhibitionModalProps {
  artwork: GeneratedArtwork;
  onClose: () => void;
  onDownload: (upscale?: number) => void;
}

type FrameStyle = "gold" | "noir" | "passepartout" | "frameless";

export default function ExhibitionModal({
  artwork,
  onClose,
  onDownload,
}: ExhibitionModalProps) {
  const [renderedSrc, setRenderedSrc] = useState<string>(artwork.imageDataUrl);
  const [frame, setFrame] = useState<FrameStyle>("gold");

  useEffect(() => {
    let active = true;
    exportArtworkDataUrl(
      artwork.imageDataUrl,
      artwork.width,
      artwork.height,
      artwork.adjustments,
      artwork.strokes,
      1
    )
      .then((url) => {
        if (active) setRenderedSrc(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [artwork]);

  const style = ART_STYLES.find((s) => s.id === artwork.styleId);
  const composition = COMPOSITIONS.find((c) => c.id === artwork.compositionId);
  const palette = COLOR_PALETTES.find((p) => p.id === artwork.paletteId);
  const lighting = LIGHTING_OPTIONS.find((l) => l.id === artwork.lightingId);

  const frameClass: Record<FrameStyle, string> = {
    gold: "p-3 sm:p-4 bg-gradient-to-br from-[#8c6425] via-[#e3be6d] to-[#5e4012] shadow-[0_32px_90px_rgba(0,0,0,0.9),inset_0_0_12px_rgba(0,0,0,0.65)] rounded-sm",
    noir: "p-3 sm:p-4 bg-[#111115] border border-white/15 shadow-[0_32px_90px_rgba(0,0,0,0.95)] rounded-sm",
    passepartout:
      "p-5 sm:p-8 bg-[#f2ede4] border-[10px] border-[#1d1c1a] shadow-[0_32px_90px_rgba(0,0,0,0.9)] rounded-xs",
    frameless: "p-0 shadow-[0_32px_90px_rgba(0,0,0,0.9)] rounded-lg overflow-hidden",
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#060609]/95 backdrop-blur-lg flex flex-col overflow-y-auto">
      {/* Gallery Ceiling Spotlight Effect */}
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            "radial-gradient(ellipse 65% 50% at 45% 0%, rgba(255,235,190,0.16), transparent 72%)",
        }}
      />

      {/* Top Controls */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-white/8">
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={AUTHOR_PROFILE.avatarUrl}
            alt={AUTHOR_PROFILE.fullName}
            className="w-7 h-7 rounded-full object-cover object-top border border-white/20"
          />
          <span className="font-display text-xl text-[#f4f6f8] font-medium tracking-wide">
            Цифровая выставка · {AUTHOR_PROFILE.fullName}
          </span>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="inline-flex rounded-lg bg-[#14141b] border border-white/10 p-1 text-xs">
            {(
              [
                ["gold", "Золотой багет"],
                ["noir", "Чёрный багет"],
                ["passepartout", "Паспарту"],
                ["frameless", "Без рамы"],
              ] as [FrameStyle, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setFrame(id)}
                className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                  frame === id
                    ? "bg-[#d4a853] text-[#0b0b0f] font-medium"
                    : "text-[#b0a89f] hover:text-white"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onDownload(2)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#d4a853] hover:bg-[#e2b969] text-[#0b0b0f] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Экспорт 2× HD</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg bg-[#16161f] hover:bg-[#222230] text-[#c7bfb4] hover:text-white cursor-pointer"
            aria-label="Закрыть выставку"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Exhibition Wall Stage */}
      <div className="relative z-10 flex-1 flex flex-col lg:flex-row items-center justify-center gap-10 p-6 sm:p-10 max-w-7xl mx-auto w-full">
        {/* Framed Painting */}
        <div className="flex items-center justify-center max-w-3xl">
          <div className={frameClass[frame]}>
            <div className={frame === "gold" ? "p-1.5 bg-[#12100d]" : ""}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={renderedSrc}
                alt={artwork.title}
                className="block max-h-[68vh] max-w-full w-auto h-auto object-contain"
              />
            </div>
          </div>
        </div>

        {/* Museum Wall Placard */}
        <div className="w-full max-w-sm bg-[#f5f0e6] text-[#181614] p-6 rounded-sm shadow-[0_20px_60px_rgba(0,0,0,0.7)] border border-[#d6ccbc] space-y-4">
          <div className="border-b border-[#181614]/15 pb-3 space-y-1">
            <div className="text-[11px] uppercase tracking-[0.18em] text-[#9f1d32] font-semibold">
              {artwork.author && artwork.author !== "Автор проекта"
                ? artwork.author
                : AUTHOR_PROFILE.fullName}
            </div>
            <h2 className="font-display text-3xl font-bold leading-tight text-[#141210]">
              {artwork.title || "Цифровая картина"}
            </h2>
            <div className="text-xs text-[#645a4c]">
              {new Date(artwork.createdAt).getFullYear()} · Цифровая живопись ·{" "}
              {artwork.width}×{artwork.height} px
            </div>
          </div>

          <p className="text-sm leading-relaxed text-[#2c2822]">
            «{artwork.originalPrompt}»
          </p>

          <dl className="grid grid-cols-2 gap-x-3 gap-y-2.5 text-xs pt-1">
            <div>
              <dt className="uppercase tracking-wider text-[#7a6d5a]">Стиль</dt>
              <dd className="font-semibold text-[#181614]">{style?.name}</dd>
            </div>
            <div>
              <dt className="uppercase tracking-wider text-[#7a6d5a]">Композиция</dt>
              <dd className="font-semibold text-[#181614]">{composition?.name}</dd>
            </div>
            <div>
              <dt className="uppercase tracking-wider text-[#7a6d5a]">Освещение</dt>
              <dd className="font-semibold text-[#181614]">{lighting?.name}</dd>
            </div>
            <div>
              <dt className="uppercase tracking-wider text-[#7a6d5a]">Палитра</dt>
              <dd className="font-semibold text-[#181614]">{palette?.name}</dd>
            </div>
          </dl>

          {palette && (
            <div className="flex items-center gap-1.5 pt-2 border-t border-[#181614]/12">
              {palette.swatches.map((hex, i) => (
                <span
                  key={i}
                  className="h-4 flex-1 rounded-xs border border-black/15"
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
