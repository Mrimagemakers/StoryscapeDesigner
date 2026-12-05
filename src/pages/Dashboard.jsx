import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { formatDistanceToNow } from 'date-fns';
import HeroScene from '@/components/dashboard/HeroScene';
import { CREATE_ACTIONS } from '@/components/layout/navItems';

// Home: one question with four ways to start, the projected-light object that
// shows what each one makes, and a single list to pick up recent work.

const PROJECT_TYPES = {
  ar_book: 'AR book', ar_poster: 'AR poster', ar_banner: 'AR banner', ar_menu: 'AR menu',
  ar_business_card: 'Business card', ar_packaging: 'AR packaging', vr_scene: 'VR scene', geo_hunt: 'Geo hunt', classroom: 'Classroom',
};
const XR_KINDS = { site: '3D/VR website', game: 'WebXR game', app: 'Interactive app' };

function useList(key, fn) {
  return useQuery({ queryKey: [key], queryFn: () => fn().catch(() => []) }).data || [];
}

function Figure({ value, label, to }) {
  return (
    <Link to={to} className="group">
      <span className="block font-heading text-2xl text-foreground group-hover:text-primary transition-colors">{value}</span>
      <span className="block text-xs text-muted-foreground mt-0.5">{label}</span>
    </Link>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();
  const [shape, setShape] = useState('book');

  const projects = useList('projects', () => base44.entities.Project.list('-updated_date', 12));
  const experiences = useList('xr-experiences', () => base44.entities.XRExperience.list('-updated_date', 12));
  const scenes = useList('scenes', () => base44.entities.ARScene.list());
  const scans = useList('scanEvents', () => base44.entities.ScanEvent.list());
  const assets = useList('assets3d', () => base44.entities.Asset3D.list());

  const recent = [
    ...projects.map((p) => ({
      id: `p-${p.id}`,
      name: p.name,
      kind: PROJECT_TYPES[p.type] || 'Project',
      when: p.updated_date || p.created_date,
      to: `/projects?edit=${p.id}`,
    })),
    ...experiences.map((x) => ({
      id: `x-${x.id}`,
      name: x.name,
      kind: XR_KINDS[x.kind] || 'WebXR',
      when: x.updated_date || x.created_date,
      to: `/xr-designer?open=${x.id}`,
      live: x.published_url,
    })),
  ]
    .sort((a, b) => new Date(b.when || 0) - new Date(a.when || 0))
    .slice(0, 6);

  const ago = (d) => {
    try {
      return formatDistanceToNow(new Date(d), { addSuffix: true });
    } catch {
      return '';
    }
  };

  return (
    <div className="max-w-6xl mx-auto">
      <section className="relative overflow-hidden grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] gap-6 lg:gap-2 items-center min-h-[min(560px,calc(100vh-8rem))]">
        <div className="relative z-10 py-4">
          <h1 className="font-heading text-[clamp(2rem,4.6vw,3.6rem)] leading-[1.02] text-foreground max-w-[13ch]">
            What are you making today?
          </h1>
          <p className="mt-4 text-base text-muted-foreground max-w-[44ch] leading-relaxed">
            Books that open into AR, holograms for your booth, and worlds people can walk into, all from one studio.
          </p>

          <ul className="mt-8 max-w-md" onMouseLeave={() => setShape('book')}>
            {CREATE_ACTIONS.map((a) => (
              <li key={a.id}>
                <button
                  onClick={() => navigate(a.path)}
                  onMouseEnter={() => setShape(a.shape)}
                  onFocus={() => setShape(a.shape)}
                  onBlur={() => setShape('book')}
                  className="group w-full flex flex-col sm:flex-row sm:items-baseline gap-0.5 sm:gap-4 py-3.5 border-b border-border/60 text-left focus-visible:outline-none relative"
                >
                  <span className="font-heading text-lg text-foreground group-hover:text-primary group-focus-visible:text-primary transition-colors">
                    {a.label}
                  </span>
                  <span className="text-sm text-muted-foreground sm:truncate pr-6 sm:pr-0">{a.hint}</span>
                  <span
                    aria-hidden="true"
                    className="absolute right-0 top-1/2 -translate-y-1/2 sm:static sm:translate-y-0 sm:ml-auto sm:self-center w-2 h-2 rounded-full bg-primary opacity-0 scale-50 group-hover:opacity-100 group-hover:scale-100 group-focus-visible:opacity-100 group-focus-visible:scale-100 transition"
                  />
                </button>
              </li>
            ))}
          </ul>
        </div>

        <HeroScene shape={shape} className="relative h-[300px] sm:h-[420px] lg:h-[520px]" />
      </section>

      <section className="mt-6 lg:mt-2 flex flex-wrap gap-x-12 gap-y-4 py-6 border-y border-border/50" aria-label="Your studio at a glance">
        <Figure value={projects.length + experiences.length} label="Projects and worlds" to="/projects" />
        <Figure value={scenes.filter((s) => s.status === 'published').length} label="Live AR scenes" to="/scene-builder" />
        <Figure value={scans.length} label="Scans so far" to="/analytics" />
        <Figure value={assets.length} label="Items in the 3D Library" to="/assets" />
      </section>

      <section className="mt-10 mb-12">
        <div className="flex items-baseline justify-between mb-3">
          <h2 className="font-heading text-lg text-foreground">Continue</h2>
          <Link to="/projects" className="text-sm text-muted-foreground hover:text-primary transition-colors">All projects</Link>
        </div>
        {recent.length === 0 ? (
          <p className="text-sm text-muted-foreground py-6">
            Nothing here yet. Pick one of the four starts above and it will show up here.
          </p>
        ) : (
          <ul className="divide-y divide-border/50">
            {recent.map((item) => (
              <li key={item.id} className="flex items-center gap-4 py-3">
                <Link to={item.to} className="min-w-0 flex-1 group">
                  <span className="block text-sm font-medium text-foreground truncate group-hover:text-primary transition-colors">{item.name}</span>
                  <span className="block text-xs text-muted-foreground">{item.kind}{item.when ? `, edited ${ago(item.when)}` : ''}</span>
                </Link>
                {item.live && (
                  <a href={item.live} target="_blank" rel="noreferrer" className="text-xs text-accent hover:underline">View live</a>
                )}
                <Link to={item.to} className="text-xs px-3 py-1.5 rounded-full border border-border/70 text-foreground hover:border-primary hover:text-primary transition-colors">
                  Open
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
