import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Sparkles, Play, Box, ExternalLink, Share2, Loader2, QrCode } from 'lucide-react';

const typeLabels = {
  ar_book: 'AR Book', ar_poster: 'AR Poster', ar_banner: 'AR Banner',
  ar_menu: 'AR Menu', ar_business_card: 'Business Card', ar_packaging: 'AR Packaging',
  vr_scene: 'VR Scene', geo_hunt: 'Geo Hunt', classroom: 'Classroom',
};

export default function PublicPreview() {
  const params = new URLSearchParams(window.location.search);
  const projectId = params.get('id');
  const [project, setProject] = useState(null);
  const [scene, setScene] = useState(null);
  const [loading, setLoading] = useState(true);
  const [shared, setShared] = useState(false);

  useEffect(() => {
    if (!projectId) { setLoading(false); return; }
    Promise.all([
      base44.entities.Project.filter({ id: projectId }),
      base44.entities.ARScene.filter({ project_id: projectId }),
    ]).then(([projects, scenes]) => {
      setProject(projects[0] || null);
      setScene(scenes[0] || null);
      setLoading(false);
    });
  }, [projectId]);

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    setShared(true);
    setTimeout(() => setShared(false), 2000);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-4 p-6 text-center">
        <div className="w-16 h-16 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center">
          <Sparkles className="w-8 h-8 text-primary/60" />
        </div>
        <h2 className="font-heading font-bold text-xl text-foreground">Experience Not Found</h2>
        <p className="text-sm text-muted-foreground max-w-xs">This AR experience may have been removed or the link is invalid.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6">
      {/* Background glow */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[600px] h-[600px] rounded-full bg-primary/5 blur-3xl" />
      </div>

      <div className="relative w-full max-w-md">
        {/* Brand header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-primary" />
            </div>
            <span className="font-heading font-bold text-sm text-foreground">StoryScape AR</span>
          </div>
          <button
            onClick={handleShare}
            className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-primary transition-colors"
          >
            <Share2 className="w-3.5 h-3.5" />
            {shared ? 'Copied!' : 'Share'}
          </button>
        </div>

        {/* Main card */}
        <div className="glass rounded-2xl overflow-hidden glow-border">
          {/* Cover / Thumbnail */}
          <div className="h-48 bg-gradient-to-br from-primary/20 via-secondary to-accent/10 flex items-center justify-center relative">
            {project.thumbnail_url ? (
              <img src={project.thumbnail_url} alt={project.name} className="w-full h-full object-cover" />
            ) : (
              <div className="flex flex-col items-center gap-3">
                <div className="w-16 h-16 rounded-2xl bg-primary/20 flex items-center justify-center">
                  <Sparkles className="w-8 h-8 text-primary" />
                </div>
              </div>
            )}
            <Badge className="absolute top-3 right-3 bg-primary/20 text-primary border-primary/30 text-[10px]">
              {typeLabels[project.type] || project.type}
            </Badge>
          </div>

          <div className="p-6">
            <h1 className="font-heading font-bold text-xl text-foreground mb-1">{project.name}</h1>
            {project.description && (
              <p className="text-sm text-muted-foreground mb-5 leading-relaxed">{project.description}</p>
            )}

            {/* Stats row */}
            <div className="flex items-center gap-4 text-xs text-muted-foreground mb-6 pb-5 border-b border-border/30">
              <span className="flex items-center gap-1.5">
                <QrCode className="w-3.5 h-3.5 text-primary" />
                {project.scan_count || 0} scans
              </span>
              <span className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-accent" />
                Live experience
              </span>
            </div>

            {/* Action buttons */}
            <div className="flex flex-col gap-3">
              <Button
                className="w-full bg-primary text-primary-foreground hover:bg-primary/90 h-11 font-semibold"
                onClick={() => project.published_url && window.open(project.published_url, '_blank')}
              >
                <Sparkles className="w-4 h-4 mr-2" />
                Launch AR Experience
              </Button>

              {scene?.video_url && (
                <Button variant="outline" className="w-full border-border/50 h-10 text-sm" onClick={() => window.open(scene.video_url, '_blank')}>
                  <Play className="w-4 h-4 mr-2 text-accent" />
                  Watch Video
                </Button>
              )}

              {scene?.model_3d_url && (
                <Button variant="outline" className="w-full border-border/50 h-10 text-sm" onClick={() => window.open(scene.model_3d_url, '_blank')}>
                  <Box className="w-4 h-4 mr-2 text-chart-3" />
                  View 3D Object
                </Button>
              )}

              {scene?.button_url && (
                <Button variant="outline" className="w-full border-border/50 h-10 text-sm" onClick={() => window.open(scene.button_url, '_blank')}>
                  <ExternalLink className="w-4 h-4 mr-2 text-chart-5" />
                  {scene.button_label || 'Learn More'}
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <p className="text-center text-[10px] text-muted-foreground mt-6">
          Powered by <span className="text-primary font-medium">StoryScape AR Studio</span>
        </p>
      </div>
    </div>
  );
}