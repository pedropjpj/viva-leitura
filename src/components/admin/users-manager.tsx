import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  listAdminUsers, createUserAccount, setUserRole,
  resetUserPassword, deleteUserAccount,
} from "@/lib/admin-users.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { UserPlus, Users, Shield, Crown, HandHelping, Trash2, KeyRound } from "lucide-react";

type RoleKey = "leader" | "pastor" | "admin";

export function UsersManager() {
  const qc = useQueryClient();
  const list = useServerFn(listAdminUsers);
  const create = useServerFn(createUserAccount);
  const setRole = useServerFn(setUserRole);
  const resetPwd = useServerFn(resetUserPassword);
  const removeUser = useServerFn(deleteUserAccount);

  const { data: users, isLoading } = useQuery({
    queryKey: ["admin-users-list"],
    queryFn: () => list(),
  });

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    email: "", password: "", displayName: "", role: "user" as "user" | RoleKey,
  });
  const [busy, setBusy] = useState(false);

  async function handleCreate() {
    if (!form.email || !form.password || form.password.length < 6) {
      toast.error("Email e senha (mín. 6 caracteres) obrigatórios.");
      return;
    }
    setBusy(true);
    try {
      await create({
        data: {
          email: form.email.trim(),
          password: form.password,
          displayName: form.displayName.trim() || undefined,
          role: form.role,
        },
      });
      toast.success("Usuário criado com sucesso!");
      setOpen(false);
      setForm({ email: "", password: "", displayName: "", role: "user" });
      qc.invalidateQueries({ queryKey: ["admin-users-list"] });
    } catch (e: any) {
      toast.error(e.message ?? "Erro ao criar usuário.");
    } finally { setBusy(false); }
  }

  async function toggleRole(userId: string, role: RoleKey, enabled: boolean) {
    try {
      await setRole({ data: { userId, role, enabled } });
      qc.invalidateQueries({ queryKey: ["admin-users-list"] });
    } catch (e: any) { toast.error(e.message); }
  }

  async function handleReset(userId: string) {
    const pwd = prompt("Nova senha (mín. 6 caracteres):");
    if (!pwd || pwd.length < 6) return;
    try {
      await resetPwd({ data: { userId, password: pwd } });
      toast.success("Senha redefinida.");
    } catch (e: any) { toast.error(e.message); }
  }

  async function handleDelete(userId: string, email: string) {
    if (!confirm(`Excluir o usuário ${email}? Esta ação não pode ser desfeita.`)) return;
    try {
      await removeUser({ data: { userId } });
      toast.success("Usuário removido.");
      qc.invalidateQueries({ queryKey: ["admin-users-list"] });
    } catch (e: any) { toast.error(e.message); }
  }

  return (
    <section className="bg-gradient-card rounded-2xl p-6 border border-border mb-8">
      <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
        <h2 className="font-serif text-xl font-bold flex items-center gap-2">
          <Users size={20} /> Usuários ({users?.length ?? 0})
        </h2>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="bg-gradient-hero text-primary-foreground">
              <UserPlus size={14} className="mr-1" /> Novo usuário
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Cadastrar novo usuário</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div>
                <Label>Nome</Label>
                <Input value={form.displayName} onChange={(e) => setForm({ ...form, displayName: e.target.value })} placeholder="Ex: Pastor João" />
              </div>
              <div>
                <Label>Email</Label>
                <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="usuario@exemplo.com" />
              </div>
              <div>
                <Label>Senha provisória</Label>
                <Input type="text" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Mínimo 6 caracteres" />
              </div>
              <div>
                <Label>Função</Label>
                <Select value={form.role} onValueChange={(v) => setForm({ ...form, role: v as any })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="user">Usuário comum</SelectItem>
                    <SelectItem value="leader">Líder de célula</SelectItem>
                    <SelectItem value="pastor">Pastor</SelectItem>
                    <SelectItem value="admin">Administrador</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground mt-1">
                  Líderes, pastores e administradores podem ver os pedidos de oração.
                </p>
              </div>
              <Button onClick={handleCreate} disabled={busy} className="w-full bg-gradient-hero text-primary-foreground">
                {busy ? "Criando..." : "Criar usuário"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Carregando...</p>
      ) : !users?.length ? (
        <p className="text-sm text-muted-foreground">Nenhum usuário cadastrado.</p>
      ) : (
        <div className="space-y-2">
          {users.map((u) => (
            <div key={u.id} className="p-4 rounded-xl border border-border bg-secondary/30 flex flex-wrap items-center gap-3">
              <div className="flex-1 min-w-[180px]">
                <div className="font-semibold text-sm">{u.display_name ?? u.email}</div>
                <div className="text-xs text-muted-foreground truncate">{u.email}</div>
                <div className="flex gap-1 flex-wrap mt-1">
                  {u.is_admin && <Badge className="bg-gold text-gold-foreground text-[10px]"><Shield size={10} className="mr-1" />Admin</Badge>}
                  {u.is_pastor && <Badge variant="outline" className="text-[10px] border-primary text-primary"><Crown size={10} className="mr-1" />Pastor</Badge>}
                  {u.is_leader && <Badge variant="outline" className="text-[10px]"><HandHelping size={10} className="mr-1" />Líder</Badge>}
                  {!u.is_admin && !u.is_pastor && !u.is_leader && <Badge variant="secondary" className="text-[10px]">Usuário</Badge>}
                </div>
              </div>

              <div className="flex items-center gap-1 flex-wrap">
                <Button
                  variant={u.is_leader ? "default" : "outline"}
                  size="sm" className="h-7 text-xs"
                  onClick={() => toggleRole(u.id, "leader", !u.is_leader)}
                >Líder</Button>
                <Button
                  variant={u.is_pastor ? "default" : "outline"}
                  size="sm" className="h-7 text-xs"
                  onClick={() => toggleRole(u.id, "pastor", !u.is_pastor)}
                >Pastor</Button>
                <Button
                  variant={u.is_admin ? "default" : "outline"}
                  size="sm" className="h-7 text-xs"
                  onClick={() => toggleRole(u.id, "admin", !u.is_admin)}
                >Admin</Button>
                <Button variant="ghost" size="sm" onClick={() => handleReset(u.id)} title="Redefinir senha">
                  <KeyRound size={14} />
                </Button>
                <Button variant="ghost" size="sm" className="text-destructive" onClick={() => handleDelete(u.id, u.email ?? "")} title="Excluir">
                  <Trash2 size={14} />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
