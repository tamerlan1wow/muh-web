"use client";

import React, { useEffect, useState } from "react";
import { X, Copy, Check, Printer } from "lucide-react";
import {
  ART_STYLES,
  AUTHOR_PROFILE,
  COLOR_PALETTES,
  COMPOSITIONS,
  DEFAULT_ADJUSTMENTS,
  GeneratedArtwork,
  LIGHTING_OPTIONS,
  TEXTURE_OPTIONS,
} from "@/lib/art-presets";
import { exportArtworkDataUrl } from "@/lib/canvas-engine";

interface ProjectReportModalProps {
  artwork: GeneratedArtwork;
  onClose: () => void;
}

export default function ProjectReportModal({
  artwork,
  onClose,
}: ProjectReportModalProps) {
  const [copied, setCopied] = useState(false);
  const [previewSrc, setPreviewSrc] = useState(artwork.imageDataUrl);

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
        if (active) setPreviewSrc(url);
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
  const texture = TEXTURE_OPTIONS.find(
    (t) => t.id === artwork.adjustments.texture
  );

  const adj = artwork.adjustments;
  const appliedEdits: string[] = [];
  if (adj.brightness !== DEFAULT_ADJUSTMENTS.brightness)
    appliedEdits.push(`яркость (${adj.brightness}%)`);
  if (adj.contrast !== DEFAULT_ADJUSTMENTS.contrast)
    appliedEdits.push(`контраст (${adj.contrast}%)`);
  if (adj.saturation !== DEFAULT_ADJUSTMENTS.saturation)
    appliedEdits.push(`насыщенность (${adj.saturation}%)`);
  if (adj.warmth !== 0)
    appliedEdits.push(
      `температуру цвета (${adj.warmth > 0 ? "+" : ""}${adj.warmth})`
    );
  if (adj.hue !== 0) appliedEdits.push(`оттенок (${adj.hue}°)`);
  if (adj.sepia > 0) appliedEdits.push(`сепию (${adj.sepia}%)`);
  if (adj.vignette > 0) appliedEdits.push(`виньетку (${adj.vignette}%)`);
  if (adj.texture !== "none")
    appliedEdits.push(
      `фактуру «${texture?.name}» (${adj.textureOpacity}%)`
    );
  if (artwork.strokes.length > 0)
    appliedEdits.push(
      `авторские штрихи кистью (${artwork.strokes.length})`
    );

  const displayAuthor =
    artwork.author && artwork.author !== "Автор проекта"
      ? artwork.author
      : AUTHOR_PROFILE.fullName;

  const stages = [
    {
      num: "01",
      title: "Знакомство с инструментами цифровой живописи",
      text: "Сначала я разобрался, как работают современные графические технологии: генерация изображения по текстовому описанию на базе нейросети FLUX.1-schnell, работа с холстом HTML5 Canvas, настройка света, цвета и фактуры поверхности.",
    },
    {
      num: "02",
      title: "Замысел, композиция и стиль работы",
      text: `В основу картины легла идея: «${artwork.originalPrompt}». Чтобы передать нужное настроение, я выбрал стиль «${style?.name}», формат холста ${artwork.aspectRatioId}, композицию «${composition?.name}», палитру «${palette?.name}» и освещение «${lighting?.name}».`,
    },
    {
      num: "03",
      title: "Создание основы картины в студии",
      text: `По подготовленному описанию и художественным настройкам я создал цифровое полотно в высоком разрешении ${artwork.width}×${artwork.height} px (параметр генерации #${artwork.seed}).`,
    },
    {
      num: "04",
      title: "Доработка, цветокоррекция и стилизация",
      text:
        appliedEdits.length > 0
          ? `После создания основы я доработал картину вручную в редакторе студии — настроил ${appliedEdits.join(", ")}. С помощью режима «До / После» и композиционной сетки проверил, чтобы цвета и акценты смотрелись гармонично.`
          : "После создания основы я проверил композицию и баланс оттенков с помощью сетки и решил сохранить естественную чистоту исходного изображения. При желании работу можно дополнительно подправить фильтрами или фактурой холста во вкладке «Обработка».",
    },
    {
      num: "05",
      title: "Подготовка к показу и сохранение в высоком качестве",
      text: `Готовая работа «${artwork.title || "Без названия"}» оформлена в режиме цифровой выставки с музейной подписью и готова к сохранению в формате PNG высокого разрешения (до ${artwork.width * 2}×${artwork.height * 2} px).`,
    },
  ];

  const buildPlainTextReport = () => {
    return [
      `ПРОЕКТ: Создание цифровой картины с использованием современных графических технологий`,
      `Название работы: «${artwork.title || "Без названия"}»`,
      `Автор: ${displayAuthor}`,
      `Дата создания: ${new Date(artwork.createdAt).toLocaleDateString("ru-RU")}`,
      `Разрешение: ${artwork.width}×${artwork.height} px (экспорт HD 2×: ${artwork.width * 2}×${artwork.height * 2} px)`,
      ``,
      `ПАРАМЕТРЫ РАБОТЫ:`,
      `- Идея (промпт): ${artwork.originalPrompt}`,
      `- Стиль: ${style?.name}`,
      `- Композиция: ${composition?.name} (${artwork.aspectRatioId})`,
      `- Цветовое решение: ${palette?.name}`,
      `- Освещение: ${lighting?.name}`,
      ``,
      `КАК СОЗДАВАЛАСЬ КАРТИНА:`,
      ...stages.map((s) => `${s.num}. ${s.title}\n${s.text}\n`),
    ].join("\n");
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(buildPlainTextReport());
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#18181A]/55 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
      <div className="print-only-container w-full max-w-4xl max-h-[90vh] overflow-y-auto bg-[#F7F5F0] text-[#18181A] border border-[#18181A]/15 shadow-2xl">
        {/* Top Warm Ochre Header matching the main site */}
        <div className="no-print sticky top-0 z-10 flex flex-wrap items-center justify-between gap-4 px-6 sm:px-8 py-5 bg-[#F5DE6B] border-b border-[#18181A]/12">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#18181A]">
              Отчёт по проекту
            </h2>
            <p className="text-sm text-[#18181A]/75 mt-0.5">
              История создания картины и паспорт работы к защите
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium bg-[#F7F5F0] hover:bg-white border border-[#18181A]/20 text-[#18181A] transition-colors cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-[#2F6B3F]" />
                  <span>Скопировано</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>Скопировать текст</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium bg-[#18181A] hover:bg-[#2c2c30] text-[#F7F5F0] transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Печать / PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Закрыть отчёт"
              className="p-2.5 bg-[#F7F5F0]/70 hover:bg-[#F7F5F0] border border-[#18181A]/15 text-[#18181A] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Report Body */}
        <div className="p-6 sm:p-10 space-y-10">
          {/* Artwork Summary Card */}
          <div className="grid grid-cols-1 md:grid-cols-[260px_1fr] gap-8 items-start">
            <div className="bg-[#98C998] p-3">
              <div className="bg-white p-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={previewSrc}
                  alt={artwork.title}
                  className="w-full h-auto object-cover block"
                />
              </div>
            </div>

            <div className="space-y-4">
              <div className="text-xs font-medium uppercase tracking-[0.18em] text-[#18181A]/60">
                Паспорт цифровой картины
              </div>
              <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#18181A] leading-tight">
                «{artwork.title || "Цифровая картина"}»
              </h1>
              <div className="text-base text-[#18181A]/80 space-y-1">
                <p>
                  <span className="font-semibold text-[#18181A]">Автор:</span>{" "}
                  {displayAuthor}
                </p>
                <p>
                  <span className="font-semibold text-[#18181A]">
                    Разрешение:
                  </span>{" "}
                  {artwork.width}×{artwork.height} px (при сохранении HD 2×:{" "}
                  {artwork.width * 2}×{artwork.height * 2} px)
                </p>
                <p>
                  <span className="font-semibold text-[#18181A]">
                    Стиль и формат:
                  </span>{" "}
                  {style?.name} · {artwork.aspectRatioId}
                </p>
              </div>

              <div className="p-4 bg-white border border-[#18181A]/12 space-y-1.5">
                <div className="text-xs font-semibold uppercase tracking-[0.14em] text-[#18181A]/55">
                  Замысел (текстовый промпт)
                </div>
                <p className="text-base text-[#18181A] leading-relaxed">
                  {artwork.originalPrompt}
                </p>
              </div>
            </div>
          </div>

          {/* 5 Stages of Creation */}
          <section className="space-y-4">
            <div className="border-b border-[#18181A]/15 pb-3">
              <h3 className="font-display text-3xl font-semibold text-[#18181A]">
                Этапы создания работы
              </h3>
            </div>
            <div className="space-y-3.5">
              {stages.map((stage) => (
                <div
                  key={stage.num}
                  className="p-5 bg-white border border-[#18181A]/12 flex flex-col sm:flex-row gap-4 items-start"
                >
                  <span className="inline-flex items-center justify-center px-3 py-1 bg-[#F5DE6B] text-[#18181A] text-sm font-semibold shrink-0">
                    Этап {stage.num}
                  </span>
                  <div className="space-y-1.5">
                    <h4 className="text-base sm:text-lg font-semibold text-[#18181A]">
                      {stage.title}
                    </h4>
                    <p className="text-sm sm:text-base text-[#18181A]/80 leading-relaxed">
                      {stage.text}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
