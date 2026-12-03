"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

/**
 * Where the password-reset email lands. The link signs the person in for
 * recovery (a token in the URL hash, or a ?code= in the newer flow); they
 * then choose a new password here.
 */
export default function ResetPassword() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [err, setErr] = useState("");
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    let alive = true;
    const url = new URL(window.location.href);
    const hash = new URLSearchParams(url.hash.slice(1));
    const linkError = url.searchParams.get("error_description") || hash.get("error_description");
    if (linkError) { setErr(linkError.replace(/\+/g, " ")); return; }
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (alive && session && (event === "PASSWORD_RECOVERY" || event === "SIGNED_IN")) setReady(true);
    });
    (async () => {
      const code = url.searchParams.get("code");
      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (error && alive) return setErr(error.message);
      }
      const { data } = await supabase.auth.getSession();
      if (!alive) return;
      if (data.session) setReady(true);
      else setTimeout(() => alive && setErr((e) => e || "This reset link has expired or was already used. Ask for a new one from the sign-in page."), 2500);
    })();
    return () => { alive = false; sub.subscription.unsubscribe(); };
  }, []);

  async function save(e) {
    e.preventDefault();
    if (pw.length < 8) return setErr("Use at least 8 characters.");
    if (pw !== pw2) return setErr("The two passwords don't match.");
    setBusy(true); setErr("");
    const { error } = await supabase.auth.updateUser({ password: pw });
    setBusy(false);
    if (error) return setErr(error.message);
    setDone(true);
    setTimeout(() => router.replace("/overview"), 1200);
  }

  return (
    <div className="login-wrap">
      <div className="card pad login-card">
        <div style={{ fontFamily: "var(--display)", fontSize: 22, fontWeight: 700, marginBottom: 4 }}>Set a new password</div>
        <div style={{ fontSize: 13, color: "var(--faint)", marginBottom: 18 }}>KDEM OneView</div>
        {done ? (
          <div style={{ fontSize: 13.5 }}>Password changed. Taking you to the dashboard…</div>
        ) : ready ? (
          <form onSubmit={save} style={{ display: "flex", flexDirection: "column", gap: 13 }}>
            <div className="field"><label>New password</label>
              <input type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoFocus required autoComplete="new-password" /></div>
            <div className="field"><label>Repeat it</label>
              <input type="password" value={pw2} onChange={(e) => setPw2(e.target.value)} required autoComplete="new-password" /></div>
            {err && <div style={{ color: "var(--bad)", fontSize: 12.5 }}>{err}</div>}
            <button className="btn primary" disabled={busy} style={{ justifyContent: "center", padding: "10px" }}>
              {busy ? "Saving…" : "Save password"}
            </button>
          </form>
        ) : err ? (
          <>
            <div style={{ color: "var(--bad)", fontSize: 13 }}>{err}</div>
            <a href="/login" className="btn" style={{ marginTop: 14, justifyContent: "center" }}>Back to sign in</a>
          </>
        ) : (
          <div style={{ fontSize: 13, color: "var(--faint)" }}>Checking your reset link…</div>
        )}
      </div>
    </div>
  );
}
