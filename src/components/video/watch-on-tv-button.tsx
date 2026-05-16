import { useState } from "react";
import { Tv, Youtube, Cast } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type Props = {
  youtubeId: string;
  title?: string;
  className?: string;
  variant?: "outline" | "primary";
  accentColor?: string;
};

/**
 * Botão "Assistir na TV".
 *
 * Como todos os vídeos do app são embeds do YouTube e o YouTube bloqueia
 * Cast/AirPlay dentro de iframes embed, oferecemos o caminho oficial:
 * abrir o vídeo no app YouTube (logado na mesma conta Google da TV) e usar
 * o botão Transmitir nativo do próprio YouTube. O usuário continua com
 * comentários, curtidas, favoritos e comunidade dentro do nosso app.
 *
 * Quando migrarmos para vídeos próprios (MP4/HLS) podemos trocar este
 * componente por Cast Web Sender real sem mudar a chamada nas telas.
 */
export function WatchOnTvButton({ youtubeId, title, className, variant = "outline", accentColor }: Props) {
  const [open, setOpen] = useState(false);

  function openYoutube() {
    const url = `https://www.youtube.com/watch?v=${youtubeId}`;
    if (typeof window !== "undefined") {
      window.open(url, "_blank", "noopener,noreferrer");
    }
    setOpen(false);
  }

  const trigger =
    variant === "primary" ? (
      <Button
        onClick={() => setOpen(true)}
        className={className}
        style={accentColor ? { backgroundColor: accentColor, color: "#0c0c0c" } : undefined}
      >
        <Tv size={16} className="mr-1" /> Assistir na TV
      </Button>
    ) : (
      <Button
        variant="outline"
        onClick={() => setOpen(true)}
        className={className ?? "glass-card text-white border-white/10 hover:text-gold"}
      >
        <Tv size={16} className="mr-1" /> Assistir na TV
      </Button>
    );

  return (
    <>
      {trigger}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="glass-card border-white/10 text-white max-w-md">
          <DialogHeader>
            <DialogTitle className="font-serif text-xl flex items-center gap-2">
              <Tv size={20} className="text-gold" /> Transmitir para a TV
            </DialogTitle>
            <DialogDescription className="text-white/70 leading-relaxed pt-1">
              Para assistir <span className="text-white font-medium">{title ?? "este vídeo"}</span> na sua
              Smart TV, abra-o no app YouTube e toque no botão{" "}
              <span className="inline-flex items-center gap-1 text-white">
                <Cast size={13} /> Transmitir
              </span>
              .
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 text-sm text-white/80">
            <Step n={1} text="Toque em “Abrir no YouTube” abaixo." />
            <Step n={2} text="Verifique se sua TV (Chromecast, Google TV, Android TV ou Fire TV com YouTube) está na mesma rede Wi-Fi." />
            <Step
              n={3}
              text="No YouTube, toque no ícone Transmitir no canto superior e escolha sua TV."
            />
            <Step
              n={4}
              text="Volte ao nosso app para curtir, comentar e compartilhar — o vídeo continua tocando na TV mesmo com o celular bloqueado."
            />
          </div>

          <div className="rounded-xl border border-amber-300/20 bg-amber-300/5 p-3 text-xs text-amber-100/90 leading-relaxed">
            Em breve teremos transmissão direta dentro do app para vídeos próprios (sem precisar abrir
            o YouTube).
          </div>

          <DialogFooter className="gap-2 sm:gap-2">
            <Button
              variant="outline"
              onClick={() => setOpen(false)}
              className="glass-card text-white border-white/10"
            >
              Cancelar
            </Button>
            <Button onClick={openYoutube} className="bg-gradient-gold text-gold-foreground shadow-gold">
              <Youtube size={16} className="mr-1" /> Abrir no YouTube
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function Step({ n, text }: { n: number; text: string }) {
  return (
    <div className="flex gap-3">
      <div className="flex-none w-6 h-6 rounded-full bg-gradient-gold text-gold-foreground text-[11px] font-bold flex items-center justify-center">
        {n}
      </div>
      <p className="pt-0.5">{text}</p>
    </div>
  );
}
