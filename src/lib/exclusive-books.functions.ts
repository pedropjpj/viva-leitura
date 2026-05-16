import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { getExclusiveBookById, type ExclusiveBookContent } from "./exclusive-books.server";

/**
 * Retorna o conteúdo completo de um eBook exclusivo APENAS se o usuário
 * tiver uma assinatura ativa, um trial vigente, ou for admin.
 *
 * Esta é a única forma legítima de obter o conteúdo — ele não está mais
 * presente no bundle do cliente.
 */
export const getExclusiveBook = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { id: string }) => {
    if (!data || typeof data.id !== "string" || data.id.length > 100) {
      throw new Error("Invalid book id");
    }
    return { id: data.id };
  })
  .handler(async ({ data, context }): Promise<
    | { ok: true; book: ExclusiveBookContent }
    | { ok: false; reason: "not_found" | "no_subscription" }
  > => {
    const { supabase, userId } = context;

    // Admin sempre tem acesso
    const { data: roleRow } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", userId)
      .eq("role", "admin")
      .maybeSingle();

    const isAdmin = !!roleRow;

    if (!isAdmin) {
      const { data: sub } = await supabase
        .from("subscriptions")
        .select("status, trial_ends_at, current_period_end")
        .eq("user_id", userId)
        .maybeSingle();

      const now = Date.now();
      const isActive =
        sub?.status === "active" &&
        (!sub.current_period_end || new Date(sub.current_period_end).getTime() > now);
      const isTrial =
        sub?.status === "trial" &&
        !!sub.trial_ends_at &&
        new Date(sub.trial_ends_at).getTime() > now;

      if (!isActive && !isTrial) {
        return { ok: false, reason: "no_subscription" };
      }
    }

    const book = getExclusiveBookById(data.id);
    if (!book) return { ok: false, reason: "not_found" };
    return { ok: true, book };
  });
