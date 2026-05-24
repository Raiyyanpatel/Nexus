// @ts-nocheck
// Nexus Platform - Edge Function: AI Impact Suggestions (mock)
// This file runs on Supabase Edge (Deno runtime), NOT in the Vite app.
// Deploy: supabase functions deploy suggest-impacts
//
// POST /suggest-impacts
// Body: { "prompt": "..." }
// Returns: { "suggestions": [...] }

import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const mockSuggestions = [
  {
    title: "Cache invalidation gaps",
    description: "New API fields may not invalidate existing caches.",
    type: "Risk",
    severity: "Medium",
  },
  {
    title: "Data model alignment",
    description: "Schema changes could break downstream dashboards.",
    type: "Tech Debt",
    severity: "High",
  },
];

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "Missing authorization header" }),
        {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const body = await req.json();
    const prompt = body?.prompt ?? "";
    console.log(
      `[suggest-impacts] user=${user.id} prompt_length=${prompt.length}`
    );

    // TODO: Replace with real Gemini / OpenAI call when ready.
    return new Response(
      JSON.stringify({ suggestions: mockSuggestions }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (_err) {
    console.error("[suggest-impacts] Error:", _err);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
