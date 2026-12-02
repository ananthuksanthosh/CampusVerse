import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const supabase = createClient(supabaseUrl, supabaseServiceKey);

interface AssignCharacterRequest {
  user_id: string;
  department: string;
  academic_year: string;
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type" } });
  }

  try {
    const { user_id, department, academic_year }: AssignCharacterRequest = await req.json();

    if (!user_id || !department || !academic_year) {
      return new Response(
        JSON.stringify({ error: "user_id, department, and academic_year are required" }),
        { status: 400, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" } }
      );
    }

    // Find characters not currently assigned to active users
    const { data: inUse, error: inUseError } = await supabase
      .from("anonymous_identities")
      .select("character_id")
      .eq("is_active", true);

    if (inUseError) throw inUseError;

    const usedIds = new Set(inUse?.map(i => i.character_id));

    // Find an available character not in use
    const { data: character, error: charError } = await supabase
      .from("characters")
      .select("*")
      .eq("is_available", true)
      .not("id", "in", `(${Array.from(usedIds).join(",")})`)
      .limit(1)
      .single();

    if (charError || !character) {
      // Fallback: pick any available character (reassignment logic)
      const { data: fallbackChar, error: fbError } = await supabase
        .from("characters")
        .select("*")
        .eq("is_available", true)
        .limit(1)
        .single();

      if (fbError || !fallbackChar) {
        return new Response(
          JSON.stringify({ error: "No character identities available" }),
          { status: 503, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" } }
        );
      }
      return await createIdentity(fallbackChar.id, user_id, department, academic_year, supabase);
    }

    return await createIdentity(character.id, user_id, department, academic_year, supabase);
  } catch (err) {
    console.error("Error:", err);
    return new Response(
      JSON.stringify({ error: err.message || "Internal server error" }),
      { status: 500, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" } }
    );
  }
});

async function createIdentity(
  characterId: string,
  userId: string,
  department: string,
  academicYear: string,
  supabase: any
) {
  // Mark character as unavailable while in use
  await supabase
    .from("characters")
    .update({ is_available: false })
    .eq("id", characterId);

  const { data: identity, error } = await supabase
    .from("anonymous_identities")
    .insert({
      user_id: userId,
      character_id: characterId,
      department,
      academic_year: academicYear,
      is_active: true,
      connection_count: 1,
    })
    .select()
    .single();

  if (error) throw error;

  return new Response(
    JSON.stringify({ identity }),
    { status: 201, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" } }
  );
}
