import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Plus, Box, Upload, Loader2, Trash2, FileType, Fan } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '@/components/shared/PageHeader';
import EmptyState from '@/components/shared/EmptyState';
import { Badge } from '@/components/ui/badge';

const categories = [
  'characters', 'products', 'logos', 'education', 'environments',
  'vehicles', 'food', 'props', 'portals', 'ui_buttons',
];
const fileTypes = ['glb', 'gltf', 'usdz', 'obj', 'fbx', 'png', 'mp4', 'mp3'];

// 3D models and PNG logos can be opened straight in Hologram Studio.
function hologramLink(asset) {
  if (!asset.file_url) return null;
  if (['glb', 'gltf', 'obj', 'fbx'].includes(asset.file_type)) return `/hologram-studio?model=${encodeURIComponent('cloud:' + asset.id)}`;
  if (asset.file_type === 'png') return `/hologram-studio?image=${encodeURIComponent(asset.file_url)}`;
  return null;
}

const categoryColors = {
  characters: 'bg-chart-1/15 text-chart-1', products: 'bg-chart-2/15 text-chart-2',
  logos: 'bg-primary/15 text-primary', education: 'bg-chart-3/15 text-chart-3',
  environments: 'bg-chart-4/15 text-chart-4', vehicles: 'bg-chart-5/15 text-chart-5',
  food: 'bg-accent/15 text-accent', props: 'bg-muted text-muted-foreground',
  portals: 'bg-chart-3/15 text-chart-3', ui_buttons: 'bg-primary/15 text-primary',
};

