import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { ArrowLeft, MessageCircle } from "lucide-react";

export const Route = createFileRoute("/app/mensagens/")({ component: MessagesIndex });

function MessagesIndex() {
  const { user } = useAuth();

  const { data: conversations } = useQuery({
    queryKey: ["dm-conversations", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase
        .from("direct_messages" as any)
        .select("id, sender_id, recipient_id, content, read_at, created_at")
        .or(`sender_id.eq.${user!.id},recipient_id.eq.${user!.id}`)
        .order("created_at", { ascending: false })
        .limit(200);

      const map = new Map<string, any>();
      for (const m of (data as any) ?? []) {
        const other = m.sender_id === user!.id ? m.recipient_id : m.sender_id;
        if (!map.has(other)) {
          map.set(other, { otherId: other, lastContent: m.content, lastAt: m.created_at, unread: m.recipient_id === user!.id && !m.read_at });
        } else if (m.recipient_id === user!.id && !m.read_at) {
          map.get(other).unread = true;
        }
      }
      const ids = [...map.keys()];
      if (!ids.length) return [];
      const { data: profs } = await supabase.from("profiles").select("id, display_name, avatar_url").in("id", ids);
      return [...map.values()].map((c) => ({ ...c, profile: (profs ?? []).find((p) => p.id === c.otherId) }));
    },
  });

  return (
    <div className="container max-w-2xl mx-auto px-5 pt-4 pb-10">
      <div className="flex items-center gap-3 mb-4">
        <Link to="/app/comunidade" className="w-9 h-9 rounded-full border border-border flex items-center justify-center hover:bg-muted"><ArrowLeft size={16} /></Link>
        <h1 className="font-serif text-2xl font-bold">Mensagens</h1>
      </div>

      {!conversations?.length && (
        <div className="text-center text-sm text-muted-foreground py-16 flex flex-col items-center gap-2">
          <MessageCircle size={32} className="opacity-40" />
          Sem conversas ainda. Abra o perfil de alguém e envie a primeira mensagem.
        </div>
      )}

      <div className="space-y-2">
        {(conversations ?? []).map((c: any) => (
          <Link key={c.otherId} to="/app/mensagens/$userId" params={{ userId: c.otherId }} className="flex items-center gap-3 p-3 rounded-2xl border border-border bg-card hover:bg-muted/30">
            <div className="relative w-12 h-12 rounded-full bg-muted overflow-hidden flex items-center justify-center font-bold">
              {c.profile?.avatar_url ? <img src={c.profile.avatar_url} alt="" className="w-full h-full object-cover" /> : (c.profile?.display_name || "?")[0]?.toUpperCase()}
              {c.unread && <span className="absolute top-0 right-0 w-3 h-3 rounded-full bg-red-500 border-2 border-card" />}
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-medium text-sm truncate">{c.profile?.display_name || "Sem nome"}</div>
              <div className="text-xs text-muted-foreground truncate">{c.lastContent}</div>
            </div>
            <div className="text-[10px] text-muted-foreground">{new Date(c.lastAt).toLocaleDateString()}</div>
          </Link>
        ))}
      </div>
    </div>
  );
}
