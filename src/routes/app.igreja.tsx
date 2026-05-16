import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { ChurchMap3D, ChurchPoint } from "@/components/church-map-3d";
import { ArrowLeft, Church, Search, MapPin, Plus } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/app/igreja")({ component: IgrejaPage });

function IgrejaPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [adding, setAdding] = useState(false);
  const [picked, setPicked] = useState<{ lat: number; lng: number } | null>(null);
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");

  const { data: churches } = useQuery({
    queryKey: ["churches", search],
    queryFn: async () => {
      let q = supabase.from("churches" as any).select("id,name,address,city,latitude,longitude").not("latitude", "is", null).limit(200);
      if (search.trim()) q = q.ilike("name", `%${search.trim()}%`);
      const { data } = await q;
      return ((data as any) ?? []) as ChurchPoint[];
    },
  });

  const { data: mine } = useQuery({
    queryKey: ["my-church", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase.from("user_church" as any).select("church_id, churches(id,name,address,city)").eq("user_id", user!.id).maybeSingle();
      return data as any;
    },
  });

  async function setMyChurch(c: ChurchPoint) {
    if (!user) return;
    const { error } = await supabase.from("user_church" as any).upsert({ user_id: user.id, church_id: c.id });
    if (error) return toast.error("Não foi possível salvar");
    toast.success(`Igreja definida: ${c.name}`);
    qc.invalidateQueries({ queryKey: ["my-church", user.id] });
  }

  async function createChurch() {
    if (!user || !picked || !name.trim()) return toast.error("Marque o local no mapa e dê um nome");
    const { data, error } = await supabase
      .from("churches" as any)
      .insert({ name: name.trim(), address: address.trim() || null, city: city.trim() || null, latitude: picked.lat, longitude: picked.lng, created_by: user.id })
      .select("id,name,address,city,latitude,longitude")
      .single();
    if (error || !data) return toast.error("Falha ao cadastrar");
    await setMyChurch(data as any);
    setAdding(false); setPicked(null); setName(""); setAddress(""); setCity("");
    qc.invalidateQueries({ queryKey: ["churches"] });
  }

  return (
    <div className="container max-w-3xl mx-auto px-5 pt-6 pb-10">
      <div className="flex items-center gap-3 mb-4">
        <Link to="/app/comunidade" className="w-9 h-9 rounded-full border border-border flex items-center justify-center hover:bg-muted"><ArrowLeft size={16} /></Link>
        <h1 className="font-serif text-3xl font-bold">Sua igreja</h1>
      </div>

      {mine?.churches && (
        <div className="rounded-2xl border border-border bg-card p-4 mb-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gold-soft text-gold flex items-center justify-center"><Church size={18} /></div>
          <div className="flex-1 min-w-0">
            <div className="font-medium truncate">{mine.churches.name}</div>
            <div className="text-xs text-muted-foreground truncate">{mine.churches.address || mine.churches.city || ""}</div>
          </div>
          <button
            className="text-xs underline text-muted-foreground"
            onClick={async () => { await supabase.from("user_church" as any).delete().eq("user_id", user!.id); qc.invalidateQueries({ queryKey: ["my-church", user!.id] }); toast.success("Removida"); }}
          >Trocar</button>
        </div>
      )}

      {!adding && (
        <>
          <div className="relative mb-3">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar igreja por nome" className="w-full pl-9 pr-3 py-2.5 rounded-full border border-border bg-card text-sm" />
          </div>
          <ChurchMap3D churches={churches ?? []} onSelect={setMyChurch} height={380} />
          <Button onClick={() => setAdding(true)} className="w-full mt-4 rounded-full" variant="outline">
            <Plus size={16} className="mr-2" /> Cadastrar uma nova igreja
          </Button>
          <p className="text-xs text-muted-foreground text-center mt-3">Toque em um pino para definir como sua igreja. Assim seus amigos sabem onde você congrega.</p>
        </>
      )}

      {adding && (
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground flex items-center gap-1.5"><MapPin size={14} /> Toque no mapa para marcar o endereço da igreja.</p>
          <ChurchMap3D churches={churches ?? []} pickMode onPick={(lat: number, lng: number) => setPicked({ lat, lng })} pickedPoint={picked} height={300} />
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nome da igreja*" className="w-full px-3 py-2.5 rounded-xl border border-border bg-card text-sm" />
          <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Endereço (opcional)" className="w-full px-3 py-2.5 rounded-xl border border-border bg-card text-sm" />
          <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="Cidade (opcional)" className="w-full px-3 py-2.5 rounded-xl border border-border bg-card text-sm" />
          <div className="flex gap-2">
            <Button variant="outline" className="flex-1 rounded-full" onClick={() => { setAdding(false); setPicked(null); }}>Cancelar</Button>
            <Button className="flex-1 rounded-full" onClick={createChurch}>Salvar igreja</Button>
          </div>
        </div>
      )}
    </div>
  );
}
