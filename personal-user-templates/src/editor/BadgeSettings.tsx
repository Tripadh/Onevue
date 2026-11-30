import { ArrowDown, ArrowUp, Check, Trash2 } from 'lucide-react';
import { Group } from './controls';
import { BADGE_CATALOG } from '../data/badge-catalog';
import type { IPersonalBadge } from '../../shared/personal-profile-contract';
import type { ProfileStateApi } from '../utils/use-profile';

export function BadgeSettings({ api }: { api: ProfileStateApi }) {
  const { profile, setProfile } = api;
  const badges = profile.personal.badges;

  function setBadges(next: IPersonalBadge[]) {
    setProfile((current) => ({
      ...current,
      personal: { ...current.personal, badges: next },
    }));
  }

  function toggle(id: string) {
    const existing = badges.find((badge) => badge.id === id);
    if (existing) {
      setBadges(badges.filter((badge) => badge.id !== id));
      return;
    }
    const option = BADGE_CATALOG.find((item) => item.id === id);
    if (!option) return;
    setBadges([
      ...badges,
      {
        id: option.id,
        kind: 'platform',
        label: option.label,
        tone: option.tone,
      },
    ]);
  }

  /** Move a badge up or down the strip. */
  function move(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= badges.length) return;
    const next = [...badges];
    [next[index], next[target]] = [next[target], next[index]];
    setBadges(next);
  }

  return (
    <div className="flex flex-col gap-5">
      <Group
        title="Badges"
        description="Self-declared. These say something about you — they do not verify anything."
      >
        <div className="grid grid-cols-2 gap-2">
          {BADGE_CATALOG.map((option) => {
            const active = badges.some((badge) => badge.id === option.id);
            const Icon = option.icon;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => toggle(option.id)}
                aria-pressed={active}
                className={`flex items-center gap-2 rounded-[10px] border p-2 text-left transition-colors ${
                  active
                    ? 'border-accent/50 bg-accent/10'
                    : 'border-shell-700 bg-shell-900 hover:border-shell-500'
                }`}
              >
                <span
                  className="grid h-[26px] w-[26px] shrink-0 place-items-center rounded-full"
                  style={{
                    background: active ? `${option.tone}22` : 'rgb(255 255 255 / 0.05)',
                    color: option.tone,
                  }}
                >
                  <Icon size={14} strokeWidth={2} aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[11.5px] text-shell-100">
                    {option.label}
                  </span>
                  <span className="block truncate text-[10px] text-shell-400">
                    {option.description}
                  </span>
                </span>
                {active ? <Check size={13} className="shrink-0 text-accent" /> : null}
              </button>
            );
          })}
        </div>
      </Group>

      {badges.length ? (
        <Group title="On the profile" description="The order here is the order on the profile.">
          <ul className="flex flex-col gap-1.5">
            {badges.map((badge, index) => (
              <li
                key={badge.id}
                className="flex items-center gap-2 rounded-[9px] border border-shell-700 bg-shell-900 px-2.5 py-2"
              >
                <span
                  className="h-[7px] w-[7px] shrink-0 rounded-full"
                  style={{ background: badge.tone ?? '#fafafa' }}
                />
                <span className="min-w-0 flex-1 truncate text-[12px] text-shell-100">
                  {badge.label}
                </span>
                <button
                  type="button"
                  onClick={() => move(index, -1)}
                  disabled={index === 0}
                  aria-label={`Move ${badge.label} up`}
                  className="rounded-[7px] p-1 text-shell-400 transition-colors hover:text-shell-100 disabled:opacity-30 disabled:hover:text-shell-400"
                >
                  <ArrowUp size={13} />
                </button>
                <button
                  type="button"
                  onClick={() => move(index, 1)}
                  disabled={index === badges.length - 1}
                  aria-label={`Move ${badge.label} down`}
                  className="rounded-[7px] p-1 text-shell-400 transition-colors hover:text-shell-100 disabled:opacity-30 disabled:hover:text-shell-400"
                >
                  <ArrowDown size={13} />
                </button>
                <button
                  type="button"
                  onClick={() => setBadges(badges.filter((item) => item.id !== badge.id))}
                  aria-label={`Remove ${badge.label} badge`}
                  className="rounded-[7px] p-1 text-shell-400 transition-colors hover:text-[#ff8a7a]"
                >
                  <Trash2 size={14} />
                </button>
              </li>
            ))}
          </ul>
        </Group>
      ) : null}
    </div>
  );
}
