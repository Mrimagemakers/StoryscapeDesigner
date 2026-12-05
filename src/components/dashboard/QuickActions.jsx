import React from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, Image, CreditCard, MapPin, Box, QrCode, Fan, Boxes, Wand2 } from 'lucide-react';

const actions = [
  { label: 'Create AR Book', icon: BookOpen, type: 'ar_book', color: 'bg-primary/10 text-primary border-primary/20' },
  { label: 'Poster Experience', icon: Image, type: 'ar_poster', color: 'bg-accent/10 text-accent border-accent/20' },
  { label: 'Business Card', icon: CreditCard, type: 'ar_business_card', color: 'bg-chart-3/10 text-chart-3 border-chart-3/20' },
  { label: 'Create Geo Hunt', icon: MapPin, type: 'geo_hunt', color: 'bg-chart-4/10 text-chart-4 border-chart-4/20' },
  { label: 'Upload 3D Object', icon: Box, path: '/assets', color: 'bg-chart-5/10 text-chart-5 border-chart-5/20' },
  { label: 'Generate QR Code', icon: QrCode, path: '/qr-codes', color: 'bg-primary/10 text-primary border-primary/20' },
  { label: 'Hologram Fan Ad', icon: Fan, path: '/hologram-studio', color: 'bg-accent/10 text-accent border-accent/20' },
  { label: 'WebXR Site or Game', icon: Boxes, path: '/xr-designer', color: 'bg-chart-3/10 text-chart-3 border-chart-3/20' },
  { label: 'Generate 3D (Meshy)', icon: Wand2, path: '/design-sources', color: 'bg-chart-4/10 text-chart-4 border-chart-4/20' },
];

export default function QuickActions() {
  const navigate = useNavigate();

  const handleClick = (action) => {
    if (action.path) {
      navigate(action.path);
    } else {
      navigate(`/projects?create=${action.type}`);
    }
  };

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-9 gap-3">
      {actions.map((action) => (
        <button
          key={action.label}
          onClick={() => handleClick(action)}
          className={`glass rounded-xl p-4 flex flex-col items-center gap-2.5 text-center hover:scale-[1.03] transition-all duration-200 group border ${action.color.split(' ')[2]}`}
        >
          <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${action.color.split(' ').slice(0, 2).join(' ')}`}>
            <action.icon className="w-5 h-5" />
          </div>
          <span className="text-xs font-medium text-foreground">{action.label}</span>
        </button>
      ))}
    </div>
  );
}