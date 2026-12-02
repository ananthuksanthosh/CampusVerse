import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function isAdmin(userId: string): Promise<boolean> {
  const { data } = await supabase
    .from("profiles")
    .select("is_admin")
    .eq("id", userId)
    .single();
  return data?.is_admin === true;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type" } });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" } });
    }

    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" } });
    }

    if (!(await isAdmin(user.id))) {
      return new Response(JSON.stringify({ error: "Admin access required" }), { status: 403, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" } });
    }

    const url = new URL(req.url);
    const path = url.pathname.split("/").filter(Boolean);

    if (req.method === "POST" && path.includes("suspend")) {
      const body = await req.json();
      const { target_user_id, reason } = body;

      await supabase.from("profiles")
        .update({ is_suspended: true, suspended_at: new Date().toISOString(), suspended_reason: reason })
        .eq("id", target_user_id);

      await supabase.from("anonymous_identities")
        .update({ is_active: false })
        .eq("user_id", target_user_id);

      await supabase.from("moderation_logs")
        .insert({ action: "USER_SUSPENDED", target_type: "USER", target_id: target_user_id, moderator_id: user.id, reason });

      return new Response(JSON.stringify({ success: true }), { headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" } });
    }

    if (req.method === "POST" && path.includes("delete-message")) {
      const body = await req.json();
      const { message_id, reason } = body;

      await supabase.from("messages")
        .update({ deleted: true, deleted_at: new Date().toISOString() })
        .eq("id", message_id);

      await supabase.from("moderation_logs")
        .insert({ action: "MESSAGE_DELETED", target_type: "MESSAGE", target_id: message_id, moderator_id: user.id, reason });

      return new Response(JSON.stringify({ success: true }), { headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" } });
    }

    if (req.method === "PATCH" && path.includes("report")) {
      const body = await req.json();
      const { report_id, status } = body;

      await supabase.from("reports")
        .update({ status, updated_at: new Date().toISOString() })
        .eq("id", report_id);

      await supabase.from("moderation_logs")
        .insert({ action: `REPORT_${status}`, target_type: "REPORT", target_id: report_id, moderator_id: user.id });

      return new Response(JSON.stringify({ success: true }), { headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" } });
    }

    return new Response(JSON.stringify({ error: "Not found" }), { status: 404, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" } });
  } catch (err) {
    console.error("Error:", err);
    return new Response(JSON.stringify({ error: err.message || "Internal server error" }), { status: 500, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" } });
  }
});
