import {
  BrushStroke,
  GridOverlay,
  PaintingAdjustments,
  TextureType,
} from "./art-presets";

const textureCache = new Map<TextureType, HTMLCanvasElement>();

function createTexturePatternCanvas(type: TextureType): HTMLCanvasElement | null {
  if (type === "none") return null;
  const cached = textureCache.get(type);
  if (cached) return cached;

  const size = 256;
  const tile = document.createElement("canvas");
  tile.width = size;
  tile.height = size;
  const ctx = tile.getContext("2d");
  if (!ctx) return null;

  // Deterministic pseudo-random generator for stable textures
  let seed = type === "canvas" ? 11 : type === "watercolor" ? 29 : type === "grain" ? 47 : 71;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  if (type === "canvas") {
    ctx.fillStyle = "rgb(128,128,128)";
    ctx.fillRect(0, 0, size, size);
    // Horizontal & vertical woven linen threads
    for (let y = 0; y < size; y += 4) {
      const shade = 112 + Math.floor(rand() * 28);
      ctx.fillStyle = `rgba(${shade},${shade},${shade},0.75)`;
      ctx.fillRect(0, y, size, 2);
    }
    for (let x = 0; x < size; x += 4) {
      const shade = 108 + Math.floor(rand() * 34);
      ctx.fillStyle = `rgba(${shade},${shade},${shade},0.65)`;
      ctx.fillRect(x, 0, 2, size);
    }
    // Subtle weave cross highlights
    for (let y = 0; y < size; y += 8) {
      for (let x = 0; x < size; x += 8) {
        const offset = (y / 8) % 2 === 0 ? 0 : 4;
        ctx.fillStyle = "rgba(255,255,255,0.16)";
        ctx.fillRect((x + offset) % size, y, 2, 2);
      }
    }
  } else if (type === "watercolor") {
    const imgData = ctx.createImageData(size, size);
    const data = imgData.data;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const idx = (y * size + x) * 4;
        const wave =
          Math.sin(x * 0.14) * Math.cos(y * 0.14) * 16 +
          Math.sin((x + y) * 0.08) * 10;
        const grain = (rand() - 0.5) * 42;
        const v = Math.max(0, Math.min(255, Math.round(138 + wave + grain)));
        data[idx] = v;
        data[idx + 1] = v - 2;
        data[idx + 2] = v - 5;
        data[idx + 3] = 255;
      }
    }
    ctx.putImageData(imgData, 0, 0);
  } else if (type === "grain") {
    const imgData = ctx.createImageData(size, size);
    const data = imgData.data;
    for (let i = 0; i < data.length; i += 4) {
      const v = Math.floor(85 + rand() * 88);
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
      data[i + 3] = 255;
    }
    ctx.putImageData(imgData, 0, 0);
  } else if (type === "craquelure") {
    ctx.fillStyle = "rgb(132,128,122)";
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = "rgba(42,32,20,0.65)";
    ctx.lineWidth = 0.85;
    for (let i = 0; i < 38; i++) {
      let cx = rand() * size;
      let cy = rand() * size;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      const steps = 4 + Math.floor(rand() * 7);
      for (let s = 0; s < steps; s++) {
        cx += (rand() - 0.5) * 58;
        cy += (rand() - 0.5) * 58;
        ctx.lineTo(cx, cy);
      }
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(255,244,220,0.22)";
    ctx.lineWidth = 0.5;
    for (let i = 0; i < 24; i++) {
      let cx = rand() * size;
      let cy = rand() * size;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      cx += (rand() - 0.5) * 44;
      cy += (rand() - 0.5) * 44;
      ctx.lineTo(cx, cy);
      ctx.stroke();
    }
  }

  textureCache.set(type, tile);
  return tile;
}

