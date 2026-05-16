import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { InstallAppButton } from "@/components/install-app-button";
import { BookOpen, Heart, Sparkles, Library, Check, Star, Quote, Music2, Users, MessageCircle, MapPin, HandHeart, Trophy, Bell, Headphones, Share2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import libraryHero from "@/assets/library-hero.jpg";
import booksStack from "@/assets/books-stack.jpg";
import harpaBanner from "@/assets/harpa-banner.jpg";

function Landing() {
  const navigate = useNavigate();

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) {
        navigate({ to: "/app" });
      }
    });
  }, []);

  return (
    <div className="min-h-screen bg-background">
      {/* Nav */}
      <header className="border-b border-border/40 bg-background/70 backdrop-blur-xl sticky top-0 z-40">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-hero flex items-center justify-center text-lg shadow-elegant ring-1 ring-gold/30">📖</div>
            <span className="font-serif text-xl font-bold tracking-tight">Viva Leitura</span>
          </div>
          <div className="flex items-center gap-2">
            <Link to="/auth"><Button variant="ghost">Entrar</Button></Link>
            <Link to="/auth" search={{ mode: "signup" } as any}>
              <Button className="bg-gold text-gold-foreground hover:bg-gold/90 shadow-gold">Começar</Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero with library image */}
      <section className="relative overflow-hidden">
        <img
          src={libraryHero}
          alt="Biblioteca cristã moderna iluminada"
          width={1920}
          height={1080}
          fetchPriority="high"
          decoding="async"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[oklch(0.18_0.07_260/0.92)] via-[oklch(0.20_0.08_260/0.85)] to-[oklch(0.16_0.06_260/0.95)]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,oklch(0.78_0.14_80/0.18),transparent_60%)]" />

        <div className="relative container mx-auto px-4 py-24 md:py-36 text-center text-primary-foreground">
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-gold/15 border border-gold/30 text-gold text-xs md:text-sm font-medium mb-7 backdrop-blur">
            <Sparkles size={14} /> 7 dias grátis · cancele quando quiser
          </span>
          <h1 className="font-serif text-4xl md:text-7xl font-bold mb-6 leading-[1.05] tracking-tight">
            Sua biblioteca digital
            <br />
            <span className="bg-gradient-to-r from-gold via-[oklch(0.88_0.13_85)] to-gold bg-clip-text text-transparent">cristã</span>{" "}
            completa
          </h1>
          <p className="text-base md:text-xl text-primary-foreground/85 max-w-2xl mx-auto mb-10 leading-relaxed">
            eBooks, Bíblia completa, devocionais e crescimento espiritual — tudo num só lugar, a partir de R$ 15,60/mês.
          </p>
          <div className="flex flex-wrap gap-3 justify-center">
            <Link to="/auth" search={{ mode: "signup" } as any}>
              <Button size="lg" className="bg-gold text-gold-foreground hover:bg-gold/90 shadow-gold text-base px-7">
                Começar 7 dias grátis
              </Button>
            </Link>
            <Link to="/auth">
              <Button size="lg" variant="outline" className="border-primary-foreground/30 bg-primary-foreground/5 text-primary-foreground hover:bg-primary-foreground/15 backdrop-blur">
                Já sou assinante
              </Button>
            </Link>
            <InstallAppButton
              size="lg"
              variant="outline"
              className="border-primary-foreground/30 bg-primary-foreground/5 text-primary-foreground hover:bg-primary-foreground/15 backdrop-blur"
            />
          </div>

          {/* Trust strip */}
          <div className="mt-14 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-primary-foreground/70 text-sm">
            <div className="flex items-center gap-1.5">
              {[...Array(5)].map((_, i) => <Star key={i} size={14} className="fill-gold text-gold" />)}
              <span className="ml-1">+1.000 leitores</span>
            </div>
            <span className="hidden md:inline opacity-40">•</span>
            <span>Acervo curado</span>
            <span className="hidden md:inline opacity-40">•</span>
            <span>Leitura offline</span>
          </div>
        </div>

        {/* Soft fade into next section */}
        <div className="absolute bottom-0 inset-x-0 h-24 bg-gradient-to-b from-transparent to-background" />
      </section>

      {/* Features */}
      <section className="container mx-auto px-4 py-24">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <span className="text-gold text-xs uppercase tracking-[0.2em] font-semibold">O acervo</span>
          <h2 className="font-serif text-3xl md:text-5xl font-bold mt-3 mb-4 tracking-tight">
            Tudo que você precisa para crescer
          </h2>
          <p className="text-muted-foreground text-base md:text-lg">
            Conteúdo cuidadosamente curado para alimentar sua alma
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            { icon: Library, title: "Biblioteca digital", desc: "eBooks de desenvolvimento, família, jovens e mais" },
            { icon: BookOpen, title: "Bíblia completa", desc: "Antigo e Novo Testamento com busca e destaques" },
            { icon: Music2, title: "Harpa Cristã", desc: "640 hinos com áudio para adorar a qualquer momento" },
            { icon: Heart, title: "Devocionais diários", desc: "Reflexões com aplicação prática para sua vida" },
            { icon: Sparkles, title: "Intimidade com Deus", desc: "Planos de oração, jejum e crescimento espiritual" },
            { icon: Headphones, title: "Pregações", desc: "Áudios e vídeos para edificar sua fé" },
            { icon: Users, title: "Comunidade cristã", desc: "Feed, interações e mensagens privadas" },
            { icon: HandHeart, title: "Pedidos de oração", desc: "Compartilhe e receba intercessão da comunidade" },
            { icon: MapPin, title: "Células com mapa", desc: "Localize sua célula e acompanhe encontros" },
            { icon: Trophy, title: "Conquistas e desafios", desc: "Sequência diária e metas de leitura" },
            { icon: Bell, title: "Notificações push", desc: "Versículos e devocionais no momento certo" },
            { icon: Share2, title: "Marcadores e destaques", desc: "Salve trechos, compartilhe e continue de onde parou" },
          ].map(({ icon: Icon, title, desc }) => (
            <div
              key={title}
              className="group relative p-7 rounded-2xl bg-gradient-card border border-border/70 shadow-elegant hover:shadow-glow hover:-translate-y-1 hover:border-gold/40 transition-all duration-300"
            >
              <div className="w-14 h-14 rounded-xl bg-gradient-gold text-gold-foreground flex items-center justify-center mb-5 shadow-gold group-hover:scale-105 transition-transform">
                <Icon size={26} />
              </div>
              <h3 className="font-serif text-xl font-semibold mb-2 tracking-tight">{title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Visual feature split */}
      <section className="bg-gradient-soft py-24 border-y border-border/50">
        <div className="container mx-auto px-4 grid md:grid-cols-2 gap-12 items-center">
          <div className="relative order-2 md:order-1">
            <div className="absolute -inset-4 bg-gradient-gold opacity-20 blur-3xl rounded-full" />
            <img
              src={booksStack}
              alt="Pilha de livros com Bíblia aberta"
              width={1024}
              height={1024}
              loading="lazy"
              decoding="async"
              className="relative rounded-2xl shadow-elegant w-full"
            />
          </div>
          <div className="order-1 md:order-2">
            <span className="text-gold text-xs uppercase tracking-[0.2em] font-semibold">Sua estante moderna</span>
            <h2 className="font-serif text-3xl md:text-5xl font-bold mt-3 mb-5 tracking-tight">
              Uma biblioteca que te acompanha aonde você for
            </h2>
            <p className="text-muted-foreground text-base md:text-lg mb-7 leading-relaxed">
              Leia no celular, tablet ou computador. Marque versículos, salve trechos e continue de onde parou — em qualquer dispositivo, online ou offline.
            </p>
            <ul className="space-y-3">
              {["Sincronização entre dispositivos", "Modo escuro e leitura confortável", "Marcadores e destaques permanentes"].map((f) => (
                <li key={f} className="flex items-center gap-3 text-sm">
                  <div className="w-6 h-6 rounded-full bg-gold/15 text-gold flex items-center justify-center shrink-0">
                    <Check size={14} />
                  </div>
                  {f}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Harpa Cristã banner */}
      <section className="container mx-auto px-4 py-16">
        <div className="relative overflow-hidden rounded-3xl shadow-elegant border border-gold/30">
          <img
            src={harpaBanner}
            alt="Harpa Cristã - hinário tradicional"
            width={1536}
            height={768}
            loading="lazy"
            decoding="async"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[oklch(0.16_0.06_260/0.95)] via-[oklch(0.18_0.07_260/0.75)] to-[oklch(0.18_0.07_260/0.35)]" />
          <div className="relative p-8 md:p-14 lg:p-16 max-w-2xl text-primary-foreground">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gold/15 border border-gold/40 text-gold text-xs font-medium mb-5 backdrop-blur">
              <Music2 size={14} /> Harpa Cristã
            </div>
            <h2 className="font-serif text-3xl md:text-5xl font-bold mb-4 leading-tight tracking-tight">
              640 hinos para adorar
              <br />
              <span className="bg-gradient-to-r from-gold to-[oklch(0.88_0.13_85)] bg-clip-text text-transparent">a qualquer momento</span>
            </h2>
            <p className="text-primary-foreground/85 text-base md:text-lg mb-7 leading-relaxed">
              O hinário tradicional completo, com letras, áudio e busca rápida. Cante e adore onde estiver.
            </p>
            <Link to="/auth" search={{ mode: "signup" } as any}>
              <Button size="lg" className="bg-gold text-gold-foreground hover:bg-gold/90 shadow-gold">
                <Music2 size={18} className="mr-2" /> Acessar a Harpa
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Verse quote */}
      <section className="container mx-auto px-4 py-24 max-w-3xl text-center">
        <Quote size={36} className="text-gold mx-auto mb-5 opacity-70" />
        <blockquote className="font-serif text-2xl md:text-4xl leading-snug text-foreground mb-4">
          "Lâmpada para os meus pés é a tua palavra, e luz para o meu caminho."
        </blockquote>
        <div className="text-muted-foreground text-sm tracking-wide uppercase">Salmos 119:105</div>
      </section>

      {/* Pricing */}
      <section className="relative py-24 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-hero opacity-[0.04]" />
        <div className="container mx-auto px-4 max-w-5xl text-center relative">
          <span className="text-gold text-xs uppercase tracking-[0.2em] font-semibold">Planos</span>
          <h2 className="font-serif text-3xl md:text-5xl font-bold mt-3 mb-3 tracking-tight">
            Escolha o que combina com você
          </h2>
          <p className="text-muted-foreground mb-10">Sem surpresas. Cancele quando quiser.</p>

          <div className="grid md:grid-cols-3 gap-5 text-left">
            {[
              { title: "Mensal", price: "R$ 15,60", period: "por mês", note: null, highlight: false },
              { title: "Trimestral", price: "R$ 35,40", period: "a cada 3 meses", note: "Equivale a R$ 11,80/mês", highlight: false },
              { title: "Anual", price: "R$ 119,90", period: "por ano", note: "Equivale a R$ 9,99/mês", highlight: true },
            ].map((p) => (
              <div
                key={p.title}
                className={`relative bg-card rounded-3xl p-7 shadow-elegant border-2 flex flex-col ${
                  p.highlight ? "border-gold/70" : "border-border"
                }`}
              >
                {p.highlight && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-gradient-gold text-gold-foreground text-[11px] font-bold uppercase tracking-wider shadow-gold">
                    Mais popular
                  </div>
                )}
                <div className="text-gold text-xs font-semibold uppercase tracking-[0.2em] mb-3 mt-1">{p.title}</div>
                <div className="font-serif text-4xl font-bold mb-1 tracking-tight">{p.price}</div>
                <div className="text-sm text-muted-foreground">{p.period}</div>
                {p.note && <div className="text-xs text-emerald-600 mt-1 font-medium">{p.note}</div>}
                <ul className="space-y-2 my-6 flex-1">
                  {[
                    "Biblioteca completa de ebooks cristãos",
                    "Bíblia Sagrada completa (AT + NT)",
                    "Harpa Cristã com áudios dos hinos",
                    "Devocionais diários exclusivos",
                    "Planos de leitura guiados",
                    "Área Intimidade com Deus",
                    "Pregações em áudio e vídeo",
                    "Comunidade cristã (feed e mensagens)",
                    "Pedidos de oração e intercessão",
                    "Células com mapa e localização",
                    "Rifa solidária e ações da comunidade",
                    "Conquistas, desafios e sequência diária",
                    "Notificações push personalizadas",
                    "Marcadores, destaques e favoritos",
                    "Sincronização entre dispositivos",
                    "Suporte prioritário via WhatsApp",
                    "Atualizações futuras inclusas",
                    "Sem anúncios — experiência limpa",
                  ].map((f) => (
                    <li key={f} className="flex items-start gap-2 text-sm">
                      <div className="w-5 h-5 rounded-full bg-gold/15 text-gold flex items-center justify-center shrink-0 mt-0.5">
                        <Check size={12} />
                      </div>
                      {f}
                    </li>
                  ))}
                </ul>
                <Link to="/auth" search={{ mode: "signup" } as any}>
                  <Button size="lg" className={`w-full text-base ${p.highlight ? "bg-gradient-hero text-primary-foreground shadow-glow" : ""}`} variant={p.highlight ? "default" : "outline"}>
                    Assinar agora
                  </Button>
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t border-border py-10 text-center text-sm text-muted-foreground">
        <div className="flex items-center justify-center gap-2 mb-2">
          <div className="w-7 h-7 rounded-md bg-gradient-hero flex items-center justify-center text-xs">📖</div>
          <span className="font-serif font-bold text-foreground">Viva Leitura</span>
        </div>
        © {new Date().getFullYear()} Viva Leitura — Feito com fé.
      </footer>
    </div>
  );
}
