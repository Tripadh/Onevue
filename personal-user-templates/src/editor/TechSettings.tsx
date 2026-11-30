import { useState } from 'react';
import { ChevronDown, ChevronUp, Plus, Trash2 } from 'lucide-react';
import { Field, Group, Select, TextInput } from './controls';
import {
  TECHNOLOGY_CATALOG,
  TECHNOLOGY_ICONS,
  getTechnology,
} from '../data/technology-catalog';
import type { ProfileStateApi } from '../utils/use-profile';

const ICON_OPTIONS = Object.keys(TECHNOLOGY_ICONS).map((key) => ({
  value: key,
  label: key,
}));

const CATEGORY_OPTIONS = Array.from(
  new Set([
    ...TECHNOLOGY_CATALOG.map((option) => option.category),
    'Languages',
    'Frontend',
    'Backend',
    'Data',
    'Infrastructure',
    'Tools',
    'Design',
    'Media',
    'Other',
  ]),
).map((category) => ({ value: category, label: category }));

export function TechSettings({ api }: { api: ProfileStateApi }) {
  const { profile, setProfile } = api;
  const tech = profile.tech;
  const [picker, setPicker] = useState('');

  function updateTech(id: string, patch: Record<string, unknown>) {
    setProfile((current) => ({
      ...current,
      tech: current.tech.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    }));
  }

  function addFromCatalogue(name: string) {
    if (!name) return;
    const option = getTechnology(name);
    const exists = tech.some((item) => item.name.toLowerCase() === name.toLowerCase());
    if (exists) return;
    setProfile((current) => ({
      ...current,
      tech: [
        ...current.tech,
        {
          id: `tech_${Date.now().toString(36)}`,
          name,
          icon: option?.icon ?? 'code',
          category: option?.category ?? 'Other',
          proficiency: option?.proficiency,
        },
      ],
    }));
    setPicker('');
  }

  function remove(id: string) {
    setProfile((current) => ({
      ...current,
      tech: current.tech.filter((item) => item.id !== id),
    }));
  }

  function move(id: string, direction: -1 | 1) {
    const index = tech.findIndex((item) => item.id === id);
    const target = index + direction;
    if (index === -1 || target < 0 || target >= tech.length) return;
    const next = tech.slice();
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    setProfile((current) => ({ ...current, tech: next }));
  }

  return (
    <div className="flex flex-col gap-5">
      <Group title="Add a technology" description="From the catalogue, or add your own below.">
        <div className="flex items-end gap-2">
          <div className="flex-1">
            <Field label="Technology">
              <Select
                value={picker}
                onChange={setPicker}
                options={[
                  { value: '', label: 'Choose…' },
                  ...TECHNOLOGY_CATALOG.map((option) => ({
                    value: option.name,
                    label: option.name,
                  })),
                ]}
              />
            </Field>
          </div>
          <button
            type="button"
            disabled={!picker}
            onClick={() => addFromCatalogue(picker)}
            className="flex items-center gap-1.5 rounded-[9px] bg-accent/20 px-3 py-[8px] text-[12px] text-accent-soft transition-colors hover:bg-accent/30 disabled:opacity-40"
          >
            <Plus size={13} />
            Add
          </button>
        </div>
      </Group>

      <Group title="On the profile" description="The order here is the order on the page.">
        <ul className="flex flex-col gap-2">
          {tech.map((item, index) => (
            <li
              key={item.id}
              className="flex flex-col gap-2.5 rounded-[10px] border border-shell-700 bg-shell-900 p-3"
            >
              <div className="flex items-center gap-2">
                <TextInput
                  value={item.name}
                  onChange={(value) => updateTech(item.id, { name: value })}
                  placeholder="Technology"
                />
                <button
                  type="button"
                  onClick={() => move(item.id, -1)}
                  disabled={index === 0}
                  aria-label={`Move ${item.name} up`}
                  className="rounded-[7px] p-1 text-shell-400 transition-colors hover:text-shell-100 disabled:opacity-30"
                >
                  <ChevronUp size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => move(item.id, 1)}
                  disabled={index === tech.length - 1}
                  aria-label={`Move ${item.name} down`}
                  className="rounded-[7px] p-1 text-shell-400 transition-colors hover:text-shell-100 disabled:opacity-30"
                >
                  <ChevronDown size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => remove(item.id)}
                  aria-label={`Remove ${item.name}`}
                  className="rounded-[7px] p-1 text-shell-400 transition-colors hover:text-[#ff8a7a]"
                >
                  <Trash2 size={14} />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <Field label="Category">
                  <Select
                    value={item.category}
                    onChange={(value) => updateTech(item.id, { category: value })}
                    options={CATEGORY_OPTIONS}
                  />
                </Field>
                <Field label="Icon">
                  <Select
                    value={item.icon}
                    onChange={(value) => updateTech(item.id, { icon: value })}
                    options={ICON_OPTIONS}
                  />
                </Field>
              </div>

              <Field label="Label" hint="Optional. Shown next to the name.">
                <TextInput
                  value={item.proficiency ?? ''}
                  onChange={(value) =>
                    updateTech(item.id, { proficiency: value })
                  }
                  placeholder="daily"
                />
              </Field>
            </li>
          ))}
        </ul>

        {tech.length === 0 ? (
          <p className="text-[12px] text-shell-400">
            Nothing listed yet. The technology section will be empty.
          </p>
        ) : null}
      </Group>
    </div>
  );
}
