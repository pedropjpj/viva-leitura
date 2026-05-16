import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";
import { toast } from "sonner";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

interface Props {
  className?: string;
  variant?: React.ComponentProps<typeof Button>["variant"];
  size?: React.ComponentProps<typeof Button>["size"];
  label?: string;
}

export function InstallAppButton({ className, variant = "outline", size = "default", label = "Instalar app" }: Props) {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    if (typeof window === "undefined") return;

    setIsIOS(
      /iphone|ipad|ipod/i.test(navigator.userAgent) &&
        !/crios|fxios|edgios/i.test(navigator.userAgent)
    );

    // Already installed (standalone display mode or iOS standalone)
    const standalone =
      window.matchMedia?.("(display-mode: standalone)").matches ||
      // @ts-expect-error iOS Safari
      window.navigator.standalone === true;
    if (standalone) setInstalled(true);

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setDeferred(null);
    };

    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (!mounted || installed) return null;

  const handleClick = async () => {
    if (deferred) {
      await deferred.prompt();
      const { outcome } = await deferred.userChoice;
      if (outcome === "accepted") toast.success("App instalado!");
      setDeferred(null);
      return;
    }
    if (isIOS) {
      toast.info("No iPhone: toque em Compartilhar e depois em \"Adicionar à Tela de Início\".", { duration: 6000 });
      return;
    }
    toast.info("Abra este site no Chrome/Edge no celular para instalar o app.", { duration: 5000 });
  };

  // Always show on iOS (no beforeinstallprompt). On other browsers, only when prompt is available.
  if (!deferred && !isIOS) return null;

  return (
    <Button onClick={handleClick} variant={variant} size={size} className={className}>
      <Download className="mr-2 h-4 w-4" />
      {label}
    </Button>
  );
}
