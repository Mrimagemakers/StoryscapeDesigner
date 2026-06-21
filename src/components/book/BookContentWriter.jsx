import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Loader2, Sparkles, Copy, Download, Plus, ChevronRight, BookOpen, Mic, PenTool } from 'lucide-react';
import { toast } from 'sonner';
import ReactMarkdown from 'react-markdown';

const WRITING_MODES = [
  { id: 'voice_raw', label: 'Write with Voice', desc: 'Transcribe exactly as you say it', icon: '🎙️', pro: false },
  { id: 'professional', label: 'Professional Text', desc: 'Refine and format with a professional touch', icon: '✒️', pro: false },
  { id: 'travel_journal', label: 'Travel Journal', desc: 'Narrate your adventures and discoveries', icon: '✈️', pro: false },
  { id: 'personal_journal', label: 'Personal Journal', desc: 'Transcribe daily life with authenticity', icon: '📔', pro: false },
  { id: 'reflections', label: 'Reflections', desc: 'Transform deep thoughts into captivating stories', icon: '🪞', pro: false },
  { id: 'recipes', label: 'Recipes', desc: 'Expert cooking and cookbook text editing', icon: '🍳', pro: false },
  { id: 'narrative', label: 'Narrative Starter', desc: 'An introductory paragraph as a story starting point', icon: '📖', pro: false },
  { id: 'anecdotes', label: 'Anecdotes', desc: 'Turn your anecdotes into unique chapters', icon: '💬', pro: false },
  { id: 'novel_chapter', label: 'Novel Chapter', desc: 'Full chapter with dialogue, pacing, description', icon: '📚', pro: false },
  { id: 'children_story', label: "Children's Story", desc: 'Simple, whimsical story for young readers', icon: '🧸', pro: false },
  { id: 'poem', label: 'Poem / Verse', desc: 'Structured creative poetry in various forms', icon: '🌸', pro: false },
  { id: 'back_cover', label: 'Back Cover Blurb', desc: 'Compelling sales copy for your book', icon: '🏷️', pro: false },
];

const GENRE_TABS = ['All', 'Novel', 'Memoir', 'Journal', 'Cooking', 'Poetry', 'Children'];

const BOOK_LENGTHS = [
  { value: 'excerpt', label: 'Short Excerpt (~200 words)' },
  { value: 'section', label: 'Full Section (~500 words)' },
  { value: 'chapter', label: 'Full Chapter (~1000 words)' },
];

