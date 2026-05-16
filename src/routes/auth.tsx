import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { z } from "zod";
import { lovable } from "@/integrations/lovable";
import { Mail, Lock, User, Eye, EyeOff, Loader2 } from "lucide-react";
import logoVivaLeitura from "@/assets/viva-leitura-logo.png";
import heroBible from "@/assets/auth-hero-bible.jpg";

export const Route = createFileRoute("/auth")({
  validateSearch: (s: Record<string, unknown>) => ({ mode: (s.mode as string) === "signup" ? "signup" : "login" }),
  component: AuthPage,
});

const loginSchema = z.object({
  email: z.string().email("E-mail inválido").max(255),
  password: z.string().min(8, "A senha precisa ter no mínimo 8 caracteres").max(100),
});
const signupSchema = loginSchema.extend({
  name: z.string().min(2, "Informe seu nome").max(80),
});

function translateAuthError(err: any): string {
  const code = err?.code || err?.error_code;
  const msg = (err?.message || "").toLowerCase();
  if (code === "weak_password" || msg.includes("pwned") || msg.includes("weak")) {
    return "Essa senha é muito fraca ou já apareceu em vazamentos. Use uma senha mais forte (combine letras, números e símbolos).";
  }
  if (code === "user_already_exists" || msg.includes("already registered") || msg.includes("already been registered")) {
    return "Este e-mail já está cadastrado. Tente entrar ou recuperar sua senha.";
  }
  if (msg.includes("invalid login credentials")) return "E-mail ou senha incorretos.";
  if (msg.includes("email not confirmed")) return "Confirme seu e-mail antes de entrar. Verifique sua caixa de entrada.";
  if (code === "over_email_send_rate_limit" || msg.includes("rate limit")) return "Muitas tentativas. Aguarde alguns minutos e tente novamente.";
  if (msg.includes("invalid email")) return "E-mail inválido.";
  return err?.message ?? "Erro ao autenticar. Tente novamente.";
}

