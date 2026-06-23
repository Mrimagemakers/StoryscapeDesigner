import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Loader2, Sparkles, Download, ExternalLink, Newspaper, BookOpen, Copy, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import ReactMarkdown from 'react-markdown';
import MagazineTemplateGallery, { MAGAZINE_TEMPLATES } from '@/components/book/MagazineTemplateGallery';

const PUB_TYPES = [
  { id: 'newspaper', label: 'Newspaper', icon: '📰', desc: 'Front page, headlines, columns, editorial' },
  { id: 'magazine', label: 'Magazine', icon: '📖', desc: 'Feature articles, layouts, editorial pieces' },
  { id: 'newsletter', label: 'Newsletter', icon: '📧', desc: 'Email newsletter with sections and CTAs' },
  { id: 'press_release', label: 'Press Release', icon: '📢', desc: 'Official announcement in AP style' },
  { id: 'zine', label: 'Zine / Chapbook', icon: '📑', desc: 'Independent DIY publication' },
];

const MAGAZINE_NICHES = ['Fashion', 'Tech', 'Travel', 'Food & Cooking', 'Business', 'Health', 'Arts & Culture', 'Sports', 'Science', 'Lifestyle', 'Politics', 'Entertainment'];
const NEWSPAPER_SECTIONS = ['Breaking News', 'World', 'Business', 'Technology', 'Sports', 'Entertainment', 'Opinion', 'Classifieds'];

const EXTERNAL_TOOLS = [
  {
    name: 'Prenly',
    url: 'https://prenly.com',
    desc: 'Digital publishing platform — create interactive digital magazines and newspapers with page-flip viewer.',
    icon: '📱',
    category: 'Digital Publishing',
    free: true,
  },
  {
    name: 'Vev Design',
    url: 'https://vev.design',
    desc: 'No-code web design platform for editorial content, digital magazines and interactive visual stories.',
    icon: '🎨',
    category: 'Design Platform',
    free: true,
  },
  {
    name: 'Blurb',
    url: 'https://blurb.com',
    desc: 'Professional book, magazine and photo book printing on demand. PDF upload or use BookWright tool.',
    icon: '🖨️',
    category: 'Print on Demand',
    free: false,
  },
  {
    name: 'Canva Magazines',
    url: 'https://canva.com/create/magazines/',
    desc: 'Drag-and-drop magazine design with thousands of professional templates. Free tier available.',
    icon: '🖼️',
    category: 'Design Tool',
    free: true,
  },
  {
    name: 'Joomag',
    url: 'https://joomag.com',
    desc: 'Create, publish and distribute digital magazines and catalogs with analytics and embed options.',
    icon: '📊',
    category: 'Digital Magazine',
    free: true,
  },
  {
    name: 'Issuu',
    url: 'https://issuu.com',
    desc: 'Publish and distribute your magazine or newspaper digitally with a beautiful page-flip experience.',
    icon: '📚',
    category: 'Digital Distribution',
    free: true,
  },
];

const NEWSPAPER_LAYOUTS = ['Broadsheet Classic', 'Tabloid Modern', 'Digital First', 'Retro Letterpress'];
const MAGAZINE_LAYOUTS = ['Vogue-style', 'Long-form Editorial', 'Tech/Minimal', 'Lifestyle Bright', 'News Weekly'];

