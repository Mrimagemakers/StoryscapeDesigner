import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, Wand2, Palette, Package, ShoppingBag, ExternalLink, Upload, Check, Link2, Unlink, Search } from 'lucide-react';
import PageHeader from '@/components/shared/PageHeader';

// Design Sources: bring models and artwork into the 3D Library from Meshy (AI 3D
// generation), Canva (design exports), Envato Elements and Fab (downloads).
// Everything lands in the 3D Library, where the Scene Builder, Hologram Studio
// and WebXR Designer can use it.

const CATEGORIES = ['characters', 'products', 'logos', 'education', 'environments', 'vehicles', 'food', 'props', 'portals', 'ui_buttons'];
const MESHY_JOBS_KEY = 'storyscape-meshy-jobs-v1';
const CANVA_AUTH_KEY = 'storyscape-canva-auth-v1';

async function call(fn, payload) {
  try {
    const res = await base44.functions.invoke(fn, payload);
    return res.data;
  } catch (err) {
    throw new Error(err?.response?.data?.error || err.message || 'Something went wrong.');
  }
}

function readJson(key, fallback) {
  try {
    return JSON.parse(window.localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

function CategorySelect({ value, onChange }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="bg-secondary/50 border-border/50"><SelectValue /></SelectTrigger>
      <SelectContent>
        {CATEGORIES.map((c) => <SelectItem key={c} value={c} className="capitalize">{c.replace('_', ' ')}</SelectItem>)}
      </SelectContent>
    </Select>
  );
}

function Notice({ text, tone = 'info' }) {
  if (!text) return null;
  const color = tone === 'error' ? 'text-destructive' : tone === 'ok' ? 'text-green-400' : 'text-muted-foreground';
  return <p role="status" className={`text-sm ${color}`}>{text}</p>;
}

// Shrinks a picture to at most 2048 px and returns it as a PNG data URI.
function imageToDataUri(file) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, 2048 / Math.max(img.width, img.height));
      const cv = document.createElement('canvas');
      cv.width = Math.round(img.width * scale);
      cv.height = Math.round(img.height * scale);
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
      URL.revokeObjectURL(img.src);
      resolve(cv.toDataURL('image/png'));
    };
    img.onerror = () => reject(new Error('That picture could not be read.'));
    img.src = URL.createObjectURL(file);
  });
}

