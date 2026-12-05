import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, FolderOpen, Layers, Box, QrCode,
  MapPin, BarChart3, ChevronLeft, ChevronRight, Sparkles, LayoutTemplate, Glasses, BookOpen, Fan, Wand2, Boxes
} from 'lucide-react';
import { cn } from '@/lib/utils';

const navItems = [
  { path: '/', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/projects', label: 'Projects', icon: FolderOpen },
  { path: '/templates', label: 'Templates', icon: LayoutTemplate },
  { path: '/scene-builder', label: 'Scene Builder', icon: Layers },
  { path: '/assets', label: '3D Library', icon: Box },
  { path: '/qr-codes', label: 'QR Codes', icon: QrCode },
  { path: '/geo-tags', label: 'Geospatial', icon: MapPin },
  { path: '/analytics', label: 'Analytics', icon: BarChart3 },
  { path: '/vr-browser', label: 'VR Browser', icon: Glasses },
  { path: '/book-designer', label: 'Book Designer', icon: BookOpen },
  { path: '/hologram-studio', label: 'Hologram Studio', icon: Fan },
  { path: '/xr-designer', label: 'WebXR Designer', icon: Boxes },
  { path: '/design-sources', label: 'Design Sources', icon: Wand2 },
];

export default function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();

  return (
    <aside className={cn(
      "fixed left-0 top-0 h-screen glass-strong z-50 flex flex-col transition-all duration-300",
      collapsed ? "w-16" : "w-60"
    )}>
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 h-16 border-b border-border/50">
        <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center flex-shrink-0">
          <Sparkles className="w-4 h-4 text-primary" />
        </div>
        {!collapsed && (
          <div className="overflow-hidden">
            <p className="font-heading font-bold text-sm text-foreground leading-tight">StoryScape</p>
            <p className="text-[10px] text-primary font-medium">AR Studio</p>
          </div>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 py-4 px-2 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all duration-200 group",
                isActive
                  ? "bg-primary/10 text-primary glow-border"
                  : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
              )}
            >
              <item.icon className={cn("w-4.5 h-4.5 flex-shrink-0", isActive && "text-primary")} />
              {!collapsed && <span className="font-medium">{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      {/* Collapse toggle */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="flex items-center justify-center h-10 border-t border-border/50 text-muted-foreground hover:text-foreground transition-colors"
      >
        {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
      </button>
    </aside>
  );
}