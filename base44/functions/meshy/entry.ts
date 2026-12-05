import { createClientFromRequest } from "npm:@base44/sdk";

// Meshy AI: turn a text prompt or a picture into a textured 3D model, then save
// the model into the 3D Library. Needs the secret MESHY_API_KEY.
//
// Actions (POST JSON { action, ... }):
//   create  { kind: "text" | "image", prompt?, image_url?, texture_model?, ai_model? } -> { id }
//   status  { id } -> { status, progress, thumbnail_url, has_model, error }
//   save    { id, name, category } -> { asset }

const API = "https://api.meshy.ai/openapi/v2";
const TEXTURE_MODELS = ["meshy-7", "meshy-n1", "meshy-6-lite"];
const CATEGORIES = ["characters", "products", "logos", "education", "environments", "vehicles", "food", "props", "portals", "ui_buttons"];

function fail(message: string, status = 400) {
  return Response.json({ error: message }, { status });
}

async function meshy(path: string, init: RequestInit = {}) {
  const key = Deno.env.get("MESHY_API_KEY");
  if (!key) throw new HttpError("Meshy is not connected yet. Add your Meshy API key as the secret MESHY_API_KEY in Base44.", 503);
  const res = await fetch(API + path, {
    ...init,
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", ...(init.headers || {}) },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = body?.message || `Meshy returned ${res.status}`;
    const hint = res.status === 402 ? " (not enough Meshy credits)" : res.status === 401 ? " (check the Meshy API key)" : "";
    throw new HttpError(msg + hint, res.status === 401 || res.status === 402 ? res.status : 502);
  }
  return body;
}

class HttpError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function uploadFromUrl(base44: any, url: string, fileName: string) {
  const res = await fetch(url);
  if (!res.ok) throw new HttpError(`Could not download the model (${res.status}).`, 502);
  const blob = await res.blob();
  const file = new File([blob], fileName, { type: blob.type || "application/octet-stream" });
  const { file_url } = await base44.asServiceRole.integrations.Core.UploadFile({ file });
  return { file_url, size: blob.size };
}

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch(() => null);
    if (!user) return fail("Please sign in.", 401);
    // Generations spend the studio's Meshy credits, so only admins can run them.
    if (user.role !== "admin") return fail("Only admins can generate with Meshy.", 403);

    const input = await req.json().catch(() => ({}));
    const { action } = input;

    if (action === "create") {
      const texture_model = TEXTURE_MODELS.includes(input.texture_model) ? input.texture_model : "meshy-7";
      const common: Record<string, unknown> = { should_texture: true, texture_model, target_formats: ["glb"] };
      if (input.ai_model) common.ai_model = String(input.ai_model);
      let task;
      if (input.kind === "image") {
        const image_url = String(input.image_url || "");
        if (!/^(https:\/\/|data:image\/(png|jpe?g|webp);base64,)/i.test(image_url)) return fail("Add a PNG, JPG or WebP picture.");
        task = await meshy("/image-to-3d", { method: "POST", body: JSON.stringify({ image_url, ...common }) });
      } else {
        const prompt = String(input.prompt || "").trim().slice(0, 800);
        if (!prompt) return fail("Describe the model you want.");
        task = await meshy("/text-to-3d", { method: "POST", body: JSON.stringify({ prompt, ...common }) });
      }
      return Response.json({ id: task.id || task.result });
    }

    if (action === "status") {
      const id = String(input.id || "");
      if (!/^[A-Za-z0-9-]+$/.test(id)) return fail("Unknown task.");
      const task = await meshy(`/tasks/${id}`);
      return Response.json({
        status: task.status,
        progress: task.progress ?? 0,
        thumbnail_url: task.output?.thumbnail_url || null,
        has_model: !!task.output?.model_urls?.glb,
        error: task.task_error?.message || task.error?.message || null,
      });
    }

    if (action === "save") {
      const id = String(input.id || "");
      if (!/^[A-Za-z0-9-]+$/.test(id)) return fail("Unknown task.");
      const name = String(input.name || "Meshy model").trim().slice(0, 80) || "Meshy model";
      const category = CATEGORIES.includes(input.category) ? input.category : "props";
      const task = await meshy(`/tasks/${id}`);
      const glb = task.output?.model_urls?.glb;
      if (task.status !== "SUCCEEDED" || !glb) return fail("This model isn't finished yet.");
      const safe = name.replace(/[^A-Za-z0-9 _-]+/g, "").replace(/\s+/g, "_") || "model";
      const model = await uploadFromUrl(base44, glb, `${safe}.glb`);
      let preview_image_url: string | undefined;
      if (task.output?.thumbnail_url) {
        preview_image_url = (await uploadFromUrl(base44, task.output.thumbnail_url, `${safe}.png`).catch(() => null))?.file_url;
      }
      const asset = await base44.entities.Asset3D.create({
        name,
        file_url: model.file_url,
        file_type: "glb",
        category,
        preview_image_url,
        tags: ["meshy"],
        file_size: model.size,
      });
      return Response.json({ asset });
    }

    return fail("Unknown action.");
  } catch (err) {
    const status = err instanceof HttpError ? err.status : 500;
    return Response.json({ error: (err as Error).message || "Something went wrong." }, { status });
  }
});