export default function BookContentWriter() {
  const [activeTab, setActiveTab] = useState('All');
  const [selectedMode, setSelectedMode] = useState(null);
  const [prompt, setPrompt] = useState('');
  const [tone, setTone] = useState('engaging');
  const [length, setLength] = useState('section');
  const [generating, setGenerating] = useState(false);
  const [result, setResult] = useState('');
  const [chapters, setChapters] = useState([]);
  const [bookTitle, setBookTitle] = useState('');

  const generate = async () => {
    if (!selectedMode || !prompt.trim()) {
      toast.error('Select a writing mode and enter your prompt');
      return;
    }
    setGenerating(true);
    try {
      const lengthGuide = { excerpt: '~200 words', section: '~500 words', chapter: '~1000 words' }[length];
      const modeLabel = WRITING_MODES.find(m => m.id === selectedMode)?.label || selectedMode;
      const systemPrompt = `You are a professional book writer and editor specializing in ${modeLabel}. Write ${lengthGuide} of high-quality, publication-ready content. Tone: ${tone}. Format with proper paragraphs, dialogue punctuation if applicable, and chapter-level structure if writing a chapter. The user's input: "${prompt}"`;
      const text = await base44.integrations.Core.InvokeLLM({ prompt: systemPrompt, model: 'claude_sonnet_4_6' });
      setResult(text);
      toast.success('Content generated!');
    } catch (e) { toast.error('Generation failed: ' + e.message); }
    finally { setGenerating(false); }
  };

  const addToBook = () => {
    if (!result) return;
    const chapterNum = chapters.length + 1;
    setChapters(prev => [...prev, { id: chapterNum, title: `Chapter ${chapterNum}`, content: result, mode: selectedMode }]);
    toast.success(`Chapter ${chapterNum} added to book`);
    setResult('');
    setPrompt('');
  };

  const exportBook = () => {
    if (!chapters.length) { toast.error('Add at least one chapter first'); return; }
    const full = `# ${bookTitle || 'My Book'}\n\n${chapters.map(c => `## ${c.title}\n\n${c.content}`).join('\n\n---\n\n')}`;
    const blob = new Blob([full], { type: 'text/plain' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = `${bookTitle || 'my-book'}.txt`; a.click();
    toast.success('Book exported!');
  };

  const copyResult = () => {
    navigator.clipboard.writeText(result);
    toast.success('Copied to clipboard');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Writing Modes Panel */}
      <div className="lg:col-span-1 space-y-4">
        <div className="glass rounded-xl p-4 space-y-3">
          <h3 className="font-heading font-semibold text-sm text-foreground flex items-center gap-2">
            <PenTool className="w-4 h-4 text-primary" /> Writing Modes
          </h3>
          {/* Genre tabs */}
          <div className="flex flex-wrap gap-1.5">
            {GENRE_TABS.map(t => (
              <button key={t} onClick={() => setActiveTab(t)}
                className={`px-2.5 py-1 rounded-full text-[10px] font-medium transition-colors ${activeTab === t ? 'bg-primary text-primary-foreground' : 'bg-secondary/50 text-muted-foreground hover:text-foreground'}`}>
                {t}
              </button>
            ))}
          </div>
          <div className="space-y-1.5 max-h-[420px] overflow-y-auto">
            {WRITING_MODES.map(mode => (
              <button key={mode.id} onClick={() => setSelectedMode(mode.id)}
                className={`w-full flex items-center gap-2.5 p-2.5 rounded-lg text-left transition-all ${selectedMode === mode.id ? 'bg-primary/15 border border-primary/30' : 'bg-secondary/20 border border-transparent hover:bg-secondary/40'}`}>
                <span className="text-base flex-shrink-0">{mode.icon}</span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-semibold text-foreground">{mode.label}</span>
                  </div>
                  <p className="text-[10px] text-muted-foreground mt-0.5 leading-tight">{mode.desc}</p>
                </div>
                <ChevronRight className={`w-3 h-3 flex-shrink-0 ${selectedMode === mode.id ? 'text-primary' : 'text-muted-foreground/40'}`} />
              </button>
            ))}
          </div>
        </div>

        {/* Book Chapters */}
        {chapters.length > 0 && (
          <div className="glass rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-heading font-semibold text-xs text-foreground">
                📚 My Book ({chapters.length} chapters)
              </h3>
              <Button size="sm" variant="outline" className="h-6 text-[10px] px-2 border-primary/40 text-primary" onClick={exportBook}>
                <Download className="w-3 h-3 mr-1" /> Export
              </Button>
            </div>
            <Input value={bookTitle} onChange={e => setBookTitle(e.target.value)} placeholder="Book title…" className="bg-secondary/50 border-border/50 text-xs h-8" />
            <div className="space-y-1">
              {chapters.map(c => (
                <div key={c.id} className="flex items-center gap-2 p-2 rounded-lg bg-secondary/30">
                  <BookOpen className="w-3 h-3 text-primary flex-shrink-0" />
                  <span className="text-xs text-foreground truncate">{c.title}</span>
                  <span className="text-[9px] text-muted-foreground ml-auto">{c.content.split(' ').length}w</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Writing Area */}
      <div className="lg:col-span-2 space-y-4">
        <div className="glass rounded-xl p-5 space-y-4">
          <h3 className="font-heading font-semibold text-sm text-foreground">
            {selectedMode ? `✍️ ${WRITING_MODES.find(m => m.id === selectedMode)?.label || 'Write'}` : '✍️ Write Your Content'}
          </h3>
          <div className="space-y-1.5">
            <Label className="text-xs">Your Ideas / Prompt</Label>
            <Textarea
              value={prompt}
              onChange={e => setPrompt(e.target.value)}
              placeholder={selectedMode === 'travel_journal' ? "I visited Hanoi yesterday. The streets were chaotic, the food amazing, especially the pho at a corner stall near Hoan Kiem lake..." :
                selectedMode === 'recipes' ? "Grandma's chocolate chip cookies: butter, sugar, eggs, vanilla, flour, baking soda, salt, chocolate chips..." :
                selectedMode === 'back_cover' ? "My thriller is about a detective who discovers the murderer is her own partner..." :
                "Record or write here and bring your ideas to life…"}
              className="bg-secondary/50 border-border/50 min-h-[120px] resize-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Tone</Label>
              <Select value={tone} onValueChange={setTone}>
                <SelectTrigger className="bg-secondary/50 border-border/50 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {['engaging', 'emotional', 'dramatic', 'humorous', 'poetic', 'factual', 'whimsical', 'dark', 'inspiring'].map(t => (
                    <SelectItem key={t} value={t} className="capitalize">{t.charAt(0).toUpperCase() + t.slice(1)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Length</Label>
              <Select value={length} onValueChange={setLength}>
                <SelectTrigger className="bg-secondary/50 border-border/50 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>{BOOK_LENGTHS.map(l => <SelectItem key={l.value} value={l.value}>{l.label}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
          <Button onClick={generate} disabled={generating || !selectedMode || !prompt.trim()} className="w-full bg-primary text-primary-foreground">
            {generating ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Generating…</> : <><Sparkles className="w-4 h-4 mr-2" />Generate Content</>}
          </Button>
        </div>

        {/* Result */}
        {(generating || result) && (
          <div className="glass rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-heading font-semibold text-xs text-foreground uppercase tracking-wider">Generated Content</h3>
              {result && (
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" className="h-7 text-xs border-border/50" onClick={copyResult}>
                    <Copy className="w-3 h-3 mr-1" /> Copy
                  </Button>
                  <Button size="sm" className="h-7 text-xs bg-primary/20 text-primary hover:bg-primary/30" onClick={addToBook}>
                    <Plus className="w-3 h-3 mr-1" /> Add to Book
                  </Button>
                </div>
              )}
            </div>
            {generating ? (
              <div className="flex items-center gap-3 py-8 justify-center">
                <Loader2 className="w-5 h-5 animate-spin text-primary" />
                <span className="text-sm text-muted-foreground">Writing your content…</span>
              </div>
            ) : (
              <div className="prose prose-sm prose-invert max-w-none text-sm text-foreground/90 leading-relaxed max-h-[400px] overflow-y-auto">
                <ReactMarkdown>{result}</ReactMarkdown>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}