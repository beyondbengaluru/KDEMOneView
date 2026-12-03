"use client";
import { createClient } from "@supabase/supabase-js";

export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

/**
 * Supabase returns at most 1,000 rows per request, so a big table comes back
 * cut short (and edited rows, stored last, are the ones that go missing).
 * fetchAll pages through until everything has arrived. `build` makes a fresh
 * query each time; it is ordered by id so pages don't overlap.
 */
export async function fetchAll(build, page = 1000) {
  // Keep asking until a page comes back empty: the server's cap may be
  // lower than `page`, so a short page doesn't mean the end
  let out = [];
  for (let from = 0; ; ) {
    const { data, error } = await build().order("id").range(from, from + page - 1);
    if (error) return { data: out, error };
    if (!data || !data.length) return { data: out, error: null };
    out = out.concat(data);
    from += data.length;
  }
}
