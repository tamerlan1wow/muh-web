import { NextRequest, NextResponse } from "next/server";
import {
  ART_STYLES,
  ASPECT_RATIOS,
  COLOR_PALETTES,
  COMPOSITIONS,
  LIGHTING_OPTIONS,
} from "@/lib/art-presets";

export const maxDuration = 60;

interface GenerateBody {
  prompt?: string;
  styleId?: string;
  compositionId?: string;
  paletteId?: string;
  lightingId?: string;
  aspectRatioId?: string;
  seed?: number;
  forceServerFlux?: boolean;
}

function hasCyrillic(text: string): boolean {
  return /[а-яА-ЯёЁ]/.test(text);
}

function normalizeRussianIdioms(text: string): string {
  let out = text;
  if (/(бутыл|стакан|бокал|банк|окн|стекл|кружк)/i.test(out)) {
    out = out.replace(
      /вспотевш(ая|ий|ее|ие)/gi,
      "покрытая холодными каплями конденсата"
    );
    out = out.replace(
      /запотевш(ая|ий|ее|ие)/gi,
      "покрытая холодными каплями конденсата"
    );
    out = out.replace(/\bона\s+стоит\b/gi, "стоит");
    out = out.replace(/\bи\s+она\b/gi, "и");
  }
  return out;
}

async function translateToEnglish(text: string): Promise<string> {
  if (!hasCyrillic(text)) return text;
  const cleaned = normalizeRussianIdioms(text);

  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=en&dt=t&q=${encodeURIComponent(
      cleaned.slice(0, 800)
    )}`;
    const res = await fetch(url, {
      signal: AbortSignal.timeout(5000),
      headers: { "User-Agent": "Mozilla/5.0" },
    });
    if (res.ok) {
      const data = (await res.json()) as Array<Array<[string, ...unknown[]]>>;
      if (Array.isArray(data?.[0])) {
        const translated = data[0]
          .map((seg) => (Array.isArray(seg) ? String(seg[0] || "") : ""))
          .join("")
          .trim();
        if (translated.length > 1) return translated;
      }
    }
  } catch {
    // fallback below
  }

  try {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
      cleaned.slice(0, 480)
    )}&langpair=ru|en`;
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (res.ok) {
      const data = (await res.json()) as {
        responseData?: { translatedText?: string };
      };
      const translated = data?.responseData?.translatedText?.trim();
      if (
        translated &&
        translated.length > 1 &&
        !translated.toUpperCase().includes("MYMEMORY WARNING")
      ) {
        return translated;
      }
    }
  } catch {
    // keep cleaned
  }

  return cleaned;
}

