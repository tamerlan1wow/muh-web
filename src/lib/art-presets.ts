export interface ArtStyle {
  id: string;
  name: string;
  promptTokens: string;
}

export interface CompositionOption {
  id: string;
  name: string;
  promptTokens: string;
}

export interface ColorPalette {
  id: string;
  name: string;
  swatches: [string, string, string, string];
  promptTokens: string;
}

export interface LightingOption {
  id: string;
  name: string;
  promptTokens: string;
}

export interface AspectRatioOption {
  id: string;
  label: string;
  name: string;
  width: number;
  height: number;
}

export interface FilterPreset {
  id: string;
  name: string;
  adjustments: Partial<PaintingAdjustments>;
}

export type TextureType = "none" | "canvas" | "watercolor" | "grain" | "craquelure";

export type GridOverlay = "none" | "thirds" | "golden" | "center";

export interface PaintingAdjustments {
  brightness: number;
  contrast: number;
  saturation: number;
  warmth: number;
  hue: number;
  sepia: number;
  vignette: number;
  texture: TextureType;
  textureOpacity: number;
}

export interface BrushPoint {
  x: number;
  y: number;
}

export interface BrushStroke {
  id: string;
  points: BrushPoint[];
  color: string;
  size: number;
  opacity: number;
}

export interface GeneratedArtwork {
  id: string;
  title: string;
  author: string;
  originalPrompt: string;
  translatedPrompt: string;
  finalPrompt: string;
  modelName?: string;
  styleId: string;
  compositionId: string;
  paletteId: string;
  lightingId: string;
  aspectRatioId: string;
  width: number;
  height: number;
  seed: number;
  imageDataUrl: string;
  createdAt: string;
  generationMs: number;
  adjustments: PaintingAdjustments;
  strokes: BrushStroke[];
}

export const DEFAULT_ADJUSTMENTS: PaintingAdjustments = {
  brightness: 100,
  contrast: 100,
  saturation: 100,
  warmth: 0,
  hue: 0,
  sepia: 0,
  vignette: 0,
  texture: "none",
  textureOpacity: 35,
};

// Concise, non-intrusive artistic style tags that preserve the user's exact subject
export const ART_STYLES: ArtStyle[] = [
  {
    id: "auto",
    name: "Свободный стиль (по промпту)",
    promptTokens: "digital painting, high quality artwork",
  },
  {
    id: "oil-painting",
    name: "Масляная живопись",
    promptTokens: "oil painting on canvas, visible brushstrokes",
  },
  {
    id: "watercolor",
    name: "Акварель",
    promptTokens: "watercolor painting on textured paper, soft washes",
  },
  {
    id: "impressionism",
    name: "Импрессионизм",
    promptTokens: "impressionist painting, luminous light and painterly brushstrokes",
  },
  {
    id: "digital-fantasy",
    name: "Цифровой арт",
    promptTokens: "detailed digital illustration, rich painterly art",
  },
  {
    id: "realism",
    name: "Реализм",
    promptTokens: "realistic fine art painting, natural light and fine detail",
  },
  {
    id: "cyberpunk",
    name: "Киберпанк",
    promptTokens: "cyberpunk digital painting, atmospheric neon lighting",
  },
  {
    id: "anime-art",
    name: "Аниме-иллюстрация",
    promptTokens: "anime painting style, expressive cinematic lighting",
  },
  {
    id: "surrealism",
    name: "Сюрреализм",
    promptTokens: "surrealist fine art painting, dreamlike poetic imagery",
  },
  {
    id: "charcoal-ink",
    name: "Графика углём и тушью",
    promptTokens: "charcoal and ink fine art drawing on textured paper",
  },
];

export const COMPOSITIONS: CompositionOption[] = [
  { id: "auto", name: "Авто (по сюжету)", promptTokens: "" },
  { id: "rule-of-thirds", name: "Правило третей", promptTokens: "rule of thirds composition" },
  { id: "golden-ratio", name: "Золотое сечение", promptTokens: "golden ratio balanced composition" },
  { id: "symmetrical", name: "Симметрия", promptTokens: "centered symmetrical composition" },
  { id: "wide-panorama", name: "Панорама", promptTokens: "wide panoramic landscape view" },
  { id: "intimate-portrait", name: "Крупный план", promptTokens: "close-up framing" },
];

export const COLOR_PALETTES: ColorPalette[] = [
  {
    id: "auto",
    name: "Авто (по сюжету)",
    swatches: ["#d4a853", "#4b6b8a", "#8c5a3c", "#e6dfd5"],
    promptTokens: "",
  },
  {
    id: "warm-sunset",
    name: "Тёплый закат",
    swatches: ["#f59e0b", "#ea580c", "#9f1239", "#31102f"],
    promptTokens: "warm amber and crimson color palette",
  },
  {
    id: "emerald-nature",
    name: "Природный изумруд",
    swatches: ["#064e3b", "#10b981", "#ca8a04", "#fef3c7"],
    promptTokens: "natural emerald green and warm ochre palette",
  },
  {
    id: "arctic-blue",
    name: "Холодная лазурь",
    swatches: ["#0f172a", "#1d4ed8", "#38bdf8", "#e0f2fe"],
    promptTokens: "cool cobalt blue and silver mist palette",
  },
  {
    id: "cyber-neon",
    name: "Неон",
    swatches: ["#090d26", "#ec4899", "#06b6d4", "#a855f7"],
    promptTokens: "neon magenta and cyan palette",
  },
  {
    id: "pastel-dream",
    name: "Пастель",
    swatches: ["#f9a8d4", "#fed7aa", "#c4b5fd", "#f8fafc"],
    promptTokens: "soft pastel color palette",
  },
  {
    id: "noir-monochrome",
    name: "Монохром",
    swatches: ["#09090b", "#3f3f46", "#a1a1aa", "#f4f4f5"],
    promptTokens: "black and white monochrome palette",
  },
];