export function renderPaintingToCanvas(
  canvas: HTMLCanvasElement,
  img: HTMLImageElement,
  adjustments: PaintingAdjustments,
  strokes: BrushStroke[],
  options?: {
    grid?: GridOverlay;
    compareSplit?: number | null; // 0..1 position of divider, left = original, right = edited
  }
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const drawCover = () => {
    const iw = img.naturalWidth || w;
    const ih = img.naturalHeight || h;
    const scale = Math.max(w / iw, h / ih);
    const sw = w / scale;
    const sh = h / scale;
    const sx = (iw - sw) * 0.5;
    const sy = (ih - sh) * 0.5;
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
  };

  const drawProcessed = () => {
    ctx.save();
    ctx.filter = [
      `brightness(${adjustments.brightness}%)`,
      `contrast(${adjustments.contrast}%)`,
      `saturate(${adjustments.saturation}%)`,
      `hue-rotate(${adjustments.hue}deg)`,
      `sepia(${adjustments.sepia}%)`,
    ].join(" ");
    drawCover();
    ctx.restore();

    // Color temperature / warmth overlay
    if (adjustments.warmth !== 0) {
      ctx.save();
      const intensity = Math.min(0.35, Math.abs(adjustments.warmth) / 150);
      ctx.globalCompositeOperation = "soft-light";
      ctx.fillStyle =
        adjustments.warmth > 0
          ? `rgba(255, 168, 66, ${intensity})`
          : `rgba(72, 152, 255, ${intensity})`;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }

    // Artistic surface texture
    if (adjustments.texture !== "none" && adjustments.textureOpacity > 0) {
      const tile = createTexturePatternCanvas(adjustments.texture);
      if (tile) {
        const pattern = ctx.createPattern(tile, "repeat");
        if (pattern) {
          ctx.save();
          ctx.globalAlpha = Math.min(0.85, adjustments.textureOpacity / 100);
          ctx.globalCompositeOperation =
            adjustments.texture === "craquelure" ? "multiply" : "overlay";
          ctx.fillStyle = pattern;
          ctx.fillRect(0, 0, w, h);
          ctx.restore();
        }
      }
    }

    // Vignette framing
    if (adjustments.vignette > 0) {
      ctx.save();
      const radius = Math.hypot(w, h) * 0.56;
      const grad = ctx.createRadialGradient(
        w * 0.5,
        h * 0.5,
        radius * 0.35,
        w * 0.5,
        h * 0.5,
        radius
      );
      const alpha = Math.min(0.88, (adjustments.vignette / 100) * 0.85);
      grad.addColorStop(0, "rgba(0,0,0,0)");
      grad.addColorStop(0.65, `rgba(8,6,4,${alpha * 0.35})`);
      grad.addColorStop(1, `rgba(5,4,3,${alpha})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }

    // Artist brush strokes / signature
    if (strokes.length > 0) {
      const scaleRef = Math.min(w, h) / 1000;
      for (const stroke of strokes) {
        if (stroke.points.length === 0) continue;
        ctx.save();
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.strokeStyle = stroke.color;
        ctx.fillStyle = stroke.color;
        ctx.globalAlpha = stroke.opacity;
        ctx.lineWidth = Math.max(1.5, stroke.size * scaleRef);

        if (stroke.points.length === 1) {
          const p = stroke.points[0];
          ctx.beginPath();
          ctx.arc(p.x * w, p.y * h, ctx.lineWidth * 0.5, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.moveTo(stroke.points[0].x * w, stroke.points[0].y * h);
          for (let i = 1; i < stroke.points.length - 1; i++) {
            const curr = stroke.points[i];
            const next = stroke.points[i + 1];
            const midX = ((curr.x + next.x) * 0.5) * w;
            const midY = ((curr.y + next.y) * 0.5) * h;
            ctx.quadraticCurveTo(curr.x * w, curr.y * h, midX, midY);
          }
          const last = stroke.points[stroke.points.length - 1];
          ctx.lineTo(last.x * w, last.y * h);
          ctx.stroke();
        }
        ctx.restore();
      }
    }
  };

  if (options?.compareSplit != null) {
    const splitX = Math.round(w * options.compareSplit);
    // Draw processed full canvas first
    drawProcessed();
    // Clip left side to show original unprocessed image
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, splitX, h);
    ctx.clip();
    drawCover();
    ctx.restore();

    // Divider line
    ctx.save();
    ctx.strokeStyle = "rgba(212, 168, 83, 0.95)";
    ctx.lineWidth = Math.max(2, w * 0.0022);
    ctx.beginPath();
    ctx.moveTo(splitX, 0);
    ctx.lineTo(splitX, h);
    ctx.stroke();
    ctx.restore();
  } else {
    drawProcessed();
  }

  // Optional composition overlay (preview only)
  const grid = options?.grid ?? "none";
  if (grid !== "none") {
    ctx.save();
    ctx.strokeStyle = "rgba(236, 199, 118, 0.55)";
    ctx.lineWidth = Math.max(1, w * 0.0014);
    ctx.setLineDash([6, 6]);

    if (grid === "thirds") {
      for (const f of [1 / 3, 2 / 3]) {
        ctx.beginPath();
        ctx.moveTo(w * f, 0);
        ctx.lineTo(w * f, h);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, h * f);
        ctx.lineTo(w, h * f);
        ctx.stroke();
      }
      // Power intersection dots
      ctx.setLineDash([]);
      ctx.fillStyle = "rgba(236, 199, 118, 0.85)";
      for (const fx of [1 / 3, 2 / 3]) {
        for (const fy of [1 / 3, 2 / 3]) {
          ctx.beginPath();
          ctx.arc(w * fx, h * fy, Math.max(3, w * 0.004), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (grid === "golden") {
      const phi = 0.382;
      const inv = 0.618;
      for (const f of [phi, inv]) {
        ctx.beginPath();
        ctx.moveTo(w * f, 0);
        ctx.lineTo(w * f, h);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, h * f);
        ctx.lineTo(w, h * f);
        ctx.stroke();
      }
      // Diagonal baroque lines
      ctx.strokeStyle = "rgba(236, 199, 118, 0.28)";
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(w, 0);
      ctx.stroke();
    } else if (grid === "center") {
      ctx.beginPath();
      ctx.moveTo(w / 2, 0);
      ctx.lineTo(w / 2, h);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, h / 2);
      ctx.lineTo(w, h / 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, Math.min(w, h) * 0.22, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
}

export async function exportArtworkDataUrl(
  imageDataUrl: string,
  width: number,
  height: number,
  adjustments: PaintingAdjustments,
  strokes: BrushStroke[],
  upscale = 1
): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(width * upscale);
      canvas.height = Math.round(height * upscale);
      renderPaintingToCanvas(canvas, img, adjustments, strokes, {
        grid: "none",
        compareSplit: null,
      });
      resolve(canvas.toDataURL("image/png", 1.0));
    };
    img.onerror = () => reject(new Error("Не удалось загрузить изображение для экспорта"));
    img.src = imageDataUrl;
  });
}
