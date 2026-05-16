import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Send } from "lucide-react";
import { toast } from "sonner";
import { sendPushToUser } from "@/lib/push-send.functions";

export const Route = createFileRoute("/app/mensagens/$userId")({ component: Thread });

function Thread() {
  const { userId } = Route.useParams();
  const { user } = useAuth();
  const qc = useQueryClient();
  const [text, setText] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const sendPush = useServerFn(sendPushToUser);

  const { data: other } = useQuery({
    queryKey: ["dm-other", userId],
    queryFn: async () => (await supabase.from("profiles").select("id, display_name, avatar_url").eq("id", userId).maybeSingle()).data,
  });

  const { data: me } = useQuery({
    queryKey: ["dm-me", user?.id],
    enabled: !!user,
    queryFn: async () => (await supabase.from("profiles").select("display_name, avatar_url").eq("id", user!.id).maybeSingle()).data,
  });

  const { data: messages } = useQuery({
    queryKey: ["dm-thread", user?.id, userId],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase
        .from("direct_messages" as any)
        .select("id, sender_id, recipient_id, content, created_at, read_at")
        .or(`and(sender_id.eq.${user!.id},recipient_id.eq.${userId}),and(sender_id.eq.${userId},recipient_id.eq.${user!.id})`)
        .order("created_at", { ascending: true })
        .limit(500);
      return (data as any) ?? [];
    },
  });

  // marcar como lidas
  useEffect(() => {
    if (!user || !messages?.length) return;
    const unreadIds = messages.filter((m: any) => m.recipient_id === user.id && !m.read_at).map((m: any) => m.id);
    if (unreadIds.length) supabase.from("direct_messages" as any).update({ read_at: new Date().toISOString() }).in("id", unreadIds).then(() => {});
  }, [messages, user]);

  // realtime
  useEffect(() => {
    if (!user) return;
    const ch = supabase.channel(`dm-${user.id}-${userId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "direct_messages" }, (payload) => {
        const m: any = payload.new;
        if ((m.sender_id === user.id && m.recipient_id === userId) || (m.sender_id === userId && m.recipient_id === user.id)) {
          qc.invalidateQueries({ queryKey: ["dm-thread", user.id, userId] });
        }
      })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [user, userId, qc]);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  async function send() {
    const v = text.trim();
    if (!v || !user) return;
    setText("");
    const { error } = await supabase.from("direct_messages" as any).insert({ sender_id: user.id, recipient_id: userId, content: v });
    if (error) { toast.error(error.message); setText(v); return; }
    qc.invalidateQueries({ queryKey: ["dm-thread", user.id, userId] });
    // Push (funciona com app fechado)
    sendPush({
      data: {
        recipientId: userId,
        title: me?.display_name || "Nova mensagem",
        body: v.slice(0, 140),
        url: `/app/mensagens/${user.id}`,
        tag: `dm-${user.id}`,
        icon: me?.avatar_url || undefined,
      },
    }).catch(() => {});
  }

  const name = other?.display_name || "Conversa";

  return (
    <div className="flex flex-col h-[calc(100vh-160px)] md:h-[calc(100vh-120px)] max-w-2xl mx-auto px-5 pt-4">
      <div className="flex items-center gap-3 mb-3">
        <Link to="/app/mensagens" className="w-9 h-9 rounded-full border border-border flex items-center justify-center hover:bg-muted"><ArrowLeft size={16} /></Link>
        <Link to="/app/u/$userId" params={{ userId }} className="flex items-center gap-3 flex-1 min-w-0">
          <div className="w-10 h-10 rounded-full bg-muted overflow-hidden flex items-center justify-center font-bold text-sm">
            {other?.avatar_url ? <img src={other.avatar_url} alt="" className="w-full h-full object-cover" /> : name[0]?.toUpperCase()}
          </div>
          <div className="font-semibold truncate">{name}</div>
        </Link>
      </div>

      <div className="flex-1 overflow-y-auto space-y-2 py-2">
        {(messages ?? []).map((m: any) => {
          const mine = m.sender_id === user?.id;
          return (
            <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[78%] px-3.5 py-2 rounded-2xl text-sm leading-snug ${mine ? "bg-foreground text-background rounded-br-md" : "bg-muted rounded-bl-md"}`}>
                {m.content}
                <div className={`text-[10px] mt-1 opacity-60 text-right`}>{new Date(m.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</div>
              </div>
            </div>
          );
        })}
        {!messages?.length && <div className="text-center text-xs text-muted-foreground py-12">Diga olá 👋</div>}
        <div ref={endRef} />
      </div>

      <div className="flex gap-2 py-3 sticky bottom-0 bg-background">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
          placeholder="Mensagem"
          className="flex-1 px-4 py-2.5 rounded-full border border-border bg-card text-sm"
        />
        <Button onClick={send} className="rounded-full h-10 w-10 p-0"><Send size={16} /></Button>
      </div>
    </div>
  );
}
