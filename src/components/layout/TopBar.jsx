import React, { useState } from 'react';
import { Search, Menu, User } from 'lucide-react';
import CommandPalette from './CommandPalette';

export default function TopBar({ onMenuToggle }) {
  const [open, setOpen] = useState(false);
  const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);

  return (
    <header className="h-16 border-b border-border/50 glass-strong flex items-center gap-3 px-4 sm:px-6 sticky top-0 z-40">
      <button onClick={onMenuToggle} className="lg:hidden text-muted-foreground hover:text-foreground" aria-label="Open the menu">
        <Menu className="w-5 h-5" />
      </button>
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-2 h-9 px-3 rounded-full bg-secondary/60 border border-border/60 text-sm text-muted-foreground hover:text-foreground hover:border-primary/40 transition-colors w-full max-w-sm"
      >
        <Search className="w-4 h-4" />
        <span className="flex-1 text-left">Find a tool or start something</span>
        <kbd className="hidden sm:inline text-[11px] px-1.5 py-0.5 rounded bg-background/70 border border-border/60">{isMac ? '⌘' : 'Ctrl'} K</kbd>
      </button>
      <div className="flex-1" />
      <div className="w-8 h-8 rounded-full bg-primary/15 border border-primary/30 flex items-center justify-center" aria-label="Your account">
        <User className="w-4 h-4 text-primary" />
      </div>
      <CommandPalette open={open} onOpenChange={setOpen} />
    </header>
  );
}
