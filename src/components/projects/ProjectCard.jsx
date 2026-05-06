import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Pencil, Eye, QrCode, ScanLine } from 'lucide-react';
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

export default function ProjectCard({ project, onEdit, onPreview, onQR }) {
  return (
    <div className="glass rounded-xl p-5 hover:glow-primary transition-all duration-300 group">
      <div className="flex items-start justify-between mb-3">
        <div className="w-10 h-10 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center">
          <span className="text-sm font-bold text-primary font-heading">
            {project.name?.charAt(0)?.toUpperCase()}
          </span>
        </div>
        <Badge className={`text-[10px] ${statusColors[project.status] || statusColors.draft}`}>
          {project.status}
        </Badge>
      </div>

      <h4 className="font-heading font-semibold text-foreground text-sm mb-1 truncate">{project.name}</h4>
      <p className="text-xs text-muted-foreground mb-3">{typeLabels[project.type] || project.type}</p>

      <div className="flex items-center gap-3 text-xs text-muted-foreground mb-4">
        <span className="flex items-center gap-1">
          <ScanLine className="w-3 h-3" /> {project.scan_count || 0} scans
        </span>
        <span>{format(new Date(project.created_date), 'MMM d, yyyy')}</span>
      </div>

      <div className="flex gap-2">
        <Button size="sm" variant="outline" className="flex-1 h-8 text-xs border-border/50" onClick={() => onEdit(project)}>
          <Pencil className="w-3 h-3 mr-1" /> Edit
        </Button>
        <Button size="sm" variant="outline" className="h-8 text-xs border-border/50" onClick={() => onPreview(project)}>
          <Eye className="w-3 h-3" />
        </Button>
        <Button size="sm" variant="outline" className="h-8 text-xs border-border/50" onClick={() => onQR(project)}>
          <QrCode className="w-3 h-3" />
        </Button>
      </div>
    </div>
  );
}