// ─── Meshy ─────────────────────────────────────────────────────────────────────
function MeshyPanel() {
  const [kind, setKind] = useState('text');
  const [prompt, setPrompt] = useState('');
  const [image, setImage] = useState('');
  const [texture, setTexture] = useState('meshy-7');
  const [jobs, setJobs] = useState(() => readJson(MESHY_JOBS_KEY, []));
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState({ text: '' });

  const saveJobs = (next) => {
    setJobs(next);
    try { window.localStorage.setItem(MESHY_JOBS_KEY, JSON.stringify(next.slice(0, 20))); } catch { /* storage full */ }
  };
  const jobsRef = useRef(jobs);
  jobsRef.current = jobs;

  // Check unfinished generations every few seconds.
  useEffect(() => {
    const timer = setInterval(async () => {
      const open = jobsRef.current.filter((j) => j.status === 'PENDING' || j.status === 'IN_PROGRESS');
      if (!open.length) return;
      const updates = await Promise.all(open.map((j) => call('meshy', { action: 'status', id: j.id }).then((s) => ({ id: j.id, ...s })).catch(() => null)));
      const byId = Object.fromEntries(updates.filter(Boolean).map((u) => [u.id, u]));
      saveJobs(jobsRef.current.map((j) => (byId[j.id] ? { ...j, ...byId[j.id] } : j)));
    }, 5000);
    return () => clearInterval(timer);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function generate() {
    setBusy(true);
    setMsg({ text: '' });
    try {
      const { id } = await call('meshy', { action: 'create', kind, prompt, image_url: image, texture_model: texture });
      const label = kind === 'text' ? prompt.trim().slice(0, 60) : 'Model from picture';
      saveJobs([{ id, label, name: label, category: 'characters', status: 'PENDING', progress: 0, created: Date.now() }, ...jobs]);
      setMsg({ text: 'Generating. This usually takes a few minutes; you can leave this page and come back.', tone: 'ok' });
    } catch (err) {
      setMsg({ text: err.message, tone: 'error' });
    } finally {
      setBusy(false);
    }
  }

  async function save(job) {
    saveJobs(jobs.map((j) => (j.id === job.id ? { ...j, saving: true } : j)));
    try {
      await call('meshy', { action: 'save', id: job.id, name: job.name, category: job.category });
      saveJobs(jobsRef.current.map((j) => (j.id === job.id ? { ...j, saving: false, saved: true } : j)));
    } catch (err) {
      saveJobs(jobsRef.current.map((j) => (j.id === job.id ? { ...j, saving: false } : j)));
      setMsg({ text: err.message, tone: 'error' });
    }
  }

  const edit = (id, patch) => saveJobs(jobs.map((j) => (j.id === id ? { ...j, ...patch } : j)));
  const ready = kind === 'text' ? prompt.trim().length > 2 : !!image;

  return (
    <div className="grid lg:grid-cols-[minmax(0,420px)_1fr] gap-6">
      <div className="glass rounded-xl p-5 space-y-4">
        <div className="flex gap-2">
          <Button size="sm" variant={kind === 'text' ? 'default' : 'outline'} onClick={() => setKind('text')}>From text</Button>
          <Button size="sm" variant={kind === 'image' ? 'default' : 'outline'} onClick={() => setKind('image')}>From a picture</Button>
        </div>
        {kind === 'text' ? (
          <div className="space-y-2">
            <Label>Describe the model</Label>
            <Textarea rows={4} maxLength={800} value={prompt} onChange={(e) => setPrompt(e.target.value)}
              placeholder="A friendly cartoon boy with a cloud-shaped backpack, full body, standing" className="bg-secondary/50 border-border/50" />
          </div>
        ) : (
          <div className="space-y-2">
            <Label>Picture of the character or object</Label>
            <label className="flex flex-col items-center justify-center gap-2 border border-dashed border-border/60 rounded-lg p-4 cursor-pointer hover:bg-secondary/30">
              {image ? <img src={image} alt="Chosen" className="max-h-40 rounded" /> : <><Upload className="w-5 h-5 text-muted-foreground" /><span className="text-xs text-muted-foreground">PNG, JPG or WebP, one subject on a plain background works best</span></>}
              <input type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={async (e) => {
                const f = e.target.files[0];
                if (f) setImage(await imageToDataUri(f).catch((err) => { setMsg({ text: err.message, tone: 'error' }); return ''; }));
              }} />
            </label>
          </div>
        )}
        <div className="space-y-2">
          <Label>Texture model</Label>
          <Select value={texture} onValueChange={setTexture}>
            <SelectTrigger className="bg-secondary/50 border-border/50"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="meshy-7">Meshy 7 (best detail)</SelectItem>
              <SelectItem value="meshy-6-lite">Meshy 6 Lite (fewer credits)</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button className="w-full" disabled={!ready || busy} onClick={generate}>
          {busy ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Wand2 className="w-4 h-4 mr-2" />}Generate 3D model
        </Button>
        <p className="text-xs text-muted-foreground">Uses your Meshy credits. Models are textured .glb files that work in Hologram Studio, the Scene Builder and the WebXR Designer.</p>
        <Notice {...msg} />
      </div>

      <div className="space-y-3">
        {jobs.length === 0 && <p className="text-sm text-muted-foreground">Your generations appear here.</p>}
        {jobs.map((j) => (
          <div key={j.id} className="glass rounded-xl p-4 flex gap-4 items-center">
            <div className="w-20 h-20 rounded-lg bg-secondary/50 flex items-center justify-center overflow-hidden flex-shrink-0">
              {j.thumbnail_url ? <img src={j.thumbnail_url} alt="" className="w-full h-full object-cover" /> : <Loader2 className={`w-5 h-5 text-muted-foreground ${j.status === 'FAILED' ? '' : 'animate-spin'}`} />}
            </div>
            <div className="flex-1 min-w-0 space-y-2">
              <p className="text-sm font-medium truncate">{j.label}</p>
              {(j.status === 'PENDING' || j.status === 'IN_PROGRESS') && (
                <div className="flex items-center gap-2"><Progress value={j.progress || 2} className="h-1.5" /><span className="text-xs text-muted-foreground">{j.progress || 0}%</span></div>
              )}
              {j.status === 'FAILED' && <p className="text-xs text-destructive">{j.error || 'Meshy could not make this one.'}</p>}
              {j.status === 'SUCCEEDED' && !j.saved && (
                <div className="flex flex-wrap gap-2 items-center">
                  <Input value={j.name} onChange={(e) => edit(j.id, { name: e.target.value })} className="h-8 w-48 bg-secondary/50 border-border/50" aria-label="Name" />
                  <div className="w-40"><CategorySelect value={j.category} onChange={(v) => edit(j.id, { category: v })} /></div>
                  <Button size="sm" disabled={j.saving} onClick={() => save(j)}>
                    {j.saving ? <Loader2 className="w-4 h-4 mr-1 animate-spin" /> : null}Save to 3D Library
                  </Button>
                </div>
              )}
              {j.saved && <p className="text-xs text-green-400 flex items-center gap-1"><Check className="w-3 h-3" />Saved to the 3D Library</p>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Canva ─────────────────────────────────────────────────────────────────────
function CanvaPanel() {
  const [params, setParams] = useSearchParams();
  const [state, setState] = useState({ loading: true });
  const [designs, setDesigns] = useState([]);
  const [more, setMore] = useState(null);
  const [query, setQuery] = useState('');
  const [rowState, setRowState] = useState({});
  const [category, setCategory] = useState('logos');
  const [msg, setMsg] = useState({ text: '' });
  // Includes the site's base path so it also works when hosted in a sub-folder (GitHub Pages).
  const redirect = `${window.location.origin}${import.meta.env.BASE_URL}design-sources`;

  const load = useCallback(async (q = '', continuation = null) => {
    try {
      const body = await call('canva', { action: 'designs', query: q, continuation });
      setDesigns((prev) => (continuation ? [...prev, ...body.items] : body.items));
      setMore(body.continuation);
    } catch (err) {
      setMsg({ text: err.message, tone: 'error' });
    }
  }, []);

  useEffect(() => {
    let alive = true;
    (async () => {
      // Coming back from Canva's sign-in page.
      const code = params.get('code');
      if (code) {
        const saved = readJson(CANVA_AUTH_KEY, null);
        window.sessionStorage.removeItem(CANVA_AUTH_KEY);
        setParams({ tab: 'canva' }, { replace: true });
        if (saved && saved.state === params.get('state')) {
          try {
            await call('canva', { action: 'exchange', code, verifier: saved.verifier, redirect_uri: redirect });
            setMsg({ text: 'Canva connected.', tone: 'ok' });
          } catch (err) {
            setMsg({ text: err.message, tone: 'error' });
          }
        } else {
          setMsg({ text: 'That Canva sign-in could not be confirmed. Please connect again.', tone: 'error' });
        }
      } else if (params.get('error')) {
        setMsg({ text: 'Canva sign-in was cancelled.', tone: 'error' });
        setParams({ tab: 'canva' }, { replace: true });
      }
      try {
        const s = await call('canva', { action: 'status' });
        if (!alive) return;
        setState(s);
        if (s.connected) load();
      } catch (err) {
        if (alive) setState({ error: err.message });
      }
    })();
    return () => { alive = false; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function connect() {
    try {
      const { url, state: st, verifier } = await call('canva', { action: 'auth_url', redirect_uri: redirect });
      // The sign-in returns to this page; sessionStorage keeps the check values for that one trip.
      window.sessionStorage.setItem(CANVA_AUTH_KEY, JSON.stringify({ state: st, verifier }));
      window.location.assign(url);
    } catch (err) {
      setMsg({ text: err.message, tone: 'error' });
    }
  }

  async function disconnect() {
    await call('canva', { action: 'disconnect' }).catch(() => {});
    setState({ configured: true, connected: false });
    setDesigns([]);
  }

  async function importDesign(d, type) {
    const key = `${d.id}:${type}`;
    setRowState((r) => ({ ...r, [key]: 'Exporting…' }));
    try {
      const { job_id } = await call('canva', { action: 'export', design_id: d.id, type });
      for (let i = 0; i < 90; i++) {
        await new Promise((r) => setTimeout(r, 2000));
        const s = await call('canva', { action: 'export_status', job_id });
        if (s.status === 'failed') throw new Error(s.error || 'Canva could not export this design.');
        if (s.status === 'success') break;
      }
      setRowState((r) => ({ ...r, [key]: 'Saving…' }));
      const { assets } = await call('canva', { action: 'save', job_id, name: d.title, category });
      setRowState((r) => ({ ...r, [key]: `Saved ${assets.length} file${assets.length === 1 ? '' : 's'}` }));
    } catch (err) {
      setRowState((r) => ({ ...r, [key]: null }));
      setMsg({ text: err.message, tone: 'error' });
    }
  }

  if (state.loading) return <p className="text-sm text-muted-foreground flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" />Checking Canva…</p>;

  if (state.error || !state.configured) {
    return (
      <div className="glass rounded-xl p-5 space-y-3 max-w-3xl">
        <h3 className="font-heading font-semibold">Set up the Canva link (one time)</h3>
        {state.error && <Notice text={state.error} tone="error" />}
        <ol className="list-decimal pl-5 space-y-2 text-sm text-muted-foreground">
          <li>Go to <a className="text-primary underline" href="https://www.canva.com/developers/integrations" target="_blank" rel="noreferrer">canva.com/developers/integrations</a> and create an integration (Private is fine).</li>
          <li>Under <b>Scopes</b>, turn on <code>design:meta:read</code> and <code>design:content:read</code>.</li>
          <li>Under <b>Authentication</b>, add this redirect URL: <code className="break-all text-foreground">{redirect}</code></li>
          <li>Copy the Client ID and generate a Client secret.</li>
          <li>In Base44, open this app's Settings → Secrets and add <code>CANVA_CLIENT_ID</code> and <code>CANVA_CLIENT_SECRET</code>.</li>
          <li>Come back here and press Connect Canva.</li>
        </ol>
      </div>
    );
  }

  if (!state.connected) {
    return (
      <div className="glass rounded-xl p-5 space-y-3 max-w-xl">
        <h3 className="font-heading font-semibold">Connect your Canva account</h3>
        <p className="text-sm text-muted-foreground">Browse your Canva designs here and pull them into the 3D Library as transparent PNGs or MP4 videos for AR scenes, holograms and WebXR experiences.</p>
        <Button onClick={connect}><Link2 className="w-4 h-4 mr-2" />Connect Canva</Button>
        <Notice {...msg} />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 items-center">
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); load(query); }}>
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search your designs" className="w-64 bg-secondary/50 border-border/50" />
          <Button type="submit" variant="outline"><Search className="w-4 h-4" /></Button>
        </form>
        <div className="w-44"><CategorySelect value={category} onChange={setCategory} /></div>
        <span className="text-xs text-muted-foreground">Saves into this 3D Library category</span>
        <div className="flex-1" />
        <Button variant="outline" size="sm" onClick={() => window.open('https://www.canva.com/', '_blank', 'noopener')}><ExternalLink className="w-4 h-4 mr-1" />Open Canva</Button>
        <Button variant="outline" size="sm" onClick={disconnect}><Unlink className="w-4 h-4 mr-1" />Disconnect</Button>
      </div>
      <Notice {...msg} />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {designs.map((d) => (
          <div key={d.id} className="glass rounded-xl overflow-hidden">
            <div className="h-36 bg-secondary/50 flex items-center justify-center">
              {d.thumbnail ? <img src={d.thumbnail} alt={d.title} className="w-full h-full object-contain" /> : <Palette className="w-8 h-8 text-muted-foreground/40" />}
            </div>
            <div className="p-3 space-y-2">
              <p className="text-sm font-medium truncate" title={d.title}>{d.title}</p>
              <div className="flex flex-wrap gap-2">
                {['png', 'mp4'].map((type) => {
                  const status = rowState[`${d.id}:${type}`];
                  return (
                    <Button key={type} size="sm" variant="outline" className="h-7 text-xs" disabled={!!status && !status.startsWith('Saved')} onClick={() => importDesign(d, type)}>
                      {status && !status.startsWith('Saved') ? <Loader2 className="w-3 h-3 mr-1 animate-spin" /> : null}
                      {status || `Save as ${type.toUpperCase()}`}
                    </Button>
                  );
                })}
                {d.edit_url && <a href={d.edit_url} target="_blank" rel="noreferrer" className="text-xs text-primary underline self-center">Edit</a>}
              </div>
            </div>
          </div>
        ))}
      </div>
      {designs.length === 0 && <p className="text-sm text-muted-foreground">No designs found.</p>}
      {more && <Button variant="outline" onClick={() => load(query, more)}>Load more</Button>}
    </div>
  );
}

// ─── Envato Elements and Fab (download, then import) ──────────────────────────
const IMPORT_TYPES = ['glb', 'gltf', 'fbx', 'obj', 'usdz', 'png', 'mp4', 'mp3'];

function ImportPanel({ source, tag, site, searchUrl, steps, licenseHint }) {
  const [files, setFiles] = useState([]);
  const [category, setCategory] = useState('props');
  const [license, setLicense] = useState('');
  const [itemUrl, setItemUrl] = useState('');
  const [find, setFind] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState({ text: '' });

  async function addAll() {
    setBusy(true);
    setMsg({ text: '' });
    let done = 0;
    try {
      for (const f of files) {
        let file = f.file;
        let type = f.type;
        if (type === 'jpg' || type === 'jpeg' || type === 'webp') {
          // The 3D Library keeps pictures as PNG.
          const uri = await imageToDataUri(file);
          file = new File([await (await fetch(uri)).blob()], file.name.replace(/\.\w+$/, '.png'), { type: 'image/png' });
          type = 'png';
        }
        const { file_url } = await base44.integrations.Core.UploadFile({ file });
        const tags = [tag];
        if (license.trim()) tags.push(`license: ${license.trim().slice(0, 80)}`);
        if (itemUrl.trim()) tags.push(`source: ${itemUrl.trim().slice(0, 200)}`);
        await base44.entities.Asset3D.create({
          name: f.name,
          file_url,
          file_type: type,
          category,
          preview_image_url: type === 'png' ? file_url : undefined,
          tags,
          file_size: file.size,
        });
        done++;
      }
      setFiles([]);
      setMsg({ text: `Added ${done} file${done === 1 ? '' : 's'} to the 3D Library.`, tone: 'ok' });
    } catch (err) {
      setMsg({ text: `${done ? `Added ${done}, then ` : ''}${err.message}`, tone: 'error' });
    } finally {
      setBusy(false);
    }
  }

  function pick(list) {
    const next = [];
    const skipped = [];
    for (const file of list) {
      const ext = (file.name.split('.').pop() || '').toLowerCase();
      const type = ext === 'jpeg' ? 'jpg' : ext;
      if (IMPORT_TYPES.includes(type) || ['jpg', 'webp'].includes(type)) next.push({ file, type, name: file.name.replace(/\.[^.]+$/, '') });
      else skipped.push(file.name);
    }
    setFiles((prev) => [...prev, ...next]);
    setMsg(skipped.length ? { text: `Skipped ${skipped.join(', ')}. Unzip downloads first; supported: .glb .gltf .fbx .obj .usdz .png .jpg .mp4 .mp3`, tone: 'error' } : { text: '' });
  }

  return (
    <div className="grid lg:grid-cols-[minmax(0,420px)_1fr] gap-6">
      <div className="glass rounded-xl p-5 space-y-4">
        <h3 className="font-heading font-semibold">Find on {source}</h3>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); window.open(searchUrl(find), '_blank', 'noopener'); }}>
          <Input value={find} onChange={(e) => setFind(e.target.value)} placeholder="e.g. low poly robot" className="bg-secondary/50 border-border/50" />
          <Button type="submit" variant="outline"><Search className="w-4 h-4 mr-1" />Search</Button>
        </form>
        <ol className="list-decimal pl-5 space-y-1 text-sm text-muted-foreground">{steps.map((s) => <li key={s}>{s}</li>)}</ol>
        <Button variant="outline" onClick={() => window.open(site, '_blank', 'noopener')}><ExternalLink className="w-4 h-4 mr-2" />Open {source}</Button>
      </div>
      <div className="glass rounded-xl p-5 space-y-4">
        <h3 className="font-heading font-semibold">Import downloads into the 3D Library</h3>
        <label
          className="flex flex-col items-center justify-center gap-2 border border-dashed border-border/60 rounded-lg p-6 cursor-pointer hover:bg-secondary/30"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => { e.preventDefault(); pick([...e.dataTransfer.files]); }}
        >
          <Upload className="w-6 h-6 text-muted-foreground" />
          <span className="text-sm">Drop files here or click to choose</span>
          <span className="text-xs text-muted-foreground">.glb .gltf .fbx .obj .usdz .png .jpg .mp4 .mp3</span>
          <input type="file" multiple hidden accept=".glb,.gltf,.fbx,.obj,.usdz,.png,.jpg,.jpeg,.webp,.mp4,.mp3" onChange={(e) => { pick([...e.target.files]); e.target.value = ''; }} />
        </label>
        {files.length > 0 && (
          <div className="space-y-2">
            {files.map((f, i) => (
              <div key={i} className="flex gap-2 items-center">
                <Badge variant="outline" className="uppercase w-12 justify-center">{f.type}</Badge>
                <Input value={f.name} onChange={(e) => setFiles(files.map((x, k) => (k === i ? { ...x, name: e.target.value } : x)))} className="h-8 bg-secondary/50 border-border/50" aria-label="Name" />
                <Button size="sm" variant="ghost" onClick={() => setFiles(files.filter((_, k) => k !== i))}>Remove</Button>
              </div>
            ))}
          </div>
        )}
        <div className="grid sm:grid-cols-2 gap-3">
          <div className="space-y-1"><Label>Category</Label><CategorySelect value={category} onChange={setCategory} /></div>
          <div className="space-y-1"><Label>License</Label><Input value={license} onChange={(e) => setLicense(e.target.value)} placeholder={licenseHint} className="bg-secondary/50 border-border/50" /></div>
        </div>
        <div className="space-y-1"><Label>Item page (optional)</Label><Input value={itemUrl} onChange={(e) => setItemUrl(e.target.value)} placeholder={`${site}…`} className="bg-secondary/50 border-border/50" /></div>
        <Button disabled={!files.length || busy} onClick={addAll}>
          {busy ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Upload className="w-4 h-4 mr-2" />}Add {files.length || ''} to the 3D Library
        </Button>
        <p className="text-xs text-muted-foreground">The license and item page are saved as tags, so you can always check how a file may be used before putting it in a client project.</p>
        <Notice {...msg} />
      </div>
    </div>
  );
}

export default function DesignSources() {
  const [params, setParams] = useSearchParams();
  const tab = params.get('code') || params.get('tab') === 'canva' ? 'canva' : params.get('tab') || 'meshy';
  return (
    <div>
      <PageHeader title="Design Sources" subtitle="Bring models, artwork and media into your 3D Library from Meshy, Canva, Envato Elements and Fab." />
      <Tabs value={tab} onValueChange={(v) => setParams({ tab: v }, { replace: true })}>
        <TabsList className="mb-6">
          <TabsTrigger value="meshy"><Wand2 className="w-4 h-4 mr-1.5" />Meshy AI</TabsTrigger>
          <TabsTrigger value="canva"><Palette className="w-4 h-4 mr-1.5" />Canva</TabsTrigger>
          <TabsTrigger value="envato"><ShoppingBag className="w-4 h-4 mr-1.5" />Envato Elements</TabsTrigger>
          <TabsTrigger value="fab"><Package className="w-4 h-4 mr-1.5" />Fab</TabsTrigger>
        </TabsList>
        <TabsContent value="meshy"><MeshyPanel /></TabsContent>
        <TabsContent value="canva"><CanvaPanel /></TabsContent>
        <TabsContent value="envato">
          <ImportPanel
            source="Envato Elements"
            tag="envato-elements"
            site="https://elements.envato.com/"
            searchUrl={(q) => `https://elements.envato.com/3d/models/${encodeURIComponent(q.trim().toLowerCase().replace(/\s+/g, '-'))}`}
            licenseHint="e.g. Elements license for project X"
            steps={[
              'Search 3D, graphics, video or audio on Envato Elements.',
              'Download the item and license it to the client project you are making.',
              'Unzip the download, then drop the .glb, .fbx, .obj, picture, video or audio files on the right.',
            ]}
          />
        </TabsContent>
        <TabsContent value="fab">
          <ImportPanel
            source="Fab"
            tag="fab"
            site="https://www.fab.com/"
            searchUrl={(q) => `https://www.fab.com/search?q=${encodeURIComponent(q.trim())}`}
            licenseHint="e.g. Fab Standard (Personal)"
            steps={[
              'Search Fab. Look for items that list GLB/glTF or FBX formats, which work on the web.',
              'Add the item to your library, then download it in glTF/GLB or FBX format.',
              'Unzip the download and drop the model files on the right.',
            ]}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
