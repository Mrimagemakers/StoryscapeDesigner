import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Layers, Upload, Loader2, Trash2, CheckCircle2, BookOpen, Utensils, CreditCard, MapPin, Glasses, Zap } from 'lucide-react';
import PageHeader from '@/components/shared/PageHeader';
import EmptyState from '@/components/shared/EmptyState';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';

const triggerTypes = [
  { value: 'qr_code', label: 'QR Code' },
  { value: 'image_marker', label: 'Image Marker' },
  { value: 'geo_location', label: 'Geo Location' },
  { value: 'hybrid_qr_geo', label: 'Hybrid QR + Geo' },
  { value: 'hybrid_image_geo', label: 'Hybrid Image + Geo' },
];

const statusColors = {
  draft: 'bg-muted text-muted-foreground',
  published: 'bg-primary/15 text-primary',
  archived: 'bg-secondary text-muted-foreground',
};

const SCENE_TEMPLATES = [
  {
    icon: BookOpen,
    label: 'AR Book Page',
    color: 'text-primary',
    data: {
      name: 'AR Book Scene',
      trigger_type: 'image_marker',
      status: 'draft',
      button_label: 'Read More',
      cta_text: 'Scan the book page to unlock the story',
      description: 'A 3D character or animation flies out of the book page when scanned.',
      animation_notes: 'Character rises from page, plays idle animation loop',
    }
  },
  {
    icon: Utensils,
    label: 'AR Menu Item',
    color: 'text-accent',
    data: {
      name: 'AR Menu Scene',
      trigger_type: 'image_marker',
      status: 'draft',
      button_label: 'Order Now',
      cta_text: 'Scan the menu to see this dish in 3D',
      description: 'A 3D model of the dish appears above the menu item when scanned.',
      animation_notes: 'Dish rotates slowly, steam particle effect optional',
    }
  },
  {
    icon: CreditCard,
    label: 'Business Card AR',
    color: 'text-chart-3',
    data: {
      name: 'Business Card Scene',
      trigger_type: 'image_marker',
      status: 'draft',
      button_label: 'Visit Website',
      cta_text: 'Scan the card to see my intro video',
      description: 'A personal intro video or 3D logo appears when the business card is scanned.',
      animation_notes: 'Video autoplays, logo spins in with bounce easing',
    }
  },
  {
    icon: MapPin,
    label: 'Geo Scavenger Hunt',
    color: 'text-chart-4',
    data: {
      name: 'Geo Hunt Scene',
      trigger_type: 'geo_location',
      status: 'draft',
      button_label: 'Claim Reward',
      cta_text: 'You found the hidden location!',
      description: 'A reward or character appears when the user reaches the GPS location.',
      animation_notes: 'Reward drops in from above with confetti burst',
    }
  },
  {
    icon: Glasses,
    label: 'VR Room Portal',
    color: 'text-chart-5',
    data: {
      name: 'VR Portal Scene',
      trigger_type: 'qr_code',
      status: 'draft',
      button_label: 'Enter VR Room',
      cta_text: 'Scan to step through the portal',
      description: 'A portal opens into a fully immersive VR room or environment.',
      animation_notes: 'Portal shimmers open, ambient sound plays, room fades in',
    }
  },
  {
    icon: Zap,
    label: 'Product Showcase',
    color: 'text-primary',
    data: {
      name: 'Product AR Scene',
      trigger_type: 'qr_code',
      status: 'draft',
      button_label: 'Buy Now',
      cta_text: 'See this product in your space',
      description: 'A 3D model of the product appears in the user\'s environment at life size.',
      animation_notes: 'Product assembles from parts, highlights key features with labels',
    }
  },
];

const UPLOAD_FIELDS = [
  { field: 'trigger_image_url', label: 'Trigger Image', accept: 'image/*' },
  { field: 'model_3d_url', label: '3D Model', accept: '.glb,.gltf,.usdz,.obj' },
  { field: 'video_url', label: 'Video', accept: 'video/*' },
  { field: 'audio_url', label: 'Audio', accept: 'audio/*' },
];

