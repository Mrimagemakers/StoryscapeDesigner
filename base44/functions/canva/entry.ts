import { createClientFromRequest } from "npm:@base44/sdk";

// Canva Connect: link the studio's Canva account, browse designs, export them
// and save the exports into the 3D Library. Needs the secrets CANVA_CLIENT_ID and
// CANVA_CLIENT_SECRET from a Canva developer integration (canva.dev), with the
// scopes design:meta:read and design:content:read, and this app's
// /design-sources page registered as the redirect URL.
//
// Actions (POST JSON { action, ... }):
//   status                                  -> { configured, connected }
//   auth_url    { redirect_uri }            -> { url, state, verifier }
//   exchange    { code, verifier, redirect_uri } -> { connected: true }
//   designs     { query?, continuation? }   -> { items, continuation }
//   export      { design_id, type }         -> { job_id }
//   export_status { job_id }                -> { status, count, error }
//   save        { job_id, name, category }  -> { assets }
//   disconnect                              -> { connected: false }

const API = "https://api.canva.com/rest/v1";
const SCOPES = "design:meta:read design:content:read";
const TYPES: Record<string, Record<string, unknown>> = {
  png: { type: "png", transparent_background: true, as_single_image: false },
  mp4: { type: "mp4", quality: "horizontal_1080p" },
};
const CATEGORIES = ["characters", "products", "logos", "education", "environments", "vehicles", "food", "props", "portals", "ui_buttons"];

class HttpError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

function creds() {
  const id = Deno.env.get("CANVA_CLIENT_ID");
  const secret = Deno.env.get("CANVA_CLIENT_SECRET");
  if (!id || !secret) throw new HttpError("Canva isn't set up yet. Add CANVA_CLIENT_ID and CANVA_CLIENT_SECRET as secrets in Base44.", 503);
  return { id, secret };
}

