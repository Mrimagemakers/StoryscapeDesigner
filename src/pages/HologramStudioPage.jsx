import React, { Suspense, lazy } from 'react';
import { useNavigate } from 'react-router-dom';

// Hologram Studio: content for the 3D holographic LED fan (trade shows, events,
// client brand ads). Loaded only when opened so the rest of the app stays quick.
const HologramStudio = lazy(() => import('@/components/HologramStudio.jsx'));

export default function HologramStudioPage() {
  const navigate = useNavigate();
  const close = () => (window.history.length > 1 ? navigate(-1) : navigate('/'));
  return (
    <Suspense
      fallback={
        <div className="fixed inset-0 flex items-center justify-center bg-background">
          <p className="text-xs text-muted-foreground font-body">Loading Hologram Studio...</p>
        </div>
      }
    >
      <HologramStudio onClose={close} />
    </Suspense>
  );
}
