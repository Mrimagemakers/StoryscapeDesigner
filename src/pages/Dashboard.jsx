import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { FolderOpen, ScanLine, Layers, MapPin, QrCode, Sparkles } from 'lucide-react';
import StatCard from '@/components/shared/StatCard';
import PageHeader from '@/components/shared/PageHeader';
import QuickActions from '@/components/dashboard/QuickActions';
import RecentProjects from '@/components/dashboard/RecentProjects';

export default function Dashboard() {
  const { data: projects = [] } = useQuery({
    queryKey: ['projects'],
    queryFn: () => base44.entities.Project.list('-created_date', 10),
  });

  const { data: scenes = [] } = useQuery({
    queryKey: ['scenes'],
    queryFn: () => base44.entities.ARScene.list(),
  });

  const { data: geoTags = [] } = useQuery({
    queryKey: ['geoTags'],
    queryFn: () => base44.entities.GeoTag.list(),
  });

  const { data: qrCodes = [] } = useQuery({
    queryKey: ['qrCodes'],
    queryFn: () => base44.entities.QRCode.list(),
  });

  const { data: scanEvents = [] } = useQuery({
    queryKey: ['scanEvents'],
    queryFn: () => base44.entities.ScanEvent.list(),
  });

  const totalScans = scanEvents.length;
  const activeScenes = scenes.filter(s => s.status === 'published').length;
  const activeGeo = geoTags.filter(g => g.status === 'active').length;
  const qrScans = scanEvents.filter(s => s.event_type === 'qr_scan').length;

  return (
    <div className="space-y-8">
      <PageHeader
        title="Dashboard"
        subtitle="Create. Scan. Experience."
      />

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard label="Total Projects" value={projects.length} icon={FolderOpen} color="primary" trend={12} />
        <StatCard label="Total Scans" value={totalScans} icon={ScanLine} color="accent" trend={8} />
        <StatCard label="Active Scenes" value={activeScenes} icon={Layers} color="chart3" />
        <StatCard label="Geo Campaigns" value={activeGeo} icon={MapPin} color="chart4" />
        <StatCard label="QR Scans" value={qrScans} icon={QrCode} color="chart5" />
      </div>

      {/* Quick Actions */}
      <div>
        <h3 className="font-heading font-semibold text-foreground mb-4 flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-primary" />
          Quick Create
        </h3>
        <QuickActions />
      </div>

      {/* Recent Projects */}
      <RecentProjects projects={projects} />
    </div>
  );
}