async function generateViaCloudflareFlux(
  accountId: string,
  apiToken: string,
  prompt: string,
  seed: number
): Promise<{ dataUrl: string; usedSeed: number; modelName: string }> {
  const url = `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/@cf/black-forest-labs/flux-1-schnell`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      prompt,
      steps: 4,
      seed,
    }),
    signal: AbortSignal.timeout(35000),
    cache: "no-store",
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Cloudflare AI HTTP ${res.status}: ${errText.slice(0, 160)}`);
  }

  const ct = res.headers.get("content-type") || "";
  if (ct.startsWith("image/")) {
    const buf = Buffer.from(await res.arrayBuffer());
    return {
      dataUrl: `data:${ct};base64,${buf.toString("base64")}`,
      usedSeed: seed,
      modelName: "FLUX.1-schnell",
    };
  }

  const data = (await res.json()) as {
    success?: boolean;
    result?: { image?: string };
    errors?: Array<{ message?: string }>;
  };

  if (!data.success || !data.result?.image) {
    throw new Error(
      data.errors?.[0]?.message || "Cloudflare AI не вернул изображение"
    );
  }

  return {
    dataUrl: `data:image/jpeg;base64,${data.result.image}`,
    usedSeed: seed,
    modelName: "FLUX.1-schnell",
  };
}

async function generateViaFluxSpace(
  prompt: string,
  seed: number,
  width: number,
  height: number
): Promise<{ dataUrl: string; usedSeed: number; modelName: string }> {
  const baseUrl =
    "https://black-forest-labs-flux-1-schnell.hf.space/gradio_api/call/infer";
  const postRes = await fetch(baseUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      data: [prompt, seed, true, width, height, 4],
    }),
    signal: AbortSignal.timeout(10000),
    cache: "no-store",
  });

  if (!postRes.ok) throw new Error(`FLUX HTTP ${postRes.status}`);
  const postJson = (await postRes.json()) as { event_id?: string };
  if (!postJson.event_id) throw new Error("FLUX missing event_id");

  const sseRes = await fetch(`${baseUrl}/${postJson.event_id}`, {
    signal: AbortSignal.timeout(32000),
    cache: "no-store",
  });
  if (!sseRes.ok) throw new Error(`FLUX stream HTTP ${sseRes.status}`);

  const sseText = await sseRes.text();
  if (sseText.includes("event: error")) {
    throw new Error("Сервер FLUX временно занят. Попробуйте ещё раз.");
  }

  const match = sseText.match(/"url"\s*:\s*"([^"]+)"/);
  if (!match) throw new Error("Не удалось получить изображение от FLUX");

  const imgRes = await fetch(match[1], {
    signal: AbortSignal.timeout(18000),
    cache: "no-store",
  });
  if (!imgRes.ok) throw new Error("Не удалось скачать изображение");

  const mimeType = imgRes.headers.get("content-type") || "image/webp";
  const buf = Buffer.from(await imgRes.arrayBuffer());
  return {
    dataUrl: `data:${mimeType};base64,${buf.toString("base64")}`,
    usedSeed: seed,
    modelName: "FLUX.1-schnell",
  };
}

export async function POST(req: NextRequest) {
  const startedAt = Date.now();
  try {
    const body = (await req.json()) as GenerateBody;
    const rawPrompt = (body.prompt || "").trim();

    if (!rawPrompt) {
      return NextResponse.json(
        { error: "Введите текстовое описание (промпт) картины." },
        { status: 400 }
      );
    }

    if (rawPrompt.length > 1000) {
      return NextResponse.json(
        { error: "Промпт слишком длинный (максимум 1000 символов)." },
        { status: 400 }
      );
    }

    const style = ART_STYLES.find((s) => s.id === body.styleId) ?? ART_STYLES[0];
    const composition =
      COMPOSITIONS.find((c) => c.id === body.compositionId) ?? COMPOSITIONS[0];
    const palette =
      COLOR_PALETTES.find((p) => p.id === body.paletteId) ?? COLOR_PALETTES[0];
    const lighting =
      LIGHTING_OPTIONS.find((l) => l.id === body.lightingId) ?? LIGHTING_OPTIONS[0];
    const ratio =
      ASPECT_RATIOS.find((r) => r.id === body.aspectRatioId) ?? ASPECT_RATIOS[0];

    const seed =
      typeof body.seed === "number" && Number.isFinite(body.seed) && body.seed > 0
        ? Math.floor(body.seed)
        : Math.floor(Math.random() * 999999) + 1;

    const translatedPrompt = await translateToEnglish(rawPrompt);

    const promptParts = [translatedPrompt];
    if (style.promptTokens) promptParts.push(style.promptTokens);
    if (composition.promptTokens) promptParts.push(composition.promptTokens);
    if (palette.promptTokens) promptParts.push(palette.promptTokens);
    if (lighting.promptTokens) promptParts.push(lighting.promptTokens);

    const finalPrompt = promptParts.join(", ");

    // Priority 1: Cloudflare Workers AI FLUX.1-schnell (10,000 free neurons/day, ~100+ imgs/day, no login)
    const cfAccountId = process.env.CLOUDFLARE_ACCOUNT_ID?.trim();
    const cfApiToken = process.env.CLOUDFLARE_API_TOKEN?.trim();
    if (cfAccountId && cfApiToken) {
      const cfRes = await generateViaCloudflareFlux(
        cfAccountId,
        cfApiToken,
        finalPrompt,
        seed
      );
      return NextResponse.json({
        imageDataUrl: cfRes.dataUrl,
        originalPrompt: rawPrompt,
        translatedPrompt,
        finalPrompt,
        modelName: cfRes.modelName,
        seed: cfRes.usedSeed,
        width: ratio.width,
        height: ratio.height,
        styleId: style.id,
        compositionId: composition.id,
        paletteId: palette.id,
        lightingId: lighting.id,
        aspectRatioId: ratio.id,
        generationMs: Date.now() - startedAt,
      });
    }

    // Priority 2: Direct browser FLUX.1-schnell via Puter.js (zero keys needed)
    if (!body.forceServerFlux) {
      return NextResponse.json({
        useClientFlux: true,
        originalPrompt: rawPrompt,
        translatedPrompt,
        finalPrompt,
        seed,
        width: ratio.width,
        height: ratio.height,
        styleId: style.id,
        compositionId: composition.id,
        paletteId: palette.id,
        lightingId: lighting.id,
        aspectRatioId: ratio.id,
      });
    }

    // Fallback: Server-side HuggingFace FLUX.1-schnell
    const spaceRes = await generateViaFluxSpace(
      finalPrompt,
      seed,
      ratio.width,
      ratio.height
    );

    return NextResponse.json({
      imageDataUrl: spaceRes.dataUrl,
      originalPrompt: rawPrompt,
      translatedPrompt,
      finalPrompt,
      modelName: spaceRes.modelName,
      seed: spaceRes.usedSeed,
      width: ratio.width,
      height: ratio.height,
      styleId: style.id,
      compositionId: composition.id,
      paletteId: palette.id,
      lightingId: lighting.id,
      aspectRatioId: ratio.id,
      generationMs: Date.now() - startedAt,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Внутренняя ошибка сервера";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
