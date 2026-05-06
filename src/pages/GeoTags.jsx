import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Plus, MapPin, Loader2, Trash2 } from 'lucide-react';
import PageHeader from '@/components/shared/PageHeader';
import EmptyState from '@/components/shared/EmptyState';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';

const zoneTypes = [
  { value: 'scavenger_hunt', label: 'Scavenger Hunt' },
  { value: 'reward_location', label: 'Reward Location' },
  { value: 'event_zone', label: 'Event Zone' },
  { value: 'store_unlock', label: 'Store Unlock' },
  { value: 'school_library', label: 'School/Library' },
  { value: 'tourist_activation', label: 'Tourist Activation' },
];

const statusColors = {
  active: 'bg-primary/15 text-primary',
  inactive: 'bg-muted text-muted-foreground',
  scheduled: 'bg-accent/15 text-accent',
};

export default function GeoTags() {
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ location_name: '', latitude: '', longitude: '', radius_feet: 150, zone_type: 'scavenger_hunt', status: 'inactive', qr_required: false, image_scan_required: false });
  const queryClient = useQueryClient();

  const { data: geoTags = [] } = useQuery({
    queryKey: ['geoTags'],
    queryFn: () => base44.entities.GeoTag.list('-created_date'),
  });

  const { data: projects = [] } = useQuery({
    queryKey: ['projects'],
    queryFn: () => base44.entities.Project.list(),
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.GeoTag.create({
      ...data,
      latitude: parseFloat(data.latitude),
      longitude: parseFloat(data.longitude),
      radius_feet: parseInt(data.radius_feet),
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['geoTags'] });
      setShowForm(false);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.GeoTag.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['geoTags'] }),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Geospatial Tagging"
        subtitle="Create location-based AR experiences"
        actions={
          <Button onClick={() => setShowForm(true)} className="bg-primary text-primary-foreground hover:bg-primary/90">
            <Plus className="w-4 h-4 mr-2" /> New Geo Zone
          </Button>
        }
      />

      {geoTags.length === 0 ? (
        <EmptyState icon={MapPin} title="No geo zones yet" description="Create location-based AR zones and scavenger hunts" actionLabel="Create Geo Zone" onAction={() => setShowForm(true)} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {geoTags.map(tag => (
            <div key={tag.id} className="glass rounded-xl p-5 hover:glow-primary transition-all duration-300">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-chart-4/10 border border-chart-4/20 flex items-center justify-center">
                    <MapPin className="w-4 h-4 text-chart-4" />
                  </div>
                  <div>
                    <h4 className="font-heading font-semibold text-sm text-foreground">{tag.location_name}</h4>
                    <p className="text-[10px] text-muted-foreground capitalize">{tag.zone_type?.replace('_', ' ')}</p>
                  </div>
                </div>
                <Badge className={`text-[10px] ${statusColors[tag.status] || statusColors.inactive}`}>{tag.status}</Badge>
              </div>
              <div className="text-xs text-muted-foreground space-y-1 mb-3">
                <p>📍 {tag.latitude?.toFixed(4)}, {tag.longitude?.toFixed(4)}</p>
                <p>📏 Radius: {tag.radius_feet}ft</p>
                {tag.unlock_message && <p>🔓 {tag.unlock_message}</p>}
                {tag.reward && <p>🎁 {tag.reward}</p>}
              </div>
              <div className="flex items-center gap-2 mb-3">
                {tag.qr_required && <Badge className="text-[10px] bg-primary/10 text-primary">QR Required</Badge>}
                {tag.image_scan_required && <Badge className="text-[10px] bg-accent/10 text-accent">Image Scan</Badge>}
              </div>
              <Button size="sm" variant="outline" className="w-full h-7 text-xs border-destructive/30 text-destructive hover:bg-destructive/10"
                onClick={() => deleteMutation.mutate(tag.id)}>
                <Trash2 className="w-3 h-3 mr-1" /> Remove
              </Button>
            </div>
          ))}
        </div>
      )}

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="glass-strong border-border/50 sm:max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-heading">New Geo Zone</DialogTitle>
          </DialogHeader>
          <form onSubmit={e => { e.preventDefault(); createMutation.mutate(form); }} className="space-y-4">
            <div className="space-y-2">
              <Label className="text-xs">Location Name</Label>
              <Input value={form.location_name} onChange={e => setForm({ ...form, location_name: e.target.value })}
                className="bg-secondary/50 border-border/50" required />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-2">
                <Label className="text-xs">Latitude</Label>
                <Input type="number" step="any" value={form.latitude} onChange={e => setForm({ ...form, latitude: e.target.value })}
                  className="bg-secondary/50 border-border/50" required />
              </div>
              <div className="space-y-2">
                <Label className="text-xs">Longitude</Label>
                <Input type="number" step="any" value={form.longitude} onChange={e => setForm({ ...form, longitude: e.target.value })}
                  className="bg-secondary/50 border-border/50" required />
              </div>
              <div className="space-y-2">
                <Label className="text-xs">Radius (ft)</Label>
                <Input type="number" value={form.radius_feet} onChange={e => setForm({ ...form, radius_feet: e.target.value })}
                  className="bg-secondary/50 border-border/50" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-xs">Zone Type</Label>
                <Select value={form.zone_type} onValueChange={v => setForm({ ...form, zone_type: v })}>
                  <SelectTrigger className="bg-secondary/50 border-border/50"><SelectValue /></SelectTrigger>
                  <SelectContent>{zoneTypes.map(z => <SelectItem key={z.value} value={z.value}>{z.label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label className="text-xs">Status</Label>
                <Select value={form.status} onValueChange={v => setForm({ ...form, status: v })}>
                  <SelectTrigger className="bg-secondary/50 border-border/50"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                    <SelectItem value="scheduled">Scheduled</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label className="text-xs">Linked Project</Label>
              <Select value={form.project_id || ''} onValueChange={v => setForm({ ...form, project_id: v })}>
                <SelectTrigger className="bg-secondary/50 border-border/50"><SelectValue placeholder="Select project..." /></SelectTrigger>
                <SelectContent>{projects.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label className="text-xs">Unlock Message</Label>
              <Textarea value={form.unlock_message || ''} onChange={e => setForm({ ...form, unlock_message: e.target.value })}
                className="bg-secondary/50 border-border/50 h-16" placeholder="Message shown when user enters zone" />
            </div>
            <div className="space-y-2">
              <Label className="text-xs">Reward</Label>
              <Input value={form.reward || ''} onChange={e => setForm({ ...form, reward: e.target.value })}
                className="bg-secondary/50 border-border/50" placeholder="Golden Peach Token" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-xs">Start Date</Label>
                <Input type="date" value={form.start_date || ''} onChange={e => setForm({ ...form, start_date: e.target.value })}
                  className="bg-secondary/50 border-border/50" />
              </div>
              <div className="space-y-2">
                <Label className="text-xs">End Date</Label>
                <Input type="date" value={form.end_date || ''} onChange={e => setForm({ ...form, end_date: e.target.value })}
                  className="bg-secondary/50 border-border/50" />
              </div>
            </div>
            <div className="flex items-center justify-between">
              <Label className="text-xs">QR Required</Label>
              <Switch checked={form.qr_required} onCheckedChange={v => setForm({ ...form, qr_required: v })} />
            </div>
            <div className="flex items-center justify-between">
              <Label className="text-xs">Image Scan Required</Label>
              <Switch checked={form.image_scan_required} onCheckedChange={v => setForm({ ...form, image_scan_required: v })} />
            </div>
            <div className="flex gap-3 pt-2">
              <Button type="button" variant="outline" onClick={() => setShowForm(false)} className="flex-1 border-border/50">Cancel</Button>
              <Button type="submit" disabled={createMutation.isPending} className="flex-1 bg-primary text-primary-foreground hover:bg-primary/90">
                {createMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Create Zone
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}