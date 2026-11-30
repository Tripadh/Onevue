import { useState } from 'react';
import {
  Award,
  IdCard,
  Image,
  Layers,
  Link as LinkIcon,
  Music,
  Palette,
  SlidersHorizontal,
  Sparkles,
  User,
  Wand2,
} from 'lucide-react';
import { AboutSettings } from './AboutSettings';
import { AppearanceSettings } from './AppearanceSettings';
import { AvatarSettings } from './AvatarSettings';
import { BackgroundSettings } from './BackgroundSettings';
import { BadgeSettings } from './BadgeSettings';
import { ColorSettings } from './ColorSettings';
import { ContentSettings } from './ContentSettings';
import { EffectsSettings } from './EffectsSettings';
import { IdentityCardSettings } from './IdentityCardSettings';
import { IdentitySettings } from './IdentitySettings';
import { LinkSettings } from './LinkSettings';
import { MusicSettings } from './MusicSettings';
import { ProjectSettings } from './ProjectSettings';
import { SectionsSettings } from './SectionsSettings';
import { TechSettings } from './TechSettings';
import type { ProfileStateApi } from '../utils/use-profile';

/**
 * The editor.
 *
 * Eight groups, because eight is what a person can hold in their head at
 * once:
 *
 *   Profile       who this is
 *   Assets        the picture, the portrait, the background
 *   Identity Card the panel at the top of the page
 *   Effects       the optional extras
 *   Colours       the palette
 *   Links         where to find them
 *   Sections      what is on the page below the identity card
 *   Audio         the music
 *
 * The section *content* editors live under Sections, next to the panel that
 * decides which sections exist — so adding a section and filling it in are
 * the same errand rather than two.
 */

const GROUPS = [
  {
    id: 'profile',
    label: 'Profile',
    tabs: [
      { id: 'identity', label: 'Identity', icon: User },
      { id: 'badges', label: 'Badges', icon: Award },
    ],
  },
  {
    id: 'assets',
    label: 'Assets',
    tabs: [
      { id: 'background', label: 'Background', icon: Image },
      { id: 'avatar', label: 'Portrait', icon: User },
    ],
  },
  {
    id: 'card',
    label: 'Card',
    tabs: [
      { id: 'card', label: 'Identity Card', icon: IdCard },
      { id: 'appearance', label: 'Page', icon: SlidersHorizontal },
    ],
  },
  {
    id: 'effects',
    label: 'Effects',
    tabs: [{ id: 'effects', label: 'Effects', icon: Wand2 }],
  },
  {
    id: 'colours',
    label: 'Colours',
    tabs: [{ id: 'colours', label: 'Colours', icon: Palette }],
  },
  {
    id: 'links',
    label: 'Links',
    tabs: [{ id: 'links', label: 'Links', icon: LinkIcon }],
  },
  {
    id: 'sections',
    label: 'Sections',
    tabs: [
      { id: 'sections', label: 'Manage', icon: Layers },
      { id: 'about', label: 'About', icon: Sparkles },
      { id: 'tech', label: 'Technology', icon: SlidersHorizontal },
      { id: 'projects', label: 'Projects', icon: Layers },
      { id: 'personal', label: 'Personal', icon: User },
    ],
  },
  {
    id: 'audio',
    label: 'Audio',
    tabs: [{ id: 'music', label: 'Music', icon: Music }],
  },
] as const;

type GroupId = (typeof GROUPS)[number]['id'];
type TabId = (typeof GROUPS)[number]['tabs'][number]['id'];

export function EditorPanel({ api }: { api: ProfileStateApi }) {
  const [group, setGroup] = useState<GroupId>('profile');
  const [tab, setTab] = useState<TabId>('identity');

  const activeGroup = GROUPS.find((entry) => entry.id === group) ?? GROUPS[0];

  function selectGroup(next: GroupId) {
    setGroup(next);
    const found = GROUPS.find((entry) => entry.id === next);
    if (found) setTab(found.tabs[0].id);
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex shrink-0 flex-wrap gap-[3px] border-b border-shell-800 p-2">
        {GROUPS.map((entry) => (
          <button
            key={entry.id}
            type="button"
            role="radio"
            aria-checked={group === entry.id}
            onClick={() => selectGroup(entry.id)}
            className={`flex-1 rounded-[8px] px-2 py-[7px] text-[11.5px] transition-colors ${
              activeGroup.id === entry.id
                ? 'bg-shell-800 text-shell-100'
                : 'text-shell-400 hover:text-shell-200'
            }`}
          >
            {entry.label}
          </button>
        ))}
      </div>

      <div className="flex min-h-0 flex-1">
        <nav
          aria-label={`${activeGroup.label} settings`}
          className="flex w-[92px] shrink-0 flex-col gap-1 overflow-y-auto border-r border-shell-800 p-2"
        >
          {activeGroup.tabs.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`flex flex-col items-center gap-1.5 rounded-[9px] px-1 py-2.5 text-[10px] transition-colors ${
                  active
                    ? 'bg-shell-800 text-shell-100'
                    : 'text-shell-400 hover:bg-shell-850 hover:text-shell-200'
                }`}
              >
                <Icon size={16} strokeWidth={1.8} aria-hidden="true" />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="min-w-0 flex-1 overflow-y-auto px-4 py-4">
          {tab === 'identity' ? <IdentitySettings api={api} /> : null}
          {tab === 'badges' ? <BadgeSettings api={api} /> : null}
          {tab === 'background' ? <BackgroundSettings api={api} /> : null}
          {tab === 'avatar' ? <AvatarSettings api={api} /> : null}
          {tab === 'card' ? <IdentityCardSettings api={api} /> : null}
          {tab === 'appearance' ? <AppearanceSettings api={api} /> : null}
          {tab === 'effects' ? <EffectsSettings api={api} /> : null}
          {tab === 'colours' ? <ColorSettings api={api} /> : null}
          {tab === 'links' ? <LinkSettings api={api} /> : null}
          {tab === 'sections' ? <SectionsSettings api={api} /> : null}
          {tab === 'about' ? <AboutSettings api={api} /> : null}
          {tab === 'tech' ? <TechSettings api={api} /> : null}
          {tab === 'projects' ? <ProjectSettings api={api} /> : null}
          {tab === 'personal' ? <ContentSettings api={api} /> : null}
          {tab === 'music' ? <MusicSettings api={api} /> : null}
        </div>
      </div>
    </div>
  );
}
