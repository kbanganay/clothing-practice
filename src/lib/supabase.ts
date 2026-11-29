import { createClient } from "@supabase/supabase-js"

const url = import.meta.env.VITE_SUPABASE_URL?.trim()
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()

// Capture the outcome before the SDK consumes the redirect fragment.
function readEmailRedirect() {
  for (const part of [window.location.hash.slice(1), window.location.search]) {
    const params = new URLSearchParams(part)
    if (params.get("error_code") === "otp_expired") return "expired"
    if (params.has("error") || params.has("error_code") || params.has("error_description")) return "failed"
    if (params.get("type") === "signup" && params.has("access_token")) return "signup"
  }
  return null
}

export const emailRedirect = readEmailRedirect()
export const supabase = url && URL.canParse(url) && key?.startsWith("sb_publishable_")
  ? createClient(url, key)
  : null
