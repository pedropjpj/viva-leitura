import { useQuery } from "@tanstack/react-query";
import { useLocation } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { MessageCircle } from "lucide-react";

export function WhatsappSupport() {
  const { pathname } = useLocation();
  const { data: url } = useQuery({
    queryKey: ["whatsapp-support-url"],
    queryFn: async () => {
      const { data } = await supabase.from("app_settings").select("whatsapp_url").eq("id", 1).maybeSingle();
      return (data as any)?.whatsapp_url as string | null;
    },
  });

  // Esconde no leitor da Bíblia (capítulo) para não atrapalhar a navegação entre versículos
  if (/^\/app\/biblia\/[^/]+\/[^/]+/.test(pathname)) return null;

  if (!url) return null;

  const href = url.startsWith("http") ? url : `https://wa.me/${url.replace(/\D/g, "")}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Suporte via WhatsApp"
      className="fixed z-50 bottom-24 right-4 md:bottom-6 md:right-6 w-14 h-14 rounded-full bg-[#25D366] text-white shadow-lg flex items-center justify-center hover:scale-105 transition-transform"
    >
      <MessageCircle size={28} />
    </a>
  );
}
