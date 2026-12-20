"use client";

import React from "react";
import { X, RotateCcw, Brush, Undo2, Trash2 } from "lucide-react";
import {
  DEFAULT_ADJUSTMENTS,
  FILTER_PRESETS,
  PaintingAdjustments,
  TEXTURE_OPTIONS,
  TextureType,
} from "@/lib/art-presets";

export interface BrushConfig {
  enabled: boolean;
  color: string;
  size: number;
  opacity: number;
}

interface EditDrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  onTitleChange: (val: string) => void;
  author: string;
  onAuthorChange: (val: string) => void;
  adjustments: PaintingAdjustments;
  onAdjustmentsChange: (next: PaintingAdjustments) => void;
  brush: BrushConfig;
  onBrushChange: (next: BrushConfig) => void;
  strokesCount: number;
  onUndoStroke: () => void;
  onClearStrokes: () => void;
}

const BRUSH_COLORS = [
  "#18181A",
  "#FFFFFF",
  "#8C2D38",
  "#2F5D50",
  "#C49A3D",
  "#2B4C7E",
];

export default function EditDrawer({
  open,
  onClose,
  title,
  onTitleChange,
  author,
  onAuthorChange,
  adjustments,
  onAdjustmentsChange,
  brush,
  onBrushChange,
  strokesCount,
  onUndoStroke,
  onClearStrokes,
}: EditDrawerProps) {
  if (!open) return null;

  const updateAdj = <K extends keyof PaintingAdjustments>(
    key: K,
    value: PaintingAdjustments[K]
  ) => {
    onAdjustmentsChange({ ...adjustments, [key]: value });
  };

  return (
    <aside className="fixed right-0 top-0 bottom-0 z-50 w-full max-w-[350px] bg-[#F7F5F0] text-[#18181A] border-l border-[#18181A]/12 flex flex-col shadow-[0_0_48px_rgba(24,24,26,0.12)]">
      <div className="flex items-center justify-between px-6 py-4 border-b border-[#18181A]/10 bg-[#F5DE6B]/45">
        <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[#18181A]">
          Обработка полотна
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onAdjustmentsChange({ ...DEFAULT_ADJUSTMENTS })}
            title="Сбросить настройки"
            className="p-1.5 rounded-md text-[#18181A]/65 hover:text-[#18181A] hover:bg-[#18181A]/8 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md text-[#18181A]/65 hover:text-[#18181A] hover:bg-[#18181A]/8 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {/* Filter Presets */}
        <section className="space-y-2.5">
          <div className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#18181A]/55">
            Стилизация
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {FILTER_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() =>
                  onAdjustmentsChange({
                    ...DEFAULT_ADJUSTMENTS,
                    ...preset.adjustments,
                  })
                }
                className="py-2 px-2 rounded-md bg-white hover:bg-[#F5DE6B]/60 border border-[#18181A]/12 text-xs text-[#18181A] transition-colors cursor-pointer"
              >
                {preset.name}
              </button>
            ))}
          </div>
        </section>

        {/* Color Sliders */}
        <section className="space-y-3.5">
          <div className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#18181A]/55">
            Цветокоррекция
          </div>
          <CleanSlider
            label="Яркость"
            value={adjustments.brightness}
            min={60}
            max={140}
            suffix="%"
            onChange={(v) => updateAdj("brightness", v)}
          />
          <CleanSlider
            label="Контраст"
            value={adjustments.contrast}
            min={60}
            max={150}
            suffix="%"
            onChange={(v) => updateAdj("contrast", v)}
          />
          <CleanSlider
            label="Насыщенность"
            value={adjustments.saturation}
            min={0}
            max={180}
            suffix="%"
            onChange={(v) => updateAdj("saturation", v)}
          />
          <CleanSlider
            label="Температура"
            value={adjustments.warmth}
            min={-40}
            max={40}
            suffix=""
            onChange={(v) => updateAdj("warmth", v)}
          />
          <CleanSlider
            label="Виньетка"
            value={adjustments.vignette}
            min={0}
            max={80}
            suffix="%"
            onChange={(v) => updateAdj("vignette", v)}
          />
        </section>

        {/* Surface Texture */}
        <section className="space-y-2.5">
          <div className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#18181A]/55">
            Фактура поверхности
          </div>
          <div className="flex flex-wrap gap-1.5">
            {TEXTURE_OPTIONS.map((t) => {
              const active = adjustments.texture === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => updateAdj("texture", t.id as TextureType)}
                  className={`px-2.5 py-1.5 rounded-md text-xs border transition-colors cursor-pointer ${
                    active
                      ? "bg-[#18181A] text-[#F7F5F0] border-[#18181A] font-medium"
                      : "bg-white text-[#18181A]/80 border-[#18181A]/12 hover:border-[#18181A]/40"
                  }`}
                >
                  {t.name}
                </button>
              );
            })}
          </div>
          {adjustments.texture !== "none" && (
            <CleanSlider
              label="Выраженность фактуры"
              value={adjustments.textureOpacity}
              min={10}
              max={80}
              suffix="%"
              onChange={(v) => updateAdj("textureOpacity", v)}
            />
          )}
        </section>

        {/* Artist Brush / Signature */}
        <section className="space-y-3 pt-4 border-t border-[#18181A]/10">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#18181A]/55">
              Кисть и подпись
            </span>
            <button
              type="button"
              onClick={() =>
                onBrushChange({ ...brush, enabled: !brush.enabled })
              }
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                brush.enabled
                  ? "bg-[#18181A] text-[#F7F5F0] border-[#18181A]"
                  : "bg-white text-[#18181A] border-[#18181A]/15 hover:border-[#18181A]/40"
              }`}
            >
              <Brush className="w-3 h-3" />
              <span>{brush.enabled ? "Активна" : "Включить"}</span>
            </button>
          </div>

          {brush.enabled && (
            <div className="space-y-3 pt-1">
              <div className="flex items-center gap-2">
                {BRUSH_COLORS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => onBrushChange({ ...brush, color: hex })}
                    className={`w-5 h-5 rounded-full border transition-transform cursor-pointer ${
                      brush.color === hex
                        ? "border-[#18181A] ring-2 ring-[#18181A]/20 scale-110"
                        : "border-[#18181A]/25"
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
              <CleanSlider
                label="Размер кисти"
                value={brush.size}
                min={2}
                max={32}
                suffix="px"
                onChange={(v) => onBrushChange({ ...brush, size: v })}
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={strokesCount === 0}
                  onClick={onUndoStroke}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 rounded-md bg-white hover:bg-[#18181A]/5 border border-[#18181A]/15 disabled:opacity-35 text-xs text-[#18181A] cursor-pointer"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                  <span>Отменить</span>
                </button>
                <button
                  type="button"
                  disabled={strokesCount === 0}
                  onClick={onClearStrokes}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 rounded-md bg-white hover:bg-[#CBB0AC]/40 border border-[#18181A]/15 disabled:opacity-35 text-xs text-[#18181A] cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Очистить</span>
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Artwork Title & Author */}
        <section className="space-y-2.5 pt-4 border-t border-[#18181A]/10">
          <div className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#18181A]/55">
            Данные для выставки
          </div>
          <input
            type="text"
            value={title}
            onChange={(e) => onTitleChange(e.target.value)}
            placeholder="Название работы"
            className="w-full rounded-md bg-white border border-[#18181A]/15 px-3 py-2 text-xs text-[#18181A] placeholder:text-[#18181A]/40 focus:outline-none focus:border-[#18181A]/50"
          />
          <input
            type="text"
            value={author}
            onChange={(e) => onAuthorChange(e.target.value)}
            placeholder="Автор"
            className="w-full rounded-md bg-white border border-[#18181A]/15 px-3 py-2 text-xs text-[#18181A] placeholder:text-[#18181A]/40 focus:outline-none focus:border-[#18181A]/50"
          />
        </section>
      </div>
    </aside>
  );
}

function CleanSlider({
  label,
  value,
  min,
  max,
  suffix,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  suffix: string;
  onChange: (val: number) => void;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="text-[#18181A]/75">{label}</span>
        <span className="font-mono text-[#18181A] text-[11px]">
          {value}
          {suffix}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full"
      />
    </div>
  );
}
