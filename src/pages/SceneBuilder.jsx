import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Layers, Upload, Loader2, Trash2 } from 'lucide-react';
import PageHeader from '@/components/shared/PageHeader';
import EmptyState from '@/components/shared/EmptyState';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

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

export default function SceneBuilder() {
  const [showForm, setShowForm] = useState(false);
  const [editScene, setEditScene] = useState(null);
  const [form, setForm] = useState({});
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
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.ARScene.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['scenes'] }),
  });

  const openForm = (scene = null) => {
    setEditScene(scene);
    setForm(scene || { name: '', trigger_type: 'qr_code', status: 'draft' });
    setShowForm(true);
  };

  const handleUpload = async (field, file) => {
    const { file_url } = await base44.integrations.Core.UploadFile({ file });
    setForm(prev => ({ ...prev, [field]: file_url }));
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
        <DialogContent className="glass-strong border-border/50 sm:max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-heading">{editScene?.id ? 'Edit Scene' : 'New Scene'}</DialogTitle>
          </DialogHeader>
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

            {/* File uploads */}
            <div className="space-y-3">
              <Label className="text-xs font-semibold">Media Assets</Label>
              {['trigger_image_url', 'model_3d_url', 'video_url', 'audio_url'].map(field => (
                <div key={field} className="flex items-center gap-3">
                  <Label className="text-xs text-muted-foreground w-28 flex-shrink-0">
                    {field.replace('_url', '').replace(/_/g, ' ').replace('model 3d', '3D Model')}
                  </Label>
                  {form[field] ? (
                    <div className="flex items-center gap-2 flex-1">
                      <span className="text-xs text-primary truncate flex-1">Uploaded</span>
                      <Button type="button" size="sm" variant="ghost" className="h-6 text-xs text-destructive"
                        onClick={() => setForm({ ...form, [field]: '' })}>Remove</Button>
                    </div>
                  ) : (
                    <label className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-secondary/50 border border-border/50 cursor-pointer hover:bg-secondary transition-colors text-xs text-muted-foreground">
                      <Upload className="w-3 h-3" /> Upload
                      <input type="file" className="hidden" onChange={e => e.target.files[0] && handleUpload(field, e.target.files[0])} />
                    </label>
                  )}
                </div>
              ))}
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
              <Button type="submit" disabled={saveMutation.isPending} className="flex-1 bg-primary text-primary-foreground hover:bg-primary/90">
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