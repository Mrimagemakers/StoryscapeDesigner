import React, { useState, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, Download, Sparkles, Upload, RefreshCw, Image, BookOpen } from 'lucide-react';
import { toast } from 'sonner';

const GENRES = ['Romance', 'Thriller', 'Fantasy', 'Sci-Fi', 'Mystery', 'Horror', 'Biography', 'Self-Help', 'Children', 'Literary Fiction', 'History', 'Cookbook'];
const STYLES = ['Cinematic', 'Illustrated', 'Minimalist', 'Vintage', 'Bold Typography', 'Painterly', 'Dark & Moody', 'Bright & Colorful', 'Photographic', 'Abstract'];
const FONTS = ['Serif Elegant', 'Bold Sans', 'Script Handwritten', 'Condensed Modern', 'Vintage Slab', 'Clean Minimal'];

const COLOR_PALETTES = [
  { name: 'Midnight', colors: ['#0a0a1a', '#1a1a3e', '#4a4aff', '#ffffff'] },
  { name: 'Crimson', colors: ['#1a0000', '#8b0000', '#dc143c', '#fff0f0'] },
  { name: 'Forest', colors: ['#0a1a0a', '#1a4a1a', '#2d8a2d', '#f0fff0'] },
  { name: 'Gold', colors: ['#1a1200', '#5a4000', '#d4a017', '#fffdf0'] },
  { name: 'Ocean', colors: ['#00050f', '#003366', '#0099cc', '#e0f7ff'] },
  { name: 'Rose', colors: ['#1a000a', '#660033', '#ff3399', '#fff0f5'] },
];

const COVER_TEMPLATES = [
  { id: 'split', name: 'Split Layout', desc: 'Image top, title bottom', icon: '▬' },
  { id: 'fullbleed', name: 'Full Bleed', desc: 'Image fills entire cover', icon: '◼' },
  { id: 'center', name: 'Centered Title', desc: 'Title dominates with texture', icon: '◈' },
  { id: 'left', name: 'Left Strip', desc: 'Vertical image strip with text', icon: '▐' },
  { id: 'overlay', name: 'Dark Overlay', desc: 'Moody image with text overlay', icon: '◧' },
  { id: 'frame', name: 'Framed', desc: 'Elegant border frame style', icon: '⊡' },
];

