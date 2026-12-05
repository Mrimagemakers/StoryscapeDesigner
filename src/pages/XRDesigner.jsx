import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  ArrowLeft, Save, Play, Download, Globe, Plus, Trash2, Copy, Move, RotateCw, Maximize2, Loader2, Box, Gamepad2, AppWindow,
  Upload, Crosshair, ExternalLink, Sparkles,
} from 'lucide-react';
import { TEMPLATES, ADDABLE, makeObject, newId } from '@/xrdesigner/templates';
import { ENV_PRESETS, FLOOR_STYLES, runExperience, createWorld } from '@/xrdesigner/runtime';
import * as THREE from 'three';
import { createEditorView } from '@/xrdesigner/editorView';
import { buildExperienceHtml } from '@/xrdesigner/exportHtml';

// WebXR Designer: build 3D/VR websites, games and interactive apps from
// templates and the 3D Library, play them, then export or publish them as
// standalone WebXR pages that work on computers, phones and Meta Quest.

const KIND = {
  site: { label: '3D/VR website', icon: Globe },
  game: { label: 'Game', icon: Gamepad2 },
  app: { label: 'Interactive app', icon: AppWindow },
};
const DRAFT_KEY = 'storyscape-xr-designer-draft-v1';
const MEDIA_TYPES = { model: ['glb', 'gltf', 'fbx', 'obj'], image: ['png'], video: ['mp4'], frame: ['png'], screen: ['mp4', 'png'] };
const MEDIA_LABEL = { model: '3D model', image: 'Image', video: 'Video', frame: 'Picture in the frame', screen: 'Video or picture on the screen' };
const ACTIONS = [
  ['none', 'Nothing'],
  ['link', 'Open a web link'],
  ['info', 'Show information'],
  ['teleport', 'Move the visitor to…'],
  ['collect', 'Collect it (game)'],
  ['hit', 'Score a hit (game)'],
  ['answer', 'Quiz answer (game)'],
];
const DEFAULT_ACTION = { collectible: 'collect', target: 'hit', answer: 'answer', info: 'info', portal: 'link', button: 'link' };
const slug = (s) => (s || 'experience').trim().replace(/[^A-Za-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'experience';

function download(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function Field({ label, children }) {
  return (
    <div className="space-y-1">
      <Label className="text-xs text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}

function NumberRow({ label, value, onChange, step = 0.1 }) {
  return (
    <Field label={label}>
      <div className="grid grid-cols-3 gap-1">
        {['X', 'Y', 'Z'].map((axis, i) => (
          <Input
            key={axis}
            type="number"
            step={step}
            value={value?.[i] ?? 0}
            aria-label={`${label} ${axis}`}
            className="h-8 bg-secondary/50 border-border/50 text-xs px-2"
            onChange={(e) => {
              const next = [...(value || [0, 0, 0])];
              next[i] = Number(e.target.value);
              onChange(next);
            }}
          />
        ))}
      </div>
    </Field>
  );
}

function ColorField({ label, value, onChange }) {
  return (
    <Field label={label}>
      <div className="flex gap-2 items-center">
        <input type="color" value={value || '#ffffff'} onChange={(e) => onChange(e.target.value)} className="w-10 h-8 bg-transparent border-0" />
        <Input value={value || ''} onChange={(e) => onChange(e.target.value)} className="h-8 bg-secondary/50 border-border/50 text-xs" />
      </div>
    </Field>
  );
}

// ─── Media picker: 3D Library, upload, or a web address ──────────────────────
function MediaPicker({ open, onClose, kind, onPick }) {
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(false);
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const types = MEDIA_TYPES[kind] || [];

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    setError('');
    base44.entities.Asset3D.list('-created_date')
      .then((rows) => setAssets((rows || []).filter((a) => a.file_url && types.includes(a.file_type))))
      .catch(() => setError('The 3D Library could not be loaded.'))
      .finally(() => setLoading(false));
  }, [open, kind]); // eslint-disable-line react-hooks/exhaustive-deps

  async function upload(file) {
    if (!file) return;
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    if (!types.includes(ext)) {
      setError(`Choose a ${types.map((t) => `.${t}`).join(', ')} file.`);
      return;
    }
    setBusy(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      await base44.entities.Asset3D.create({
        name: file.name.replace(/\.[^.]+$/, ''),
        file_url,
        file_type: ext,
        category: kind === 'model' ? 'props' : 'logos',
        preview_image_url: ext === 'png' ? file_url : undefined,
        tags: ['xr-designer'],
        file_size: file.size,
      });
      onPick({ url: file_url, fileType: ext, name: file.name.replace(/\.[^.]+$/, '') });
    } catch (e) {
      setError(e.message || 'Upload failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-3xl">
        <DialogHeader><DialogTitle>Choose {kind === 'model' ? 'a 3D model' : kind === 'video' ? 'a video' : kind === 'screen' ? 'a video or picture' : 'a picture'}</DialogTitle></DialogHeader>
        <div className="flex flex-wrap gap-2 items-center">
          <label className="inline-flex items-center gap-2 px-3 py-2 rounded-md border border-border/60 text-sm cursor-pointer hover:bg-secondary/40">
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}Upload {types.map((t) => `.${t}`).join(' ')}
            <input type="file" hidden accept={types.map((t) => `.${t}`).join(',')} onChange={(e) => upload(e.target.files[0])} />
          </label>
          <form className="flex gap-2 flex-1 min-w-[240px]" onSubmit={(e) => { e.preventDefault(); if (/^https:\/\//.test(url)) onPick({ url, fileType: (url.split('?')[0].split('.').pop() || '').toLowerCase() }); }}>
            <Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="or paste an https:// link" className="bg-secondary/50 border-border/50" />
            <Button type="submit" variant="outline">Use link</Button>
          </form>
          {kind === 'model' && (
            <a href={`${import.meta.env.BASE_URL}design-sources`} className="text-sm text-primary inline-flex items-center gap-1"><Sparkles className="w-4 h-4" />Generate with Meshy</a>
          )}
        </div>
        {error && <p className="text-sm text-destructive">{error}</p>}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 max-h-[50vh] overflow-y-auto">
          {loading && <p className="text-sm text-muted-foreground col-span-full">Loading the 3D Library…</p>}
          {!loading && assets.length === 0 && <p className="text-sm text-muted-foreground col-span-full">Nothing of this type in the 3D Library yet.</p>}
          {assets.map((a) => (
            <button key={a.id} className="glass rounded-lg overflow-hidden text-left hover:ring-2 ring-primary" onClick={() => onPick({ url: a.file_url, fileType: a.file_type, name: a.name })}>
              <div className="h-24 bg-secondary/50 flex items-center justify-center">
                {a.preview_image_url ? <img src={a.preview_image_url} alt="" className="w-full h-full object-cover" /> : <Box className="w-8 h-8 text-muted-foreground/40" />}
              </div>
              <div className="p-2">
                <p className="text-xs font-medium truncate">{a.name}</p>
                <p className="text-[10px] text-muted-foreground uppercase">{a.file_type} · {a.category?.replace('_', ' ')}</p>
              </div>
            </button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ─── Properties of the selected object ───────────────────────────────────────
function ObjectPanel({ o, objects, onChange, onPickMedia, onDelete, onDuplicate, onFocus }) {
  const set = (patch) => onChange({ ...o, ...patch });
  const hasColor = !['image', 'video', 'spawn', 'screen'].includes(o.type);
  const hasLabel = ['text', 'portal', 'button', 'answer', 'info', 'neon', 'banner', 'frame'].includes(o.type);
  const hasGlow = ['arch', 'platform', 'counter'].includes(o.type);
  const action = o.action || DEFAULT_ACTION[o.type] || 'none';
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Badge variant="outline" className="capitalize">{o.type}</Badge>
        <div className="flex-1" />
        <Button size="icon" variant="ghost" className="h-7 w-7" title="Look at it" onClick={onFocus}><Crosshair className="w-4 h-4" /></Button>
        {o.type !== 'spawn' && <Button size="icon" variant="ghost" className="h-7 w-7" title="Duplicate" onClick={onDuplicate}><Copy className="w-4 h-4" /></Button>}
        {o.type !== 'spawn' && <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" title="Delete" onClick={onDelete}><Trash2 className="w-4 h-4" /></Button>}
      </div>
      <Field label="Name"><Input value={o.name || ''} onChange={(e) => set({ name: e.target.value })} className="h-8 bg-secondary/50 border-border/50" /></Field>

      {MEDIA_TYPES[o.type] && (
        <Field label={MEDIA_LABEL[o.type]}>
          <Button variant="outline" size="sm" className="w-full justify-start truncate" onClick={() => onPickMedia(o.type)}>
            <Upload className="w-4 h-4 mr-2" />{o.url ? (o.mediaName || 'Change') : 'Choose from the 3D Library'}
          </Button>
          {!o.url && (
            <p className="text-[11px] text-muted-foreground mt-1">
              {o.type === 'model' ? 'A sample sculpture shows until you choose your model.' : 'Sample artwork shows until you choose your own.'}
            </p>
          )}
          {o.url && (
            <button className="text-[11px] text-muted-foreground underline mt-1" onClick={() => onChange({ ...o, url: undefined, fileType: undefined, mediaName: undefined })}>
              Remove and show the sample again
            </button>
          )}
        </Field>
      )}
      {hasLabel && (
        <Field label={o.type === 'text' ? 'Text' : o.type === 'frame' ? 'Caption under the frame' : o.type === 'neon' ? 'Glowing words (empty for a ring)' : 'Label'}>
          <Textarea rows={o.type === 'text' ? 3 : 1} value={o.text || ''} onChange={(e) => set({ text: e.target.value })} className="bg-secondary/50 border-border/50 text-sm" />
        </Field>
      )}
      {o.type === 'text' && (
        <div className="flex items-center justify-between"><Label className="text-sm">Dark panel behind text</Label><Switch checked={!!o.panel} onCheckedChange={(v) => set({ panel: v })} /></div>
      )}
      {hasColor && <ColorField label={o.type === 'frame' ? 'Frame colour' : o.type === 'model' ? 'Sample colour' : 'Colour'} value={o.color} onChange={(v) => set({ color: v })} />}
      {hasGlow && <ColorField label="Glow strip" value={o.glow || '#5be3f0'} onChange={(v) => set({ glow: v })} />}
      {(o.type === 'light' || o.type === 'spotlight') && (
        <Field label={`Brightness ${o.intensity ?? 1}`}>
          <input type="range" min="0.2" max="4" step="0.1" value={o.intensity ?? 1} onChange={(e) => set({ intensity: Number(e.target.value) })} className="w-full" />
        </Field>
      )}

      <NumberRow label="Position (metres)" value={o.position} onChange={(v) => set({ position: v })} />
      <NumberRow label="Rotation (degrees)" value={o.rotation} step={5} onChange={(v) => set({ rotation: v })} />
      <NumberRow label="Size" value={o.scale} onChange={(v) => set({ scale: v.map((x) => Math.max(0.01, x)) })} />

      {!['spawn', 'light', 'spotlight'].includes(o.type) && (
        <>
          <div className="flex items-center justify-between"><Label className="text-sm">Spin slowly</Label><Switch checked={!!o.spin} onCheckedChange={(v) => set({ spin: v })} /></div>
          <div className="flex items-center justify-between"><Label className="text-sm">Float up and down</Label><Switch checked={!!o.bob} onCheckedChange={(v) => set({ bob: v })} /></div>
          <Field label="When a visitor clicks it">
            <Select value={action} onValueChange={(v) => set({ action: v })}>
              <SelectTrigger className="h-8 bg-secondary/50 border-border/50"><SelectValue /></SelectTrigger>
              <SelectContent>{ACTIONS.map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
          {action === 'link' && <Field label="Web link"><Input value={o.link || ''} placeholder="https://" onChange={(e) => set({ link: e.target.value })} className="h-8 bg-secondary/50 border-border/50" /></Field>}
          {['info', 'collect', 'answer', 'link'].includes(action) && (
            <Field label={action === 'answer' ? 'Message after answering' : action === 'collect' ? 'Message when collected (optional)' : action === 'link' ? 'Message if there is no link (optional)' : 'Information to show'}>
              <Textarea rows={3} value={o.info || ''} onChange={(e) => set({ info: e.target.value })} className="bg-secondary/50 border-border/50 text-sm" />
            </Field>
          )}
          {action === 'teleport' && (
            <Field label="Move the visitor to">
              <Select value={o.target || ''} onValueChange={(v) => set({ target: v })}>
                <SelectTrigger className="h-8 bg-secondary/50 border-border/50"><SelectValue placeholder="Choose an object" /></SelectTrigger>
                <SelectContent>{objects.filter((x) => x.id !== o.id).map((x) => <SelectItem key={x.id} value={x.id}>{x.name}</SelectItem>)}</SelectContent>
              </Select>
            </Field>
          )}
          {action === 'answer' && (
            <>
              <Field label="Question group (answers to the same question share it)"><Input value={o.group || 'q1'} onChange={(e) => set({ group: e.target.value })} className="h-8 bg-secondary/50 border-border/50" /></Field>
              <div className="flex items-center justify-between"><Label className="text-sm">This is the correct answer</Label><Switch checked={!!o.correct} onCheckedChange={(v) => set({ correct: v })} /></div>
            </>
          )}
        </>
      )}
      {o.type === 'spawn' && <p className="text-xs text-muted-foreground">Visitors start here, facing the way the green arrow points.</p>}
    </div>
  );
}

// ─── Settings for the whole experience ───────────────────────────────────────
function ScenePanel({ data, onChange }) {
  const set = (patch) => onChange({ ...data, ...patch });
  const env = data.env || {};
  const preset = ENV_PRESETS[env.preset || 'studio'];
  const game = data.game || { mode: 'none' };
  const setEnv = (patch) => set({ env: { ...env, ...patch } });
  const setGame = (patch) => set({ game: { ...game, ...patch } });
  return (
    <div className="space-y-3">
      <Field label="Title"><Input value={data.title || ''} onChange={(e) => set({ title: e.target.value })} className="h-8 bg-secondary/50 border-border/50" /></Field>
      <Field label="Welcome text"><Textarea rows={2} value={data.intro || ''} onChange={(e) => set({ intro: e.target.value })} className="bg-secondary/50 border-border/50 text-sm" /></Field>
      <Field label="Setting">
        <Select value={env.preset || 'studio'} onValueChange={(v) => setEnv({ preset: v, sky: undefined, horizon: undefined, floor: undefined, floorStyle: undefined })}>
          <SelectTrigger className="h-8 bg-secondary/50 border-border/50"><SelectValue /></SelectTrigger>
          <SelectContent>{Object.keys(ENV_PRESETS).map((k) => <SelectItem key={k} value={k} className="capitalize">{k}</SelectItem>)}</SelectContent>
        </Select>
      </Field>
      <ColorField label="Sky" value={env.sky || preset.sky} onChange={(v) => setEnv({ sky: v })} />
      <ColorField label="Horizon" value={env.horizon || preset.horizon || preset.sky} onChange={(v) => setEnv({ horizon: v })} />
      <ColorField label="Floor" value={env.floor || preset.floor} onChange={(v) => setEnv({ floor: v })} />
      <Field label="Floor style">
        <Select value={env.floorStyle || preset.floorStyle || 'plain'} onValueChange={(v) => setEnv({ floorStyle: v })}>
          <SelectTrigger className="h-8 bg-secondary/50 border-border/50"><SelectValue /></SelectTrigger>
          <SelectContent>{FLOOR_STYLES.map((k) => <SelectItem key={k} value={k} className="capitalize">{k}</SelectItem>)}</SelectContent>
        </Select>
      </Field>
      <Field label={`World size: ${env.size || 30} m`}><input type="range" min="10" max="80" step="5" value={env.size || 30} onChange={(e) => setEnv({ size: Number(e.target.value) })} className="w-full" /></Field>
      <div className="flex items-center justify-between"><Label className="text-sm">Fog</Label><Switch checked={!!env.fog} onCheckedChange={(v) => setEnv({ fog: v })} /></div>
      <div className="flex items-center justify-between"><Label className="text-sm">Floor grid</Label><Switch checked={env.grid === true || (env.grid !== false && (env.floorStyle || preset.floorStyle || 'plain') === 'plain')} onCheckedChange={(v) => setEnv({ grid: v })} /></div>
      <Field label={`Walking speed: ${data.player?.speed || 3}`}><input type="range" min="1" max="8" step="0.5" value={data.player?.speed || 3} onChange={(e) => set({ player: { ...data.player, speed: Number(e.target.value) } })} className="w-full" /></Field>

      <div className="pt-2 border-t border-border/40 space-y-3">
        <Field label="Game rules">
          <Select value={game.mode || 'none'} onValueChange={(v) => setGame({ mode: v })}>
            <SelectTrigger className="h-8 bg-secondary/50 border-border/50"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="none">No game (website or app)</SelectItem>
              <SelectItem value="collect">Collect every gem</SelectItem>
              <SelectItem value="targets">Hit targets for points</SelectItem>
              <SelectItem value="quiz">Quiz: answer every question</SelectItem>
            </SelectContent>
          </Select>
        </Field>
        {game.mode && game.mode !== 'none' && (
          <>
            <Field label="Time limit in seconds (0 = none)"><Input type="number" min="0" value={game.time_limit || 0} onChange={(e) => setGame({ time_limit: Number(e.target.value) })} className="h-8 bg-secondary/50 border-border/50" /></Field>
            {game.mode === 'collect' && <Field label="What visitors collect"><Input value={game.item_label || 'Gems'} onChange={(e) => setGame({ item_label: e.target.value })} className="h-8 bg-secondary/50 border-border/50" /></Field>}
            {game.mode === 'targets' && <Field label={`Area the targets jump around in: ${game.area || 8} m`}><input type="range" min="3" max="20" value={game.area || 8} onChange={(e) => setGame({ area: Number(e.target.value) })} className="w-full" /></Field>}
            <Field label="Winning message"><Input value={game.win_text || ''} onChange={(e) => setGame({ win_text: e.target.value })} className="h-8 bg-secondary/50 border-border/50" /></Field>
            {game.mode !== 'targets' && <Field label="Message when time runs out"><Input value={game.lose_text || ''} onChange={(e) => setGame({ lose_text: e.target.value })} className="h-8 bg-secondary/50 border-border/50" /></Field>}
          </>
        )}
      </div>
    </div>
  );
}

// ─── Player overlay ──────────────────────────────────────────────────────────
function Player({ data, onClose }) {
  const ref = useRef(null);
  useEffect(() => {
    const p = runExperience(ref.current, data, { onExit: onClose });
    return () => p.dispose();
  }, [data, onClose]);
  return (
    <div className="fixed inset-0 z-50 bg-black">
      <div ref={ref} className="absolute inset-0" />
      <Button size="sm" variant="secondary" className="absolute bottom-3 left-3 z-10" onClick={onClose}>Back to the designer</Button>
    </div>
  );
}

// ─── Editor ──────────────────────────────────────────────────────────────────
function Editor({ record, onBack, onSaved }) {
  const [data, setData] = useState(record.scene);
  const [kind, setKind] = useState(record.kind);
  const [selected, setSelected] = useState(null);
  const [mode, setMode] = useState('translate');
  const [picker, setPicker] = useState(null);
  const [playing, setPlaying] = useState(false);
  const [status, setStatus] = useState({ text: '' });
  const [busy, setBusy] = useState('');
  const [id, setId] = useState(record.id || null);
  const [publishedUrl, setPublishedUrl] = useState(record.published_url || '');
  const [dirty, setDirty] = useState(!record.id);
  const viewRef = useRef(null);
  const holder = useRef(null);
  const dataRef = useRef(data);
  dataRef.current = data;

  const update = useCallback((next) => {
    setData(next);
    setDirty(true);
  }, []);

  // Keep a draft on this device in case the tab closes before saving.
  useEffect(() => {
    try { window.localStorage.setItem(DRAFT_KEY, JSON.stringify({ id, kind, scene: data, at: Date.now() })); } catch { /* full */ }
  }, [data, id, kind]);

  // The 3D view
  useEffect(() => {
    const view = createEditorView(holder.current, {
      onSelect: (sid) => setSelected(sid),
      onTransform: (oid, t) => {
        setData((d) => ({ ...d, objects: d.objects.map((o) => (o.id === oid ? { ...o, ...t } : o)) }));
        setDirty(true);
      },
    });
    view.setData(dataRef.current);
    viewRef.current = view;
    return () => view.dispose();
  }, []);

  // Rebuild the whole world when the setting changes; otherwise update objects one by one.
  const envKey = JSON.stringify(data.env);
  useEffect(() => {
    viewRef.current?.setData(dataRef.current);
  }, [envKey]);
  useEffect(() => {
    viewRef.current?.syncObjects(data.objects || []);
  }, [data.objects]);
  useEffect(() => {
    viewRef.current?.select(selected);
  }, [selected]);
  useEffect(() => {
    viewRef.current?.setMode(mode);
  }, [mode]);

  const objects = data.objects || [];
  const sel = objects.find((o) => o.id === selected);

  const changeObject = (o) => update({ ...data, objects: objects.map((x) => (x.id === o.id ? o : x)) });
  const addObject = (type) => {
    const at = viewRef.current?.dropPoint() || [0, 0, 0];
    const o = makeObject(type, at);
    update({ ...data, objects: [...objects, o] });
    setSelected(o.id);
    if (MEDIA_TYPES[type]) setPicker({ kind: type, id: o.id });
  };
  const deleteObject = () => {
    update({ ...data, objects: objects.filter((o) => o.id !== selected) });
    setSelected(null);
  };
  const duplicateObject = () => {
    const copy = { ...sel, id: newId(), name: `${sel.name} copy`, position: [sel.position[0] + 1, sel.position[1], sel.position[2]] };
    update({ ...data, objects: [...objects, copy] });
    setSelected(copy.id);
  };

  // Keyboard shortcuts: W move, E turn, R resize, Delete removes.
  useEffect(() => {
    const onKey = (e) => {
      if (/input|textarea|select/i.test(e.target.tagName) || e.target.isContentEditable) return;
      if (e.key === 'w') setMode('translate');
      if (e.key === 'e') setMode('rotate');
      if (e.key === 'r') setMode('scale');
      if ((e.key === 'Delete' || e.key === 'Backspace') && sel && sel.type !== 'spawn') deleteObject();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  async function save({ quiet = false } = {}) {
    setBusy('save');
    try {
      let thumbnail_url = record.thumbnail_url;
      const shot = await viewRef.current?.snapshot();
      if (shot) {
        thumbnail_url = (await base44.integrations.Core.UploadFile({ file: new File([shot], `${slug(data.title)}.jpg`, { type: 'image/jpeg' }) }).catch(() => null))?.file_url || thumbnail_url;
      }
      const payload = { name: data.title || 'Untitled', kind, template: record.template, scene: data, thumbnail_url };
      const row = id ? await base44.entities.XRExperience.update(id, payload) : await base44.entities.XRExperience.create({ ...payload, status: 'draft' });
      const newIdValue = id || row.id;
      setId(newIdValue);
      setDirty(false);
      if (!quiet) setStatus({ text: 'Saved.', tone: 'ok' });
      onSaved?.();
      return newIdValue;
    } catch (e) {
      setStatus({ text: `Could not save: ${e.message}`, tone: 'error' });
      return null;
    } finally {
      setBusy('');
    }
  }

  function exportHtml() {
    download(new Blob([buildExperienceHtml(data)], { type: 'text/html' }), `${slug(data.title)}.html`);
    setStatus({ text: 'Downloaded. Upload the .html file to any web host (GitHub Pages, Netlify, your site) to share it.', tone: 'ok' });
  }

  async function publish() {
    setBusy('publish');
    try {
      const html = buildExperienceHtml(data);
      const { file_url } = await base44.integrations.Core.UploadFile({ file: new File([html], `${slug(data.title)}.html`, { type: 'text/html' }) });
      const savedId = await save({ quiet: true });
      if (savedId) await base44.entities.XRExperience.update(savedId, { published_url: file_url, status: 'published' });
      setPublishedUrl(file_url);
      setStatus({ text: 'Published. Open the link to check it, then share it or turn it into a QR code.', tone: 'ok' });
    } catch (e) {
      setStatus({ text: `Could not publish: ${e.message}`, tone: 'error' });
    } finally {
      setBusy('');
    }
  }

  const groups = useMemo(() => ADDABLE.reduce((m, a) => ({ ...m, [a.group]: [...(m[a.group] || []), a] }), {}), []);
  const closePlayer = useCallback(() => setPlaying(false), []);
  const playData = useMemo(() => (playing ? JSON.parse(JSON.stringify(data)) : null), [playing]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="fixed inset-0 z-40 bg-background flex flex-col font-body">
      <div className="flex items-center gap-2 px-3 h-14 border-b border-border/50 flex-shrink-0">
        <Button size="icon" variant="ghost" onClick={() => (!dirty || window.confirm('Leave without saving your changes?')) && onBack()} title="Back"><ArrowLeft className="w-5 h-5" /></Button>
        <Input value={data.title || ''} onChange={(e) => update({ ...data, title: e.target.value })} className="h-9 w-56 bg-secondary/50 border-border/50 font-heading font-semibold" aria-label="Title" />
        <Select value={kind} onValueChange={(v) => { setKind(v); setDirty(true); }}>
          <SelectTrigger className="h-9 w-44 bg-secondary/50 border-border/50"><SelectValue /></SelectTrigger>
          <SelectContent>{Object.entries(KIND).map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}</SelectContent>
        </Select>
        <div className="flex gap-1 ml-2">
          {[['translate', Move, 'Move (W)'], ['rotate', RotateCw, 'Turn (E)'], ['scale', Maximize2, 'Resize (R)']].map(([m, Icon, t]) => (
            <Button key={m} size="icon" variant={mode === m ? 'default' : 'ghost'} className="h-9 w-9" title={t} onClick={() => setMode(m)}><Icon className="w-4 h-4" /></Button>
          ))}
        </div>
        <div className="flex-1" />
        {status.text && <span className={`text-xs hidden md:inline ${status.tone === 'error' ? 'text-destructive' : 'text-green-400'}`}>{status.text}</span>}
        {publishedUrl && <a href={publishedUrl} target="_blank" rel="noreferrer" className="text-xs text-primary inline-flex items-center gap-1"><ExternalLink className="w-3 h-3" />Live link</a>}
        <Button variant="outline" size="sm" onClick={() => setPlaying(true)}><Play className="w-4 h-4 mr-1" />Play</Button>
        <Button variant="outline" size="sm" onClick={exportHtml}><Download className="w-4 h-4 mr-1" />Export</Button>
        <Button variant="outline" size="sm" disabled={!!busy} onClick={publish}>{busy === 'publish' ? <Loader2 className="w-4 h-4 mr-1 animate-spin" /> : <Globe className="w-4 h-4 mr-1" />}Publish</Button>
        <Button size="sm" disabled={!!busy} onClick={() => save()}>{busy === 'save' ? <Loader2 className="w-4 h-4 mr-1 animate-spin" /> : <Save className="w-4 h-4 mr-1" />}Save{dirty ? '*' : ''}</Button>
      </div>

      <div className="flex flex-1 min-h-0">
        <aside className="w-56 border-r border-border/50 overflow-y-auto p-3 space-y-4 flex-shrink-0">
          {Object.entries(groups).map(([g, items]) => (
            <div key={g} className="space-y-1">
              <p className="text-[11px] uppercase tracking-wide text-muted-foreground">{g}</p>
              <div className="grid grid-cols-2 gap-1">
                {items.map((a) => (
                  <Button key={a.type} variant="outline" size="sm" className="h-8 text-xs justify-start px-2 border-border/50" onClick={() => addObject(a.type)}>
                    <Plus className="w-3 h-3 mr-1" />{a.label}
                  </Button>
                ))}
              </div>
            </div>
          ))}
          <div className="space-y-1">
            <p className="text-[11px] uppercase tracking-wide text-muted-foreground">In this scene</p>
            {objects.map((o) => (
              <button key={o.id} onClick={() => setSelected(o.id)} className={`w-full text-left text-xs px-2 py-1.5 rounded truncate ${o.id === selected ? 'bg-primary/15 text-primary' : 'hover:bg-secondary/50'}`}>
                {o.name}
              </button>
            ))}
          </div>
        </aside>

        <main className="flex-1 relative min-w-0">
          <div ref={holder} className="absolute inset-0" />
          <p className="absolute left-3 bottom-3 text-[11px] text-white/70 pointer-events-none">Drag to orbit · scroll to zoom · right-drag to pan · click an object to select it</p>
        </main>

        <aside className="w-72 border-l border-border/50 overflow-y-auto p-3 flex-shrink-0">
          <p className="font-heading font-semibold text-sm mb-3">{sel ? 'Selected object' : 'Experience settings'}</p>
          {sel ? (
            <>
              <ObjectPanel
                o={sel}
                objects={objects}
                onChange={changeObject}
                onPickMedia={(k) => setPicker({ kind: k, id: sel.id })}
                onDelete={deleteObject}
                onDuplicate={duplicateObject}
                onFocus={() => viewRef.current?.focus(sel.id)}
              />
              <Button variant="ghost" size="sm" className="mt-4 w-full" onClick={() => setSelected(null)}>Experience settings</Button>
            </>
          ) : (
            <ScenePanel data={data} onChange={update} />
          )}
        </aside>
      </div>

      <MediaPicker
        open={!!picker}
        kind={picker?.kind}
        onClose={() => setPicker(null)}
        onPick={({ url, fileType, name }) => {
          const target = objects.find((o) => o.id === picker.id);
          if (target) changeObject({ ...target, url, fileType, mediaName: name || target.mediaName, name: target.name === 'Image' || target.name === 'Video' || target.name === '3D model' ? name || target.name : target.name });
          setPicker(null);
        }}
      />
      {playing && <Player data={playData} onClose={closePlayer} />}
    </div>
  );
}

// ─── Template previews: each template rendered once, from the visitor's start point ──
function useTemplatePreviews(templates) {
  const [shots, setShots] = useState({});
  useEffect(() => {
    let cancelled = false;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    } catch {
      return undefined;
    }
    renderer.setSize(480, 270, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const camera = new THREE.PerspectiveCamera(62, 480 / 270, 0.05, 300);
    (async () => {
      for (const t of templates) {
        if (cancelled) break;
        const data = t.make();
        const world = createWorld(data);
        const spawn = data.objects.find((o) => o.type === 'spawn');
        const p = spawn?.position || [0, 0, 6];
        camera.position.set(p[0], 2.4, p[2] + 1.5);
        camera.rotation.set(-0.16, THREE.MathUtils.degToRad(spawn?.rotation?.[1] || 0), 0, 'YXZ');
        world.update(0.016, 0.5);
        renderer.render(world.scene, camera);
        const url = renderer.domElement.toDataURL('image/jpeg', 0.82);
        world.dispose();
        if (!cancelled) setShots((s) => ({ ...s, [t.id]: url }));
        await new Promise((r) => setTimeout(r, 30));
      }
      renderer.dispose();
    })();
    return () => {
      cancelled = true;
    };
  }, [templates]);
  return shots;
}

// ─── Home: saved experiences and templates ───────────────────────────────────
export default function XRDesigner() {
  const navigate = useNavigate();
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(null);
  const [filter, setFilter] = useState('all');
  const [draft] = useState(() => {
    try { return JSON.parse(window.localStorage.getItem(DRAFT_KEY)); } catch { return null; }
  });

  const [params, setParams] = useSearchParams();
  const refresh = useCallback(() => {
    base44.entities.XRExperience.list('-updated_date')
      .then((rows) => {
        setList(rows || []);
        // Opened from the home screen's Continue list: go straight into that design.
        const want = params.get('open');
        const hit = want && (rows || []).find((r) => r.id === want);
        if (hit) {
          setOpen(hit);
          setParams({}, { replace: true });
        }
      })
      .catch(() => setList([]))
      .finally(() => setLoading(false));
  }, []);
  useEffect(refresh, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Rendered previews of the templates (made once, while the home screen is open).
  const shots = useTemplatePreviews(TEMPLATES);

  if (open) return <Editor key={open.id || open.template + open.key} record={open} onBack={() => { setOpen(null); refresh(); }} onSaved={refresh} />;

  const start = (t) => setOpen({ kind: t.kind, template: t.id, scene: t.make(), key: Date.now() });
  const shown = TEMPLATES.filter((t) => filter === 'all' || t.kind === filter);

  return (
    <div className="min-h-screen bg-background font-body p-4 sm:p-6 max-w-7xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <Button size="icon" variant="ghost" onClick={() => navigate('/')} title="Back to the dashboard"><ArrowLeft className="w-5 h-5" /></Button>
        <div>
          <h1 className="text-2xl font-heading font-bold">WebXR Designer</h1>
          <p className="text-sm text-muted-foreground">Build 3D/VR websites, games and interactive apps that run in the browser, on phones and on Meta Quest.</p>
        </div>
      </div>

      {draft?.scene && !draft.id && (
        <div className="glass rounded-xl p-3 mb-6 flex items-center gap-3">
          <p className="text-sm flex-1">You have an unsaved design: <b>{draft.scene.title}</b></p>
          <Button size="sm" onClick={() => setOpen({ kind: draft.kind, scene: draft.scene, key: 'draft' })}>Open it</Button>
        </div>
      )}

      <h2 className="font-heading font-semibold mb-3">Start something new</h2>
      <div className="flex gap-2 mb-4">
        {[['all', 'All'], ['site', 'Websites'], ['game', 'Games'], ['app', 'Apps']].map(([k, l]) => (
          <Button key={k} size="sm" variant={filter === k ? 'default' : 'outline'} onClick={() => setFilter(k)}>{l}</Button>
        ))}
      </div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
        {shown.map((t) => {
          const Icon = KIND[t.kind].icon;
          return (
            <button key={t.id} onClick={() => start(t)} className="glass rounded-xl overflow-hidden text-left hover:ring-2 ring-primary focus-visible:ring-2 transition-shadow">
              <div className="aspect-video bg-secondary/50">
                {shots[t.id] && <img src={shots[t.id]} alt="" className="w-full h-full object-cover" />}
              </div>
              <div className="p-4">
                <div className="flex items-center gap-2 mb-1.5"><Icon className="w-4 h-4 text-primary" /><span className="text-xs text-muted-foreground">{KIND[t.kind].label}</span></div>
                <p className="font-heading font-semibold">{t.name}</p>
                <p className="text-xs text-muted-foreground mt-1">{t.description}</p>
              </div>
            </button>
          );
        })}
      </div>

      <h2 className="font-heading font-semibold mb-3">Your experiences</h2>
      {loading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : list.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nothing saved yet. Pick a template above to begin.</p>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {list.map((x) => (
            <div key={x.id} className="glass rounded-xl overflow-hidden">
              <button className="block w-full" onClick={() => setOpen(x)}>
                <div className="h-32 bg-secondary/50">{x.thumbnail_url && <img src={x.thumbnail_url} alt="" className="w-full h-full object-cover" />}</div>
              </button>
              <div className="p-3">
                <p className="font-medium text-sm truncate">{x.name}</p>
                <div className="flex items-center gap-2 mt-1">
                  <Badge variant="outline" className="text-[10px]">{KIND[x.kind]?.label || x.kind}</Badge>
                  {x.status === 'published' && <Badge className="text-[10px] bg-green-500/15 text-green-400">Published</Badge>}
                </div>
                <div className="flex gap-2 mt-3">
                  <Button size="sm" variant="outline" className="h-7 text-xs flex-1" onClick={() => setOpen(x)}>Edit</Button>
                  {x.published_url && <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => window.open(x.published_url, '_blank', 'noopener')}><ExternalLink className="w-3 h-3" /></Button>}
                  <Button size="sm" variant="outline" className="h-7 text-xs text-destructive" onClick={async () => {
                    if (!window.confirm(`Delete "${x.name}"?`)) return;
                    await base44.entities.XRExperience.delete(x.id).catch(() => {});
                    refresh();
                  }}><Trash2 className="w-3 h-3" /></Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
