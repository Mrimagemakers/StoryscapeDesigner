import React from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Eye, Pencil, QrCode, ArrowRight } from 'lucide-react';
import { format } from 'date-fns';

const typeLabels = {
  ar_book: 'AR Book', ar_poster: 'AR Poster', ar_banner: 'AR Banner',
  ar_menu: 'AR Menu', ar_business_card: 'Business Card', ar_packaging: 'AR Packaging',
  vr_scene: 'VR Scene', geo_hunt: 'Geo Hunt', classroom: 'Classroom',
};

const statusColors = {
  draft: 'bg-muted text-muted-foreground',
  active: 'bg-primary/15 text-primary',
  paused: 'bg-accent/15 text-accent',
  archived: 'bg-secondary text-muted-foreground',
};

export default function RecentProjects({ projects }) {
  if (!projects?.length) return null;

  return (
    <div className="glass rounded-xl overflow-hidden">
      <div className="flex items-center justify-between p-5 border-b border-border/50">
        <h3 className="font-heading font-semibold text-foreground">Recent Projects</h3>
        <Link to="/projects" className="text-xs text-primary flex items-center gap-1 hover:underline">
          View all <ArrowRight className="w-3 h-3" />
        </Link>
      </div>
      <div className="divide-y divide-border/30">
        {projects.slice(0, 5).map((project) => (
          <div key={project.id} className="flex items-center justify-between px-5 py-3.5 hover:bg-secondary/30 transition-colors">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center flex-shrink-0">
                <span className="text-xs font-bold text-primary">
                  {project.name?.charAt(0)?.toUpperCase()}
                </span>
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-foreground truncate">{project.name}</p>
                <p className="text-xs text-muted-foreground">{typeLabels[project.type] || project.type}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Badge className={`text-[10px] ${statusColors[project.status] || statusColors.draft}`}>
                {project.status}
              </Badge>
              <span className="text-xs text-muted-foreground">{project.scan_count || 0} scans</span>
              <div className="flex gap-1">
                <Link to={`/projects?edit=${project.id}`} className="p-1.5 rounded-md hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors">
                  <Pencil className="w-3.5 h-3.5" />
                </Link>
                <button className="p-1.5 rounded-md hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors">
                  <Eye className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}