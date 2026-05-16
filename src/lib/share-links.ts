// Sistema global de links de compartilhamento interno do app.
// Toda aba de vídeo (pregações, desenhos, filmes, podcasts, etc.) usa o mesmo
// formato curto e público: /v/<id>. A página pública renderiza preview com
// thumbnail, título e descrição (Open Graph) e oferece "Abrir no app".

export const PUBLIC_APP_URL = "https://viva-leitura-essentials.lovable.app";

/** Origem atual em runtime (browser) ou domínio público (SSR/links em DB). */
export function getOrigin(): string {
  if (typeof window !== "undefined" && window.location?.origin) {
    return window.location.origin;
  }
  return PUBLIC_APP_URL;
}

/** URL pública (compartilhável externamente) de um vídeo. */
export function publicVideoUrl(id: string, origin?: string): string {
  return `${origin ?? getOrigin()}/v/${id}`;
}

/** Caminho interno (in-app, autenticado) de um vídeo dentro de seu canal. */
export function internalVideoPath(slug: string, id: string): string {
  return `/app/canal/${slug}/${id}`;
}

/** Detecta tanto o link público (/v/:id) quanto o link interno (/app/canal/:slug/:id). */
const PUBLIC_RE = /\/v\/([a-zA-Z0-9-]{10,})/i;
const INTERNAL_RE = /\/app\/canal\/([a-z0-9-]+)\/([a-zA-Z0-9-]{10,})/i;

export type ParsedShareLink = {
  id: string | null;
  slug: string | null;
  publicUrl: string | null;
  internalPath: string | null;
};

export function parseShareLinks(text: string | null | undefined): ParsedShareLink {
  if (!text) return { id: null, slug: null, publicUrl: null, internalPath: null };
  const origin = getOrigin();
  const im = text.match(INTERNAL_RE);
  const pm = text.match(PUBLIC_RE);
  const slug = im?.[1] ?? null;
  const id = im?.[2] ?? pm?.[1] ?? null;
  return {
    id,
    slug,
    publicUrl: id ? `${origin}/v/${id}` : null,
    internalPath: slug && id ? `/app/canal/${slug}/${id}` : null,
  };
}
