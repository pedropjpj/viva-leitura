import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { PageHeader } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import {
  HeartPulse, Users, Wallet, Sparkles, Heart, CloudRain,
  HandHeart, Flame, Briefcase, MoreHorizontal, Send, HandHelping, Check,
} from "lucide-react";
import { useTrackActivity } from "@/lib/streak";

export const Route = createFileRoute("/app/oracao")({ component: PrayerRequest });

const AREAS = [
  { label: "Saúde", icon: HeartPulse },
  { label: "Família", icon: Users },
  { label: "Vida Financeira", icon: Wallet },
  { label: "Libertação", icon: Sparkles },
  { label: "Relacionamento", icon: Heart },
  { label: "Ansiedade e Depressão", icon: CloudRain },
  { label: "Gratidão", icon: HandHeart },
  { label: "Vida Espiritual", icon: Flame },
  { label: "Trabalho", icon: Briefcase },
  { label: "Outros", icon: MoreHorizontal },
];

function PrayerRequest() {
  useTrackActivity("prayer");
  const { user } = useAuth();
  const qc = useQueryClient();
  const [selected, setSelected] = useState<string | null>(null);
  const [text, setText] = useState("");

  const submit = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Faça login para enviar.");
      if (!selected) throw new Error("Escolha uma área de oração.");
      const message = text.trim().slice(0, 2000) || null;
      const { error } = await supabase
        .from("prayer_requests" as any)
        .insert({ user_id: user.id, area: selected, message });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Pedido de oração enviado. Estamos orando com você 🙏");
      setSelected(null);
      setText("");
      qc.invalidateQueries({ queryKey: ["admin-prayer-requests"] });
    },
    onError: (e: any) => toast.error(e.message ?? "Erro ao enviar."),
  });

  return (
    <div className="container max-w-4xl mx-auto px-4 py-8">
      <PageHeader
        title="Pedido de Oração"
        subtitle="Compartilhe sua intenção. Estamos orando com você."
      />

      <section className="bg-gradient-card rounded-2xl p-6 md:p-8 border border-border shadow-elegant mb-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 rounded-full bg-gradient-gold flex items-center justify-center text-primary-foreground">
            <HandHelping size={22} />
          </div>
          <div>
            <h2 className="font-serif text-xl font-bold">Escolha uma área</h2>
            <p className="text-sm text-muted-foreground">Toque para selecionar a área do seu pedido.</p>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {AREAS.map(({ label, icon: Icon }) => {
            const active = selected === label;
            return (
              <button
                key={label}
                type="button"
                onClick={() => setSelected(active ? null : label)}
                className={`group relative flex flex-col items-center justify-center gap-2 rounded-2xl border p-4 min-h-[112px] transition-all
                  ${active
                    ? "border-gold bg-gold-soft shadow-elegant"
                    : "border-border bg-background/60 hover:border-gold hover:-translate-y-0.5"}`}
              >
                {active && (
                  <span className="absolute top-2 right-2 w-5 h-5 rounded-full bg-gold text-gold-foreground flex items-center justify-center">
                    <Check size={12} />
                  </span>
                )}
                <div className={`w-11 h-11 rounded-full flex items-center justify-center transition-colors
                  ${active ? "bg-gradient-gold text-primary-foreground" : "bg-secondary/60 text-gold"}`}>
                  <Icon size={22} />
                </div>
                <span className="text-sm font-medium text-center leading-tight">{label}</span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="bg-gradient-card rounded-2xl p-6 md:p-8 border border-border shadow-elegant">
        <h2 className="font-serif text-xl font-bold mb-1">Escreva sua oração específica (opcional)</h2>
        <p className="text-sm text-muted-foreground mb-4">
          Compartilhe com suas próprias palavras. Apenas você e os administradores verão sua mensagem.
        </p>
        <Textarea
          value={text}
          onChange={(e) => setText(e.target.value.slice(0, 2000))}
          rows={6}
          placeholder="Escreva aqui seu pedido de oração..."
          className="font-reading text-base mb-2"
          maxLength={2000}
        />
        <div className="text-xs text-muted-foreground text-right mb-4">{text.length}/2000</div>

        <Button
          onClick={() => submit.mutate()}
          disabled={submit.isPending || !selected}
          size="lg"
          className="w-full bg-gradient-hero text-primary-foreground hover:opacity-95"
        >
          <Send size={18} className="mr-2" />
          {submit.isPending ? "Enviando..." : "Enviar Pedido de Oração"}
        </Button>
        {!selected && (
          <p className="text-xs text-center text-muted-foreground mt-3">Selecione uma área acima para liberar o envio.</p>
        )}

        <p className="text-xs text-center text-muted-foreground mt-4 italic">
          "Confessai as vossas culpas uns aos outros e orai uns pelos outros, para serdes curados." — Tiago 5:16
        </p>
      </section>
    </div>
  );
}
