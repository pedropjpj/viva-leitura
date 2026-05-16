import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { supabase } from "@/integrations/supabase/client";

// Rotas públicas dentro de /app — acessíveis sem login (Bíblia offline).
const PUBLIC_APP_PATHS = ["/app/biblia"];

export const Route = createFileRoute("/app")({
  beforeLoad: async ({ location }) => {
    const isPublic = PUBLIC_APP_PATHS.some((p) => location.pathname.startsWith(p));
    if (isPublic) return;
    try {
      
    const { data } = await supabase.auth.getSession();

if (!data.session) {
  const hasPersisted =
    typeof window !== "undefined" &&
    Object.keys(window.localStorage).some((k) => k.startsWith("sb-"));

  if (!hasPersisted) {
    throw redirect({ to: "/auth" });
  }
}

      // Sem internet: se houver sessão persistida no localStorage, deixamos passar.
      // Caso contrário, manda para /auth (que também funciona offline para mostrar o form).
  
   } catch (err: any) {
    if (err?.isRedirect) throw err;
  }
},

component: () => <AppShell><Outlet /></AppShell>,
});
     
