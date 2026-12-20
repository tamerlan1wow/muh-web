"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowRight,
  Download,
  FileText,
  Frame,
  Grid3X3,
  SlidersHorizontal,
  SplitSquareHorizontal,
  ChevronDown,
  AlertCircle,
} from "lucide-react";
import {
  ART_STYLES,
  ASPECT_RATIOS,
  AUTHOR_PROFILE,
  BrushPoint,
  BrushStroke,
  COLOR_PALETTES,
  COMPOSITIONS,
  DEFAULT_ADJUSTMENTS,
  GeneratedArtwork,
  GridOverlay,
  LIGHTING_OPTIONS,
  PROMPT_INSPIRATIONS,
  PaintingAdjustments,
} from "@/lib/art-presets";
import { exportArtworkDataUrl, renderPaintingToCanvas } from "@/lib/canvas-engine";
import EditDrawer, { BrushConfig } from "@/components/EditDrawer";
import ExhibitionModal from "@/components/ExhibitionModal";
import ProjectReportModal from "@/components/ProjectReportModal";
import GalleryDrawer from "@/components/GalleryDrawer";

declare global {
  interface Window {
    puter?: {
      ai?: {
        txt2img: (
          prompt: string,
          options?: Record<string, unknown>
        ) => Promise<HTMLImageElement>;
      };
    };
  }
}

const STORAGE_KEY = "atelier_minimal_paintings_v2";

function getNowMs(): number {
  return Date.now();
}

function createRandomSeed(): number {
  return Math.floor(Math.random() * 999999999) + 1;
}

function createUniqueId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

const GRID_CYCLE: { id: GridOverlay; label: string }[] = [
  { id: "none", label: "Сетка" },
  { id: "thirds", label: "Правило третей" },
  { id: "golden", label: "Золотое сечение" },
  { id: "center", label: "Оси" },
];

async function decodeImageElement(
  imgEl: HTMLImageElement
): Promise<{
  dataUrl: string;
  width: number;
  height: number;
  img: HTMLImageElement;
}> {
  const src = imgEl.src;
  if (!src) {
    throw new Error("Генератор вернул пустое изображение");
  }

  const loadedImg = await new Promise<HTMLImageElement>((resolve, reject) => {
    const fresh = new Image();
    if (src.startsWith("http://") || src.startsWith("https://")) {
      fresh.crossOrigin = "anonymous";
    }
    fresh.onload = () => resolve(fresh);
    fresh.onerror = () =>
      reject(new Error("Не удалось декодировать сгенерированное изображение"));
    fresh.src = src;
  });

  const width = loadedImg.naturalWidth || 1024;
  const height = loadedImg.naturalHeight || 1024;

  if (src.startsWith("data:image/")) {
    return { dataUrl: src, width, height, img: loadedImg };
  }

  try {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.drawImage(loadedImg, 0, 0, width, height);
      return {
        dataUrl: canvas.toDataURL("image/png"),
        width,
        height,
        img: loadedImg,
      };
    }
  } catch {
    // keep raw src if cross-origin
  }

  return { dataUrl: src, width, height, img: loadedImg };
}