function AuthPage() {
  const { mode } = Route.useSearch();
  const navigate = useNavigate();
  const [isSignup, setIsSignup] = useState(mode === "signup");
  const [loading, setLoading] = useState(false);
  const [oauthLoading, setOauthLoading] = useState<null | "google" | "apple">(null);
  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState({ email: "", password: "", name: "" });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const schema = isSignup ? signupSchema : loginSchema;
    const parsed = schema.safeParse(form);
    if (!parsed.success) { toast.error(parsed.error.issues[0].message); return; }
    setLoading(true);
    try {
      if (isSignup) {
        const { error } = await supabase.auth.signUp({
          email: form.email, password: form.password,
          options: { emailRedirectTo: `${window.location.origin}/app`, data: { display_name: form.name } },
        });
        if (error) throw error;
        toast.success("Conta criada! Verifique seu e-mail para confirmar.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: form.email, password: form.password });
        if (error) throw error;
        toast.success("Bem-vindo de volta!");
        navigate({ to: "/app" });
      }
    } catch (err: any) {
      toast.error(translateAuthError(err));
    } finally { setLoading(false); }
  }

  async function handleOAuth(provider: "google" | "apple") {
    setOauthLoading(provider);
    try {
const result = await lovable.auth.signInWithOAuth(provider, {
  redirect_uri: `${window.location.origin}/auth/callback`,
});

if (result.error) {
  toast.error(translateAuthError(result.error));
}

if (result.redirected) return;

navigate({ to: "/app" });
    } catch (err: any) {
      toast.error(translateAuthError(err));
    } finally {
      setOauthLoading(null);
    }
  }

  return (
    <div className="min-h-screen bg-[#07060d] text-white relative overflow-hidden">
      {/* Cinematic ambient orbs */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute -top-40 -left-32 w-[520px] h-[520px] rounded-full bg-gold/25 blur-[160px] animate-orb-drift" />
        <div className="absolute top-1/3 -right-40 w-[480px] h-[480px] rounded-full bg-primary/30 blur-[160px] animate-orb-drift" style={{ animationDelay: "-4s" }} />
        <div className="absolute -bottom-40 left-1/4 w-[420px] h-[420px] rounded-full bg-amber-500/15 blur-[140px] animate-orb-drift" style={{ animationDelay: "-8s" }} />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,#07060d_85%)]" />
      </div>

      <div className="relative z-10 min-h-screen flex flex-col items-center px-4 pb-10">
        {/* Hero biblical image */}
        <div
          className="relative w-full max-w-md h-56 sm:h-64 mt-2 rounded-b-3xl overflow-hidden animate-fade-in"
          style={{ animationDuration: "0.8s" }}
        >
          <img
            src={heroBible}
            alt="Bíblia aberta com luz divina"
            width={1536}
            height={1024}
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#07060d]/40 to-[#07060d]" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#07060d] via-transparent to-transparent" />
        </div>

        {/* Logo + headline */}
        <div className="relative -mt-14 flex flex-col items-center text-center animate-fade-in" style={{ animationDelay: "0.15s", animationFillMode: "backwards" }}>
          <div className="relative">
            <div className="absolute inset-0 bg-gold/50 blur-3xl rounded-full scale-110" />
            <div className="relative w-20 h-20 rounded-2xl bg-[#0d0b18]/80 backdrop-blur-xl border border-gold/30 flex items-center justify-center shadow-[0_10px_40px_-10px_rgba(212,175,55,0.5)]">
              <img
                src={logoVivaLeitura}
                alt="Viva Leitura"
                className="w-14 h-14 object-contain drop-shadow-[0_0_18px_rgba(212,175,55,0.7)]"
              />
            </div>
          </div>
          <h1 className="mt-4 font-serif text-3xl font-bold tracking-wide bg-gradient-to-r from-gold via-yellow-100 to-gold bg-clip-text text-transparent">
            Viva Leitura
          </h1>
          <p className="mt-2 text-sm text-white/70 italic max-w-xs">
            Fortaleça sua fé todos os dias.
          </p>
        </div>

        {/* Glassmorphism card */}
        <div
          className="relative z-10 w-full max-w-md mt-6 rounded-3xl p-6 sm:p-7 glass-card shadow-[0_30px_80px_-20px_rgba(0,0,0,0.8)] animate-fade-in"
          style={{ animationDelay: "0.3s", animationFillMode: "backwards" }}
        >
          <div className="mb-5 text-center">
            <h2 className="font-serif text-xl font-semibold text-white">
              {isSignup ? "Criar sua conta" : "Bem-vindo de volta"}
            </h2>
            <p className="text-xs text-white/55 mt-1">
              {isSignup ? "7 dias grátis · sem cartão" : "Acesse sua biblioteca espiritual"}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {isSignup && (
              <FieldShell icon={<User className="h-4 w-4" />} label="Nome">
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Como devemos te chamar?"
                  className="w-full bg-transparent outline-none text-sm text-white placeholder:text-white/35"
                />
              </FieldShell>
            )}

            <FieldShell icon={<Mail className="h-4 w-4" />} label="E-mail">
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                required
                placeholder="seu@email.com"
                className="w-full bg-transparent outline-none text-sm text-white placeholder:text-white/35"
              />
            </FieldShell>

            <FieldShell
              icon={<Lock className="h-4 w-4" />}
              label="Senha"
              trailing={
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="text-white/50 hover:text-gold transition-colors"
                  aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              }
            >
              <input
                type={showPassword ? "text" : "password"}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                required
                minLength={8}
                placeholder="••••••••"
                className="w-full bg-transparent outline-none text-sm text-white placeholder:text-white/35"
              />
            </FieldShell>

            {isSignup && (
              <p className="text-[11px] text-white/45 leading-relaxed -mt-1 px-1">
                Mínimo 8 caracteres. Use letras, números e símbolos.
              </p>
            )}

            {!isSignup && (
              <div className="flex justify-end -mt-1">
                <Link
                  to="/forgot-password"
                  className="text-xs text-gold/80 hover:text-gold transition-colors"
                >
                  Esqueceu a senha?
                </Link>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="relative w-full h-12 rounded-xl overflow-hidden font-medium text-[#1a1306] bg-gradient-to-r from-amber-300 via-yellow-200 to-amber-400 shadow-[0_10px_40px_-10px_rgba(212,175,55,0.65)] active:scale-[0.98] transition-transform duration-150 disabled:opacity-70 disabled:cursor-not-allowed animate-shimmer-sweep"
            >
              <span className="relative z-10 flex items-center justify-center gap-2">
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Aguarde...
                  </>
                ) : (
                  <>{isSignup ? "Criar conta grátis" : "Entrar"}</>
                )}
              </span>
            </button>
          </form>

          {/* Divider */}
          <div className="relative my-5 flex items-center gap-3">
            <span className="h-px flex-1 bg-gradient-to-r from-transparent via-white/15 to-transparent" />
            <span className="text-[11px] uppercase tracking-[0.18em] text-white/40">ou continue com</span>
            <span className="h-px flex-1 bg-gradient-to-r from-transparent via-white/15 to-transparent" />
          </div>

          {/* Social login */}
          <div className="grid grid-cols-2 gap-3">
            <SocialButton
              loading={oauthLoading === "google"}
              onClick={() => handleOAuth("google")}
              label="Google"
              icon={
                <svg className="h-4 w-4" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.76h3.56c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.56-2.76c-.98.66-2.23 1.06-3.72 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z"/><path fill="#FBBC05" d="M5.84 14.11A6.6 6.6 0 0 1 5.5 12c0-.73.13-1.45.34-2.11V7.05H2.18A11 11 0 0 0 1 12c0 1.78.43 3.46 1.18 4.95l3.66-2.84z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.05l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z"/></svg>
              }
            />
            <SocialButton
              loading={oauthLoading === "apple"}
              onClick={() => handleOAuth("apple")}
              label="Apple"
              icon={
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="white"><path d="M16.365 1.43c0 1.14-.46 2.21-1.21 3-.81.85-2.13 1.5-3.21 1.41-.13-1.1.43-2.25 1.16-3.02C13.93 1.93 15.3 1.34 16.365 1.43zM21 17.13c-.49 1.13-.73 1.64-1.36 2.64-.88 1.39-2.12 3.13-3.66 3.14-1.37.01-1.72-.89-3.58-.88-1.86.01-2.25.9-3.62.89-1.54-.01-2.71-1.58-3.59-2.97C2.04 16.06 1.5 11.5 3.4 8.94c1.31-1.77 3.39-2.81 5.34-2.81 1.99 0 3.24 1.09 4.88 1.09 1.59 0 2.56-1.09 4.86-1.09 1.74 0 3.59.95 4.91 2.59-4.32 2.37-3.62 8.55-2.39 8.41z"/></svg>
              }
            />
          </div>

          {/* Toggle login/signup */}
          <button
            type="button"
            onClick={() => setIsSignup(!isSignup)}
            className="w-full text-sm text-white/60 mt-6 hover:text-white transition-colors"
          >
            {isSignup ? (
              <>Já tem conta? <span className="text-gold">Entrar</span></>
            ) : (
              <>Não tem conta? <span className="text-gold">Criar uma grátis</span></>
            )}
          </button>
        </div>

        {/* Footer verse */}
        <p
          className="mt-8 mb-4 px-6 text-center text-[11px] italic text-white/40 max-w-sm leading-relaxed animate-fade-in"
          style={{ animationDelay: "0.6s", animationFillMode: "backwards" }}
        >
          “Lâmpada para os meus pés é a tua palavra,<br />e luz para o meu caminho.”
          <span className="block not-italic text-white/30 mt-1 text-[10px] tracking-wider">SALMOS 119:105</span>
        </p>
      </div>
    </div>
  );
}

function FieldShell({
  icon,
  label,
  trailing,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  trailing?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="group">
      <Label className="text-[11px] uppercase tracking-[0.14em] text-white/45 mb-1.5 block">{label}</Label>
      <div className="flex items-center gap-3 h-12 px-4 rounded-xl bg-white/[0.04] border border-white/10 transition-all duration-300 group-focus-within:border-gold/50 group-focus-within:bg-white/[0.06] group-focus-within:shadow-[0_0_0_4px_rgba(212,175,55,0.1)]">
        <span className="text-white/45 group-focus-within:text-gold transition-colors">{icon}</span>
        <div className="flex-1">{children}</div>
        {trailing}
      </div>
    </div>
  );
}

function SocialButton({
  icon,
  label,
  onClick,
  loading,
}: {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  loading: boolean;
}) {
  return (
    <Button
      type="button"
      variant="outline"
      onClick={onClick}
      disabled={loading}
      className="h-11 rounded-xl bg-white/[0.04] border-white/10 hover:bg-white/[0.08] hover:border-gold/30 text-white transition-all duration-300"
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <>{icon}<span className="ml-2 text-sm">{label}</span></>}
    </Button>
  );
}