export default function BookCoverCreator() {
  const [form, setForm] = useState({
    title: '', subtitle: '', author: '', genre: 'Romance', style: 'Cinematic',
    font: 'Serif Elegant', palette: COLOR_PALETTES[0], template: 'split',
  });
  const [coverImage, setCoverImage] = useState(null);
  const [uploadedBg, setUploadedBg] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef();

  const handleUpload = async (file) => {
    setUploading(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      setUploadedBg(file_url);
      toast.success('Background image uploaded');
    } catch (e) { toast.error('Upload failed: ' + e.message); }
    finally { setUploading(false); }
  };

  const generateCover = async () => {
    if (!form.title) { toast.error('Please enter a book title'); return; }
    setGenerating(true);
    try {
      const prompt = `Professional book cover for "${form.title}"${form.subtitle ? `, subtitle: "${form.subtitle}"` : ''} by ${form.author || 'Unknown Author'}. Genre: ${form.genre}. Style: ${form.style}. ${form.template === 'fullbleed' ? 'Full bleed dramatic imagery.' : form.template === 'center' ? 'Large centered bold title text dominant.' : form.template === 'overlay' ? 'Dark atmospheric overlay with text.' : form.template === 'frame' ? 'Elegant ornate frame border design.' : 'Split composition with image and title area.'} Color palette: ${form.palette.name} tones (${form.palette.colors.join(', ')}). High-quality professional publishing standard. No actual text rendered in image.`;
      const { url } = await base44.integrations.Core.GenerateImage({ prompt, existing_image_urls: uploadedBg ? [uploadedBg] : undefined });
      setCoverImage(url);
      toast.success('Cover generated!');
    } catch (e) { toast.error('Generation failed: ' + e.message); }
    finally { setGenerating(false); }
  };

  const downloadCover = () => {
    if (!coverImage) return;
    const a = document.createElement('a');
    a.href = coverImage; a.download = `${form.title || 'book-cover'}.png`; a.click();
  };

  const palette = form.palette;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Controls */}
      <div className="space-y-5">
        <div className="glass rounded-xl p-5 space-y-4">
          <h3 className="font-heading font-semibold text-foreground text-sm flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-primary" /> Book Details
          </h3>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Title *</Label>
              <Input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })}
                placeholder="The Great Adventure" className="bg-secondary/50 border-border/50" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Subtitle</Label>
              <Input value={form.subtitle} onChange={e => setForm({ ...form, subtitle: e.target.value })}
                placeholder="An Epic Journey" className="bg-secondary/50 border-border/50" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Author Name</Label>
              <Input value={form.author} onChange={e => setForm({ ...form, author: e.target.value })}
                placeholder="Jane Smith" className="bg-secondary/50 border-border/50" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Genre</Label>
                <Select value={form.genre} onValueChange={v => setForm({ ...form, genre: v })}>
                  <SelectTrigger className="bg-secondary/50 border-border/50 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>{GENRES.map(g => <SelectItem key={g} value={g}>{g}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Art Style</Label>
                <Select value={form.style} onValueChange={v => setForm({ ...form, style: v })}>
                  <SelectTrigger className="bg-secondary/50 border-border/50 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>{STYLES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
          </div>
        </div>

        {/* Templates */}
        <div className="glass rounded-xl p-5 space-y-3">
          <h3 className="font-heading font-semibold text-foreground text-sm">Layout Template</h3>
          <div className="grid grid-cols-3 gap-2">
            {COVER_TEMPLATES.map(t => (
              <button key={t.id} onClick={() => setForm({ ...form, template: t.id })}
                className={`p-2.5 rounded-lg border text-center transition-all ${form.template === t.id ? 'border-primary bg-primary/10 text-primary' : 'border-border/50 bg-secondary/30 text-muted-foreground hover:border-primary/40'}`}>
                <div className="text-lg mb-1">{t.icon}</div>
                <div className="text-[10px] font-medium">{t.name}</div>
                <div className="text-[9px] opacity-70 mt-0.5">{t.desc}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Color Palettes */}
        <div className="glass rounded-xl p-5 space-y-3">
          <h3 className="font-heading font-semibold text-foreground text-sm">Color Palette</h3>
          <div className="grid grid-cols-3 gap-2">
            {COLOR_PALETTES.map(p => (
              <button key={p.name} onClick={() => setForm({ ...form, palette: p })}
                className={`p-2 rounded-lg border transition-all ${JSON.stringify(form.palette) === JSON.stringify(p) ? 'border-primary' : 'border-border/50 hover:border-primary/40'}`}>
                <div className="flex gap-0.5 mb-1.5 rounded overflow-hidden h-4">
                  {p.colors.map((c, i) => <div key={i} className="flex-1" style={{ background: c }} />)}
                </div>
                <div className="text-[10px] text-muted-foreground">{p.name}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Background upload */}
        <div className="glass rounded-xl p-5 space-y-3">
          <h3 className="font-heading font-semibold text-foreground text-sm">Custom Background (optional)</h3>
          <label className={`flex items-center justify-center gap-2 h-16 rounded-lg border border-dashed border-border/50 bg-secondary/20 cursor-pointer hover:bg-secondary/40 transition-colors ${uploading ? 'pointer-events-none opacity-60' : ''}`}>
            {uploading ? <><Loader2 className="w-4 h-4 animate-spin text-primary" /><span className="text-xs text-primary">Uploading…</span></> :
              uploadedBg ? <><Image className="w-4 h-4 text-primary" /><span className="text-xs text-primary">Background set — click to change</span></> :
                <><Upload className="w-4 h-4 text-muted-foreground" /><span className="text-xs text-muted-foreground">Upload your own background image</span></>}
            <input type="file" accept="image/*" className="hidden" ref={fileRef} onChange={e => e.target.files[0] && handleUpload(e.target.files[0])} />
          </label>
        </div>

        <div className="flex gap-3">
          <Button onClick={generateCover} disabled={generating || !form.title} className="flex-1 bg-primary text-primary-foreground">
            {generating ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Generating…</> : <><Sparkles className="w-4 h-4 mr-2" />Generate Cover</>}
          </Button>
          {coverImage && (
            <Button onClick={() => { setCoverImage(null); generateCover(); }} variant="outline" className="border-border/50">
              <RefreshCw className="w-4 h-4" />
            </Button>
          )}
        </div>
      </div>

      {/* Preview */}
      <div className="space-y-4">
        <div className="glass rounded-xl p-5">
          <h3 className="font-heading font-semibold text-foreground text-sm mb-4">Cover Preview</h3>
          {coverImage ? (
            <div className="space-y-4">
              <div className="relative rounded-lg overflow-hidden shadow-2xl mx-auto" style={{ maxWidth: 280 }}>
                <img src={coverImage} alt="Generated book cover" className="w-full" />
                {/* Overlay text preview */}
                <div className="absolute inset-0 flex flex-col justify-end p-4"
                  style={{ background: 'linear-gradient(to top, rgba(0,0,0,0.7) 0%, transparent 60%)' }}>
                  {form.subtitle && <p className="text-white/80 text-xs mb-1 text-center">{form.subtitle}</p>}
                  <h2 className="text-white font-bold text-lg text-center leading-tight drop-shadow-lg">{form.title}</h2>
                  {form.author && <p className="text-white/70 text-xs text-center mt-1">{form.author}</p>}
                </div>
              </div>
              <Button onClick={downloadCover} variant="outline" className="w-full border-primary/40 text-primary hover:bg-primary/10">
                <Download className="w-4 h-4 mr-2" /> Download Cover
              </Button>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-72 rounded-lg border border-dashed border-border/40 bg-secondary/20 text-center px-6">
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mb-3">
                <BookOpen className="w-6 h-6 text-primary/60" />
              </div>
              <p className="text-sm text-muted-foreground font-medium">Your cover will appear here</p>
              <p className="text-xs text-muted-foreground/60 mt-1">Fill in the book details and click Generate</p>
            </div>
          )}
        </div>

        {/* Spine + Back preview */}
        {coverImage && (
          <div className="glass rounded-xl p-5 space-y-3">
            <h3 className="font-heading font-semibold text-foreground text-xs uppercase tracking-wider">Book Mockup</h3>
            <div className="flex gap-2 items-stretch justify-center">
              {/* Spine */}
              <div className="w-8 rounded-l-sm flex items-center justify-center text-[8px] writing-mode-vertical font-bold"
                style={{ background: palette.colors[1], color: palette.colors[3], writingMode: 'vertical-rl', padding: '8px 4px' }}>
                {form.title}
              </div>
              {/* Front */}
              <div className="w-32 h-44 rounded-r-sm overflow-hidden shadow-xl relative flex-shrink-0">
                <img src={coverImage} alt="" className="w-full h-full object-cover" />
                <div className="absolute inset-0 flex flex-col justify-end p-2"
                  style={{ background: 'linear-gradient(to top, rgba(0,0,0,0.65) 0%, transparent 55%)' }}>
                  <p className="text-white font-bold text-[9px] text-center leading-tight">{form.title}</p>
                  {form.author && <p className="text-white/70 text-[7px] text-center">{form.author}</p>}
                </div>
              </div>
              {/* Back */}
              <div className="w-28 h-44 rounded-sm flex flex-col p-2 gap-1 flex-shrink-0"
                style={{ background: palette.colors[0], border: `1px solid ${palette.colors[1]}` }}>
                <div className="text-[7px] leading-relaxed flex-1" style={{ color: palette.colors[3] + 'cc' }}>
                  A captivating {form.genre?.toLowerCase()} that will keep you turning pages late into the night. {form.subtitle && `"${form.subtitle}"`}
                </div>
                <div className="border-t border-white/10 pt-1">
                  <div className="text-[6px]" style={{ color: palette.colors[2] }}>{form.author || 'Author Name'}</div>
                  <div className="mt-1 w-12 h-4 rounded-sm" style={{ background: palette.colors[1] }} />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}