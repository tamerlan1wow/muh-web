"use client";

import React from "react";
import { X, Trash2, Images } from "lucide-react";
import { ART_STYLES, GeneratedArtwork } from "@/lib/art-presets";

interface GalleryDrawerProps {
  open: boolean;
  onClose: () => void;
  artworks: GeneratedArtwork[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
}

export default function GalleryDrawer({
  open,
  onClose,
  artworks,
  activeId,
  onSelect,
  onDelete,
}: GalleryDrawerProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#18181A]/45 backdrop-blur-xs">
      <div className="w-full max-w-md bg-[#F7F5F0] text-[#18181A] border-l border-[#18181A]/12 h-full flex flex-col shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 bg-[#F5DE6B]/45 border-b border-[#18181A]/10">
          <div className="flex items-center gap-2">
            <Images className="w-4 h-4 text-[#18181A]/75" />
            <h2 className="text-xs uppercase tracking-[0.16em] font-semibold text-[#18181A]">
              Коллекция работ ({artworks.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md text-[#18181A]/65 hover:text-[#18181A] hover:bg-[#18181A]/8 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {artworks.length === 0 ? (
            <div className="text-center py-16 space-y-2 text-[#18181A]/55">
              <Images className="w-7 h-7 mx-auto opacity-45" />
              <p className="text-sm font-medium text-[#18181A]/80">
                Коллекция пока пуста
              </p>
              <p className="text-xs">
                Созданные картины автоматически сохраняются здесь.
              </p>
            </div>
          ) : (
            artworks.map((item) => {
              const isSelected = item.id === activeId;
              const style = ART_STYLES.find((s) => s.id === item.styleId);
              return (
                <div
                  key={item.id}
                  onClick={() => {
                    onSelect(item.id);
                    onClose();
                  }}
                  className={`p-3 rounded-lg border transition-all cursor-pointer flex gap-3.5 items-center ${
                    isSelected
                      ? "bg-white border-[#18181A]/50 shadow-xs"
                      : "bg-white/70 border-[#18181A]/10 hover:border-[#18181A]/30 hover:bg-white"
                  }`}
                >
                  <div className="p-1 bg-[#98C998]/70 rounded-xs shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.imageDataUrl}
                      alt={item.title}
                      className="w-16 h-16 object-cover block"
                    />
                  </div>
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="font-display text-lg font-semibold text-[#18181A] leading-tight truncate">
                      {item.title || "Без названия"}
                    </div>
                    <p className="text-xs text-[#18181A]/65 line-clamp-2">
                      {item.originalPrompt}
                    </p>
                    <div className="flex items-center gap-2 text-[10px] text-[#18181A]/50 uppercase tracking-wider">
                      <span>{style?.name}</span>
                      <span>·</span>
                      <span>
                        {item.width}×{item.height}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDelete(item.id);
                    }}
                    className="p-2 rounded-md text-[#18181A]/45 hover:text-[#18181A] hover:bg-[#CBB0AC]/40 transition-colors cursor-pointer"
                    title="Удалить"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
