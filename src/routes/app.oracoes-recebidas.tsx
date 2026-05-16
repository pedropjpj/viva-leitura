import { createFileRoute, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/app-shell";
import { PrayerRequestsManager } from "@/components/admin/prayer-requests-manager";

export const Route = createFileRoute("/app/oracoes-recebidas")({
  beforeLoad: async () => {
    const { data } = await supabase.auth.getSession();
    if (!data.session) throw redirect({ to: "/auth" });
    const { data: roles } = await supabase
      .from("user_roles").select("role").eq("user_id", data.session.user.id);
    const r = (roles ?? []).map((x) => x.role);
    if (!r.includes("admin") && !r.includes("leader") && !r.includes("pastor")) {
      throw redirect({ to: "/app" });
    }
  },
  component: StaffPrayerRequests,
});

function StaffPrayerRequests() {
  return (
    <div className="container max-w-4xl mx-auto px-4 py-8">
      <PageHeader
        title="Pedidos de Oração"
        subtitle="Pedidos enviados pelos membros — marque como lido após orar."
      />
      <PrayerRequestsManager />
    </div>
  );
}
