import {
  LayoutDashboard, FolderOpen, Layers, Box, QrCode, MapPin, BarChart3, LayoutTemplate, Glasses, BookOpen, Fan, Wand2, Boxes,
} from 'lucide-react';

// One list of places in the app, shared by the sidebar and the command menu.
export const NAV_GROUPS = [
  {
    label: null,
    items: [{ path: '/', label: 'Home', icon: LayoutDashboard, keywords: 'dashboard start' }],
  },
  {
    label: 'Create',
    items: [
      { path: '/projects', label: 'Projects', icon: FolderOpen, keywords: 'ar book poster card' },
      { path: '/scene-builder', label: 'Scene Builder', icon: Layers, keywords: 'ar scene trigger' },
      { path: '/book-designer', label: 'Book Designer', icon: BookOpen, keywords: 'kdp cover magazine' },
      { path: '/hologram-studio', label: 'Hologram Studio', icon: Fan, keywords: 'fan trade show brand ad' },
      { path: '/xr-designer', label: 'WebXR Designer', icon: Boxes, keywords: 'vr website game app quest' },
    ],
  },
  {
    label: 'Library',
    items: [
      { path: '/assets', label: '3D Library', icon: Box, keywords: 'models characters logos' },
      { path: '/design-sources', label: 'Design Sources', icon: Wand2, keywords: 'meshy canva envato fab import generate' },
      { path: '/templates', label: 'Templates', icon: LayoutTemplate, keywords: 'starter' },
    ],
  },
  {
    label: 'Share & track',
    items: [
      { path: '/qr-codes', label: 'QR Codes', icon: QrCode, keywords: 'scan print' },
      { path: '/geo-tags', label: 'Geospatial', icon: MapPin, keywords: 'map location hunt' },
      { path: '/analytics', label: 'Analytics', icon: BarChart3, keywords: 'scans stats' },
      { path: '/vr-browser', label: 'VR Browser', icon: Glasses, keywords: 'videos games' },
    ],
  },
];

// Things people start most, used by the home screen and the command menu.
export const CREATE_ACTIONS = [
  { id: 'book', label: 'AR book', hint: 'Pages that open into 3D when scanned', path: '/projects?create=ar_book', shape: 'book' },
  { id: 'hologram', label: 'Hologram ad', hint: 'Content for your LED fan at events', path: '/hologram-studio', shape: 'disc' },
  { id: 'world', label: 'WebXR world', hint: 'A site, game or booth people walk into', path: '/xr-designer', shape: 'portal' },
  { id: 'model', label: '3D model', hint: 'Generate with Meshy or import downloads', path: '/design-sources', shape: 'cube' },
];
