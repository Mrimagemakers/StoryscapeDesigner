import React from 'react';
import { cn } from '@/lib/utils';

export default function GlowCard({ children, className, glowColor = 'primary', onClick }) {
  return (
    <div
      onClick={onClick}
      className={cn(
        "rounded-xl glass p-5 transition-all duration-300 hover:scale-[1.01]",
        glowColor === 'primary' && "hover:glow-primary",
        glowColor === 'accent' && "hover:glow-accent",
        onClick && "cursor-pointer",
        className
      )}
    >
      {children}
    </div>
  );
}