export default function Assets() {
  const navigate = useNavigate();
  const [showForm, setShowForm] = useState(false);
  const [catFilter, setCatFilter] = useState('all');
  const [form, setForm] = useState({ name: '', file_type: 'glb', category: 'characters' });
  const [uploading, setUploading] = useState(false);
  const queryClient = useQueryClient();

  const { data: assets = [] } = useQuery({
    queryKey: ['assets'],
    queryFn: () => base44.entities.Asset3D.list('-created_date'),
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.Asset3D.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['assets'] });
      setShowForm(false);
      setForm({ name: '', file_type: 'glb', category: 'characters' });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.Asset3D.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['assets'] }),
  });

  const handleFileUpload = async (file) => {
    setUploading(true);
    const { file_url } = await base44.integrations.Core.UploadFile({ file });
    setForm(prev => ({ ...prev, file_url }));
    setUploading(false);
  };

  const handlePreviewUpload = async (file) => {
    const { file_url } = await base44.integrations.Core.UploadFile({ file });
    setForm(prev => ({ ...prev, preview_image_url: file_url }));
  };

  const filtered = catFilter === 'all' ? assets : assets.filter(a => a.category === catFilter);

  return (
    <div className="space-y-6">
      <PageHeader
        title="3D Object Library"
        subtitle={`${assets.length} assets uploaded`}
        actions={
          <Button onClick={() => setShowForm(true)} className="bg-primary text-primary-foreground hover:bg-primary/90">
            <Plus className="w-4 h-4 mr-2" /> Upload Asset
          </Button>
        }
      />

      <Tabs value={catFilter} onValueChange={setCatFilter}>
        <TabsList className="bg-secondary/50 border border-border/30 flex-wrap h-auto gap-1 p-1">
          <TabsTrigger value="all" className="text-xs data-[state=active]:bg-primary/15 data-[state=active]:text-primary">All</TabsTrigger>
          {categories.map(c => (
            <TabsTrigger key={c} value={c} className="text-xs data-[state=active]:bg-primary/15 data-[state=active]:text-primary capitalize">
              {c.replace('_', ' ')}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {filtered.length === 0 ? (
        <EmptyState icon={Box} title="No assets yet" description="Upload your 3D models, images, videos and audio files" actionLabel="Upload Asset" onAction={() => setShowForm(true)} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map(asset => (
            <div key={asset.id} className="glass rounded-xl overflow-hidden hover:glow-primary transition-all duration-300 group">
              <div className="h-32 bg-secondary/50 flex items-center justify-center relative">
                {asset.preview_image_url ? (
                  <img src={asset.preview_image_url} alt={asset.name} className="w-full h-full object-cover" />
                ) : (
                  <Box className="w-10 h-10 text-muted-foreground/40" />
                )}
                <Badge className="absolute top-2 right-2 text-[10px] bg-background/80">{asset.file_type?.toUpperCase()}</Badge>
              </div>
              <div className="p-4">
                <h4 className="font-heading font-semibold text-sm text-foreground truncate">{asset.name}</h4>
                <div className="flex items-center gap-2 mt-2">
                  <Badge className={`text-[10px] capitalize ${categoryColors[asset.category] || 'bg-muted text-muted-foreground'}`}>
                    {asset.category?.replace('_', ' ')}
                  </Badge>
                </div>
                <div className="flex gap-2 mt-3">
                  <Button size="sm" variant="outline" className="flex-1 h-7 text-xs border-border/50">View</Button>
                  {hologramLink(asset) && (
                    <Button size="sm" variant="outline" className="h-7 text-xs border-border/50" title="Open in Hologram Studio"
                      onClick={() => navigate(hologramLink(asset))}>
                      <Fan className="w-3 h-3 mr-1" />Hologram
                    </Button>
                  )}
                  <Button size="sm" variant="outline" className="h-7 text-xs border-destructive/30 text-destructive hover:bg-destructive/10"
                    onClick={() => deleteMutation.mutate(asset.id)}>
                    <Trash2 className="w-3 h-3" />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="glass-strong border-border/50 sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-heading">Upload Asset</DialogTitle>
          </DialogHeader>
          <form onSubmit={e => { e.preventDefault(); createMutation.mutate(form); }} className="space-y-4">
            <div className="space-y-2">
              <Label className="text-xs">Asset Name</Label>
              <Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })}
                className="bg-secondary/50 border-border/50" required />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-xs">File Type</Label>
                <Select value={form.file_type} onValueChange={v => setForm({ ...form, file_type: v })}>
                  <SelectTrigger className="bg-secondary/50 border-border/50"><SelectValue /></SelectTrigger>
                  <SelectContent>{fileTypes.map(t => <SelectItem key={t} value={t}>{t.toUpperCase()}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label className="text-xs">Category</Label>
                <Select value={form.category} onValueChange={v => setForm({ ...form, category: v })}>
                  <SelectTrigger className="bg-secondary/50 border-border/50"><SelectValue /></SelectTrigger>
                  <SelectContent>{categories.map(c => <SelectItem key={c} value={c} className="capitalize">{c.replace('_', ' ')}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label className="text-xs">Asset File</Label>
              <label className="flex items-center justify-center gap-2 h-20 rounded-lg border border-dashed border-border/50 bg-secondary/30 cursor-pointer hover:bg-secondary/50 transition-colors">
                {uploading ? <Loader2 className="w-5 h-5 animate-spin text-primary" /> : form.file_url ? (
                  <span className="text-xs text-primary">File uploaded ✓</span>
                ) : (
                  <><Upload className="w-5 h-5 text-muted-foreground" /><span className="text-xs text-muted-foreground">Click to upload</span></>
                )}
                <input type="file" className="hidden" onChange={e => e.target.files[0] && handleFileUpload(e.target.files[0])} />
              </label>
            </div>
            <div className="space-y-2">
              <Label className="text-xs">Preview Image</Label>
              <label className="flex items-center justify-center gap-2 h-16 rounded-lg border border-dashed border-border/50 bg-secondary/30 cursor-pointer hover:bg-secondary/50 transition-colors">
                {form.preview_image_url ? (
                  <span className="text-xs text-primary">Preview uploaded ✓</span>
                ) : (
                  <><FileType className="w-4 h-4 text-muted-foreground" /><span className="text-xs text-muted-foreground">Optional preview</span></>
                )}
                <input type="file" accept="image/*" className="hidden" onChange={e => e.target.files[0] && handlePreviewUpload(e.target.files[0])} />
              </label>
            </div>
            <div className="flex gap-3 pt-2">
              <Button type="button" variant="outline" onClick={() => setShowForm(false)} className="flex-1 border-border/50">Cancel</Button>
              <Button type="submit" disabled={createMutation.isPending} className="flex-1 bg-primary text-primary-foreground hover:bg-primary/90">
                {createMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Upload
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}