export default function PublicationGenerator() {
  const [pubType, setPubType] = useState('newspaper');
  const [form, setForm] = useState({
    pubName: '', topic: '', niche: 'Tech', section: 'Breaking News',
    layout: 'Broadsheet Classic', edition: '', tagline: '', targetAudience: '',
    numArticles: '3', tone: 'authoritative',
  });
  const [generating, setGenerating] = useState(false);
  const [result, setResult] = useState('');
  const [coverImage, setCoverImage] = useState(null);
  const [generatingImage, setGeneratingImage] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState(null);

  const applyTemplate = (tpl) => {
    setSelectedTemplate(tpl.id);
    setForm(prev => ({
      ...prev,
      niche: tpl.niche,
      layout: tpl.layout,
      tone: tpl.tone,
    }));
    // Auto-switch to magazine type if not already
    if (pubType !== 'magazine') {
      setPubType('magazine');
      setResult('');
      setCoverImage(null);
    }
    toast.success(`"${tpl.name}" template applied`);
  };

  const generate = async () => {
    if (!form.pubName || !form.topic) { toast.error('Enter publication name and topic'); return; }
    setGenerating(true);
    try {
      let prompt = '';
      if (pubType === 'newspaper') {
        prompt = `Create a professional newspaper front page for "${form.pubName}" newspaper. 
Topic/Theme: ${form.topic}. Section: ${form.section}. Layout style: ${form.layout}. ${form.tagline ? `Tagline: "${form.tagline}".` : ''} ${form.edition ? `Edition: ${form.edition}.` : ''}
Generate ${form.numArticles} full news articles with:
- A compelling main headline (front page lead story with 3-4 paragraphs)
- ${parseInt(form.numArticles)-1} secondary stories with headlines and 2-paragraph summaries
- An editorial/opinion piece
- A classifieds or brief notices section
- Weather and index (mock data)
Format in proper newspaper AP style. Tone: ${form.tone}. Target audience: ${form.targetAudience || 'general public'}.
Use markdown with ## for headlines, **bold** for bylines, and proper paragraph spacing.`;
      } else if (pubType === 'magazine') {
        const tpl = MAGAZINE_TEMPLATES.find(t => t.id === selectedTemplate);
        const tplContext = tpl ? `
DESIGN TEMPLATE: "${tpl.name}" — ${tpl.desc}
TYPOGRAPHY: ${tpl.typography}
VISUAL FEATURES: ${tpl.features.join(', ')}
WRITING STYLE GUIDE: ${tpl.promptGuide}` : '';
        prompt = `Create a professional magazine issue for "${form.pubName}" in the ${form.niche} niche.
Topic/Theme: ${form.topic}. Layout: ${form.layout}. ${form.tagline ? `Tagline: "${form.tagline}".` : ''}${tplContext}
Generate a full magazine issue with:
- Table of Contents
- Editor's Letter
- ${form.numArticles} feature articles (each 300-400 words) with subheadings
- A profile/interview piece
- Product/resource recommendations
- Letters from readers (mock)
Tone: ${form.tone}. Target audience: ${form.targetAudience || 'general readers'}.
Use markdown formatting with ## for article titles, ### for subheadings.`;
      } else if (pubType === 'newsletter') {
        prompt = `Create a professional email newsletter for "${form.pubName}".
Topic: ${form.topic}. Niche: ${form.niche}. ${form.tagline ? `Tagline: "${form.tagline}".` : ''}
Include:
- Subject line and preview text
- Welcome/intro from editor
- ${form.numArticles} curated sections with summaries and "Read more" CTAs
- Tips or quick takeaways section
- Upcoming events (mock)
- Footer with social links
Tone: ${form.tone}. Target audience: ${form.targetAudience || 'subscribers'}.`;
      } else if (pubType === 'press_release') {
        prompt = `Write a professional press release for: ${form.topic}.
Publication: ${form.pubName}. ${form.tagline ? `Tagline: "${form.tagline}".` : ''}
Format in proper AP style:
- FOR IMMEDIATE RELEASE header
- City, Date dateline
- Compelling headline and subheadline
- 5-6 paragraphs (inverted pyramid)
- Executive quote
- Boilerplate about the company
- ### END ### footer
- Media contact info (placeholder)
Tone: authoritative and professional.`;
      } else {
        prompt = `Create a zine/chapbook for "${form.pubName}".
Theme: ${form.topic}. ${form.tagline ? `Tagline: "${form.tagline}".` : ''}
Include:
- Cover page text
- Introduction/manifesto
- ${form.numArticles} pieces (poems, short essays, or fiction excerpts)
- Contributor bio (mock)
- Back matter
Tone: ${form.tone}. DIY, independent publishing aesthetic.`;
      }

      const text = await base44.integrations.Core.InvokeLLM({ prompt, model: 'claude_sonnet_4_6' });
      setResult(text);
      toast.success('Publication generated!');
    } catch (e) { toast.error('Generation failed: ' + e.message); }
    finally { setGenerating(false); }
  };

  const generateCoverImage = async () => {
    if (!form.pubName || !form.topic) { toast.error('Enter publication name and topic first'); return; }
    setGeneratingImage(true);
    try {
      const tpl = MAGAZINE_TEMPLATES.find(t => t.id === selectedTemplate);
      const prompt = pubType === 'newspaper'
        ? `Professional newspaper front page design for "${form.pubName}" newspaper. ${form.layout} layout. Topic: ${form.topic}. Realistic newspaper typography, columns, masthead, professional journalism aesthetic. No real text visible, just the design layout.`
        : tpl
          ? `${tpl.imageStyle}. Magazine name: "${form.pubName}". Theme: ${form.topic}. Professional editorial magazine cover design. No readable text needed.`
          : `Professional magazine cover for "${form.pubName}" ${form.niche} magazine. ${form.layout} layout. Theme: ${form.topic}. Glossy magazine cover with strong visual imagery, professional editorial design. No readable text needed.`;
      const { url } = await base44.integrations.Core.GenerateImage({ prompt });
      setCoverImage(url);
      toast.success('Cover image generated!');
    } catch (e) { toast.error('Image generation failed: ' + e.message); }
    finally { setGeneratingImage(false); }
  };

  const downloadResult = () => {
    const blob = new Blob([result], { type: 'text/plain' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = `${form.pubName || 'publication'}-${pubType}.txt`; a.click();
  };

  const copyResult = () => { navigator.clipboard.writeText(result); toast.success('Copied!'); };

  const currentPub = PUB_TYPES.find(p => p.id === pubType);

  return (
    <div className="space-y-6">
      {/* Type selector */}
      <div className="flex gap-3 flex-wrap">
        {PUB_TYPES.map(p => (
          <button key={p.id} onClick={() => { setPubType(p.id); setResult(''); setCoverImage(null); }}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border transition-all text-sm font-medium ${pubType === p.id ? 'border-primary bg-primary/15 text-primary' : 'border-border/50 bg-secondary/30 text-muted-foreground hover:border-primary/40'}`}>
            <span>{p.icon}</span>{p.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Form */}
        <div className="lg:col-span-1 space-y-4">
          {pubType === 'magazine' && (
            <MagazineTemplateGallery selectedTemplate={selectedTemplate} onSelect={applyTemplate} />
          )}
          <div className="glass rounded-xl p-5 space-y-4">
            <h3 className="font-heading font-semibold text-sm text-foreground flex items-center gap-2">
              <span>{currentPub?.icon}</span> {currentPub?.label} Settings
            </h3>
            <p className="text-xs text-muted-foreground -mt-2">{currentPub?.desc}</p>

            <div className="space-y-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Publication Name *</Label>
                <Input value={form.pubName} onChange={e => setForm({ ...form, pubName: e.target.value })}
                  placeholder={pubType === 'newspaper' ? 'The Daily Chronicle' : pubType === 'magazine' ? 'Vogue Tech' : 'My Newsletter'}
                  className="bg-secondary/50 border-border/50 text-xs" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Topic / Theme *</Label>
                <Textarea value={form.topic} onChange={e => setForm({ ...form, topic: e.target.value })}
                  placeholder={pubType === 'newspaper' ? 'City council election results and downtown development controversy' : 'The future of AI in creative industries'}
                  className="bg-secondary/50 border-border/50 text-xs h-16 resize-none" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Tagline</Label>
                <Input value={form.tagline} onChange={e => setForm({ ...form, tagline: e.target.value })}
                  placeholder="All the news fit to print"
                  className="bg-secondary/50 border-border/50 text-xs" />
              </div>

              {(pubType === 'magazine' || pubType === 'newsletter' || pubType === 'zine') && (
                <div className="space-y-1.5">
                  <Label className="text-xs">Niche</Label>
                  <Select value={form.niche} onValueChange={v => setForm({ ...form, niche: v })}>
                    <SelectTrigger className="bg-secondary/50 border-border/50 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>{MAGAZINE_NICHES.map(n => <SelectItem key={n} value={n}>{n}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              )}

              {pubType === 'newspaper' && (
                <>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Section</Label>
                    <Select value={form.section} onValueChange={v => setForm({ ...form, section: v })}>
                      <SelectTrigger className="bg-secondary/50 border-border/50 text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>{NEWSPAPER_SECTIONS.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Layout Style</Label>
                    <Select value={form.layout} onValueChange={v => setForm({ ...form, layout: v })}>
                      <SelectTrigger className="bg-secondary/50 border-border/50 text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>{NEWSPAPER_LAYOUTS.map(l => <SelectItem key={l} value={l}>{l}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Edition / Date</Label>
                    <Input value={form.edition} onChange={e => setForm({ ...form, edition: e.target.value })}
                      placeholder="Vol. 12, No. 45 — June 21, 2026" className="bg-secondary/50 border-border/50 text-xs" />
                  </div>
                </>
              )}

              {pubType === 'magazine' && (
                <div className="space-y-1.5">
                  <Label className="text-xs">Layout Style</Label>
                  <Select value={form.layout} onValueChange={v => setForm({ ...form, layout: v })}>
                    <SelectTrigger className="bg-secondary/50 border-border/50 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>{MAGAZINE_LAYOUTS.map(l => <SelectItem key={l} value={l}>{l}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs">Tone</Label>
                  <Select value={form.tone} onValueChange={v => setForm({ ...form, tone: v })}>
                    <SelectTrigger className="bg-secondary/50 border-border/50 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {['authoritative', 'conversational', 'academic', 'tabloid', 'satirical', 'uplifting', 'investigative', 'neutral'].map(t => (
                        <SelectItem key={t} value={t} className="capitalize">{t}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                {pubType !== 'press_release' && (
                  <div className="space-y-1.5">
                    <Label className="text-xs">Articles</Label>
                    <Select value={form.numArticles} onValueChange={v => setForm({ ...form, numArticles: v })}>
                      <SelectTrigger className="bg-secondary/50 border-border/50 text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {['2', '3', '4', '5', '6'].map(n => <SelectItem key={n} value={n}>{n} articles</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs">Target Audience</Label>
                <Input value={form.targetAudience} onChange={e => setForm({ ...form, targetAudience: e.target.value })}
                  placeholder="Young professionals, tech enthusiasts…" className="bg-secondary/50 border-border/50 text-xs" />
              </div>
            </div>

            <div className="space-y-2">
              <Button onClick={generate} disabled={generating || !form.pubName || !form.topic} className="w-full bg-primary text-primary-foreground">
                {generating ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Generating…</> : <><Sparkles className="w-4 h-4 mr-2" />Generate {currentPub?.label}</>}
              </Button>
              {(pubType === 'newspaper' || pubType === 'magazine') && (
                <Button onClick={generateCoverImage} disabled={generatingImage} variant="outline" className="w-full border-primary/40 text-primary hover:bg-primary/10 text-xs">
                  {generatingImage ? <><Loader2 className="w-3 h-3 mr-2 animate-spin" />Generating cover…</> : <><RefreshCw className="w-3 h-3 mr-1" />Generate Cover Image</>}
                </Button>
              )}
            </div>
          </div>

          {/* External Tools */}
          <div className="glass rounded-xl p-4 space-y-3">
            <h3 className="font-heading font-semibold text-xs text-foreground uppercase tracking-wider">
              🔗 Professional Publishing Tools
            </h3>
            <div className="space-y-2">
              {EXTERNAL_TOOLS.map(tool => (
                <a key={tool.name} href={tool.url} target="_blank" rel="noopener noreferrer"
                  className="flex items-center gap-3 p-2.5 rounded-lg bg-secondary/30 border border-border/40 hover:border-primary/40 hover:bg-secondary/50 transition-all group">
                  <span className="text-base">{tool.icon}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-semibold text-foreground">{tool.name}</span>
                      {tool.free && <Badge className="text-[8px] px-1.5 py-0 bg-primary/15 text-primary border-0">FREE</Badge>}
                    </div>
                    <p className="text-[9px] text-muted-foreground leading-tight mt-0.5 line-clamp-2">{tool.desc}</p>
                  </div>
                  <ExternalLink className="w-3 h-3 text-muted-foreground/40 group-hover:text-primary transition-colors flex-shrink-0" />
                </a>
              ))}
            </div>
          </div>
        </div>

        {/* Output */}
        <div className="lg:col-span-2 space-y-4">
          {/* Cover image */}
          {(generatingImage || coverImage) && (
            <div className="glass rounded-xl p-5">
              <h3 className="font-heading font-semibold text-xs text-foreground uppercase tracking-wider mb-3">
                {pubType === 'newspaper' ? '📰 Front Page Visual' : '📖 Magazine Cover'}
              </h3>
              {generatingImage ? (
                <div className="flex items-center justify-center h-48 rounded-lg bg-secondary/20">
                  <Loader2 className="w-6 h-6 animate-spin text-primary" />
                </div>
              ) : coverImage && (
                <div className="rounded-lg overflow-hidden" style={{ maxHeight: 300 }}>
                  <img src={coverImage} alt="Publication cover" className="w-full object-cover" />
                </div>
              )}
            </div>
          )}

          {/* Generated text */}
          {(generating || result) && (
            <div className="glass rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <h3 className="font-heading font-semibold text-sm text-foreground flex items-center gap-2">
                  {currentPub?.icon} {form.pubName || currentPub?.label}
                  {form.edition && <span className="text-xs text-muted-foreground font-normal">— {form.edition}</span>}
                </h3>
                {result && (
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" className="h-7 text-xs border-border/50" onClick={copyResult}>
                      <Copy className="w-3 h-3 mr-1" /> Copy
                    </Button>
                    <Button size="sm" variant="outline" className="h-7 text-xs border-border/50" onClick={downloadResult}>
                      <Download className="w-3 h-3 mr-1" /> Download
                    </Button>
                  </div>
                )}
              </div>
              {generating ? (
                <div className="flex items-center gap-3 py-12 justify-center">
                  <Loader2 className="w-5 h-5 animate-spin text-primary" />
                  <span className="text-sm text-muted-foreground">Writing your {currentPub?.label?.toLowerCase()}…</span>
                </div>
              ) : (
                <div className="prose prose-sm prose-invert max-w-none text-sm text-foreground/90 leading-relaxed max-h-[600px] overflow-y-auto p-1">
                  <ReactMarkdown>{result}</ReactMarkdown>
                </div>
              )}
            </div>
          )}

          {!generating && !result && !generatingImage && !coverImage && (
            <div className="glass rounded-xl p-10 flex flex-col items-center justify-center text-center gap-3">
              <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center">
                <Newspaper className="w-7 h-7 text-primary/60" />
              </div>
              <div>
                <p className="font-heading font-semibold text-foreground">Ready to publish</p>
                <p className="text-xs text-muted-foreground mt-1">Configure your {currentPub?.label?.toLowerCase()} settings and click Generate</p>
              </div>
              <div className="flex flex-wrap gap-2 justify-center mt-2">
                {EXTERNAL_TOOLS.slice(0,3).map(t => (
                  <a key={t.name} href={t.url} target="_blank" rel="noopener noreferrer"
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-secondary/50 border border-border/40 text-xs text-muted-foreground hover:text-primary hover:border-primary/40 transition-all">
                    {t.icon} {t.name} <ExternalLink className="w-2.5 h-2.5" />
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}