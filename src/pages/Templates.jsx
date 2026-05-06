import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '@/components/shared/PageHeader';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { base44 } from '@/api/base44Client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Loader2, BookOpen, Image, CreditCard, UtensilsCrossed, Package, Presentation, GraduationCap, Layers, MapPin, Glasses, ArrowRight } from 'lucide-react';

const TEMPLATES = [
  {
    id: 'ar_book',
    label: 'AR Book Page',
    icon: BookOpen,
    color: 'bg-primary/10 text-primary border-primary/20',
    description: 'Animate any page of a physical book with 3D characters, video, and audio overlays triggered by image scanning.',
    tags: ['Education', 'Publishing'],
    type: 'ar_book',
  },
  {
    id: 'ar_poster',
    label: 'AR Poster',
    icon: Image,
    color: 'bg-accent/10 text-accent border-accent/20',
    description: 'Transform a static poster into a video portal, 3D showcase, or interactive call-to-action experience.',
    tags: ['Marketing', 'Events'],
    type: 'ar_poster',
  },
  {
    id: 'ar_business_card',
    label: 'AR Business Card',
    icon: CreditCard,
    color: 'bg-chart-3/10 text-chart-3 border-chart-3/20',
    description: 'Bring your business card to life with a personal video intro, portfolio viewer, and direct contact buttons.',
    tags: ['Networking', 'Professional'],
    type: 'ar_business_card',
  },
  {
    id: 'ar_menu',
    label: 'AR Menu',
    icon: UtensilsCrossed,
    color: 'bg-chart-4/10 text-chart-4 border-chart-4/20',
    description: 'Let diners preview dishes in 3D directly from the menu. Drive upsells and delight customers.',
    tags: ['Restaurant', 'Hospitality'],
    type: 'ar_menu',
  },
  {
    id: 'ar_packaging',
    label: 'AR Product Package',
    icon: Package,
    color: 'bg-chart-5/10 text-chart-5 border-chart-5/20',
    description: 'Add origin stories, how-to videos, loyalty rewards, or branded AR moments to any product package.',
    tags: ['Retail', 'CPG'],
    type: 'ar_packaging',
  },
  {
    id: 'ar_banner',
    label: 'AR Trade Show Booth',
    icon: Presentation,
    color: 'bg-primary/10 text-primary border-primary/20',
    description: 'Turn booth signage into immersive product demos, lead capture forms, and video showcases.',
    tags: ['Events', 'B2B'],
    type: 'ar_banner',
  },
  {
    id: 'classroom',
    label: 'AR Classroom Lesson',
    icon: GraduationCap,
    color: 'bg-accent/10 text-accent border-accent/20',
    description: 'Create curriculum-aligned AR experiences that make science, history, and math jump off the page.',
    tags: ['Education', 'K-12'],
    type: 'classroom',
  },
  {
    id: 'ar_flashcard',
    label: 'AR Flash Card',
    icon: Layers,
    color: 'bg-chart-3/10 text-chart-3 border-chart-3/20',
    description: 'Scan a flashcard to reveal 3D models, pronunciation audio, and animated diagrams. Perfect for vocabulary and STEM.',
    tags: ['Education', 'Language'],
    type: 'ar_book',
  },
  {
    id: 'geo_hunt',
    label: 'AR Scavenger Hunt Stop',
    icon: MapPin,
    color: 'bg-chart-4/10 text-chart-4 border-chart-4/20',
    description: 'Drop an AR reward at a real-world GPS location. Users unlock prizes, characters, or portal scenes by visiting.',
    tags: ['Geospatial', 'Events'],
    type: 'geo_hunt',
  },
  {
    id: 'vr_scene',
    label: 'VR Reading Room',
    icon: Glasses,
    color: 'bg-chart-5/10 text-chart-5 border-chart-5/20',
    description: 'Build a fully immersive VR room experience where readers explore worlds connected to their favorite stories.',
    tags: ['VR', 'Publishing'],
    type: 'vr_scene',
  },
];

export default function Templates() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [creating, setCreating] = useState(null);

  const mutation = useMutation({
    mutationFn: (data) => base44.entities.Project.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      navigate('/projects');
    },
  });

  const handleUseTemplate = (tpl) => {
    setCreating(tpl.id);
    mutation.mutate({
      name: `New ${tpl.label}`,
      type: tpl.type,
      status: 'draft',
      description: tpl.description,
    });
  };

  return (
    <div>
      <PageHeader
        title="Templates"
        subtitle="Start fast with a ready-made AR/VR experience template"
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
        {TEMPLATES.map((tpl) => {
          const Icon = tpl.icon;
          const isCreating = creating === tpl.id && mutation.isPending;
          return (
            <div key={tpl.id} className="glass rounded-xl p-5 flex flex-col gap-4 hover:glow-primary transition-all duration-300 group">
              <div className="flex items-start justify-between">
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center border ${tpl.color}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div className="flex gap-1 flex-wrap justify-end">
                  {tpl.tags.map(tag => (
                    <Badge key={tag} variant="outline" className="text-[10px] border-border/50 text-muted-foreground">{tag}</Badge>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="font-heading font-semibold text-foreground text-sm mb-1">{tpl.label}</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">{tpl.description}</p>
              </div>

              <Button
                size="sm"
                onClick={() => handleUseTemplate(tpl)}
                disabled={mutation.isPending}
                className="mt-auto bg-primary text-primary-foreground hover:bg-primary/90 h-8 text-xs"
              >
                {isCreating ? (
                  <Loader2 className="w-3 h-3 mr-1.5 animate-spin" />
                ) : (
                  <ArrowRight className="w-3 h-3 mr-1.5" />
                )}
                Use Template
              </Button>
            </div>
          );
        })}
      </div>
    </div>
  );
}