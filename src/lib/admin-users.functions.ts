import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { z } from "zod";

export const listAdminUsers = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    { const { data: _r } = await context.supabase.from("user_roles").select("role").eq("user_id", context.userId).eq("role", "admin").maybeSingle(); if (!_r) throw new Response("Forbidden", { status: 403 }); }

    const { data: authData, error: authErr } =
      await supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 200 });
    if (authErr) throw new Error(authErr.message);

    const ids = authData.users.map((u) => u.id);
    const [{ data: subs }, { data: profiles }, { data: roles }] = await Promise.all([
      supabaseAdmin.from("subscriptions").select("*").in("user_id", ids),
      supabaseAdmin.from("profiles").select("*").in("id", ids),
      supabaseAdmin.from("user_roles").select("user_id,role").in("user_id", ids),
    ]);

    return authData.users.map((u) => {
      const sub = subs?.find((s) => s.user_id === u.id) ?? null;
      const profile = profiles?.find((p) => p.id === u.id) ?? null;
      const userRoles = roles?.filter((r) => r.user_id === u.id).map((r) => r.role) ?? [];
      return {
        id: u.id,
        email: u.email,
        created_at: u.created_at,
        last_sign_in_at: u.last_sign_in_at,
        display_name: profile?.display_name ?? null,
        is_admin: userRoles.includes("admin"),
        is_leader: userRoles.includes("leader"),
        is_pastor: userRoles.includes("pastor" as any),
        roles: userRoles as string[],
        subscription: sub
          ? {
              status: sub.status,
              plan: sub.plan,
              trial_ends_at: sub.trial_ends_at,
              current_period_end: sub.current_period_end,
              cancelled_at: sub.cancelled_at,
            }
          : null,
      };
    });
  });

export const updateUserSubscription = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        userId: z.string().uuid(),
        status: z.enum(["active", "trial", "cancelled", "past_due", "expired"]),
        until: z.string().nullable().optional(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    { const { data: _r } = await context.supabase.from("user_roles").select("role").eq("user_id", context.userId).eq("role", "admin").maybeSingle(); if (!_r) throw new Response("Forbidden", { status: 403 }); }

    const updates: any = {
      status: data.status,
      updated_at: new Date().toISOString(),
    };
    if (data.status === "active") {
      updates.current_period_end = data.until ?? null;
      updates.cancelled_at = null;
    }
    if (data.status === "trial") updates.trial_ends_at = data.until ?? null;
    if (data.status === "cancelled") updates.cancelled_at = new Date().toISOString();

    const { data: existing } = await supabaseAdmin
      .from("subscriptions")
      .select("id")
      .eq("user_id", data.userId)
      .maybeSingle();

    if (existing) {
      const { error } = await supabaseAdmin
        .from("subscriptions")
        .update(updates)
        .eq("user_id", data.userId);
      if (error) throw new Error(error.message);
    } else {
      const { error } = await supabaseAdmin
        .from("subscriptions")
        .insert({ user_id: data.userId, ...updates });
      if (error) throw new Error(error.message);
    }
    return { ok: true };
  });

export const createUserAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({
      email: z.string().email(),
      password: z.string().min(6),
      displayName: z.string().optional(),
      role: z.enum(["user", "leader", "pastor", "admin"]).optional(),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    { const { data: _r } = await context.supabase.from("user_roles").select("role").eq("user_id", context.userId).eq("role", "admin").maybeSingle(); if (!_r) throw new Response("Forbidden", { status: 403 }); }
    const { data: created, error } = await supabaseAdmin.auth.admin.createUser({
      email: data.email,
      password: data.password,
      email_confirm: true,
      user_metadata: { display_name: data.displayName ?? data.email.split("@")[0] },
    });
    if (error) throw new Error(error.message);
    if (data.role && data.role !== "user" && created.user) {
      await supabaseAdmin.from("user_roles").upsert(
        { user_id: created.user.id, role: data.role },
        { onConflict: "user_id,role" },
      );
    }
    return { ok: true, userId: created.user?.id };
  });

export const resetUserPassword = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({ userId: z.string().uuid(), password: z.string().min(6) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    { const { data: _r } = await context.supabase.from("user_roles").select("role").eq("user_id", context.userId).eq("role", "admin").maybeSingle(); if (!_r) throw new Response("Forbidden", { status: 403 }); }
    const { error } = await supabaseAdmin.auth.admin.updateUserById(data.userId, {
      password: data.password,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const setUserAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({ userId: z.string().uuid(), isAdmin: z.boolean() }).parse(d),
  )
  .handler(async ({ data, context }) => {
    { const { data: _r } = await context.supabase.from("user_roles").select("role").eq("user_id", context.userId).eq("role", "admin").maybeSingle(); if (!_r) throw new Response("Forbidden", { status: 403 }); }
    if (data.isAdmin) {
      await supabaseAdmin
        .from("user_roles")
        .upsert({ user_id: data.userId, role: "admin" }, { onConflict: "user_id,role" });
    } else {
      await supabaseAdmin
        .from("user_roles")
        .delete()
        .eq("user_id", data.userId)
        .eq("role", "admin");
    }
    return { ok: true };
  });

export const setUserRole = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({
      userId: z.string().uuid(),
      role: z.enum(["leader", "pastor", "admin"]),
      enabled: z.boolean(),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    { const { data: _r } = await context.supabase.from("user_roles").select("role").eq("user_id", context.userId).eq("role", "admin").maybeSingle(); if (!_r) throw new Response("Forbidden", { status: 403 }); }
    if (data.enabled) {
      await supabaseAdmin
        .from("user_roles")
        .upsert({ user_id: data.userId, role: data.role }, { onConflict: "user_id,role" });
    } else {
      await supabaseAdmin
        .from("user_roles")
        .delete()
        .eq("user_id", data.userId)
        .eq("role", data.role);
    }
    return { ok: true };
  });

export const deleteUserAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ userId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    { const { data: _r } = await context.supabase.from("user_roles").select("role").eq("user_id", context.userId).eq("role", "admin").maybeSingle(); if (!_r) throw new Response("Forbidden", { status: 403 }); }
    if (data.userId === context.userId) throw new Error("Você não pode excluir a si mesmo.");
    const { error } = await supabaseAdmin.auth.admin.deleteUser(data.userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
