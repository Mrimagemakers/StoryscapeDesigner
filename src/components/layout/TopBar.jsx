import React from 'react';
import { Bell, Search, User, Menu } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

export default function TopBar({ onMenuToggle }) {
  return (
    <header className="h-16 border-b border-border/50 glass-strong flex items-center justify-between px-6 sticky top-0 z-40">
      <div className="flex items-center gap-3 flex-1 max-w-md">
        <button onClick={onMenuToggle} className="lg:hidden text-muted-foreground hover:text-foreground">
          <Menu className="w-5 h-5" />
        </button>
        <Search className="w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Search projects, assets, QR codes..."
          className="bg-secondary/50 border-border/50 text-sm h-9 focus:ring-primary/30"
        />
      </div>
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-foreground">
          <Bell className="w-4 h-4" />
        </Button>
        <div className="w-8 h-8 rounded-full bg-primary/20 border border-primary/30 flex items-center justify-center">
          <User className="w-4 h-4 text-primary" />
        </div>
      </div>
    </header>
  );
}