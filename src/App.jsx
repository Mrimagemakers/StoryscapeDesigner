import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';

import AppLayout from './components/layout/AppLayout';
import Dashboard from './pages/Dashboard';
import Projects from './pages/Projects';
import SceneBuilder from './pages/SceneBuilder';
import Assets from './pages/Assets';
import QRCodes from './pages/QRCodes';
import GeoTags from './pages/GeoTags';
import Analytics from './pages/Analytics';
import Templates from './pages/Templates';
import PublicPreview from './pages/PublicPreview';
import VRBrowser from './pages/VRBrowser';
import BookDesigner from './pages/BookDesigner';
import HologramStudioPage from './pages/HologramStudioPage';
import DesignSources from './pages/DesignSources';
import { lazy, Suspense } from 'react';

// The WebXR Designer loads only when opened.
const XRDesigner = lazy(() => import('./pages/XRDesigner'));

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, navigateToLogin } = useAuth();

  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin"></div>
          <p className="text-xs text-muted-foreground font-body">Loading StoryScape...</p>
        </div>
      </div>
    );
  }

  if (authError) {
    if (authError.type === 'user_not_registered') {
      return <UserNotRegisteredError />;
    } else if (authError.type === 'auth_required') {
      navigateToLogin();
      return null;
    }
  }

  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/projects" element={<Projects />} />
        <Route path="/scene-builder" element={<SceneBuilder />} />
        <Route path="/assets" element={<Assets />} />
        <Route path="/qr-codes" element={<QRCodes />} />
        <Route path="/geo-tags" element={<GeoTags />} />
        <Route path="/analytics" element={<Analytics />} />
        <Route path="/templates" element={<Templates />} />
        <Route path="/vr-browser" element={<VRBrowser />} />
        <Route path="/book-designer" element={<BookDesigner />} />
        <Route path="/design-sources" element={<DesignSources />} />
      </Route>
      <Route path="/hologram-studio" element={<HologramStudioPage />} />
      <Route
        path="/xr-designer"
        element={
          <Suspense fallback={<div className="fixed inset-0 flex items-center justify-center bg-background text-xs text-muted-foreground">Loading WebXR Designer...</div>}>
            <XRDesigner />
          </Suspense>
        }
      />
      <Route path="/preview" element={<PublicPreview />} />
      <Route path="*" element={<PageNotFound />} />
    </Routes>
  );
};

function App() {
  return (
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <Router basename={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <AuthenticatedApp />
        </Router>
        <Toaster />
      </QueryClientProvider>
    </AuthProvider>
  )
}

export default App