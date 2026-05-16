import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { z } from "zod";

export const Route = createFileRoute("/forgot-password")({ component: ForgotPasswordPage });

const schema = z.object({ email: z.string().email("E-mail inválido").max(255) });

function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = schema.safeParse({ email });
    if (!parsed.success) { toast.error(parsed.error.issues[0].message); return; }
    setLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) throw error;
      setSent(true);
      toast.success("Enviamos um link para o seu e-mail.");
    } catch (err: any) {
      toast.error(err?.message || "Erro ao enviar e-mail.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-soft flex items-center justify-center px-4">
      <div className="w-full max-w-md bg-card rounded-2xl shadow-elegant p-8 border border-border">
        <Link to="/" className="flex items-center gap-2 mb-8">
          <div className="w-10 h-10 rounded-lg bg-gradient-hero flex items-center justify-center text-lg">📖</div>
          <span className="font-serif text-xl font-bold">Viva Leitura</span>
        </Link>
        <h1 className="font-serif text-3xl font-bold mb-2">Recuperar senha</h1>
        <p className="text-muted-foreground mb-6 text-sm">
          {sent ? "Verifique sua caixa de entrada e clique no link para redefinir sua senha." : "Digite seu e-mail e enviaremos um link para você criar uma nova senha."}
        </p>
        {!sent && (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label>E-mail</Label>
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <Button type="submit" className="w-full bg-gradient-hero text-primary-foreground" disabled={loading}>
              {loading ? "Enviando..." : "Enviar link de recuperação"}
            </Button>
          </form>
        )}
        <Link to="/auth" search={{ mode: "login" }} className="block text-center text-sm text-muted-foreground mt-4 hover:text-foreground">
          Voltar para entrar
        </Link>
      </div>
    </div>
  );
}
