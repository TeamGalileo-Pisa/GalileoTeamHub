import { createClient } from "@supabase/supabase-js";
import { appConfig } from "./config";

const fallbackUrl = "https://not-configured.supabase.co";
const fallbackKey = "not-configured";

/** Codice di sicurezza del magazzino: presente solo mentre una scrittura è in corso, mai salvato. */
let inventoryCode: string | null = null;
export const INVENTORY_CODE_HEADER = "x-inventory-code";

export async function withInventoryCode<T>(code: string, run: () => PromiseLike<T>): Promise<T> {
  inventoryCode = code;
  try { return await run(); } finally { inventoryCode = null; }
}

const fetchWithInventoryCode: typeof fetch = (input, init) => {
  if (!inventoryCode) return fetch(input, init);
  const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
  if (!url.includes("/rest/v1/rpc/inventory_") || url.includes("inventory_set_security_code")) return fetch(input, init);
  const headers = new Headers(init?.headers ?? (input instanceof Request ? input.headers : undefined));
  headers.set(INVENTORY_CODE_HEADER, inventoryCode);
  return fetch(input, { ...init, headers });
};

export const supabase = createClient(
  appConfig.supabaseUrl || fallbackUrl,
  appConfig.supabasePublishableKey || fallbackKey,
  {
    global: { fetch: fetchWithInventoryCode },
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  },
);

