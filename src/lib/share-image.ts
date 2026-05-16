import { toast } from "sonner";

const APP_NAME = "Viva Leitura";
const APP_TAGLINE = "Sua biblioteca cristã digital";
const APP_URL = "https://viva-leitura-essentials.lovable.app";

type ShareInput = {
  /** Texto principal (versículo, estrofe ou frase) */
  body: string;
  /** Referência abaixo do texto (ex: "João 3:16" ou "Hino 102") */
  reference: string;
  /** Rótulo no topo (ex: "Versículo", "Devocional", "Harpa Cristã") */
  kind?: string;
  /** Caption usada no compartilhamento de texto / fallback */
  caption?: string;
  /** Nome do arquivo gerado (sem extensão) */
  fileBase?: string;
};

/** Quebra texto em linhas que cabem na largura informada. */
function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const paragraphs = text.split(/\n+/);
  const lines: string[] = [];
  for (const para of paragraphs) {
    const words = para.split(/\s+/);
    let line = "";
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = word;
      } else {
        line = test;
      }
    }
    if (line) lines.push(line);
  }
  return lines;
}

/** Gera um PNG 1080x1350 estilizado com a marca Viva Leitura. */
async function generateImage({ body, reference, kind }: ShareInput): Promise<Blob | null> {
  if (typeof document === "undefined") return null;

  const W = 1080;
  const H = 1350;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  // Fundo: gradiente azul-noite com brilho dourado no topo
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#1a1530");
  bg.addColorStop(0.6, "#0f0c1f");
  bg.addColorStop(1, "#070512");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Brilho dourado radial no topo
  const glow = ctx.createRadialGradient(W / 2, -120, 50, W / 2, -120, 700);
  glow.addColorStop(0, "rgba(212,175,90,0.35)");
  glow.addColorStop(1, "rgba(212,175,90,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // Borda interna sutil
  ctx.strokeStyle = "rgba(212,175,90,0.25)";
  ctx.lineWidth = 2;
  ctx.strokeRect(36, 36, W - 72, H - 72);

  // Rótulo (kind)
  if (kind) {
    ctx.fillStyle = "#d4af5a";
    ctx.font = "600 26px ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto";
    ctx.textAlign = "center";
    const label = kind.toUpperCase();
    const trackedLabel = label.split("").join(" ");
    ctx.fillText(trackedLabel, W / 2, 150);
  }

  // Linha divisória dourada
  ctx.strokeStyle = "rgba(212,175,90,0.7)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 40, 188);
  ctx.lineTo(W / 2 + 40, 188);
  ctx.stroke();

  // Corpo do texto (centralizado verticalmente entre 230 e 1050)
  const padding = 110;
  const maxWidth = W - padding * 2;

  // Tamanho de fonte adaptativo
  const len = body.length;
  let fontSize = 56;
  if (len > 220) fontSize = 44;
  if (len > 380) fontSize = 36;
  if (len > 560) fontSize = 30;

  ctx.fillStyle = "#f5efe1";
  ctx.font = `italic 500 ${fontSize}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = "center";

  const lineHeight = Math.round(fontSize * 1.4);
  const lines = wrapText(ctx, `\u201C${body.trim()}\u201D`, maxWidth);
  const blockHeight = lines.length * lineHeight;
  const blockTop = Math.max(260, (H - blockHeight) / 2 - 60);
  lines.forEach((line, i) => {
    ctx.fillText(line, W / 2, blockTop + i * lineHeight);
  });

  // Referência
  ctx.fillStyle = "#d4af5a";
  ctx.font = "600 32px ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto";
  ctx.fillText(`— ${reference}`, W / 2, blockTop + blockHeight + 70);

  // Rodapé com marca
  const footerY = H - 130;
  ctx.strokeStyle = "rgba(212,175,90,0.3)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(padding, footerY - 30);
  ctx.lineTo(W - padding, footerY - 30);
  ctx.stroke();

  ctx.fillStyle = "#f5efe1";
  ctx.font = "700 36px Georgia, 'Times New Roman', serif";
  ctx.textAlign = "center";
  ctx.fillText(APP_NAME, W / 2, footerY + 10);

  ctx.fillStyle = "rgba(245,239,225,0.6)";
  ctx.font = "400 22px ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto";
  ctx.fillText(APP_TAGLINE, W / 2, footerY + 48);

  return await new Promise<Blob | null>((resolve) => canvas.toBlob((b) => resolve(b), "image/png", 0.95));
}

/**
 * Compartilha conteúdo como imagem estilizada (com fallback para texto/cópia).
 * Usa Web Share API com arquivo quando disponível; caso contrário baixa a imagem
 * e copia a legenda para a área de transferência.
 */
export async function shareAsImage(input: ShareInput): Promise<void> {
  const caption = input.caption ?? `"${input.body.trim()}"\n— ${input.reference}\n\n📖 Compartilhado pelo ${APP_NAME}: ${APP_URL}`;
  const fileName = `${(input.fileBase ?? "viva-leitura").replace(/[^\w-]+/g, "-")}.png`;

  try {
    const blob = await generateImage(input);
    if (!blob) throw new Error("no-canvas");

    const file = new File([blob], fileName, { type: "image/png" });

    // Tenta share nativo com arquivo
    const navAny = navigator as any;
    if (navAny.canShare && navAny.canShare({ files: [file] }) && navigator.share) {
      try {
        await navigator.share({ files: [file], text: caption, title: input.reference });
        return;
      } catch (err: any) {
        if (err?.name === "AbortError") return; // usuário cancelou
        // segue para fallback
      }
    }

    // Fallback: baixa a imagem e copia a legenda
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);

    try { await navigator.clipboard.writeText(caption); } catch {}
    toast.success("Imagem baixada e legenda copiada");
  } catch {
    // Último recurso: apenas texto
    try {
      if (navigator.share) {
        await navigator.share({ text: caption, title: input.reference });
        return;
      }
      await navigator.clipboard.writeText(caption);
      toast.success("Copiado para compartilhar");
    } catch {
      toast.error("Não foi possível compartilhar");
    }
  }
}