export default function HomePage() {
  const [prompt, setPrompt] = useState("");
  const [styleId, setStyleId] = useState("oil-painting");
  const [aspectRatioId, setAspectRatioId] = useState("1:1");
  const [compositionId, setCompositionId] = useState("auto");
  const [paletteId, setPaletteId] = useState("auto");
  const [lightingId, setLightingId] = useState("auto");
  const [showMoreOptions, setShowMoreOptions] = useState(false);

  // Generation & gallery
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatingPrompt, setGeneratingPrompt] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [artworks, setArtworks] = useState<GeneratedArtwork[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);

  // Canvas editing state
  const studioRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const [loadedArtworkId, setLoadedArtworkId] = useState<string | null>(null);
  const [grid, setGrid] = useState<GridOverlay>("none");
  const [compareMode, setCompareMode] = useState(false);
  const [compareSplit, setCompareSplit] = useState(0.5);
  const [brush, setBrush] = useState<BrushConfig>({
    enabled: false,
    color: "#18181A",
    size: 8,
    opacity: 0.9,
  });
  const [draftStroke, setDraftStroke] = useState<BrushStroke | null>(null);
  const drawingRef = useRef(false);

  // Drawers & Modals
  const [editOpen, setEditOpen] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [exhibitionOpen, setExhibitionOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as GeneratedArtwork[];
          if (Array.isArray(parsed) && parsed.length > 0) {
            const normalized = parsed.map((a) =>
              a.author === "Мухамеджан Кумарбекулы" ||
              a.author === "Автор проекта"
                ? { ...a, author: AUTHOR_PROFILE.fullName }
                : a
            );
            setArtworks(normalized);
            setActiveId(normalized[0].id);
          }
        }
      } catch {
        // ignore
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const persistArtworks = (
    updater: (prev: GeneratedArtwork[]) => GeneratedArtwork[]
  ) => {
    setArtworks((prev) => {
      const next = updater(prev);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next.slice(0, 6)));
      } catch {
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(next.slice(0, 2)));
        } catch {
          // memory only
        }
      }
      return next;
    });
  };

  const activeArtwork = useMemo(
    () => artworks.find((a) => a.id === activeId) ?? null,
    [artworks, activeId]
  );

  // Decode active artwork image
  useEffect(() => {
    if (!activeArtwork?.imageDataUrl) {
      imageRef.current = null;
      return;
    }

    if (loadedArtworkId === activeArtwork.id && imageRef.current) {
      return;
    }

    let cancelled = false;
    imageRef.current = null;

    const img = new Image();
    if (
      activeArtwork.imageDataUrl.startsWith("http://") ||
      activeArtwork.imageDataUrl.startsWith("https://")
    ) {
      img.crossOrigin = "anonymous";
    }
    img.onload = () => {
      if (cancelled) return;
      imageRef.current = img;
      setLoadedArtworkId(activeArtwork.id);
    };
    img.onerror = () => {
      if (cancelled) return;
      imageRef.current = null;
      setLoadedArtworkId(null);
    };
    img.src = activeArtwork.imageDataUrl;

    return () => {
      cancelled = true;
    };
  }, [activeArtwork?.id, activeArtwork?.imageDataUrl, loadedArtworkId]);

  // Render canvas strictly for activeArtwork.id
  useEffect(() => {
    const canvas = canvasRef.current;
    const img = imageRef.current;
    if (
      !canvas ||
      !img ||
      !activeArtwork ||
      isGenerating ||
      loadedArtworkId !== activeArtwork.id
    ) {
      return;
    }

    if (
      canvas.width !== activeArtwork.width ||
      canvas.height !== activeArtwork.height
    ) {
      canvas.width = activeArtwork.width;
      canvas.height = activeArtwork.height;
    }

    const strokes = draftStroke
      ? [...activeArtwork.strokes, draftStroke]
      : activeArtwork.strokes;

    renderPaintingToCanvas(canvas, img, activeArtwork.adjustments, strokes, {
      grid,
      compareSplit: compareMode ? compareSplit : null,
    });
  }, [
    activeArtwork,
    loadedArtworkId,
    grid,
    compareMode,
    compareSplit,
    draftStroke,
    isGenerating,
  ]);

  const scrollToStudio = () => {
    studioRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleGenerate = async (overrides?: {
    prompt?: string;
    title?: string;
    styleId?: string;
    aspectRatioId?: string;
  }) => {
    const targetPrompt = (overrides?.prompt ?? prompt).trim();
    if (!targetPrompt || isGenerating) return;

    const targetStyle = overrides?.styleId ?? styleId;
    const targetRatio = overrides?.aspectRatioId ?? aspectRatioId;
    const startedAt = getNowMs();
    const freshSeed = createRandomSeed();

    setIsGenerating(true);
    setGeneratingPrompt(targetPrompt);
    setError(null);
    setBrush((b) => ({ ...b, enabled: false }));
    setCompareMode(false);

    try {
      const derivedTitle =
        overrides?.title ||
        targetPrompt.slice(0, 42).replace(/[.,;:!?]+$/, "") +
          (targetPrompt.length > 42 ? "…" : "");

      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({
          prompt: targetPrompt,
          styleId: targetStyle,
          compositionId,
          paletteId,
          lightingId,
          aspectRatioId: targetRatio,
          seed: freshSeed,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Не удалось сгенерировать картину");
      }

      let imageDataUrl = data.imageDataUrl as string | undefined;
      let width = (data.width as number) || 1024;
      let height = (data.height as number) || 1024;
      let modelName = (data.modelName as string) || "FLUX.1-schnell";
      let preloadedImg: HTMLImageElement | null = null;

      if (data.useClientFlux) {
        let puterApi = window.puter?.ai;
        if (!puterApi) {
          for (let i = 0; i < 15; i++) {
            await new Promise((r) => setTimeout(r, 200));
            if (window.puter?.ai) {
              puterApi = window.puter.ai;
              break;
            }
          }
        }

        if (puterApi?.txt2img) {
          const ratioParts = targetRatio.split(":").map(Number);
          const ratioObj =
            ratioParts.length === 2 && ratioParts[0] && ratioParts[1]
              ? { w: ratioParts[0], h: ratioParts[1] }
              : { w: 1, h: 1 };

          let imgEl: HTMLImageElement;
          try {
            imgEl = await puterApi.txt2img(data.finalPrompt, {
              model: "black-forest-labs/FLUX.1-schnell",
              ratio: ratioObj,
              seed: freshSeed,
            });
          } catch {
            imgEl = await puterApi.txt2img(data.finalPrompt, {
              ratio: ratioObj,
              seed: freshSeed,
            });
          }

          const decoded = await decodeImageElement(imgEl);
          imageDataUrl = decoded.dataUrl;
          width = decoded.width;
          height = decoded.height;
          preloadedImg = decoded.img;
          modelName = "FLUX.1-schnell";
        } else {
          const fallbackRes = await fetch("/api/generate", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            cache: "no-store",
            body: JSON.stringify({
              prompt: targetPrompt,
              styleId: targetStyle,
              compositionId,
              paletteId,
              lightingId,
              aspectRatioId: targetRatio,
              seed: freshSeed,
              forceServerFlux: true,
            }),
          });
          const fallbackData = await fallbackRes.json();
          if (!fallbackRes.ok || !fallbackData.imageDataUrl) {
            throw new Error(
              fallbackData.error || "Не удалось сгенерировать картину"
            );
          }
          imageDataUrl = fallbackData.imageDataUrl;
          width = fallbackData.width;
          height = fallbackData.height;
          modelName = fallbackData.modelName || "FLUX.1-schnell";
        }
      }

      if (!imageDataUrl) {
        throw new Error("Пустой ответ от генератора");
      }

      const newId = createUniqueId("art");
      const created: GeneratedArtwork = {
        id: newId,
        title: derivedTitle,
        author: AUTHOR_PROFILE.fullName,
        originalPrompt: data.originalPrompt,
        translatedPrompt: data.translatedPrompt,
        finalPrompt: data.finalPrompt,
        modelName,
        styleId: data.styleId,
        compositionId: data.compositionId,
        paletteId: data.paletteId,
        lightingId: data.lightingId,
        aspectRatioId: data.aspectRatioId,
        width,
        height,
        seed: data.seed || freshSeed,
        imageDataUrl,
        createdAt: new Date().toISOString(),
        generationMs: getNowMs() - startedAt,
        adjustments: { ...DEFAULT_ADJUSTMENTS },
        strokes: [],
      };

      if (preloadedImg) {
        imageRef.current = preloadedImg;
        setLoadedArtworkId(newId);
      } else {
        imageRef.current = null;
        setLoadedArtworkId(null);
      }

      persistArtworks((prev) => [created, ...prev]);
      setActiveId(newId);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : typeof err === "object" && err !== null && "message" in err
          ? String((err as { message: unknown }).message)
          : "Ошибка генерации. Попробуйте ещё раз.";
      setError(msg);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleInspirationClick = (idx: number) => {
    const item = PROMPT_INSPIRATIONS[idx];
    if (!item) return;
    setPrompt(item.prompt);
    setStyleId(item.styleId);
    setAspectRatioId(item.aspectRatioId);
    setCompositionId("auto");
    setPaletteId("auto");
    setLightingId("auto");
    scrollToStudio();
    void handleGenerate({
      prompt: item.prompt,
      title: item.title,
      styleId: item.styleId,
      aspectRatioId: item.aspectRatioId,
    });
  };

  const updateActiveArtwork = (
    updater: (art: GeneratedArtwork) => GeneratedArtwork
  ) => {
    if (!activeId) return;
    persistArtworks((prev) =>
      prev.map((a) => (a.id === activeId ? updater(a) : a))
    );
  };

  const handleAdjustmentsChange = (next: PaintingAdjustments) => {
    updateActiveArtwork((a) => ({ ...a, adjustments: next }));
  };

  const getNormalizedPoint = (
    e: React.PointerEvent<HTMLCanvasElement>
  ): BrushPoint | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    return {
      x: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!brush.enabled || !activeArtwork) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getNormalizedPoint(e);
    if (!pt) return;
    drawingRef.current = true;
    setDraftStroke({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      points: [pt],
      color: brush.color,
      size: brush.size,
      opacity: brush.opacity,
    });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !brush.enabled) return;
    const pt = getNormalizedPoint(e);
    if (!pt) return;
    setDraftStroke((prev) =>
      prev ? { ...prev, points: [...prev.points, pt] } : prev
    );
  };

  const handlePointerUp = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    if (draftStroke && draftStroke.points.length > 0) {
      updateActiveArtwork((a) => ({
        ...a,
        strokes: [...a.strokes, draftStroke],
      }));
    }
    setDraftStroke(null);
  };

  const handleDownload = async (upscale = 2) => {
    if (!activeArtwork) return;
    try {
      const dataUrl = await exportArtworkDataUrl(
        activeArtwork.imageDataUrl,
        activeArtwork.width,
        activeArtwork.height,
        activeArtwork.adjustments,
        activeArtwork.strokes,
        upscale
      );
      const link = document.createElement("a");
      const safe = (activeArtwork.title || "painting")
        .toLowerCase()
        .replace(/[^a-zа-яё0-9]+/gi, "-")
        .replace(/^-|-$/g, "");
      link.download = `${safe || "painting"}.png`;
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch {
      setError("Не удалось сохранить PNG.");
    }
  };

  const cycleGrid = () => {
    const idx = GRID_CYCLE.findIndex((g) => g.id === grid);
    setGrid(GRID_CYCLE[(idx + 1) % GRID_CYCLE.length].id);
  };

  const currentGridLabel =
    GRID_CYCLE.find((g) => g.id === grid)?.label ?? "Сетка";
  const currentStyle = activeArtwork
    ? ART_STYLES.find((s) => s.id === activeArtwork.styleId)
    : null;

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F5F0] text-[#18181A]">
      {/* =====================================================================
          BAND 1 — WARM MUSEUM OCHRE HERO (#F5DE6B)
      ===================================================================== */}
      <section className="no-print bg-[#F5DE6B] text-[#18181A]">
        {/* Crisp, Symmetrical 3-Zone Navigation Bar */}
        <header className="border-b border-[#18181A]/12">
          <div className="max-w-6xl mx-auto px-6 sm:px-10 h-18 flex items-center justify-between gap-6">
            <nav className="hidden md:flex items-center gap-8 text-sm font-medium tracking-[0.06em] text-[#18181A]/80">
              <a
                href="#collection"
                className="hover:text-[#18181A] transition-colors"
              >
                Коллекция
              </a>
              <a
                href="#studio"
                className="hover:text-[#18181A] transition-colors"
              >
                Студия
              </a>
            </nav>

            <a
              href="#top"
              className="mx-auto md:mx-0 font-display text-xl sm:text-2xl font-semibold tracking-[0.03em] text-[#18181A]"
            >
              {AUTHOR_PROFILE.fullName}
            </a>

            <nav className="hidden md:flex items-center gap-8 text-sm font-medium tracking-[0.06em] text-[#18181A]/80">
              <button
                type="button"
                onClick={() => setGalleryOpen(true)}
                className="hover:text-[#18181A] transition-colors cursor-pointer"
              >
                Галерея{artworks.length > 0 ? ` (${artworks.length})` : ""}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (activeArtwork) {
                    setReportOpen(true);
                  } else if (artworks.length > 0) {
                    setActiveId(artworks[0].id);
                    setReportOpen(true);
                  } else {
                    scrollToStudio();
                  }
                }}
                className="hover:text-[#18181A] transition-colors cursor-pointer"
              >
                Отчёт
              </button>
            </nav>
          </div>
        </header>

        {/* Balanced Architectural 2-Column Hero */}
        <div
          id="top"
          className="max-w-6xl mx-auto px-6 sm:px-10 py-14 sm:py-20 lg:py-24 grid grid-cols-1 md:grid-cols-[1fr_320px] lg:grid-cols-[1fr_360px] gap-12 lg:gap-16 items-center"
        >
          {/* Left: Warm Human Welcome & Actions */}
          <div className="space-y-6 text-center md:text-left">
            <div className="text-xs sm:text-sm font-medium uppercase tracking-[0.18em] text-[#18181A]/70">
              Авторский проект · Цифровая живопись · 2026
            </div>

            <h1 className="font-display text-5xl sm:text-6xl lg:text-[68px] font-semibold leading-[1.06] tracking-[-0.015em] text-[#18181A]">
              Добро пожаловать в студию Мухаммеджана Кумарбекулы
            </h1>

            <p className="text-base sm:text-lg text-[#18181A]/85 leading-relaxed max-w-xl mx-auto md:mx-0">
              Здесь можно превратить любую идею в готовую цифровую картину.
              Опишите сюжет своими словами, подберите стиль и палитру,
              доработайте изображение вручную и сохраните его в высоком качестве.
            </p>

            <div className="pt-2 flex flex-wrap items-center justify-center md:justify-start gap-3.5">
              <button
                type="button"
                onClick={scrollToStudio}
                className="inline-flex items-center gap-2.5 bg-[#18181A] text-[#F7F5F0] hover:bg-[#2c2c30] px-7 py-3.5 text-sm font-medium tracking-[0.04em] transition-colors cursor-pointer"
              >
                <span>Создать картину</span>
                <ArrowDown className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() =>
                  artworks.length > 0 ? setGalleryOpen(true) : scrollToStudio()
                }
                className="inline-flex items-center gap-2.5 bg-transparent text-[#18181A] hover:bg-[#18181A]/8 border border-[#18181A]/35 px-7 py-3.5 text-sm font-medium tracking-[0.04em] transition-colors cursor-pointer"
              >
                <span>Смотреть работы</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Right: Clean Museum-Framed Author Portrait */}
          <div className="mx-auto md:mx-0 w-full max-w-[340px]">
            <div className="bg-[#98C998] p-3">
              <div className="bg-[#F7F5F0] p-2.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={AUTHOR_PROFILE.avatarUrl}
                  alt={AUTHOR_PROFILE.fullName}
                  className="w-full aspect-[4/5] object-cover object-top block"
                />
              </div>
            </div>
            <div className="mt-3.5 flex items-center justify-between text-xs sm:text-sm font-medium text-[#18181A]/75">
              <span>{AUTHOR_PROFILE.fullName}</span>
              <span>Автор</span>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          BAND 2 — DUSTY ROSE-TAUPE EXHIBITION GALLERY BAND (#CBB0AC)
      ===================================================================== */}
      <section
        id="collection"
        className="no-print bg-[#CBB0AC] text-[#18181A] py-16 sm:py-20 px-6 sm:px-10"
      >
        <div className="max-w-6xl mx-auto space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#18181A]/15 pb-5">
            <div className="space-y-1.5">
              <div className="text-xs sm:text-sm font-medium uppercase tracking-[0.16em] text-[#18181A]/70">
                {artworks.length > 0 ? "Галерея студии" : "Идеи для начала"}
              </div>
              <h2 className="font-display text-4xl sm:text-5xl font-semibold text-[#18181A]">
                {artworks.length > 0
                  ? "Созданные полотна"
                  : "Сюжеты для первой картины"}
              </h2>
            </div>

            <button
              type="button"
              onClick={scrollToStudio}
              className="self-start sm:self-auto inline-flex items-center gap-2 text-sm font-medium text-[#18181A]/85 hover:text-[#18181A] transition-colors cursor-pointer"
            >
              <span>Перейти в студию</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {/* Perfectly Aligned 3-Column Museum Cards in Muted Sage Frames */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {PROMPT_INSPIRATIONS.slice(0, 3).map((item, idx) => {
              const savedWork = artworks[idx];
              const styleLabel =
                ART_STYLES.find(
                  (s) => s.id === (savedWork?.styleId ?? item.styleId)
                )?.name ?? "Живопись";

              return (
                <button
                  key={savedWork ? savedWork.id : item.title}
                  type="button"
                  onClick={() => {
                    if (savedWork) {
                      setActiveId(savedWork.id);
                      setPrompt(savedWork.originalPrompt);
                      scrollToStudio();
                    } else {
                      handleInspirationClick(idx);
                    }
                  }}
                  className="group text-left bg-[#F7F5F0] p-4 transition-all hover:-translate-y-0.5 hover:shadow-[0_14px_32px_rgba(24,24,26,0.1)] cursor-pointer flex flex-col"
                >
                  <div className="bg-[#98C998] p-2.5 w-full">
                    {savedWork ? (
                      <div className="aspect-[4/3] w-full overflow-hidden bg-[#18181A]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={savedWork.imageDataUrl}
                          alt={savedWork.title}
                          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                        />
                      </div>
                    ) : (
                      <div className="aspect-[4/3] w-full bg-[#1C1D20] text-[#F7F5F0] p-6 flex flex-col justify-between">
                        <span className="text-xs font-medium tracking-[0.14em] uppercase text-[#F5DE6B]">
                          0{idx + 1} · {styleLabel}
                        </span>
                        <div className="space-y-2">
                          <div className="font-display text-2xl sm:text-3xl font-medium leading-tight">
                            {item.title}
                          </div>
                          <p className="text-sm text-[#F7F5F0]/75 line-clamp-2 leading-relaxed">
                            {item.prompt}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="pt-4 pb-1 px-1 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-display text-2xl font-semibold text-[#18181A] truncate">
                        {savedWork ? savedWork.title : item.title}
                      </div>
                      <div className="text-xs sm:text-sm text-[#18181A]/60 mt-0.5">
                        {styleLabel}
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#18181A]/50 group-hover:text-[#18181A] group-hover:translate-x-0.5 transition-all shrink-0" />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* =====================================================================
          BAND 3 — ALABASTER DIGITAL PAINTING STUDIO (#F7F5F0)
      ===================================================================== */}
      <main
        id="studio"
        ref={studioRef}
        className={`no-print flex-1 bg-[#F7F5F0] text-[#18181A] py-16 sm:py-24 px-6 sm:px-10 transition-all ${
          editOpen ? "lg:pr-[380px]" : ""
        }`}
      >
        <div className="max-w-4xl mx-auto flex flex-col items-center space-y-10">
          {/* Studio Header */}
          <div className="text-center space-y-2.5 max-w-xl">
            <div className="text-xs sm:text-sm font-medium uppercase tracking-[0.18em] text-[#18181A]/60">
              Студия генерации · FLUX.1-schnell
            </div>
            <h2 className="font-display text-4xl sm:text-5xl font-semibold text-[#18181A]">
              Создание цифровой картины
            </h2>
          </div>

          {/* Clean, Aligned Prompt Composer */}
          <div className="w-full max-w-3xl space-y-3.5">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleGenerate();
              }}
              className="flex flex-col sm:flex-row items-stretch bg-white border border-[#18181A]/20 focus-within:border-[#18181A] transition-colors shadow-[0_4px_24px_rgba(24,24,26,0.04)]"
            >
              <input
                type="text"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Опишите сюжет, настроение и детали картины..."
                className="flex-1 bg-transparent px-5 py-4 text-base text-[#18181A] placeholder:text-[#18181A]/45 focus:outline-none"
              />
              <button
                type="submit"
                disabled={isGenerating || !prompt.trim()}
                className="px-8 py-4 text-sm font-medium tracking-[0.06em] inline-flex items-center justify-center gap-2.5 bg-[#18181A] text-[#F7F5F0] hover:bg-[#2c2c30] transition-colors disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer shrink-0"
              >
                <span>{isGenerating ? "Создаём..." : "Создать"}</span>
                {!isGenerating && <ArrowRight className="w-4 h-4" />}
              </button>
            </form>

            {/* Clean Uniform Controls Row */}
            <div className="flex flex-wrap items-center gap-2.5">
              <select
                value={styleId}
                onChange={(e) => setStyleId(e.target.value)}
                aria-label="Стиль живописи"
                className="bg-white border border-[#18181A]/15 hover:border-[#18181A]/40 px-4 py-2.5 text-sm text-[#18181A] focus:outline-none focus:border-[#18181A] transition-colors cursor-pointer"
              >
                {ART_STYLES.map((s) => (
                  <option key={s.id} value={s.id}>
                    Стиль: {s.name}
                  </option>
                ))}
              </select>

              <select
                value={aspectRatioId}
                onChange={(e) => setAspectRatioId(e.target.value)}
                aria-label="Формат холста"
                className="bg-white border border-[#18181A]/15 hover:border-[#18181A]/40 px-4 py-2.5 text-sm text-[#18181A] focus:outline-none focus:border-[#18181A] transition-colors cursor-pointer"
              >
                {ASPECT_RATIOS.map((r) => (
                  <option key={r.id} value={r.id}>
                    Формат: {r.label}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setShowMoreOptions(!showMoreOptions)}
                className={`inline-flex items-center gap-1.5 px-4 py-2.5 text-sm border transition-colors cursor-pointer ${
                  showMoreOptions ||
                  compositionId !== "auto" ||
                  paletteId !== "auto" ||
                  lightingId !== "auto"
                    ? "bg-[#F5DE6B] border-[#18181A]/30 text-[#18181A] font-medium"
                    : "bg-white border-[#18181A]/15 text-[#18181A]/85 hover:border-[#18181A]/40"
                }`}
              >
                <span>Композиция и свет</span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform ${
                    showMoreOptions ? "rotate-180" : ""
                  }`}
                />
              </button>
            </div>

            {showMoreOptions && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 p-5 bg-white border border-[#18181A]/15">
                <label className="space-y-1.5">
                  <span className="text-xs font-medium uppercase tracking-[0.12em] text-[#18181A]/60">
                    Композиция
                  </span>
                  <select
                    value={compositionId}
                    onChange={(e) => setCompositionId(e.target.value)}
                    className="w-full bg-[#F7F5F0] border border-[#18181A]/15 px-3 py-2.5 text-sm text-[#18181A] focus:outline-none focus:border-[#18181A]"
                  >
                    {COMPOSITIONS.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1.5">
                  <span className="text-xs font-medium uppercase tracking-[0.12em] text-[#18181A]/60">
                    Цветовая палитра
                  </span>
                  <select
                    value={paletteId}
                    onChange={(e) => setPaletteId(e.target.value)}
                    className="w-full bg-[#F7F5F0] border border-[#18181A]/15 px-3 py-2.5 text-sm text-[#18181A] focus:outline-none focus:border-[#18181A]"
                  >
                    {COLOR_PALETTES.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1.5">
                  <span className="text-xs font-medium uppercase tracking-[0.12em] text-[#18181A]/60">
                    Освещение
                  </span>
                  <select
                    value={lightingId}
                    onChange={(e) => setLightingId(e.target.value)}
                    className="w-full bg-[#F7F5F0] border border-[#18181A]/15 px-3 py-2.5 text-sm text-[#18181A] focus:outline-none focus:border-[#18181A]"
                  >
                    {LIGHTING_OPTIONS.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            )}
          </div>

          {/* Error Banner */}
          {error && (
            <div className="max-w-2xl w-full bg-[#CBB0AC]/35 border border-[#18181A]/20 px-5 py-3.5 text-sm text-[#18181A] flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Clean Canvas Stage */}
          <div className="w-full flex flex-col items-center justify-center">
            {isGenerating ? (
              <div className="py-16 px-8 w-full max-w-xl bg-white border border-[#18181A]/12 flex flex-col items-center gap-4 text-center">
                <div className="w-9 h-9 border-2 border-[#18181A]/15 border-t-[#18181A] rounded-full animate-spin" />
                <div className="space-y-1.5">
                  <p className="font-display text-3xl font-medium text-[#18181A]">
                    Пишем картину
                  </p>
                  {generatingPrompt && (
                    <p className="text-sm sm:text-base text-[#18181A]/65 line-clamp-2">
                      «{generatingPrompt}»
                    </p>
                  )}
                </div>
              </div>
            ) : activeArtwork ? (
              <div className="w-full flex flex-col items-center gap-6">
                {/* Refined Museum Passe-Partout Presentation */}
                <div className="p-3 sm:p-4 bg-white border border-[#18181A]/12 shadow-[0_24px_60px_rgba(24,24,26,0.1)]">
                  <canvas
                    key={activeArtwork.id}
                    ref={canvasRef}
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onPointerLeave={handlePointerUp}
                    className={`block max-h-[64vh] max-w-full w-auto h-auto bg-[#18181A] select-none touch-none ${
                      brush.enabled ? "cursor-crosshair" : "cursor-default"
                    }`}
                  />
                </div>

                {compareMode && (
                  <div className="w-full max-w-md flex items-center gap-3 px-4 py-3 bg-white border border-[#18181A]/15">
                    <span className="text-xs font-medium uppercase tracking-wider text-[#18181A]/65">
                      До
                    </span>
                    <input
                      type="range"
                      min={5}
                      max={95}
                      value={Math.round(compareSplit * 100)}
                      onChange={(e) =>
                        setCompareSplit(Number(e.target.value) / 100)
                      }
                      className="flex-1"
                    />
                    <span className="text-xs font-medium uppercase tracking-wider text-[#18181A]">
                      После
                    </span>
                  </div>
                )}

                {/* Uniform Minimal Action Toolbar */}
                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setEditOpen(!editOpen)}
                    className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border transition-colors cursor-pointer ${
                      editOpen
                        ? "bg-[#18181A] text-[#F7F5F0] border-[#18181A]"
                        : "bg-white text-[#18181A] border-[#18181A]/15 hover:border-[#18181A]/50"
                    }`}
                  >
                    <SlidersHorizontal className="w-4 h-4" />
                    <span>Обработка</span>
                  </button>

                  <button
                    type="button"
                    onClick={cycleGrid}
                    className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border transition-colors cursor-pointer ${
                      grid !== "none"
                        ? "bg-[#F5DE6B] text-[#18181A] border-[#18181A]/30"
                        : "bg-white text-[#18181A]/85 border-[#18181A]/15 hover:border-[#18181A]/50"
                    }`}
                  >
                    <Grid3X3 className="w-4 h-4" />
                    <span>{currentGridLabel}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setCompareMode(!compareMode)}
                    className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border transition-colors cursor-pointer ${
                      compareMode
                        ? "bg-[#F5DE6B] text-[#18181A] border-[#18181A]/30"
                        : "bg-white text-[#18181A]/85 border-[#18181A]/15 hover:border-[#18181A]/50"
                    }`}
                  >
                    <SplitSquareHorizontal className="w-4 h-4" />
                    <span>До / После</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setExhibitionOpen(true)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium bg-white text-[#18181A]/85 border border-[#18181A]/15 hover:border-[#18181A]/50 transition-colors cursor-pointer"
                  >
                    <Frame className="w-4 h-4" />
                    <span>Выставка</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setReportOpen(true)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium bg-white text-[#18181A]/85 border border-[#18181A]/15 hover:border-[#18181A]/50 transition-colors cursor-pointer"
                  >
                    <FileText className="w-4 h-4" />
                    <span>Отчёт</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDownload(2)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium bg-[#18181A] text-[#F7F5F0] hover:bg-[#2c2c30] border border-[#18181A] transition-colors cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>Скачать PNG</span>
                  </button>
                </div>

                {/* Clean Gallery Caption */}
                <div className="text-center space-y-1.5 max-w-xl">
                  <p className="text-base text-[#18181A]/90">
                    «{activeArtwork.originalPrompt}»
                  </p>
                  <p className="text-xs sm:text-sm text-[#18181A]/55">
                    {currentStyle?.name} · {activeArtwork.width}×
                    {activeArtwork.height} px ·{" "}
                    {activeArtwork.modelName || "FLUX.1-schnell"} ·{" "}
                    {(activeArtwork.generationMs / 1000).toFixed(1)} сек
                  </p>
                </div>
              </div>
            ) : (
              <div className="w-full max-w-3xl bg-white border border-[#18181A]/10 py-14 px-8 text-center space-y-2.5">
                <p className="font-display text-3xl font-medium text-[#18181A]">
                  Холст готов к работе
                </p>
                <p className="text-sm sm:text-base text-[#18181A]/65 max-w-md mx-auto leading-relaxed">
                  Опишите сюжет в поле выше и нажмите «Создать» — картина
                  появится здесь в высоком разрешении.
                </p>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Dignified Minimal Footer */}
      <footer className="no-print bg-[#18181A] text-[#F7F5F0]/85 py-8 px-6 sm:px-10">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-sm">
          <span className="font-display text-lg text-[#F7F5F0]">
            {AUTHOR_PROFILE.fullName}
          </span>
          <span className="text-[#F7F5F0]/60 text-xs sm:text-sm">
            Студия цифровой живописи · 2026
          </span>
        </div>
      </footer>

      {/* Slide-over Post-Processing Drawer */}
      {activeArtwork && (
        <EditDrawer
          open={editOpen}
          onClose={() => setEditOpen(false)}
          title={activeArtwork.title}
          onTitleChange={(val) =>
            updateActiveArtwork((a) => ({ ...a, title: val }))
          }
          author={activeArtwork.author}
          onAuthorChange={(val) =>
            updateActiveArtwork((a) => ({ ...a, author: val }))
          }
          adjustments={activeArtwork.adjustments}
          onAdjustmentsChange={handleAdjustmentsChange}
          brush={brush}
          onBrushChange={setBrush}
          strokesCount={activeArtwork.strokes.length}
          onUndoStroke={() =>
            updateActiveArtwork((a) => ({
              ...a,
              strokes: a.strokes.slice(0, -1),
            }))
          }
          onClearStrokes={() =>
            updateActiveArtwork((a) => ({ ...a, strokes: [] }))
          }
        />
      )}

      {/* Gallery Drawer */}
      <GalleryDrawer
        open={galleryOpen}
        onClose={() => setGalleryOpen(false)}
        artworks={artworks}
        activeId={activeId}
        onSelect={(id) => {
          setActiveId(id);
          const found = artworks.find((a) => a.id === id);
          if (found) {
            setPrompt(found.originalPrompt);
            setStyleId(found.styleId);
            setAspectRatioId(found.aspectRatioId);
            scrollToStudio();
          }
        }}
        onDelete={(id) => {
          persistArtworks((prev) => {
            const next = prev.filter((a) => a.id !== id);
            if (activeId === id) setActiveId(next[0]?.id ?? null);
            return next;
          });
        }}
      />

      {exhibitionOpen && activeArtwork && (
        <ExhibitionModal
          artwork={activeArtwork}
          onClose={() => setExhibitionOpen(false)}
          onDownload={handleDownload}
        />
      )}

      {reportOpen && activeArtwork && (
        <ProjectReportModal
          artwork={activeArtwork}
          onClose={() => setReportOpen(false)}
        />
      )}
    </div>
  );
}
