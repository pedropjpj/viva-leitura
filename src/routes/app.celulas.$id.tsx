import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter,
} from "@/components/ui/dialog";
import {
  ArrowLeft, Calendar, Clock, MapPin, Crown, Copy, Plus, Trash2, Check, X,
  Cookie, BookOpen, HandHelping, Sparkles, Music2, Shield, UserMinus,
  Camera, Hand, Send, Phone, ImagePlus, Users, MessageCircle,
} from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/app/celulas/$id")({ component: CellDetail });

const ROLES = [
  { key: "snack_user_id", label: "Lanche", icon: Cookie },
  { key: "word_user_id", label: "Palavra", icon: BookOpen },
  { key: "opening_prayer_user_id", label: "Oração inicial", icon: HandHelping },
  { key: "closing_prayer_user_id", label: "Oração final", icon: HandHelping },
  { key: "dynamic_user_id", label: "Dinâmica", icon: Sparkles },
  { key: "praise_user_id", label: "Louvor", icon: Music2 },
] as const;

type RoleKey = typeof ROLES[number]["key"];

function CellDetail() {
  const { id } = Route.useParams();
  const { user } = useAuth();
  const qc = useQueryClient();
  const navigate = useNavigate();

  const { data: cell } = useQuery({
    queryKey: ["cell", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("cells" as any).select("*").eq("id", id).maybeSingle();
      if (error) throw error;
      return data as any;
    },
  });

  const { data: members } = useQuery({
    queryKey: ["cell-members", id],
    queryFn: async () => {
      const { data: m } = await supabase.from("cell_members" as any).select("*").eq("cell_id", id);
      const memberRows = (m ?? []) as any[];
      const ids = Array.from(new Set([...(memberRows.map((x) => x.user_id)), cell?.leader_id].filter(Boolean)));
      const { data: profs } = ids.length ? await supabase.from("profiles").select("id, display_name, avatar_url").in("id", ids) : { data: [] as any[] };
      const map = new Map((profs ?? []).map((p: any) => [p.id, p]));
      return { rows: memberRows, profile: (uid: string) => map.get(uid) as any };
    },
    enabled: !!cell,
  });

  const { data: meetings } = useQuery({
    queryKey: ["cell-meetings", id],
    queryFn: async () => {
      const { data } = await supabase.from("cell_meetings" as any).select("*").eq("cell_id", id).order("meeting_date", { ascending: false });
      return (data ?? []) as any[];
    },
  });

  const { data: attendance } = useQuery({
    queryKey: ["cell-attendance", id],
    enabled: !!meetings?.length,
    queryFn: async () => {
      const ids = meetings!.map((m: any) => m.id);
      const { data } = await supabase.from("cell_meeting_attendance" as any).select("*").in("meeting_id", ids);
      return (data ?? []) as any[];
    },
  });

  const isLeader = !!cell && cell.leader_id === user?.id;

  const { data: inviteCode } = useQuery({
    queryKey: ["cell-invite", id],
    enabled: !!cell && isLeader,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_cell_invite_code" as any, { _cell_id: id });
      if (error) throw error;
      return (data as string | null) ?? null;
    },
  });
  const myMembership = members?.rows.find((r) => r.user_id === user?.id);
  const isAssistant = myMembership?.member_role === "assistant";
  const canEditMeetings = isLeader || isAssistant;

  // ---- mutations ----
  const updateCell = useMutation({
    mutationFn: async (patch: Record<string, any>) => {
      const { error } = await supabase.from("cells" as any).update(patch).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["cell", id] }),
    onError: (e: any) => toast.error(e.message),
  });

  const uploadCellLogo = useMutation({
    mutationFn: async (file: File) => {
      const ext = file.name.split(".").pop() || "jpg";
      const path = `cell-logos/${id}/logo-${Date.now()}.${ext}`;
      const { error } = await supabase.storage.from("avatars").upload(path, file, { upsert: true });
      if (error) throw error;
      const { data } = supabase.storage.from("avatars").getPublicUrl(path);
      await supabase.from("cells" as any).update({ logo_url: data.publicUrl }).eq("id", id);
    },
    onSuccess: () => { toast.success("Logotipo atualizado"); qc.invalidateQueries({ queryKey: ["cell", id] }); },
    onError: (e: any) => toast.error(e.message),
  });

  const uploadMyAvatar = useMutation({
    mutationFn: async (file: File) => {
      const ext = file.name.split(".").pop() || "jpg";
      const path = `${user!.id}/avatar-${Date.now()}.${ext}`;
      const { error } = await supabase.storage.from("avatars").upload(path, file, { upsert: true });
      if (error) throw error;
      const { data } = supabase.storage.from("avatars").getPublicUrl(path);
      await supabase.from("profiles").update({ avatar_url: data.publicUrl }).eq("id", user!.id);
    },
    onSuccess: () => { toast.success("Foto atualizada"); qc.invalidateQueries({ queryKey: ["cell-members", id] }); },
    onError: (e: any) => toast.error(e.message),
  });

  const updateMyWhatsapp = useMutation({
    mutationFn: async (wa: string) => {
      if (isLeader) {
        const { error } = await supabase.from("cells" as any).update({ leader_whatsapp: wa || null }).eq("id", id);
        if (error) throw error;
      } else if (myMembership) {
        const { error } = await supabase.from("cell_members" as any).update({ whatsapp: wa || null }).eq("id", myMembership.id);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      toast.success("WhatsApp salvo");
      qc.invalidateQueries({ queryKey: ["cell-members", id] });
      qc.invalidateQueries({ queryKey: ["cell", id] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const updateMemberWhatsapp = useMutation({
    mutationFn: async ({ memberId, wa }: { memberId: string; wa: string }) => {
      const { error } = await supabase.from("cell_members" as any).update({ whatsapp: wa || null }).eq("id", memberId);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("WhatsApp atualizado");
      qc.invalidateQueries({ queryKey: ["cell-members", id] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const createMeeting = useMutation({
    mutationFn: async (date: string) => {
      const { error } = await supabase.from("cell_meetings" as any).insert({ cell_id: id, meeting_date: date, created_by: user!.id } as any);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Encontro criado"); qc.invalidateQueries({ queryKey: ["cell-meetings", id] }); },
    onError: (e: any) => toast.error(e.message),
  });

  const deleteMeeting = useMutation({
    mutationFn: async (mid: string) => {
      const { error } = await supabase.from("cell_meetings" as any).delete().eq("id", mid);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Removido"); qc.invalidateQueries({ queryKey: ["cell-meetings", id] }); },
  });

  const assignRole = useMutation({
    mutationFn: async ({ meetingId, roleKey, userId, label, meetingDate }: { meetingId: string; roleKey: RoleKey; userId: string | null; label: string; meetingDate: string }) => {
      const { error } = await supabase.from("cell_meetings" as any).update({ [roleKey]: userId } as any).eq("id", meetingId);
      if (error) throw error;
      if (userId && userId !== user!.id) {
        await supabase.from("notifications").insert({
          user_id: userId,
          title: `Você foi escalado: ${label}`,
          body: `Encontro em ${new Date(meetingDate + "T12:00:00").toLocaleDateString("pt-BR")} — ${cell?.name}`,
          link: `/app/celulas/${id}`,
        } as any);
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["cell-meetings", id] }),
    onError: (e: any) => toast.error(e.message),
  });

  const setAttendance = useMutation({
    mutationFn: async ({ meetingId, status }: { meetingId: string; status: "going" | "not_going" }) => {
      const { error } = await supabase.from("cell_meeting_attendance" as any).upsert(
        { meeting_id: meetingId, user_id: user!.id, status } as any,
        { onConflict: "meeting_id,user_id" } as any
      );
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["cell-attendance", id] }),
  });

  const toggleAssistant = useMutation({
    mutationFn: async ({ memberId, makeAssistant }: { memberId: string; makeAssistant: boolean }) => {
      const { error } = await supabase.from("cell_members" as any).update({ member_role: makeAssistant ? "assistant" : "member" } as any).eq("id", memberId);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["cell-members", id] }),
  });

  const removeMember = useMutation({
    mutationFn: async (memberId: string) => {
      const { error } = await supabase.from("cell_members" as any).delete().eq("id", memberId);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Removido"); qc.invalidateQueries({ queryKey: ["cell-members", id] }); },
  });

  const leaveCell = useMutation({
    mutationFn: async () => {
      if (!myMembership) return;
      const { error } = await supabase.from("cell_members" as any).delete().eq("id", myMembership.id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Você saiu da célula"); navigate({ to: "/app/celulas" }); },
  });

  const deleteCell = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("cells" as any).delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Célula removida"); navigate({ to: "/app/celulas" }); },
  });

  if (!cell) return <div className="container max-w-4xl mx-auto p-8 text-muted-foreground">Carregando...</div>;

  const inviteUrl = typeof window !== "undefined" && inviteCode ? `${window.location.origin}/app/celulas?code=${inviteCode}` : "";

  // --- WhatsApp share schedule ---
  const profileName = (uid: string | null | undefined) =>
    uid ? (members?.profile(uid)?.display_name ?? "—") : "—";

  function buildScheduleMessage(m: any) {
    const date = new Date(m.meeting_date + "T12:00:00").toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long" });
    const lines = [
      `📅 *${cell.name}* — ${date}`,
      cell.location ? `📍 ${cell.location}` : null,
      cell.meeting_time ? `🕒 ${cell.meeting_time}` : null,
      "",
      ...ROLES.map((r) => `• ${r.label}: ${profileName(m[r.key])}`),
    ].filter(Boolean);
    return lines.join("\n");
  }

  function shareToGroup(m: any) {
    const text = encodeURIComponent(buildScheduleMessage(m));
    const url = cell.whatsapp_group_url
      ? cell.whatsapp_group_url
      : `https://wa.me/?text=${text}`;
    if (cell.whatsapp_group_url) {
      navigator.clipboard.writeText(buildScheduleMessage(m));
      toast.success("Cronograma copiado — abrindo o grupo");
    }
    window.open(url, "_blank");
  }

  return (
    <div className="container max-w-4xl mx-auto px-4 py-6 md:py-8 space-y-6">
      <Link to="/app/celulas" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft size={14} /> Voltar
      </Link>

      {/* Header */}
      <div className="rounded-xl border bg-gradient-to-br from-card to-secondary/30 p-5">
        <div className="flex items-start gap-4">
          <CellLogo
            url={cell.logo_url}
            name={cell.name}
            canEdit={isLeader}
            onPick={(f) => uploadCellLogo.mutate(f)}
          />
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <h1 className="font-serif text-2xl md:text-3xl font-bold truncate">{cell.name}</h1>
              {isLeader && <Badge variant="secondary" className="gap-1 shrink-0"><Crown size={12} /> Líder</Badge>}
            </div>
            {cell.description && <p className="text-sm text-muted-foreground mt-1">{cell.description}</p>}
            <div className="flex flex-wrap gap-3 text-sm text-muted-foreground mt-2">
              {cell.day_of_week && <span className="inline-flex items-center gap-1"><Calendar size={14} /> {cell.day_of_week}</span>}
              {cell.meeting_time && <span className="inline-flex items-center gap-1"><Clock size={14} /> {cell.meeting_time}</span>}
              {cell.location && <span className="inline-flex items-center gap-1"><MapPin size={14} /> {cell.location}</span>}
            </div>
          </div>
        </div>

        {isLeader && (
          <div className="mt-4 p-3 rounded-lg bg-background border flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[10px] uppercase text-muted-foreground">Código de convite</div>
              <div className="font-mono font-bold tracking-widest text-lg">{inviteCode ?? "—"}</div>
            </div>
            <div className="flex gap-1">
              <Button size="sm" variant="outline" disabled={!inviteCode} onClick={() => { if (inviteCode) { navigator.clipboard.writeText(inviteCode); toast.success("Código copiado"); } }}>
                <Copy size={14} />
              </Button>
              <Button size="sm" variant="outline" disabled={!inviteUrl} onClick={() => { navigator.clipboard.writeText(inviteUrl); toast.success("Link copiado"); }}>
                Link
              </Button>
            </div>
          </div>
        )}

        {/* WhatsApp group link (leader only) */}
        {isLeader && (
          <WhatsAppGroupEditor
            current={cell.whatsapp_group_url}
            onSave={(v) => updateCell.mutate({ whatsapp_group_url: v || null })}
          />
        )}

        <div className="flex gap-2 mt-3 justify-end">
          {!isLeader && myMembership && (
            <Button size="sm" variant="outline" onClick={() => { if (confirm("Sair desta célula?")) leaveCell.mutate(); }}>Sair</Button>
          )}
          {isLeader && (
            <Button size="sm" variant="destructive" onClick={() => { if (confirm("Excluir a célula? Essa ação não pode ser desfeita.")) deleteCell.mutate(); }}>Excluir</Button>
          )}
        </div>
      </div>

      {/* My profile (leader or member) */}
      {(myMembership || isLeader) && (
        <section className="rounded-xl border bg-card p-4">
          <h3 className="font-semibold text-sm mb-3 flex items-center gap-2"><Users size={14} /> Meu perfil na célula</h3>
          <MyProfileEditor
            avatar={members?.profile(user!.id)?.avatar_url}
            name={members?.profile(user!.id)?.display_name ?? "Você"}
            whatsapp={(isLeader ? cell.leader_whatsapp : myMembership?.whatsapp) ?? ""}
            onUploadAvatar={(f) => uploadMyAvatar.mutate(f)}
            onSaveWhatsapp={(w) => updateMyWhatsapp.mutate(w)}
          />
        </section>
      )}

      {/* Members */}
      <section>
        <h2 className="font-serif text-xl font-semibold mb-3">Membros</h2>
        <div className="space-y-2">
          <MemberRow
            name={members?.profile(cell.leader_id)?.display_name ?? "Líder"}
            avatar={members?.profile(cell.leader_id)?.avatar_url}
            whatsapp={cell.leader_whatsapp}
            badge={<Badge variant="secondary" className="gap-1"><Crown size={10} /> Líder</Badge>}
          />
          {members?.rows.map((m) => (
            <MemberRow
              key={m.id}
              name={members.profile(m.user_id)?.display_name ?? "Membro"}
              avatar={members.profile(m.user_id)?.avatar_url}
              whatsapp={m.whatsapp}
              badge={m.member_role === "assistant" ? <Badge className="gap-1"><Shield size={10} /> Auxiliar</Badge> : null}
              actions={isLeader && m.user_id !== user?.id && (
                <div className="flex gap-1">
                  <EditWhatsappButton current={m.whatsapp ?? ""} onSave={(wa) => updateMemberWhatsapp.mutate({ memberId: m.id, wa })} />
                  <Button size="sm" variant="ghost" onClick={() => toggleAssistant.mutate({ memberId: m.id, makeAssistant: m.member_role !== "assistant" })}>
                    <Shield size={14} />
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => { if (confirm("Remover membro?")) removeMember.mutate(m.id); }}>
                    <UserMinus size={14} />
                  </Button>
                </div>
              )}
            />
          ))}
        </div>
      </section>

      {/* Meetings */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-serif text-xl font-semibold">Cronograma</h2>
          {canEditMeetings && <NewMeetingDialog onCreate={(d) => createMeeting.mutate(d)} />}
        </div>
        {!meetings?.length ? (
          <div className="text-sm text-muted-foreground text-center py-6 border rounded-lg">Nenhum encontro ainda.</div>
        ) : (
          <div className="space-y-3">
            {meetings.map((m) => {
              const meetingAtt = (attendance ?? []).filter((a) => a.meeting_id === m.id);
              const goingNames = meetingAtt.filter((a) => a.status === "going").map((a) => members?.profile(a.user_id)?.display_name ?? "Membro");
              const notGoingNames = meetingAtt.filter((a) => a.status === "not_going").map((a) => members?.profile(a.user_id)?.display_name ?? "Membro");
              return (
                <MeetingCard
                  key={m.id}
                  meeting={m}
                  membersList={[
                    { id: cell.leader_id, name: members?.profile(cell.leader_id)?.display_name ?? "Líder" },
                    ...(members?.rows ?? []).map((r) => ({ id: r.user_id, name: members?.profile(r.user_id)?.display_name ?? "Membro" })),
                  ]}
                  profileName={(uid) => members?.profile(uid)?.display_name ?? "—"}
                  myAttendance={attendance?.find((a) => a.meeting_id === m.id && a.user_id === user?.id)?.status}
                  goingNames={goingNames}
                  notGoingNames={notGoingNames}
                  canEdit={canEditMeetings}
                  currentUserId={user?.id ?? null}
                  onAssign={(roleKey, userId, label) => assignRole.mutate({ meetingId: m.id, roleKey, userId, label, meetingDate: m.meeting_date })}
                  onDelete={isLeader ? () => { if (confirm("Excluir encontro?")) deleteMeeting.mutate(m.id); } : undefined}
                  onAttend={(status) => setAttendance.mutate({ meetingId: m.id, status })}
                  onShare={() => shareToGroup(m)}
                  hasGroupLink={!!cell.whatsapp_group_url}
                />
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

function CellLogo({ url, name, canEdit, onPick }: { url?: string | null; name: string; canEdit: boolean; onPick: (f: File) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div className="relative shrink-0">
      <div className="w-20 h-20 rounded-2xl bg-secondary overflow-hidden flex items-center justify-center text-2xl font-bold text-muted-foreground">
        {url ? <img src={url} alt="" className="w-full h-full object-cover" /> : name.slice(0, 1).toUpperCase()}
      </div>
      {canEdit && (
        <>
          <button
            onClick={() => ref.current?.click()}
            className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow"
            aria-label="Trocar logotipo"
          >
            <ImagePlus size={14} />
          </button>
          <input
            ref={ref}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) onPick(f); e.currentTarget.value = ""; }}
          />
        </>
      )}
    </div>
  );
}

function WhatsAppGroupEditor({ current, onSave }: { current: string | null; onSave: (v: string) => void }) {
  const [val, setVal] = useState(current ?? "");
  return (
    <div className="mt-3 p-3 rounded-lg bg-background border space-y-2">
      <div className="text-[10px] uppercase text-muted-foreground">Link do grupo no WhatsApp</div>
      <div className="flex gap-2">
        <Input
          value={val}
          onChange={(e) => setVal(e.target.value)}
          placeholder="https://chat.whatsapp.com/..."
          className="text-sm"
        />
        <Button size="sm" onClick={() => onSave(val.trim())}>Salvar</Button>
      </div>
      {current && <p className="text-[11px] text-muted-foreground">Esse link será usado para enviar o cronograma ao grupo.</p>}
    </div>
  );
}

function MyProfileEditor({
  avatar, name, whatsapp, onUploadAvatar, onSaveWhatsapp,
}: { avatar?: string | null; name: string; whatsapp: string; onUploadAvatar: (f: File) => void; onSaveWhatsapp: (w: string) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const [wa, setWa] = useState(whatsapp);
  return (
    <div className="flex items-center gap-3">
      <div className="relative shrink-0">
        <div className="w-14 h-14 rounded-full bg-secondary overflow-hidden flex items-center justify-center font-semibold">
          {avatar ? <img src={avatar} alt="" className="w-full h-full object-cover" /> : name.slice(0, 1).toUpperCase()}
        </div>
        <button
          onClick={() => ref.current?.click()}
          className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow"
          aria-label="Trocar foto"
        >
          <Camera size={12} />
        </button>
        <input
          ref={ref}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => { const f = e.target.files?.[0]; if (f) onUploadAvatar(f); e.currentTarget.value = ""; }}
        />
      </div>
      <div className="flex-1 min-w-0 space-y-1">
        <div className="text-sm font-medium truncate">{name}</div>
        <div className="flex gap-2">
          <Input
            value={wa}
            onChange={(e) => setWa(e.target.value)}
            placeholder="WhatsApp (ex: 11999998888)"
            className="h-8 text-sm"
            inputMode="tel"
            maxLength={20}
          />
          <Button size="sm" variant="outline" onClick={() => onSaveWhatsapp(wa.trim())}>Salvar</Button>
        </div>
      </div>
    </div>
  );
}

function MemberRow({ name, avatar, whatsapp, badge, actions }: { name: string; avatar?: string | null; whatsapp?: string | null; badge?: React.ReactNode; actions?: React.ReactNode }) {
  function waLink(num: string) {
    const digits = num.replace(/\D/g, "");
    const full = digits.length <= 11 ? `55${digits}` : digits;
    return `https://wa.me/${full}`;
  }
  return (
    <div className="flex items-center gap-3 p-2 rounded-lg border bg-card">
      <div className="w-9 h-9 rounded-full bg-secondary overflow-hidden shrink-0 flex items-center justify-center text-sm font-semibold">
        {avatar ? <img src={avatar} alt="" className="w-full h-full object-cover" /> : name.slice(0, 1).toUpperCase()}
      </div>
      <div className="flex-1 min-w-0 truncate text-sm">{name}</div>
      {whatsapp && (
        <a
          href={waLink(whatsapp)}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center justify-center w-9 h-9 rounded-md bg-[#25D366] text-white hover:opacity-90"
          aria-label="WhatsApp"
          title={`WhatsApp ${whatsapp}`}
        >
          <MessageCircle size={16} />
        </a>
      )}
      {badge}
      {actions}
    </div>
  );
}

function NewMeetingDialog({ onCreate }: { onCreate: (date: string) => void }) {
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState("");
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button size="sm"><Plus size={14} className="mr-1" /> Encontro</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Novo encontro</DialogTitle></DialogHeader>
        <div><Label>Data</Label><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
        <DialogFooter>
          <Button onClick={() => { if (!date) return; onCreate(date); setOpen(false); setDate(""); }}>Criar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function MeetingCard({
  meeting, membersList, profileName, myAttendance, goingNames, notGoingNames, canEdit, currentUserId,
  onAssign, onDelete, onAttend, onShare, hasGroupLink,
}: {
  meeting: any;
  membersList: { id: string; name: string }[];
  profileName: (uid: string) => string;
  myAttendance?: string;
  goingNames: string[];
  notGoingNames: string[];
  canEdit: boolean;
  currentUserId: string | null;
  onAssign: (roleKey: RoleKey, userId: string | null, label: string) => void;
  onDelete?: () => void;
  onAttend: (status: "going" | "not_going") => void;
  onShare: () => void;
  hasGroupLink: boolean;
}) {
  const dateStr = new Date(meeting.meeting_date + "T12:00:00").toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long" });
  return (
    <div className="rounded-xl border bg-card p-4">
      <div className="flex items-start justify-between mb-3">
        <div className="font-serif font-semibold capitalize">{dateStr}</div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">{goingNames.length} confirmados</span>
          {onDelete && <Button size="sm" variant="ghost" onClick={onDelete}><Trash2 size={14} /></Button>}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-3">
        {ROLES.map(({ key, label, icon: Icon }) => {
          const assigned = meeting[key] as string | null;
          const mine = assigned && assigned === currentUserId;
          const empty = !assigned;
          return (
            <div key={key} className="flex items-start gap-2 p-2 rounded-md bg-secondary/40 text-sm">
              <Icon size={14} className="text-muted-foreground shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0">
                <div className="text-[10px] uppercase text-muted-foreground">{label}</div>
                {canEdit ? (
                  <select
                    className="w-full bg-transparent text-sm font-medium truncate outline-none"
                    value={assigned ?? ""}
                    onChange={(e) => onAssign(key, e.target.value || null, label)}
                  >
                    <option value="">— escolher —</option>
                    {membersList.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </select>
                ) : (
                  <div className="text-sm font-medium truncate">{assigned ? profileName(assigned) : "—"}</div>
                )}
                {/* Volunteer / unvolunteer self */}
                {!canEdit && currentUserId && (empty || mine) && (
                  <button
                    onClick={() => onAssign(key, mine ? null : currentUserId, label)}
                    className="mt-1 text-[11px] inline-flex items-center gap-1 text-primary hover:underline"
                  >
                    <Hand size={11} /> {mine ? "Cancelar" : "Eu faço"}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex gap-2 pt-3 border-t">
        <Button size="sm" variant={myAttendance === "going" ? "default" : "outline"} className="flex-1" onClick={() => onAttend("going")}>
          <Check size={14} className="mr-1" /> Vou
        </Button>
        <Button size="sm" variant={myAttendance === "not_going" ? "default" : "outline"} className="flex-1" onClick={() => onAttend("not_going")}>
          <X size={14} className="mr-1" /> Não vou
        </Button>
        {canEdit && (
          <Button size="sm" variant="outline" onClick={onShare} title={hasGroupLink ? "Copiar e abrir grupo" : "Compartilhar via WhatsApp"}>
            <Send size={14} className="mr-1" /> Grupo
          </Button>
        )}
      </div>

      {(goingNames.length > 0 || notGoingNames.length > 0) && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-3 text-xs">
          <div className="rounded-md bg-secondary/40 p-2">
            <div className="flex items-center gap-1 font-medium text-green-700 mb-1"><Check size={12} /> Vão ({goingNames.length})</div>
            {goingNames.length ? <div className="text-muted-foreground">{goingNames.join(", ")}</div> : <div className="text-muted-foreground italic">Ninguém ainda</div>}
          </div>
          <div className="rounded-md bg-secondary/40 p-2">
            <div className="flex items-center gap-1 font-medium text-destructive mb-1"><X size={12} /> Não vão ({notGoingNames.length})</div>
            {notGoingNames.length ? <div className="text-muted-foreground">{notGoingNames.join(", ")}</div> : <div className="text-muted-foreground italic">—</div>}
          </div>
        </div>
      )}
    </div>
  );
}

function EditWhatsappButton({ current, onSave }: { current: string; onSave: (wa: string) => void }) {
  const [open, setOpen] = useState(false);
  const [wa, setWa] = useState(current);
  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (o) setWa(current); }}>
      <DialogTrigger asChild>
        <Button size="sm" variant="ghost" title="Editar WhatsApp"><Phone size={14} /></Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>WhatsApp do membro</DialogTitle></DialogHeader>
        <div>
          <Label>Número</Label>
          <Input value={wa} onChange={(e) => setWa(e.target.value)} placeholder="(11) 99999-9999" maxLength={20} />
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => setOpen(false)}>Cancelar</Button>
          <Button onClick={() => { onSave(wa.trim()); setOpen(false); }}>Salvar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
