import {
  Plane,
  Truck,
  Ship,
  Zap,
  Warehouse,
  Globe,
  Radar,
  Shield,
  Headset,
  Smile,
  Package,
  type LucideIcon,
} from 'lucide-react';

// Maps string icon names from data files to Lucide icon components
const iconMap: Record<string, LucideIcon> = {
  plane: Plane,
  truck: Truck,
  ship: Ship,
  zap: Zap,
  warehouse: Warehouse,
  globe: Globe,
  radar: Radar,
  shield: Shield,
  headset: Headset,
  smile: Smile,
  package: Package,
};

export function getIcon(name: string): LucideIcon {
  return iconMap[name] ?? Package;
}
