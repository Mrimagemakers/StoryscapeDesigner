import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { base44 } from '@/api/base44Client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';

const projectTypes = [
  { value: 'ar_book', label: 'AR Book' },
  { value: 'ar_poster', label: 'AR Poster' },
  { value: 'ar_banner', label: 'AR Banner' },
  { value: 'ar_menu', label: 'AR Menu' },
  { value: 'ar_business_card', label: 'Business Card' },
  { value: 'ar_packaging', label: 'AR Packaging' },
  { value: 'vr_scene', label: 'VR Scene' },
  { value: 'geo_hunt', label: 'Geo Hunt' },
  { value: 'classroom', label: 'Classroom' },
];

export default function ProjectForm({ open, onClose, project }) {
  const [form, setForm] = useState(project || { name: '', type: 'ar_book', description: '', status: 'draft' });
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: (data) => project?.id
      ? base44.entities.Project.update(project.id, data)
      : base44.entities.Project.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      onClose();
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    mutation.mutate(form);
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="glass-strong border-border/50 sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-heading">{project?.id ? 'Edit Project' : 'Create Project'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label className="text-xs">Project Name</Label>
            <Input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="My AR Project"
              className="bg-secondary/50 border-border/50"
              required
            />
          </div>
          <div className="space-y-2">
            <Label className="text-xs">Project Type</Label>
            <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v })}>
              <SelectTrigger className="bg-secondary/50 border-border/50">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {projectTypes.map(t => (
                  <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label className="text-xs">Status</Label>
            <Select value={form.status || 'draft'} onValueChange={(v) => setForm({ ...form, status: v })}>
              <SelectTrigger className="bg-secondary/50 border-border/50">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="paused">Paused</SelectItem>
                <SelectItem value="archived">Archived</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label className="text-xs">Description</Label>
            <Textarea
              value={form.description || ''}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Describe your project..."
              className="bg-secondary/50 border-border/50 h-20"
            />
          </div>
          <div className="flex gap-3 pt-2">
            <Button type="button" variant="outline" onClick={onClose} className="flex-1 border-border/50">Cancel</Button>
            <Button type="submit" disabled={mutation.isPending} className="flex-1 bg-primary text-primary-foreground hover:bg-primary/90">
              {mutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              {project?.id ? 'Update' : 'Create'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}