export default function SceneBuilder() {
  const [showForm, setShowForm] = useState(false);
  const [editScene, setEditScene] = useState(null);
  const [form, setForm] = useState({});
  const [uploading, setUploading] = useState({});
  const queryClient = useQueryClient();

  const { data: scenes = [] } = useQuery({
    queryKey: ['scenes'],
    queryFn: () => base44.entities.ARScene.list('-created_date'),
  });

  const { data: projects = [] } = useQuery({
    queryKey: ['projects'],
    queryFn: () => base44.entities.Project.list(),
  });

  const saveMutation = useMutation({
    mutationFn: (data) => editScene?.id
      ? base44.entities.ARScene.update(editScene.id, data)
      : base44.entities.ARScene.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['scenes'] });
      setShowForm(false);
      setEditScene(null);
      toast.success(editScene?.id ? 'Scene updated' : 'Scene created');
    },
    onError: (e) => toast.error('Failed to save: ' + e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.ARScene.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['scenes'] });
      toast.success('Scene deleted');
    },
  });

  const openForm = (scene = null) => {
    setEditScene(scene);
    setForm(scene ? {...scene} : { name: '', trigger_type: 'qr_code', status: 'draft' });
    setUploading({});
    setShowForm(true);
  };

  const applyTemplate = (tpl) => {
    setForm(prev => ({ ...prev, ...tpl.data }));
    toast.success(`"${tpl.label}" template applied`);
  };

  const handleUpload = async (field, file) => {
    setUploading(prev => ({ ...prev, [field]: true }));
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      setForm(prev => ({ ...prev, [field]: file_url }));
      toast.success('File uploaded successfully');
    } catch (e) {
      toast.error('Upload failed: ' + e.message);
    } finally {
      setUploading(prev => ({ ...prev, [field]: false }));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    saveMutation.mutate(form);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="AR Scene Builder"
        subtitle="Build immersive AR/VR experiences"
        actions={
          <Button onClick={() => openForm()} className="bg-primary text-primary-foreground hover:bg-primary/90">
            <Plus className="w-4 h-4 mr-2" /> New Scene
          </Button>
        }
      />

      {scenes.length === 0 ? (
        <EmptyState
          icon={Layers}
          title="No scenes yet"
          description="Create your first AR scene with triggers, 3D objects, and media"
          actionLabel="Create Scene"
          onAction={() => openForm()}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {scenes.map(scene => (
            <div key={scene.id} className="glass rounded-xl p-5 hover:glow-primary transition-all duration-300">
              <div className="flex items-start justify-between mb-3">
                <h4 className="font-heading font-semibold text-sm text-foreground truncate">{scene.name}</h4>
                <Badge className={`text-[10px] ${statusColors[scene.status] || statusColors.draft}`}>
                  {scene.status}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground mb-2">
                Trigger: {triggerTypes.find(t => t.value === scene.trigger_type)?.label || scene.trigger_type}
              </p>
              {scene.description && (
                <p className="text-xs text-muted-foreground mb-3 line-clamp-2">{scene.description}</p>
              )}
              <div className="flex gap-2">
                <Button size="sm" variant="outline" className="flex-1 h-8 text-xs border-border/50" onClick={() => openForm(scene)}>
                  Edit
                </Button>
                <Button size="sm" variant="outline" className="h-8 text-xs border-destructive/30 text-destructive hover:bg-destructive/10"
                  onClick={() => deleteMutation.mutate(scene.id)}>
                  <Trash2 className="w-3 h-3" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={showForm} onOpenChange={() => setShowForm(false)}>
        <DialogContent className="glass-strong border-border/50 sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-heading">{editScene?.id ? 'Edit Scene' : 'New Scene'}</DialogTitle>
          </DialogHeader>

          {/* Templates */}
          {!editScene?.id && (
            <div className="mb-2">
              <p className="text-xs text-muted-foreground mb-2 font-medium">Start from a template:</p>
              <div className="grid grid-cols-3 gap-2">
                {SCENE_TEMPLATES.map(tpl => {
                  const Icon = tpl.icon;
                  return (
                    <button
                      key={tpl.label}
                      type="button"
                      onClick={() => applyTemplate(tpl)}
                      className="flex flex-col items-center gap-1.5 p-2.5 rounded-lg border border-border/50 bg-secondary/30 hover:bg-secondary/60 hover:border-primary/40 transition-all text-center group"
                    >
                      <Icon className={`w-5 h-5 ${tpl.color} group-hover:scale-110 transition-transform`} />
                      <span className="text-[10px] text-muted-foreground leading-tight">{tpl.label}</span>
                    </button>
                  );
                })}
              </div>
              <div className="border-t border-border/30 mt-3 pt-3" />
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-xs">Scene Name</Label>
                <Input value={form.name || ''} onChange={e => setForm({ ...form, name: e.target.value })}
                  className="bg-secondary/50 border-border/50" required />
              </div>
              <div className="space-y-2">
                <Label className="text-xs">Trigger Type</Label>
                <Select value={form.trigger_type || 'qr_code'} onValueChange={v => setForm({ ...form, trigger_type: v })}>
                  <SelectTrigger className="bg-secondary/50 border-border/50"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {triggerTypes.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-xs">Linked Project</Label>
                <Select value={form.project_id || ''} onValueChange={v => setForm({ ...form, project_id: v })}>
                  <SelectTrigger className="bg-secondary/50 border-border/50"><SelectValue placeholder="Select project" /></SelectTrigger>
                  <SelectContent>
                    {projects.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label className="text-xs">Status</Label>
                <Select value={form.status || 'draft'} onValueChange={v => setForm({ ...form, status: v })}>
                  <SelectTrigger className="bg-secondary/50 border-border/50"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="draft">Draft</SelectItem>
                    <SelectItem value="published">Published</SelectItem>
                    <SelectItem value="archived">Archived</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* File uploads */}
            <div className="space-y-3">
              <Label className="text-xs font-semibold">Media Assets</Label>
              <div className="grid grid-cols-2 gap-3">
                {UPLOAD_FIELDS.map(({ field, label, accept }) => (
                  <div key={field} className="space-y-1.5">
                    <Label className="text-[10px] text-muted-foreground uppercase tracking-wide">{label}</Label>
                    {form[field] ? (
                      <div className="flex items-center gap-2 px-3 py-2 rounded-md bg-primary/10 border border-primary/20">
                        <CheckCircle2 className="w-3.5 h-3.5 text-primary flex-shrink-0" />
                        <span className="text-xs text-primary truncate flex-1">Uploaded</span>
                        <button type="button" className="text-[10px] text-destructive hover:underline flex-shrink-0"
                          onClick={() => setForm({ ...form, [field]: '' })}>Remove</button>
                      </div>
                    ) : (
                      <label className={`flex items-center justify-center gap-2 h-14 rounded-lg border border-dashed border-border/50 bg-secondary/30 cursor-pointer hover:bg-secondary/50 transition-colors ${uploading[field] ? 'pointer-events-none opacity-60' : ''}`}>
                        {uploading[field] ? (
                          <><Loader2 className="w-4 h-4 animate-spin text-primary" /><span className="text-xs text-primary">Uploading…</span></>
                        ) : (
                          <><Upload className="w-4 h-4 text-muted-foreground" /><span className="text-xs text-muted-foreground">Upload {label}</span></>
                        )}
                        <input type="file" accept={accept} className="hidden"
                          onChange={e => e.target.files[0] && handleUpload(field, e.target.files[0])} />
                      </label>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-xs">Button Label</Label>
                <Input value={form.button_label || ''} onChange={e => setForm({ ...form, button_label: e.target.value })}
                  className="bg-secondary/50 border-border/50" placeholder="Learn More" />
              </div>
              <div className="space-y-2">
                <Label className="text-xs">Button URL</Label>
                <Input value={form.button_url || ''} onChange={e => setForm({ ...form, button_url: e.target.value })}
                  className="bg-secondary/50 border-border/50" placeholder="https://..." />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-xs">Text Overlay</Label>
                <Input value={form.text_overlay || ''} onChange={e => setForm({ ...form, text_overlay: e.target.value })}
                  className="bg-secondary/50 border-border/50" />
              </div>
              <div className="space-y-2">
                <Label className="text-xs">Call to Action</Label>
                <Input value={form.cta_text || ''} onChange={e => setForm({ ...form, cta_text: e.target.value })}
                  className="bg-secondary/50 border-border/50" />
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-xs">Description</Label>
              <Textarea value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })}
                className="bg-secondary/50 border-border/50 h-20" />
            </div>

            <div className="space-y-2">
              <Label className="text-xs">Animation Notes</Label>
              <Textarea value={form.animation_notes || ''} onChange={e => setForm({ ...form, animation_notes: e.target.value })}
                className="bg-secondary/50 border-border/50 h-16" />
            </div>

            <div className="flex gap-3 pt-2">
              <Button type="button" variant="outline" onClick={() => setShowForm(false)} className="flex-1 border-border/50">Cancel</Button>
              <Button type="submit" disabled={saveMutation.isPending || Object.values(uploading).some(Boolean)} className="flex-1 bg-primary text-primary-foreground hover:bg-primary/90">
                {saveMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                {editScene?.id ? 'Update Scene' : 'Create Scene'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}