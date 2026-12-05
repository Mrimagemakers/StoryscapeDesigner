import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { NAV_GROUPS, CREATE_ACTIONS } from './navItems';

// Press Ctrl K (⌘K on Mac) anywhere to jump to a tool or start something new.
export default function CommandPalette({ open, onOpenChange }) {
  const navigate = useNavigate();

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onOpenChange]);

  const go = (path) => {
    onOpenChange(false);
    navigate(path);
  };

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <CommandInput placeholder="Go to a tool or start something…" />
      <CommandList>
        <CommandEmpty>Nothing matches that. Try “hologram”, “QR” or “Meshy”.</CommandEmpty>
        <CommandGroup heading="Start something">
          {CREATE_ACTIONS.map((a) => (
            <CommandItem key={a.id} value={`new ${a.label} ${a.hint}`} onSelect={() => go(a.path)}>
              <Plus className="mr-2" />
              <span>New {a.label}</span>
              <span className="ml-auto text-xs text-muted-foreground hidden sm:inline">{a.hint}</span>
            </CommandItem>
          ))}
        </CommandGroup>
        {NAV_GROUPS.map((g, i) => (
          <CommandGroup key={i} heading={g.label || 'Go to'}>
            {g.items.map((item) => (
              <CommandItem key={item.path} value={`${item.label} ${item.keywords || ''}`} onSelect={() => go(item.path)}>
                <item.icon className="mr-2" />
                {item.label}
              </CommandItem>
            ))}
          </CommandGroup>
        ))}
      </CommandList>
    </CommandDialog>
  );
}
