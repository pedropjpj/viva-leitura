import { useEffect, useState } from "react";
import { WifiOff } from "lucide-react";

/**
 * Registra o service worker para leitura offline e mostra um aviso quando o
 * usuário perde conexão. Não roda em iframe (preview do Lovable) nem em hosts
 * de preview, para não interferir na edição.
 */
export function ServiceWorkerRegister() {
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const inIframe = (() => {
      try {
        return window.self !== window.top;
      } catch {
        return true;
      }
    })();
    const host = window.location.hostname;
    const isPreviewHost =
      host.includes("id-preview--") ||
      host.includes("lovableproject.com") ||
      host.endsWith("lovable.dev");

    if (inIframe || isPreviewHost) {
      // Em preview/iframe: garantir que nenhum SW antigo permaneça registrado
      if ("serviceWorker" in navigator) {
        navigator.serviceWorker.getRegistrations().then((regs) => {
          regs.forEach((r) => r.unregister());
        });
      }
      return;
    }

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js", { scope: "/" })
        .catch((err) => console.warn("[sw] registro falhou", err));
    }

    // Recuperação automática quando um chunk dinâmico falha ao carregar
    // (acontece após deploy quando o SW serviu um HTML antigo apontando para
    // um chunk que não existe mais). Recarrega uma única vez por sessão.
    const onChunkError = (msg: string) => {
      if (!/dynamically imported module|Failed to fetch.*\.js|ChunkLoadError/i.test(msg)) return;
      try {
        const KEY = "__vl_chunk_reload";
        if (sessionStorage.getItem(KEY)) return;
        sessionStorage.setItem(KEY, "1");
      } catch {}
      // limpa caches do SW e recarrega
      const reload = () => location.reload();
      if ("caches" in window) {
        caches.keys().then((names) => Promise.all(names.map((n) => caches.delete(n)))).finally(reload);
      } else {
        reload();
      }
    };
    const onError = (e: ErrorEvent) => onChunkError(e.message || "");
    const onRejection = (e: PromiseRejectionEvent) => onChunkError(String((e.reason as any)?.message ?? e.reason ?? ""));
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);

    const updateStatus = () => setOffline(!navigator.onLine);
    updateStatus();
    window.addEventListener("online", updateStatus);
    window.addEventListener("offline", updateStatus);
    return () => {
      window.removeEventListener("online", updateStatus);
      window.removeEventListener("offline", updateStatus);
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, []);

  if (!offline) return null;
  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-full bg-foreground/90 px-4 py-2 text-xs font-medium text-background shadow-lg backdrop-blur">
      <WifiOff className="h-3.5 w-3.5" />
      Você está offline — exibindo conteúdo salvo
    </div>
  );
}
