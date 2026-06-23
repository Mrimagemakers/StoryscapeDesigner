import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Sparkles } from 'lucide-react';

// The 4 uploaded template designs + additional templates inspired by them
export const MAGAZINE_TEMPLATES = [
  // === UPLOADED DESIGNS ===
  {
    id: 'fashion_editorial',
    name: 'Fashion Editorial',
    emoji: '👗',
    source: 'fashion-magazine template',
    isUploaded: true,
    desc: 'Bold typography, sleek grid structure, high-quality image placeholders. High-fashion editorial aesthetic with dramatic full-bleed photography.',
    niche: 'Fashion',
    layout: 'Vogue-style',
    tone: 'authoritative',
    colorPalette: { bg: '#0a0a0a', accent: '#c9a227', text: '#ffffff', secondary: '#8a8a8a' },
    typography: 'Bold condensed sans-serif headlines, elegant serif body',
    features: ['Full-bleed photography', 'Bold masthead typography', 'Grid-based editorial layout', 'High-contrast black & gold'],
    imageStyle: 'High-fashion editorial photography, dramatic lighting, full-bleed glossy magazine cover, bold typography areas, black and gold color scheme, Vogue-style layout',
    promptGuide: 'Write in the style of Vogue/Harper\'s Bazaar — bold, authoritative, fashion-forward. Use dramatic descriptions, trend analysis, and designer spotlights.',
  },
  {
    id: 'page_flip_interactive',
    name: 'Page Flip Interactive',
    emoji: '📲',
    source: 'modern-animated-magazine-and-flyer-page-flip template',
    isUploaded: true,
    desc: 'Modern animated digital magazine with realistic page-flip transitions. Interactive flyer-style layout optimized for digital reading on tablets and mobile.',
    niche: 'Tech',
    layout: 'Tech/Minimal',
    tone: 'conversational',
    colorPalette: { bg: '#0f1929', accent: '#00d4ff', text: '#e8f0ff', secondary: '#5a7a9a' },
    typography: 'Clean modern sans-serif, generous whitespace, digital-first readability',
    features: ['Page-flip animation ready', 'Interactive hotspots', 'Mobile-optimized columns', 'Digital-first layout with scroll-friendly sections'],
    imageStyle: 'Modern digital magazine interface, sleek tablet reading experience, cyan and dark navy color scheme, clean minimal tech aesthetic, page-flip UI elements',
    promptGuide: 'Write for digital consumption — shorter paragraphs, scannable sections, interactive callouts. Include "tap to explore" style cues and embedded media references.',
  },
  {
    id: 'brand_cover_mockup',
    name: 'Brand Cover Mockup',
    emoji: '🎯',
    source: 'magazine-cover-mockup-for-branding template',
    isUploaded: true,
    desc: 'Professional branding-focused magazine cover mockup. Corporate identity design with clean logo placement, brand color integration, and marketing-ready layout.',
    niche: 'Business',
    layout: 'Long-form Editorial',
    tone: 'authoritative',
    colorPalette: { bg: '#1a1a2e', accent: '#e94560', text: '#ffffff', secondary: '#7a7a9a' },
    typography: 'Corporate sans-serif headlines, professional serif body for credibility',
    features: ['Brand logo placement zone', 'Corporate color integration', 'Marketing-ready layout', 'Professional mockup presentation'],
    imageStyle: 'Professional magazine cover mockup for branding, corporate identity design, clean logo placement area, red and dark navy brand colors, marketing presentation style',
    promptGuide: 'Write in corporate brand voice — professional, authoritative, value-driven. Focus on brand storytelling, company milestones, and industry leadership.',
  },
  {
    id: 'dreamx_world',
    name: 'DreamX World',
    emoji: '🌍',
    source: 'DreamX-World-master template',
    isUploaded: true,
    desc: 'Immersive feature-rich magazine experience with world-building aesthetic. Multi-section layout with rich media integration, interactive maps, and storytelling layers.',
    niche: 'Travel',
    layout: 'Lifestyle Bright',
    tone: 'uplifting',
    colorPalette: { bg: '#0a1a2a', accent: '#f5a623', text: '#fff8e8', secondary: '#4a6a8a' },
    typography: 'Warm display headlines, readable serif body, adventure-inspired accents',
    features: ['Multi-section world layout', 'Interactive map integration', 'Rich media storytelling', 'Adventure/travel immersive design'],
    imageStyle: 'Immersive travel magazine cover, world-building aesthetic, warm golden and deep blue tones, adventure photography style, multi-layered editorial design, DreamX World branding',
    promptGuide: 'Write as an immersive travel narrative — vivid sensory descriptions, cultural deep-dives, personal adventure stories. Include "explore the world" style framing.',
  },

  // === ADDITIONAL TEMPLATES INSPIRED BY UPLOADED DESIGNS ===
  // Inspired by Fashion Editorial
  {
    id: 'street_style_urban',
    name: 'Street Style Urban',
    emoji: '🧢',
    source: 'inspired by Fashion Editorial',
    isUploaded: false,
    desc: 'Urban streetwear magazine with gritty editorial photography. Graffiti-inspired typography, bold color blocks, and raw street culture energy.',
    niche: 'Fashion',
    layout: 'Vogue-style',
    tone: 'conversational',
    colorPalette: { bg: '#0d0d0d', accent: '#ff4444', text: '#ffffff', secondary: '#999999' },
    typography: 'Graffiti-inspired display fonts, bold urban sans-serif body',
    features: ['Street photography layout', 'Graffiti typography accents', 'Bold red & black contrast', 'Raw urban culture aesthetic'],
    imageStyle: 'Urban streetwear magazine, gritty street photography, graffiti-style typography areas, red and black bold contrast, raw street culture aesthetic',
    promptGuide: 'Write with street-level authenticity — raw, energetic, culture-driven. Cover streetwear trends, urban art, music, and youth culture movements.',
  },
  {
    id: 'minimalist_lookbook',
    name: 'Minimalist Lookbook',
    emoji: '⚪',
    source: 'inspired by Fashion Editorial',
    isUploaded: false,
    desc: 'Clean minimalist fashion lookbook with ultra-simple layout. Maximum whitespace, subtle typography, and product-focused photography.',
    niche: 'Fashion',
    layout: 'Tech/Minimal',
    tone: 'neutral',
    colorPalette: { bg: '#fafafa', accent: '#1a1a1a', text: '#1a1a1a', secondary: '#aaaaaa' },
    typography: 'Ultra-light sans-serif, extreme letter spacing, minimal text presence',
    features: ['Maximum whitespace', 'Subtle minimal typography', 'Product-focused layout', 'Monochrome palette'],
    imageStyle: 'Minimalist fashion lookbook, extreme whitespace, clean white background, subtle typography areas, monochrome product photography, Scandinavian design aesthetic',
    promptGuide: 'Write with minimal elegance — concise, refined, product-focused. Let imagery speak. Short poetic descriptions, no excess.',
  },
  // Inspired by Page Flip Interactive
  {
    id: 'digital_flip_brochure',
    name: 'Digital Flip Brochure',
    emoji: '📄',
    source: 'inspired by Page Flip Interactive',
    isUploaded: false,
    desc: 'Interactive digital brochure with page-flip animation. Product showcase format with clickable hotspots and embedded video zones.',
    niche: 'Business',
    layout: 'Tech/Minimal',
    tone: 'conversational',
    colorPalette: { bg: '#0a1929', accent: '#00b383', text: '#e0f0ff', secondary: '#4a7a9a' },
    typography: 'Modern geometric sans-serif, clean digital readability',
    features: ['Page-flip brochure format', 'Clickable product hotspots', 'Embedded video zones', 'Digital catalog layout'],
    imageStyle: 'Digital flip brochure interface, teal and dark navy color scheme, product showcase layout, interactive hotspot indicators, modern digital catalog design',
    promptGuide: 'Write as a digital product brochure — feature highlights, benefit-driven copy, interactive callouts. Include "click to learn more" style references.',
  },
  {
    id: 'interactive_product_catalog',
    name: 'Interactive Product Catalog',
    emoji: '🛍️',
    source: 'inspired by Page Flip Interactive',
    isUploaded: false,
    desc: 'E-commerce ready product catalog with page-flip navigation. Shopping-integrated layout with price tags, product specs, and buy buttons.',
    niche: 'Lifestyle',
    layout: 'Tech/Minimal',
    tone: 'conversational',
    colorPalette: { bg: '#0f0f1a', accent: '#ff6b6b', text: '#ffffff', secondary: '#6a6a8a' },
    typography: 'E-commerce friendly sans-serif, clear product labels, price emphasis',
    features: ['Shopping-integrated layout', 'Product spec callouts', 'Price tag zones', 'Buy button placement areas'],
    imageStyle: 'Interactive product catalog magazine, e-commerce layout, coral and dark color scheme, product grid with price tag areas, shopping-integrated digital catalog',
    promptGuide: 'Write as product catalog copy — spec-driven, benefit-focused, with clear pricing and call-to-action language. Include "add to cart" style references.',
  },
  // Inspired by Brand Cover Mockup
  {
    id: 'corporate_brand_book',
    name: 'Corporate Brand Book',
    emoji: '🏢',
    source: 'inspired by Brand Cover Mockup',
    isUploaded: false,
    desc: 'Comprehensive brand guidelines book with corporate identity showcase. Logo systems, color palettes, typography rules, and brand voice guidelines.',
    niche: 'Business',
    layout: 'Long-form Editorial',
    tone: 'authoritative',
    colorPalette: { bg: '#1c1c2e', accent: '#4a90d9', text: '#ffffff', secondary: '#8a8aaa' },
    typography: 'Corporate identity sans-serif, systematic typography hierarchy',
    features: ['Brand guidelines layout', 'Logo system showcase', 'Color palette display', 'Typography rules section'],
    imageStyle: 'Corporate brand book cover, brand guidelines design, blue and dark navy corporate colors, logo placement area, systematic brand identity presentation',
    promptGuide: 'Write as brand guidelines documentation — systematic, instructional, authoritative. Cover brand values, voice, visual identity rules, and usage examples.',
  },
  {
    id: 'luxury_brand_magazine',
    name: 'Luxury Brand Magazine',
    emoji: '💎',
    source: 'inspired by Brand Cover Mockup',
    isUploaded: false,
    desc: 'High-end luxury brand magazine with premium aesthetic. Gold foil accents, sophisticated layout, and exclusive brand storytelling.',
    niche: 'Lifestyle',
    layout: 'Vogue-style',
    tone: 'authoritative',
    colorPalette: { bg: '#0a0a0f', accent: '#d4af37', text: '#fff8e8', secondary: '#6a6a7a' },
    typography: 'Luxury serif headlines, refined sans-serif body, gold accent details',
    features: ['Premium gold foil aesthetic', 'Exclusive brand storytelling', 'Sophisticated grid layout', 'Luxury product showcase'],
    imageStyle: 'Luxury brand magazine cover, gold and black premium aesthetic, sophisticated editorial layout, high-end product photography, exclusive luxury branding',
    promptGuide: 'Write with luxury brand voice — exclusive, sophisticated, aspirational. Focus on craftsmanship, heritage, exclusivity, and premium experiences.',
  },
  // Inspired by DreamX World
  {
    id: 'immersive_travel_world',
    name: 'Immersive Travel World',
    emoji: '✈️',
    source: 'inspired by DreamX World',
    isUploaded: false,
    desc: 'Adventure travel magazine with immersive world-building layout. Interactive destination guides, cultural deep-dives, and expedition storytelling.',
    niche: 'Travel',
    layout: 'Lifestyle Bright',
    tone: 'uplifting',
    colorPalette: { bg: '#0a1520', accent: '#ff8c42', text: '#fff5e8', secondary: '#4a6a7a' },
    typography: 'Adventure display headlines, warm readable serif body, expedition journal accents',
    features: ['Destination guide layout', 'Interactive map zones', 'Cultural deep-dive sections', 'Expedition storytelling format'],
    imageStyle: 'Immersive travel adventure magazine, warm orange and deep blue tones, destination photography, world map integration, adventure expedition aesthetic',
    promptGuide: 'Write as immersive travel journalism — vivid sensory descriptions, cultural insights, personal adventure narratives. Include "journey to" style framing.',
  },
  {
    id: 'cultural_heritage_zine',
    name: 'Cultural Heritage Zine',
    emoji: '🏛️',
    source: 'inspired by DreamX World',
    isUploaded: false,
    desc: 'Cultural heritage magazine with world-building storytelling. Historical deep-dives, artifact showcases, and civilization exploration format.',
    niche: 'Arts & Culture',
    layout: 'Long-form Editorial',
    tone: 'academic',
    colorPalette: { bg: '#1a1208', accent: '#c9a227', text: '#fff5e0', secondary: '#7a6a4a' },
    typography: 'Classical serif headlines, scholarly body text, heritage-inspired display fonts',
    features: ['Historical deep-dive layout', 'Artifact showcase zones', 'Civilization timeline format', 'Scholarly editorial design'],
    imageStyle: 'Cultural heritage magazine, warm gold and dark brown tones, historical artifact photography, classical editorial design, civilization exploration aesthetic',
    promptGuide: 'Write as cultural heritage scholarship — well-researched, historically accurate, engaging. Cover ancient civilizations, artifacts, traditions, and cultural preservation.',
  },
];