export const LIGHTING_OPTIONS: LightingOption[] = [
  { id: "auto", name: "Авто", promptTokens: "" },
  { id: "golden-hour", name: "Золотой час", promptTokens: "golden hour sunlight" },
  { id: "chiaroscuro", name: "Контрастная светотень", promptTokens: "dramatic chiaroscuro lighting" },
  { id: "soft-diffused", name: "Мягкий свет", promptTokens: "soft diffused light" },
  { id: "moonlight", name: "Лунный свет", promptTokens: "moonlight" },
  { id: "neon-glow", name: "Неоновое свечение", promptTokens: "neon reflections" },
];

export const ASPECT_RATIOS: AspectRatioOption[] = [
  { id: "1:1", label: "1:1", name: "Квадрат", width: 1024, height: 1024 },
  { id: "4:3", label: "4:3", name: "Холст", width: 1024, height: 768 },
  { id: "16:9", label: "16:9", name: "Пейзаж", width: 1152, height: 640 },
  { id: "3:4", label: "3:4", name: "Портрет", width: 768, height: 1024 },
];

export const TEXTURE_OPTIONS: { id: TextureType; name: string; desc: string }[] = [
  { id: "none", name: "Без текстуры", desc: "Чистое изображение" },
  { id: "canvas", name: "Льняной холст", desc: "Переплетение нитей холста" },
  { id: "watercolor", name: "Акварельная бумага", desc: "Зернистая хлопковая бумага" },
  { id: "grain", name: "Плёночное зерно", desc: "Мягкая аналоговая зернистость" },
  { id: "craquelure", name: "Кракелюр", desc: "Фактура старинной живописи" },
];

export const FILTER_PRESETS: FilterPreset[] = [
  {
    id: "original",
    name: "Оригинал",
    adjustments: { ...DEFAULT_ADJUSTMENTS },
  },
  {
    id: "gallery-oil",
    name: "Масло",
    adjustments: {
      brightness: 102,
      contrast: 112,
      saturation: 110,
      warmth: 14,
      hue: 0,
      sepia: 6,
      vignette: 24,
      texture: "canvas",
      textureOpacity: 38,
    },
  },
  {
    id: "watercolor-light",
    name: "Акварель",
    adjustments: {
      brightness: 106,
      contrast: 95,
      saturation: 106,
      warmth: 4,
      hue: 0,
      sepia: 3,
      vignette: 10,
      texture: "watercolor",
      textureOpacity: 42,
    },
  },
  {
    id: "cinema-cold",
    name: "Холодный тон",
    adjustments: {
      brightness: 98,
      contrast: 115,
      saturation: 92,
      warmth: -18,
      hue: -3,
      sepia: 0,
      vignette: 28,
      texture: "grain",
      textureOpacity: 22,
    },
  },
  {
    id: "vintage-master",
    name: "Винтаж",
    adjustments: {
      brightness: 97,
      contrast: 110,
      saturation: 80,
      warmth: 20,
      hue: 0,
      sepia: 32,
      vignette: 40,
      texture: "craquelure",
      textureOpacity: 38,
    },
  },
  {
    id: "dramatic-noir",
    name: "Нуар",
    adjustments: {
      brightness: 98,
      contrast: 128,
      saturation: 6,
      warmth: -4,
      hue: 0,
      sepia: 8,
      vignette: 45,
      texture: "grain",
      textureOpacity: 30,
    },
  },
];

export interface PromptInspiration {
  title: string;
  prompt: string;
  styleId: string;
  aspectRatioId: string;
}

export const AUTHOR_PROFILE = {
  fullName: "Мухаммеджан Кумарбекулы",
  monogram: "МК",
  studioTitle: "Авторская студия цифровой живописи",
  avatarUrl: "/avatar-jan.jpg",
} as const;

export const PROMPT_INSPIRATIONS: PromptInspiration[] = [
  {
    title: "Ночной мегаполис в стиле нуар",
    prompt: "Кинематографичный ночной город после дождя, отражение холодных голубых и алых огней на мокром асфальте, силуэт человека в чёрном костюме",
    styleId: "realism",
    aspectRatioId: "16:9",
  },
  {
    title: "Горы Казахстана на рассвете",
    prompt: "Величественные заснеженные вершины Заилийского Алатау на золотом рассвете, бирюзовое горное озеро и лёгкий утренний туман",
    styleId: "oil-painting",
    aspectRatioId: "16:9",
  },
  {
    title: "Аниме-вечер после дождя",
    prompt: "Атмосферная сцена в стиле полнометражного аниме, вечерняя улица с тёплыми витринами, фиолетово-синее небо и отражения в лужах",
    styleId: "anime-art",
    aspectRatioId: "4:3",
  },
  {
    title: "Акустическая гитара в софитах",
    prompt: "Акустическая гитара на тёмной концертной сцене в луче холодного синего и бордового прожектора, атмосферный дым и боке",
    styleId: "digital-fantasy",
    aspectRatioId: "1:1",
  },
];
