import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { ScanLine, Smartphone, MousePointer, Video, MapPin, Users, QrCode, BarChart3 } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, AreaChart, Area } from 'recharts';
import PageHeader from '@/components/shared/PageHeader';
import StatCard from '@/components/shared/StatCard';

const COLORS = ['hsl(174, 100%, 50%)', 'hsl(45, 100%, 55%)', 'hsl(265, 80%, 60%)', 'hsl(340, 75%, 55%)', 'hsl(200, 80%, 55%)'];

export default function Analytics() {
  const { data: scanEvents = [] } = useQuery({
    queryKey: ['scanEvents'],
    queryFn: () => base44.entities.ScanEvent.list('-created_date'),
  });

  const { data: projects = [] } = useQuery({
    queryKey: ['projects'],
    queryFn: () => base44.entities.Project.list(),
  });

  const { data: qrCodes = [] } = useQuery({
    queryKey: ['qrCodes'],
    queryFn: () => base44.entities.QRCode.list(),
  });

  // Compute analytics
  const totalScans = scanEvents.length;
  const qrScans = scanEvents.filter(e => e.event_type === 'qr_scan').length;
  const geoUnlocks = scanEvents.filter(e => e.event_type === 'geo_unlock').length;
  const buttonClicks = scanEvents.filter(e => e.event_type === 'button_click').length;
  const videoViews = scanEvents.filter(e => e.event_type === 'video_view').length;
  const leads = scanEvents.filter(e => e.event_type === 'lead_submit').length;

  // Device breakdown
  const deviceData = ['ios', 'android', 'desktop', 'other'].map(d => ({
    name: d.charAt(0).toUpperCase() + d.slice(1),
    value: scanEvents.filter(e => e.device_type === d).length || 0,
  })).filter(d => d.value > 0);

  // Event type breakdown
  const eventData = [
    { name: 'QR Scans', value: qrScans },
    { name: 'Image Scans', value: scanEvents.filter(e => e.event_type === 'image_scan').length },
    { name: 'Geo Unlocks', value: geoUnlocks },
    { name: 'Button Clicks', value: buttonClicks },
    { name: 'Video Views', value: videoViews },
    { name: 'Leads', value: leads },
  ].filter(d => d.value > 0);

  // Scans by project
  const projectScans = projects.map(p => ({
    name: p.name?.substring(0, 12) || 'Unnamed',
    scans: p.scan_count || 0,
  })).sort((a, b) => b.scans - a.scans).slice(0, 8);

  // Top QR codes
  const topQR = qrCodes.sort((a, b) => (b.scan_count || 0) - (a.scan_count || 0)).slice(0, 5);

  return (
    <div className="space-y-8">
      <PageHeader title="Analytics" subtitle="Track scans, engagement, and performance" />

      {/* Stats row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        <StatCard label="Total Scans" value={totalScans} icon={ScanLine} color="primary" />
        <StatCard label="QR Scans" value={qrScans} icon={QrCode} color="accent" />
        <StatCard label="Geo Unlocks" value={geoUnlocks} icon={MapPin} color="chart3" />
        <StatCard label="Button Clicks" value={buttonClicks} icon={MousePointer} color="chart4" />
        <StatCard label="Video Views" value={videoViews} icon={Video} color="chart5" />
        <StatCard label="Leads" value={leads} icon={Users} color="primary" />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Scans by Project */}
        <div className="glass rounded-xl p-5">
          <h3 className="font-heading font-semibold text-sm text-foreground mb-4">Scans by Project</h3>
          {projectScans.length > 0 ? (
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={projectScans}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(222, 30%, 18%)" />
                <XAxis dataKey="name" tick={{ fill: 'hsl(215, 20%, 55%)', fontSize: 10 }} />
                <YAxis tick={{ fill: 'hsl(215, 20%, 55%)', fontSize: 10 }} />
                <Tooltip contentStyle={{ background: 'hsl(222, 44%, 9%)', border: '1px solid hsl(222, 30%, 18%)', borderRadius: 8, color: 'hsl(210, 40%, 96%)' }} />
                <Bar dataKey="scans" fill="hsl(174, 100%, 50%)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[250px] flex items-center justify-center text-sm text-muted-foreground">
              <BarChart3 className="w-8 h-8 mr-2 opacity-30" /> No data yet
            </div>
          )}
        </div>

        {/* Event Type Breakdown */}
        <div className="glass rounded-xl p-5">
          <h3 className="font-heading font-semibold text-sm text-foreground mb-4">Event Breakdown</h3>
          {eventData.length > 0 ? (
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie data={eventData} cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={3} dataKey="value">
                  {eventData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={{ background: 'hsl(222, 44%, 9%)', border: '1px solid hsl(222, 30%, 18%)', borderRadius: 8, color: 'hsl(210, 40%, 96%)' }} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[250px] flex items-center justify-center text-sm text-muted-foreground">No event data yet</div>
          )}
          {eventData.length > 0 && (
            <div className="flex flex-wrap gap-3 mt-2">
              {eventData.map((item, i) => (
                <div key={item.name} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <div className="w-2.5 h-2.5 rounded-full" style={{ background: COLORS[i % COLORS.length] }} />
                  {item.name} ({item.value})
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Device Types */}
        <div className="glass rounded-xl p-5">
          <h3 className="font-heading font-semibold text-sm text-foreground mb-4">Device Types</h3>
          {deviceData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={deviceData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(222, 30%, 18%)" />
                <XAxis type="number" tick={{ fill: 'hsl(215, 20%, 55%)', fontSize: 10 }} />
                <YAxis type="category" dataKey="name" tick={{ fill: 'hsl(215, 20%, 55%)', fontSize: 10 }} width={60} />
                <Tooltip contentStyle={{ background: 'hsl(222, 44%, 9%)', border: '1px solid hsl(222, 30%, 18%)', borderRadius: 8, color: 'hsl(210, 40%, 96%)' }} />
                <Bar dataKey="value" fill="hsl(45, 100%, 55%)" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[200px] flex items-center justify-center text-sm text-muted-foreground">
              <Smartphone className="w-6 h-6 mr-2 opacity-30" /> No device data yet
            </div>
          )}
        </div>

        {/* Top QR Codes */}
        <div className="glass rounded-xl p-5">
          <h3 className="font-heading font-semibold text-sm text-foreground mb-4">Top QR Codes</h3>
          {topQR.length > 0 ? (
            <div className="space-y-3">
              {topQR.map((qr, i) => (
                <div key={qr.id} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-bold text-muted-foreground w-5">#{i + 1}</span>
                    <div>
                      <p className="text-sm font-medium text-foreground">{qr.name}</p>
                      <p className="text-[10px] text-muted-foreground truncate max-w-[200px]">{qr.destination_url}</p>
                    </div>
                  </div>
                  <span className="text-sm font-heading font-bold text-primary">{qr.scan_count || 0}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="h-[200px] flex items-center justify-center text-sm text-muted-foreground">
              <QrCode className="w-6 h-6 mr-2 opacity-30" /> No QR codes yet
            </div>
          )}
        </div>
      </div>
    </div>
  );
}