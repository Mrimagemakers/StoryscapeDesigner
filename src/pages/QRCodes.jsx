import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Plus, QrCode, Loader2, Trash2, ScanLine, Download, Upload } from 'lucide-react';
import PageHeader from '@/components/shared/PageHeader';
import EmptyState from '@/components/shared/EmptyState';
import { Badge } from '@/components/ui/badge';

const colorStyles = [
  { value: 'default', label: 'Default (Black)' },
  { value: 'turquoise', label: 'Turquoise' },
  { value: 'gold', label: 'Gold' },
  { value: 'navy', label: 'Navy' },
  { value: 'white', label: 'White' },
];

export default function QRCodes() {
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', destination_url: '', color_style: 'default' });
  const queryClient = useQueryClient();

  const { data: qrCodes = [] } = useQuery({
    queryKey: ['qrCodes'],
    queryFn: () => base44.entities.QRCode.list('-created_date'),
  });

  const { data: projects = [] } = useQuery({
    queryKey: ['projects'],
    queryFn: () => base44.entities.Project.list(),
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.QRCode.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['qrCodes'] });
      setShowForm(false);
      setForm({ name: '', destination_url: '', color_style: 'default' });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.QRCode.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['qrCodes'] }),
  });

  const handleLogoUpload = async (file) => {
    const { file_url } = await base44.integrations.Core.UploadFile({ file });
    setForm(prev => ({ ...prev, logo_url: file_url }));
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="QR Code Generator"
        subtitle="Generate dynamic QR codes for your projects"
        actions={
          <Button onClick={() => setShowForm(true)} className="bg-primary text-primary-foreground hover:bg-primary/90">
            <Plus className="w-4 h-4 mr-2" /> Generate QR
          </Button>
        }
      />

      {qrCodes.length === 0 ? (
        <EmptyState icon={QrCode} title="No QR codes yet" description="Generate your first dynamic QR code" actionLabel="Generate QR Code" onAction={() => setShowForm(true)} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {qrCodes.map(qr => (
            <div key={qr.id} className="glass rounded-xl p-5 hover:glow-primary transition-all duration-300">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-12 h-12 rounded-lg bg-foreground/5 border border-border/50 flex items-center justify-center">
                  <QrCode className="w-6 h-6 text-primary" />
                </div>
                <div className="min-w-0 flex-1">
                  <h4 className="font-heading font-semibold text-sm text-foreground truncate">{qr.name}</h4>
                  {qr.campaign_name && <p className="text-[10px] text-muted-foreground">{qr.campaign_name}</p>}
                </div>
              </div>
              <p className="text-xs text-primary truncate mb-2">{qr.destination_url}</p>
              {qr.custom_slug && <p className="text-[10px] text-muted-foreground mb-2">Slug: {qr.custom_slug}</p>}
              <div className="flex items-center gap-2 mb-3">
                <Badge className="text-[10px] bg-primary/15 text-primary flex items-center gap-1">
                  <ScanLine className="w-3 h-3" /> {qr.scan_count || 0} scans
                </Badge>
                <Badge className="text-[10px] bg-secondary text-muted-foreground capitalize">{qr.color_style}</Badge>
              </div>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" className="flex-1 h-7 text-xs border-border/50">
                  <Download className="w-3 h-3 mr-1" /> PNG
                </Button>
                <Button size="sm" variant="outline" className="flex-1 h-7 text-xs border-border/50">
                  <Download className="w-3 h-3 mr-1" /> SVG
                </Button>
                <Button size="sm" variant="outline" className="h-7 text-xs border-destructive/30 text-destructive hover:bg-destructive/10"
                  onClick={() => deleteMutation.mutate(qr.id)}>
                  <Trash2 className="w-3 h-3" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="glass-strong border-border/50 sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-heading">Generate QR Code</DialogTitle>
          </DialogHeader>
          <form onSubmit={e => { e.preventDefault(); createMutation.mutate(form); }} className="space-y-4">
            <div className="space-y-2">
              <Label className="text-xs">QR Name</Label>
              <Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })}
                className="bg-secondary/50 border-border/50" required />
            </div>
            <div className="space-y-2">
              <Label className="text-xs">Destination URL</Label>
              <Input value={form.destination_url} onChange={e => setForm({ ...form, destination_url: e.target.value })}
                className="bg-secondary/50 border-border/50" placeholder="xr.pengamepublishing.com/..." required />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-xs">Campaign Name</Label>
                <Input value={form.campaign_name || ''} onChange={e => setForm({ ...form, campaign_name: e.target.value })}
                  className="bg-secondary/50 border-border/50" />
              </div>
              <div className="space-y-2">
                <Label className="text-xs">Custom Slug</Label>
                <Input value={form.custom_slug || ''} onChange={e => setForm({ ...form, custom_slug: e.target.value })}
                  className="bg-secondary/50 border-border/50" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-xs">Linked Project</Label>
                <Select value={form.project_id || ''} onValueChange={v => setForm({ ...form, project_id: v })}>
                  <SelectTrigger className="bg-secondary/50 border-border/50"><SelectValue placeholder="Select..." /></SelectTrigger>
                  <SelectContent>{projects.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label className="text-xs">Color Style</Label>
                <Select value={form.color_style || 'default'} onValueChange={v => setForm({ ...form, color_style: v })}>
                  <SelectTrigger className="bg-secondary/50 border-border/50"><SelectValue /></SelectTrigger>
                  <SelectContent>{colorStyles.map(c => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label className="text-xs">Logo (Optional)</Label>
              <label className="flex items-center justify-center gap-2 h-14 rounded-lg border border-dashed border-border/50 bg-secondary/30 cursor-pointer hover:bg-secondary/50 transition-colors">
                {form.logo_url ? <span className="text-xs text-primary">Logo uploaded ✓</span> : (
                  <><Upload className="w-4 h-4 text-muted-foreground" /><span className="text-xs text-muted-foreground">Upload logo</span></>
                )}
                <input type="file" accept="image/*" className="hidden" onChange={e => e.target.files[0] && handleLogoUpload(e.target.files[0])} />
              </label>
            </div>
            <div className="flex gap-3 pt-2">
              <Button type="button" variant="outline" onClick={() => setShowForm(false)} className="flex-1 border-border/50">Cancel</Button>
              <Button type="submit" disabled={createMutation.isPending} className="flex-1 bg-primary text-primary-foreground hover:bg-primary/90">
                {createMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Generate
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}