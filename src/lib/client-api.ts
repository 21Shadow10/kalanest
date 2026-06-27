import { hasSupabaseConfig, supabase } from "@/lib/supabase";

export async function getAccessToken(): Promise<string> {
  if (!hasSupabaseConfig || !supabase) {
    return "";
  }

  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? "";
}

export async function authHeaders() {
  const token = await getAccessToken();
  const headers: Record<string, string> = {};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  return headers;
}