function b64url(bytes: Uint8Array) {
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function tokenRequest(params: Record<string, string>) {
  const { id, secret } = creds();
  const res = await fetch(`${API}/oauth/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${btoa(`${id}:${secret}`)}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams(params),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new HttpError(body?.error_description || body?.message || "Canva sign-in failed.", 400);
  return body;
}

async function storedToken(base44: any) {
  const rows = await base44.asServiceRole.entities.IntegrationToken.filter({ provider: "canva" });
  return rows?.[0] || null;
}

async function saveToken(base44: any, t: any) {
  const data = {
    provider: "canva",
    access_token: t.access_token,
    refresh_token: t.refresh_token,
    expires_at: Date.now() + (Number(t.expires_in) || 14400) * 1000,
    scope: t.scope || SCOPES,
  };
  const existing = await storedToken(base44);
  if (existing) await base44.asServiceRole.entities.IntegrationToken.update(existing.id, data);
  else await base44.asServiceRole.entities.IntegrationToken.create(data);
}

// Returns a working access token, refreshing it when it is close to expiring.
async function accessToken(base44: any) {
  const row = await storedToken(base44);
  if (!row?.access_token) throw new HttpError("Connect your Canva account first.", 409);
  if (row.expires_at && row.expires_at - Date.now() > 60_000) return row.access_token;
  const t = await tokenRequest({ grant_type: "refresh_token", refresh_token: row.refresh_token });
  await saveToken(base44, t);
  return t.access_token;
}

async function canva(base44: any, path: string, init: RequestInit = {}) {
  const token = await accessToken(base44);
  const res = await fetch(API + path, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", ...(init.headers || {}) },
  });
  const body = await res.json().catch(() => ({}));
  if (res.status === 401) throw new HttpError("Canva sign-in expired. Connect Canva again.", 409);
  if (!res.ok) throw new HttpError(body?.message || `Canva returned ${res.status}`, 502);
  return body;
}

function fail(message: string, status = 400) {
  return Response.json({ error: message }, { status });
}

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch(() => null);
    if (!user) return fail("Please sign in.", 401);
    // The link is to the studio's own Canva account, so only admins can use it.
    if (user.role !== "admin") return fail("Only admins can use the Canva link.", 403);

    const input = await req.json().catch(() => ({}));
    const { action } = input;

    if (action === "status") {
      const configured = !!(Deno.env.get("CANVA_CLIENT_ID") && Deno.env.get("CANVA_CLIENT_SECRET"));
      const row = configured ? await storedToken(base44) : null;
      return Response.json({ configured, connected: !!row?.refresh_token });
    }

    if (action === "auth_url") {
      const { id } = creds();
      const redirect_uri = String(input.redirect_uri || "");
      if (!/^https:\/\//.test(redirect_uri)) return fail("The app must run on https to connect Canva.");
      const verifier = b64url(crypto.getRandomValues(new Uint8Array(48)));
      const challenge = b64url(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier))));
      const state = b64url(crypto.getRandomValues(new Uint8Array(16)));
      const url = new URL("https://www.canva.com/api/oauth/authorize");
      url.search = new URLSearchParams({
        client_id: id,
        response_type: "code",
        scope: SCOPES,
        code_challenge: challenge,
        code_challenge_method: "S256",
        redirect_uri,
        state,
      }).toString();
      return Response.json({ url: url.toString(), state, verifier });
    }

    if (action === "exchange") {
      const { code, verifier, redirect_uri } = input;
      if (!code || !verifier) return fail("Missing the Canva sign-in code.");
      const t = await tokenRequest({ grant_type: "authorization_code", code, code_verifier: verifier, redirect_uri });
      await saveToken(base44, t);
      return Response.json({ connected: true });
    }

    if (action === "disconnect") {
      const row = await storedToken(base44);
      if (row) await base44.asServiceRole.entities.IntegrationToken.delete(row.id);
      return Response.json({ connected: false });
    }

    if (action === "designs") {
      const q = new URLSearchParams({ limit: "24", sort_by: "modified_descending" });
      if (input.query) q.set("query", String(input.query).slice(0, 255));
      if (input.continuation) q.set("continuation", String(input.continuation));
      const body = await canva(base44, `/designs?${q}`);
      const items = (body.items || []).map((d: any) => ({
        id: d.id,
        title: d.title || "Untitled design",
        thumbnail: d.thumbnail?.url || null,
        edit_url: d.urls?.edit_url || null,
        pages: d.page_count || 1,
      }));
      return Response.json({ items, continuation: body.continuation || null });
    }

    if (action === "export") {
      const format = TYPES[input.type];
      if (!format) return fail("Choose PNG or MP4.");
      if (!/^[A-Za-z0-9_-]+$/.test(String(input.design_id || ""))) return fail("Unknown design.");
      const body = await canva(base44, "/exports", { method: "POST", body: JSON.stringify({ design_id: input.design_id, format }) });
      return Response.json({ job_id: body.job?.id });
    }

    if (action === "export_status") {
      if (!/^[A-Za-z0-9_-]+$/.test(String(input.job_id || ""))) return fail("Unknown export.");
      const body = await canva(base44, `/exports/${input.job_id}`);
      const job = body.job || {};
      return Response.json({ status: job.status, count: job.urls?.length || 0, error: job.error?.message || null });
    }

    if (action === "save") {
      if (!/^[A-Za-z0-9_-]+$/.test(String(input.job_id || ""))) return fail("Unknown export.");
      // The download links come from Canva's own export job, never from the browser.
      const body = await canva(base44, `/exports/${input.job_id}`);
      const job = body.job || {};
      if (job.status !== "success" || !job.urls?.length) return fail("The export isn't ready yet.");
      const name = String(input.name || "Canva design").trim().slice(0, 80) || "Canva design";
      const category = CATEGORIES.includes(input.category) ? input.category : "logos";
      const assets = [];
      for (let i = 0; i < Math.min(job.urls.length, 10); i++) {
        const res = await fetch(job.urls[i]);
        if (!res.ok) continue;
        const blob = await res.blob();
        const isVideo = (blob.type || "").includes("mp4") || /\.mp4(\?|$)/i.test(job.urls[i]);
        const ext = isVideo ? "mp4" : "png";
        const label = job.urls.length > 1 ? `${name} (page ${i + 1})` : name;
        const safe = label.replace(/[^A-Za-z0-9 _()-]+/g, "").replace(/\s+/g, "_") || "design";
        const file = new File([blob], `${safe}.${ext}`, { type: isVideo ? "video/mp4" : "image/png" });
        const { file_url } = await base44.asServiceRole.integrations.Core.UploadFile({ file });
        assets.push(
          await base44.entities.Asset3D.create({
            name: label,
            file_url,
            file_type: ext,
            category,
            preview_image_url: isVideo ? undefined : file_url,
            tags: ["canva"],
            file_size: blob.size,
          }),
        );
      }
      return Response.json({ assets });
    }

    return fail("Unknown action.");
  } catch (err) {
    const status = err instanceof HttpError ? err.status : 500;
    return Response.json({ error: (err as Error).message || "Something went wrong." }, { status });
  }
});
