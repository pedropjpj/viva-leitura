import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { MessageCircle, HelpCircle, Mail, BookOpen } from "lucide-react";
import { PageHeader } from "@/components/app-shell";

export const Route = createFileRoute("/app/suporte")({ component: SuportePage });

function SuportePage() {
  const { data: url } = useQuery({
    queryKey: ["whatsapp-support-url"],
    queryFn: async () => {
      const { data } = await supabase.from("app_settings").select("whatsapp_url").eq("id", 1).maybeSingle();
      return (data as any)?.whatsapp_url as string | null;
    },
  });

  const href = url ? (url.startsWith("http") ? url : `https://wa.me/${url.replace(/\D/g, "")}`) : null;

  const faqs = [
    { q: "Como leio um livro offline?", a: "Abra o livro uma vez com internet — ele fica salvo para leitura sem conexão." },
    { q: "Como sigo um amigo?", a: "Vá em Comunidade, busque pelo nome e toque em Seguir. Quando ele te seguir de volta, vocês viram amigos." },
    { q: "Como mando mensagem?", a: "Abra o perfil da pessoa e toque em Mensagem, ou acesse a aba Mensagens." },
    { q: "Como adiciono minha igreja no mapa?", a: "Vá em Igreja, use o mapa 3D para localizar ou cadastrar a sua congregação." },
    { q: "Como assino o plano?", a: "No Perfil, toque em Assinar plano e escolha mensal, trimestral ou anual." },
  ];

  return (
    <div className="container max-w-3xl mx-auto px-5 md:px-8 py-6 md:py-10">
      <PageHeader title="Suporte" subtitle="Estamos aqui para ajudar você a aproveitar melhor o app." />

      <div className="rounded-2xl border border-border bg-card p-5 md:p-6 mb-6">
        <div className="flex items-start gap-3 mb-3">
          <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center shrink-0">
            <HelpCircle size={20} />
          </div>
          <div>
            <div className="font-semibold">Com alguma dúvida ou dificuldade?</div>
            <p className="text-sm text-muted-foreground mt-1">
              Se você está com qualquer dúvida, problema técnico, dificuldade para acessar
              um conteúdo, fazer login, assinar o plano ou usar a comunidade — fale com a gente
              no WhatsApp. Nosso time responde rápido e te orienta passo a passo.
            </p>
          </div>
        </div>

        {href ? (
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#25D366] text-white font-semibold shadow-elegant hover:scale-[1.02] transition-transform"
          >
            <MessageCircle size={20} />
            Falar com o suporte no WhatsApp
          </a>
        ) : (
          <div className="text-sm text-muted-foreground">Suporte por WhatsApp ainda não foi configurado.</div>
        )}
      </div>

      <div className="rounded-2xl border border-border bg-card p-5 md:p-6 mb-6">
        <div className="flex items-center gap-2 mb-3">
          <BookOpen size={18} className="text-muted-foreground" />
          <h2 className="font-serif text-xl font-bold">Perguntas frequentes</h2>
        </div>
        <div className="divide-y">
          {faqs.map((f) => (
            <details key={f.q} className="py-3 group">
              <summary className="cursor-pointer font-medium text-sm flex items-center justify-between">
                {f.q}
                <span className="text-muted-foreground group-open:rotate-180 transition-transform">▾</span>
              </summary>
              <p className="text-sm text-muted-foreground mt-2">{f.a}</p>
            </details>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card p-5 md:p-6">
        <div className="flex items-center gap-2 mb-2">
          <Mail size={18} className="text-muted-foreground" />
          <h2 className="font-serif text-xl font-bold">Outras formas</h2>
        </div>
        <p className="text-sm text-muted-foreground">
          Você também pode nos avisar de qualquer problema diretamente pelo WhatsApp acima.
          Toda mensagem é lida — sua experiência importa para nós.
        </p>
      </div>
    </div>
  );
}
