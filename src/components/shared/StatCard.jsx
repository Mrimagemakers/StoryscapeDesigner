import React from 'react';
import { cn } from '@/lib/utils';

export default function StatCard({ label, value, icon: Icon, trend, color = 'primary' }) {
  const colorMap = {
    primary: 'text-primary bg-primary/10 border-primary/20',
    accent: 'text-accent bg-accent/10 border-accent/20',
    chart3: 'text-chart-3 bg-chart-3/10 border-chart-3/20',
    chart4: 'text-chart-4 bg-chart-4/10 border-chart-4/20',
    chart5: 'text-chart-5 bg-chart-5/10 border-chart-5/20',
  };

  return (
    <div className="rounded-xl glass p-5 flex items-start justify-between group hover:glow-primary transition-all duration-300">
      <div>
        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{label}</p>
        <p className="text-2xl font-heading font-bold text-foreground mt-1">{value}</p>
        {trend && (
          <p className={cn("text-xs mt-1", trend > 0 ? "text-primary" : "text-destructive")}>
            {trend > 0 ? '+' : ''}{trend}% this week
          </p>
        )}
      </div>
      <div className={cn("w-10 h-10 rounded-lg flex items-center justify-center border", colorMap[color])}>
        <Icon className="w-5 h-5" />
      </div>
    </div>
  );
}