export default function MagazineTemplateGallery({ selectedTemplate, onSelect }) {
  return (
    <div className="glass rounded-xl p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-heading font-semibold text-sm text-foreground flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-primary" /> Magazine Templates
        </h3>
        <span className="text-[10px] text-muted-foreground">{MAGAZINE_TEMPLATES.length} designs</span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-[380px] overflow-y-auto pr-1">
        {MAGAZINE_TEMPLATES.map(tpl => {
          const isActive = selectedTemplate === tpl.id;
          return (
            <button
              key={tpl.id}
              onClick={() => onSelect(tpl)}
              className={`relative flex flex-col p-3 rounded-lg border text-left transition-all group overflow-hidden ${isActive
                ? 'border-primary bg-primary/10 glow-border'
                : 'border-border/50 bg-secondary/30 hover:border-primary/40 hover:bg-secondary/50'
                }`}
              style={!isActive ? { background: `linear-gradient(135deg, ${tpl.colorPalette.bg}40, ${tpl.colorPalette.bg}10)` } : {}}
            >
              {/* Color strip preview */}
              <div className="flex gap-0.5 mb-2 h-1.5 rounded-full overflow-hidden">
                <div className="flex-1" style={{ background: tpl.colorPalette.bg }} />
                <div className="flex-1" style={{ background: tpl.colorPalette.accent }} />
                <div className="flex-1" style={{ background: tpl.colorPalette.secondary }} />
              </div>

              <div className="flex items-start gap-1.5 mb-1">
                <span className="text-base leading-none">{tpl.emoji}</span>
                <span className={`text-xs font-semibold leading-tight ${isActive ? 'text-primary' : 'text-foreground'}`}>{tpl.name}</span>
              </div>

              <p className="text-[9px] text-muted-foreground leading-tight line-clamp-2 mb-1.5">{tpl.desc}</p>

              <div className="flex items-center gap-1 mt-auto">
                {tpl.isUploaded ? (
                  <Badge className="text-[7px] px-1 py-0 bg-primary/20 text-primary border-0">UPLOADED</Badge>
                ) : (
                  <Badge className="text-[7px] px-1 py-0 bg-accent/20 text-accent border-0">INSPIRED</Badge>
                )}
              </div>

              {/* Accent corner glow */}
              <div
                className="absolute -top-6 -right-6 w-12 h-12 rounded-full opacity-20 blur-xl pointer-events-none"
                style={{ background: tpl.colorPalette.accent }}
              />
            </button>
          );
        })}
      </div>

      {selectedTemplate && (
        <div className="border-t border-border/30 pt-3 space-y-2">
          {(() => {
            const tpl = MAGAZINE_TEMPLATES.find(t => t.id === selectedTemplate);
            if (!tpl) return null;
            return (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="text-base">{tpl.emoji}</span>
                  <span className="text-xs font-semibold text-foreground">{tpl.name}</span>
                  <span className="text-[9px] text-muted-foreground">— {tpl.source}</span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {tpl.features.map((f, i) => (
                    <span key={i} className="text-[8px] px-1.5 py-0.5 rounded-full bg-secondary/50 text-muted-foreground border border-border/30">
                      {f}
                    </span>
                  ))}
                </div>
                <p className="text-[9px] text-muted-foreground italic">{tpl.typography}</p>
              </div>
            );
          })()}
        </div>
      )}
    </div>
  );
}