/**
 * Technology catalogue.
 *
 * The technologies a profile can list, each with a category and an icon.
 * Icons are Lucide glyphs rather than brand marks — a brand-mark set for
 * forty technologies is a lot of assets for a section that is really about
 * grouping, and the grouping is what carries the design.
 */

import {
  AudioLines,
  Bike,
  Boxes,
  Braces,
  Camera,
  Cloud,
  Code,
  Component,
  Container,
  Cpu,
  Database,
  Flame,
  GitBranch,
  Globe,
  Layers,
  Orbit,
  Pen,
  Server,
  Sparkles,
  Terminal,
  Type,
  Wrench,
  Zap,
  type LucideIcon,
} from 'lucide-react';

/** Every icon key the templates know how to draw. */
export const TECHNOLOGY_ICONS: Record<string, LucideIcon> = {
  code: Code,
  braces: Braces,
  cpu: Cpu,
  terminal: Terminal,
  layers: Layers,
  component: Component,
  orbit: Orbit,
  server: Server,
  database: Database,
  zap: Zap,
  container: Container,
  cloud: Cloud,
  branch: GitBranch,
  pen: Pen,
  boxes: Boxes,
  globe: Globe,
  wrench: Wrench,
  type: Type,
  sparkles: Sparkles,
  camera: Camera,
  bike: Bike,
  flame: Flame,
  audio: AudioLines,
};

export interface TechnologyOption {
  name: string;
  icon: string;
  category: string;
  proficiency?: string;
}

export const TECHNOLOGY_CATALOG: TechnologyOption[] = [
  // Languages
  { name: 'TypeScript', icon: 'code', category: 'Languages', proficiency: 'daily' },
  { name: 'JavaScript', icon: 'code', category: 'Languages', proficiency: 'daily' },
  { name: 'Rust', icon: 'cpu', category: 'Languages', proficiency: 'learning' },
  { name: 'Go', icon: 'cpu', category: 'Languages', proficiency: 'comfortable' },
  { name: 'Python', icon: 'terminal', category: 'Languages', proficiency: 'occasional' },
  { name: 'Ruby', icon: 'terminal', category: 'Languages', proficiency: 'comfortable' },
  { name: 'C', icon: 'braces', category: 'Languages', proficiency: 'comfortable' },
  { name: 'Zig', icon: 'braces', category: 'Languages', proficiency: 'learning' },
  { name: 'SQL', icon: 'database', category: 'Languages', proficiency: 'daily' },
  { name: 'Elixir', icon: 'sparkles', category: 'Languages', proficiency: 'learning' },

  // Frontend
  { name: 'React', icon: 'layers', category: 'Frontend', proficiency: 'daily' },
  { name: 'Svelte', icon: 'component', category: 'Frontend', proficiency: 'side projects' },
  { name: 'Astro', icon: 'orbit', category: 'Frontend', proficiency: 'side projects' },
  { name: 'Vue', icon: 'layers', category: 'Frontend', proficiency: 'comfortable' },
  { name: 'Tailwind', icon: 'component', category: 'Frontend', proficiency: 'daily' },
  { name: 'WebGL', icon: 'boxes', category: 'Frontend', proficiency: 'occasional' },

  // Backend
  { name: 'Node.js', icon: 'server', category: 'Backend', proficiency: 'daily' },
  { name: 'Deno', icon: 'server', category: 'Backend', proficiency: 'comfortable' },
  { name: 'Bun', icon: 'server', category: 'Backend', proficiency: 'comfortable' },
  { name: 'Rails', icon: 'server', category: 'Backend', proficiency: 'comfortable' },
  { name: 'GraphQL', icon: 'globe', category: 'Backend', proficiency: 'shipped' },

  // Data
  { name: 'PostgreSQL', icon: 'database', category: 'Data', proficiency: 'shipped' },
  { name: 'SQLite', icon: 'database', category: 'Data', proficiency: 'daily' },
  { name: 'MongoDB', icon: 'database', category: 'Data', proficiency: 'comfortable' },
  { name: 'Redis', icon: 'zap', category: 'Data', proficiency: 'shipped' },

  // Infrastructure
  { name: 'Docker', icon: 'container', category: 'Infrastructure', proficiency: 'shipped' },
  { name: 'Kubernetes', icon: 'container', category: 'Infrastructure', proficiency: 'learning' },
  { name: 'Fly.io', icon: 'cloud', category: 'Infrastructure', proficiency: 'shipped' },
  { name: 'Terraform', icon: 'cloud', category: 'Infrastructure', proficiency: 'comfortable' },
  { name: 'Nginx', icon: 'server', category: 'Infrastructure', proficiency: 'comfortable' },

  // Tools
  { name: 'Git', icon: 'branch', category: 'Tools', proficiency: 'daily' },
  { name: 'Neovim', icon: 'terminal', category: 'Tools', proficiency: 'daily' },
  { name: 'Vite', icon: 'zap', category: 'Tools', proficiency: 'daily' },
  { name: 'Make', icon: 'wrench', category: 'Tools', proficiency: 'comfortable' },

  // Design
  { name: 'Figma', icon: 'pen', category: 'Design', proficiency: 'weekly' },
  { name: 'Blender', icon: 'boxes', category: 'Design', proficiency: 'occasional' },
  { name: 'Typography', icon: 'type', category: 'Design', proficiency: 'obsessive' },

  // Media
  { name: 'Three.js', icon: 'boxes', category: 'Media', proficiency: 'occasional' },
  { name: 'After Effects', icon: 'sparkles', category: 'Media', proficiency: 'occasional' },
  { name: 'Darkroom', icon: 'camera', category: 'Media', proficiency: 'weekly' },
];

const BY_NAME = new Map(
  TECHNOLOGY_CATALOG.map((option) => [option.name.toLowerCase(), option]),
);

/** Look up a catalogue entry by technology name. */
export function getTechnology(name: string): TechnologyOption | null {
  return BY_NAME.get(name.toLowerCase()) || null;
}

/** The categories in the catalogue, in a sensible order. */
export function technologyCategories(): string[] {
  const seen: string[] = [];
  TECHNOLOGY_CATALOG.forEach((option) => {
    if (!seen.includes(option.category)) seen.push(option.category);
  });
  return seen;
}
