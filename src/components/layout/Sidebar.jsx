import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { NAV_GROUPS } from './navItems';

export default function Sidebar({ onClose }) {
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();

  return (
    <aside className={cn(
      'fixed left-0 top-0 h-screen glass-strong z-50 flex flex-col transition-[width] duration-300',
      collapsed ? 'w-16' : 'w-60',
    )}>
      <Link to="/" onClick={onClose} className="flex items-center gap-3 px-4 h-16 border-b border-border/50">
        <span aria-hidden="true" className="w-8 h-8 rounded-full flex-shrink-0 bg-[conic-gradient(from_200deg,#8B7CFF,#5BE3F0,#FFB547,#FF7AD9,#8B7CFF)] p-[2px]">
          <span className="block w-full h-full rounded-full bg-background" />
        </span>
        {!collapsed && (
          <span className="leading-tight">
            <span className="block font-heading text-sm text-foreground">StoryScape</span>
            <span className="block text-[11px] text-muted-foreground">AR Studio</span>
          </span>
        )}
      </Link>

      <nav className="flex-1 py-4 px-2 overflow-y-auto" aria-label="Main">
        {NAV_GROUPS.map((group, gi) => (
          <div key={gi} className={cn(gi > 0 && 'mt-5')}>
            {group.label && !collapsed && <p className="px-3 mb-1.5 text-[11px] text-muted-foreground/80">{group.label}</p>}
            {group.label && collapsed && <div className="mx-3 mb-2 border-t border-border/50" />}
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const active = item.path === '/' ? location.pathname === '/' : location.pathname.startsWith(item.path);
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={onClose}
                    title={collapsed ? item.label : undefined}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'relative flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors',
                      active ? 'bg-primary/15 text-foreground' : 'text-muted-foreground hover:text-foreground hover:bg-secondary/60',
                    )}
                  >
                    {active && <span aria-hidden="true" className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-full bg-primary" />}
                    <item.icon className={cn('w-[18px] h-[18px] flex-shrink-0', active && 'text-primary')} />
                    {!collapsed && <span>{item.label}</span>}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <button
        onClick={() => setCollapsed(!collapsed)}
        aria-label={collapsed ? 'Expand the menu' : 'Collapse the menu'}
        className="hidden lg:flex items-center justify-center h-10 border-t border-border/50 text-muted-foreground hover:text-foreground transition-colors"
      >
        {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
      </button>
    </aside>
  );
}
