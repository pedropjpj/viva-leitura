import { useCallback, useEffect, useRef, useState } from "react";
import { UploadCloud, ImageIcon, X, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const ACCEPTED = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
const TARGET_W = 1600;
const TARGET_H = 2560;

export type ProcessedCover = {
  /** Final 1600x2560 JPEG cover, ready for upload */
  file: File;
  /** Optimized thumbnail (400x640) JPEG */
  thumb: File;
  /** Object URL for preview */
  previewUrl: string;
};

type Props = {
  value?: string | null;
  onChange: (data: ProcessedCover | null) => void;
  label?: string;
  className?: string;
};

/**
 * Process an image into a 1600x2560 vertical ebook cover.
 * - Crops/centers to the 5:8 ratio (cover behavior, no distortion)
 * - If source is smaller than target ratio, fills with a soft blurred backdrop
 * - Re-encodes to JPEG with quality compression
 */
async function processImage(file: File): Promise<ProcessedCover> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error("Não foi possível ler a imagem"));
      i.src = url;
    });

    const canvas = document.createElement("canvas");
    canvas.width = TARGET_W;
    canvas.height = TARGET_H;
    const ctx = canvas.getContext("2d")!;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";

    const targetRatio = TARGET_W / TARGET_H; // 0.625
    const srcRatio = img.width / img.height;

    // Soft blurred backdrop (fills gaps if image doesn't perfectly match the ratio)
    ctx.save();
    ctx.filter = "blur(40px) brightness(0.85)";
    // cover-fit the backdrop
    let bw: number, bh: number, bx: number, by: number;
    if (srcRatio > targetRatio) {
      bh = TARGET_H * 1.15;
      bw = bh * srcRatio;
    } else {
      bw = TARGET_W * 1.15;
      bh = bw / srcRatio;
    }
    bx = (TARGET_W - bw) / 2;
    by = (TARGET_H - bh) / 2;
    ctx.drawImage(img, bx, by, bw, bh);
    ctx.restore();

    // Foreground: contain-fit so nothing is cropped, centered, no distortion
    let fw: number, fh: number, fx: number, fy: number;
    if (Math.abs(srcRatio - targetRatio) < 0.02) {
      // Close to ratio → cover-fit (no bars)
      if (srcRatio > targetRatio) {
        fh = TARGET_H;
        fw = fh * srcRatio;
      } else {
        fw = TARGET_W;
        fh = fw / srcRatio;
      }
    } else if (srcRatio > targetRatio) {
      // Wider than cover → contain horizontally
      fw = TARGET_W;
      fh = fw / srcRatio;
    } else {
      // Taller than cover → contain vertically
      fh = TARGET_H;
      fw = fh * srcRatio;
    }
    fx = (TARGET_W - fw) / 2;
    fy = (TARGET_H - fh) / 2;
    ctx.drawImage(img, fx, fy, fw, fh);

    const baseName = file.name.replace(/\.[^.]+$/, "");

    const fullBlob: Blob = await new Promise((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Falha ao gerar imagem"))), "image/jpeg", 0.88),
    );
    const fullFile = new File([fullBlob], `${baseName}.jpg`, { type: "image/jpeg" });

    // Thumbnail
    const thumbCanvas = document.createElement("canvas");
    thumbCanvas.width = 400;
    thumbCanvas.height = 640;
    const tctx = thumbCanvas.getContext("2d")!;
    tctx.imageSmoothingEnabled = true;
    tctx.imageSmoothingQuality = "high";
    tctx.drawImage(canvas, 0, 0, 400, 640);
    const thumbBlob: Blob = await new Promise((resolve, reject) =>
      thumbCanvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Falha ao gerar miniatura"))), "image/jpeg", 0.82),
    );
    const thumbFile = new File([thumbBlob], `${baseName}_thumb.jpg`, { type: "image/jpeg" });

    return {
      file: fullFile,
      thumb: thumbFile,
      previewUrl: URL.createObjectURL(fullBlob),
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function CoverUploader({ value, onChange, label = "Capa do eBook", className }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);
  const [preview, setPreview] = useState<string | null>(value ?? null);
  const [info, setInfo] = useState<string | null>(null);

  useEffect(() => {
    setPreview(value ?? null);
  }, [value]);

  useEffect(() => {
    return () => {
      if (preview && preview.startsWith("blob:")) URL.revokeObjectURL(preview);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleFile = useCallback(
    async (file: File) => {
      if (!ACCEPTED.includes(file.type)) {
        toast.error("Formato não suportado", {
          description: "Use JPG, JPEG, PNG ou WEBP.",
        });
        return;
      }
      if (file.size > 25 * 1024 * 1024) {
        toast.error("Imagem muito grande", { description: "Tamanho máximo 25 MB." });
        return;
      }
      setBusy(true);
      try {
        const processed = await processImage(file);
        if (preview && preview.startsWith("blob:")) URL.revokeObjectURL(preview);
        setPreview(processed.previewUrl);
        const kb = Math.round(processed.file.size / 1024);
        setInfo(`Otimizada · 1600×2560 · ${kb} KB`);
        onChange(processed);
        toast.success("Capa pronta para salvar");
      } catch (e: any) {
        toast.error(e.message || "Falha ao processar imagem");
      } finally {
        setBusy(false);
      }
    },
    [onChange, preview],
  );

  function clear() {
    if (preview && preview.startsWith("blob:")) URL.revokeObjectURL(preview);
    setPreview(null);
    setInfo(null);
    onChange(null);
    if (inputRef.current) inputRef.current.value = "";
  }

  return (
    <div className={cn("space-y-2", className)}>
      <label className="text-sm font-medium">{label}</label>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          const f = e.dataTransfer.files?.[0];
          if (f) handleFile(f);
        }}
        onClick={() => !busy && inputRef.current?.click()}
        className={cn(
          "relative flex gap-4 p-4 rounded-xl border-2 border-dashed cursor-pointer transition-colors",
          drag ? "border-primary bg-primary/5" : "border-border hover:border-primary/50 bg-secondary/30",
          busy && "pointer-events-none opacity-70",
        )}
      >
        <div className="w-24 h-[154px] rounded-lg overflow-hidden bg-muted flex items-center justify-center shrink-0 shadow-md">
          {preview ? (
            <img src={preview} alt="Pré-visualização" className="w-full h-full object-cover" />
          ) : (
            <ImageIcon className="text-muted-foreground" size={28} />
          )}
        </div>
        <div className="flex-1 min-w-0 flex flex-col justify-center">
          <div className="flex items-center gap-2 text-sm font-semibold">
            {busy ? (
              <>
                <Loader2 size={14} className="animate-spin" /> Processando imagem...
              </>
            ) : (
              <>
                <UploadCloud size={16} /> Arraste uma imagem ou clique para enviar
              </>
            )}
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            JPG, PNG ou WEBP · até 25 MB · será ajustada para 1600×2560
          </p>
          {info && <p className="text-xs text-emerald-600 mt-1 font-medium">{info}</p>}
          <p className="text-[11px] text-muted-foreground mt-1">
            Funciona para capa frontal, mockup 3D e banners verticais.
          </p>
        </div>
        {preview && !busy && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              clear();
            }}
            className="absolute top-2 right-2 w-7 h-7 rounded-full bg-background border border-border flex items-center justify-center hover:bg-destructive hover:text-destructive-foreground transition-colors"
            aria-label="Remover"
          >
            <X size={14} />
          </button>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED.join(",")}
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleFile(f);
        }}
      />
    </div>
  );
}
