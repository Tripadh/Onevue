/**
 * The section manager.
 *
 * The identity page is the product; everything below it is the owner's
 * choice. This panel is where that choice is made: a section can be added,
 * removed, reordered, hidden, and — for the generic kinds — edited in place.
 *
 * The built-in sections (About, Technology, Projects, Personal) keep their
 * own panels, so this one only switches them on and off and puts them in
 * order. The generic sections are edited here.
 */

import { useState } from 'react';
import type {
  IPersonalSection,
  IPersonalSectionItem,
  PersonalSectionKind,
} from '../../shared/personal-profile-contract';
import {
  BUILT_IN_SECTION_IDS,
  SECTION_KIND_ORDER,
  SECTION_KINDS,
  newSectionId,
  newSectionItem,
  sectionHasContent,
} from '../sections/registry';
import type { ProfileStateApi } from '../utils/use-profile';
import {
  Field,
  Group,
  Select,
  TextInput,
  Textarea,
  Toggle,
} from './controls';

const BUILT_IN_LABELS: Record<string, { label: string; hint: string }> = {
  hero: { label: 'Identity', hint: 'The portrait, the name, the handle and the badges.' },
  about: { label: 'About', hint: 'Your story, in blocks. Edited in the About panel.' },
  tech: { label: 'Technology', hint: 'What you work with. Edited in the Technology panel.' },
  projects: { label: 'Projects', hint: 'Things you have made. Edited in the Projects panel.' },
  personal: {
    label: 'Personal',
    hint: 'Quotes, facts and the rest of it. Edited in the Personal panel.',
  },
};

const KIND_OPTIONS = SECTION_KIND_ORDER.map((kind) => ({
  value: kind,
  label: SECTION_KINDS[kind].label,
}));

export function SectionsSettings({ api }: { api: ProfileStateApi }) {
  const { customization, setCustomization } = api;
  const { visible, order, extra } = customization.sections;
  const [editing, setEditing] = useState<string>('');

  function setSections(
    next: (current: typeof customization.sections) => typeof customization.sections,
  ) {
    setCustomization((current) => ({ ...current, sections: next(current.sections) }));
  }

  function toggleBuiltIn(id: string, on: boolean) {
    setSections((current) => ({
      ...current,
      visible: { ...current.visible, [id]: on } as typeof current.visible,
    }));
  }

  function addSection(kind: PersonalSectionKind) {
    const id = newSectionId(kind);
    const section: IPersonalSection = {
      id,
      kind,
      enabled: true,
      title: SECTION_KINDS[kind].label,
      items: [newSectionItem()],
    };
    setSections((current) => ({
      ...current,
      extra: [...current.extra, section],
      // New sections land at the end of the page, after the built-ins.
      order: [...current.order, id],
    }));
    setEditing(id);
  }

  function removeSection(id: string) {
    setSections((current) => ({
      ...current,
      extra: current.extra.filter((section) => section.id !== id),
      order: current.order.filter((entry) => entry !== id),
    }));
    if (editing === id) setEditing('');
  }

  function updateSection(id: string, patch: Partial<IPersonalSection>) {
    setSections((current) => ({
      ...current,
      extra: current.extra.map((section) =>
        section.id === id ? { ...section, ...patch } : section,
      ),
    }));
  }

  function updateItem(
    sectionId: string,
    itemId: string,
    patch: Partial<IPersonalSectionItem>,
  ) {
    setSections((current) => ({
      ...current,
      extra: current.extra.map((section) =>
        section.id === sectionId
          ? {
              ...section,
              items: section.items.map((item) =>
                item.id === itemId ? { ...item, ...patch } : item,
              ),
            }
          : section,
      ),
    }));
  }

  function addItem(sectionId: string) {
    setSections((current) => ({
      ...current,
      extra: current.extra.map((section) =>
        section.id === sectionId
          ? { ...section, items: [...section.items, newSectionItem()] }
          : section,
      ),
    }));
  }

  function removeItem(sectionId: string, itemId: string) {
    setSections((current) => ({
      ...current,
      extra: current.extra.map((section) =>
        section.id === sectionId
          ? { ...section, items: section.items.filter((item) => item.id !== itemId) }
          : section,
      ),
    }));
  }

  function move(id: string, direction: -1 | 1) {
    setSections((current) => {
      const next = [...current.order];
      const index = next.indexOf(id);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= next.length) return current;
      [next[index], next[target]] = [next[target], next[index]];
      return { ...current, order: next };
    });
  }

  const extraById = new Map(extra.map((section) => [section.id, section]));

  return (
    <div className="flex flex-col gap-5">
      <Group
        title="Sections"
        description="The identity page is always there. Everything below it is yours to add."
      >
        <div className="flex flex-col gap-3">
          {BUILT_IN_SECTION_IDS.map((id) => {
            const meta = BUILT_IN_LABELS[id];
            return (
              <div key={id} className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <Toggle
                    label={meta.label}
                    hint={meta.hint}
                    checked={visible[id]}
                    onChange={(checked) => toggleBuiltIn(id, checked)}
                  />
                </div>
                <OrderButtons
                  onMove={(direction) => move(id, direction)}
                  index={order.indexOf(id)}
                  total={order.length}
                />
              </div>
            );
          })}
        </div>
      </Group>

      <Group
        title="Add a section"
        description="Experience, education, a timeline, a gallery, or a block of your own writing."
      >
        <Field label="Section type">
          <Select
            value=""
            onChange={(value) => {
              if (value) addSection(value as PersonalSectionKind);
            }}
            options={[{ value: '', label: 'Choose a section…' }, ...KIND_OPTIONS]}
          />
        </Field>
      </Group>

      {extra.length ? (
        <Group
          title="Your sections"
          description="Reorder them, hide them, or edit what is in them."
        >
          <div className="flex flex-col gap-3">
            {order
              .filter((id) => extraById.has(id))
              .map((id) => {
                const section = extraById.get(id)!;
                const kind = SECTION_KINDS[section.kind];
                const open = editing === id;
                return (
                  <div
                    key={id}
                    className="rounded-[10px] border border-shell-700 bg-shell-800/40 p-3"
                  >
                    <div className="flex items-start gap-2">
                      <div className="min-w-0 flex-1">
                        <Toggle
                          label={section.title.trim() || kind.label}
                          hint={
                            sectionHasContent(section)
                              ? `${section.items.length} item${section.items.length === 1 ? '' : 's'}`
                              : 'Empty — nothing is shown until you add something.'
                          }
                          checked={section.enabled}
                          onChange={(checked) => updateSection(id, { enabled: checked })}
                        />
                      </div>
                      <OrderButtons
                        onMove={(direction) => move(id, direction)}
                        index={order.indexOf(id)}
                        total={order.length}
                      />
                    </div>

                    <div className="mt-2 flex items-center gap-2">
                      <SmallButton
                        label={open ? 'Close' : 'Edit'}
                        onClick={() => setEditing(open ? '' : id)}
                      />
                      <SmallButton
                        label="Remove"
                        onClick={() => removeSection(id)}
                        danger
                      />
                    </div>

                    {open ? (
                      <div className="mt-3 flex flex-col gap-3">
                        <Field label="Heading">
                          <TextInput
                            value={section.title}
                            onChange={(value) => updateSection(id, { title: value })}
                            placeholder={kind.label}
                          />
                        </Field>

                        {section.items.map((item, index) => (
                          <div
                            key={item.id}
                            className="flex flex-col gap-2 rounded-[8px] border border-shell-700 p-2.5"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] uppercase tracking-[0.16em] text-shell-400">
                                Item {index + 1}
                              </span>
                              <SmallButton
                                label="Remove"
                                onClick={() => removeItem(id, item.id)}
                                danger
                              />
                            </div>

                            <Field label="Title">
                              <TextInput
                                value={item.title}
                                onChange={(value) =>
                                  updateItem(id, item.id, { title: value })
                                }
                              />
                            </Field>

                            {kind.fields.includes('subtitle') ? (
                              <Field label="Subtitle">
                                <TextInput
                                  value={item.subtitle}
                                  onChange={(value) =>
                                    updateItem(id, item.id, { subtitle: value })
                                  }
                                />
                              </Field>
                            ) : null}

                            {kind.fields.includes('period') ? (
                              <Field label="Period">
                                <TextInput
                                  value={item.period}
                                  onChange={(value) =>
                                    updateItem(id, item.id, { period: value })
                                  }
                                  placeholder="2023 — now"
                                />
                              </Field>
                            ) : null}

                            {kind.fields.includes('body') ? (
                              <Field label="Text">
                                <Textarea
                                  value={item.body}
                                  onChange={(value) =>
                                    updateItem(id, item.id, { body: value })
                                  }
                                />
                              </Field>
                            ) : null}

                            {kind.fields.includes('imageUrl') ? (
                              <Field label="Image URL">
                                <TextInput
                                  value={item.imageUrl}
                                  onChange={(value) =>
                                    updateItem(id, item.id, { imageUrl: value })
                                  }
                                  placeholder="/media/gallery-one.jpg"
                                />
                              </Field>
                            ) : null}

                            {kind.fields.includes('url') ? (
                              <Field label="Link">
                                <TextInput
                                  value={item.url}
                                  onChange={(value) =>
                                    updateItem(id, item.id, { url: value })
                                  }
                                  placeholder="https://"
                                />
                              </Field>
                            ) : null}
                          </div>
                        ))}

                        <SmallButton
                          label="Add an item"
                          onClick={() => addItem(id)}
                        />
                      </div>
                    ) : null}
                  </div>
                );
              })}
          </div>
        </Group>
      ) : null}
    </div>
  );
}

function OrderButtons({
  onMove,
  index,
  total,
}: {
  onMove: (direction: -1 | 1) => void;
  index: number;
  total: number;
}) {
  return (
    <div className="flex shrink-0 items-center gap-1 pt-1">
      <SmallButton label="↑" onClick={() => onMove(-1)} disabled={index <= 0} />
      <SmallButton label="↓" onClick={() => onMove(1)} disabled={index < 0 || index >= total - 1} />
    </div>
  );
}

function SmallButton({
  label,
  onClick,
  danger,
  disabled,
}: {
  label: string;
  onClick: () => void;
  danger?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`rounded-[7px] border px-2 py-1 text-[11px] transition-colors disabled:cursor-not-allowed disabled:opacity-35 ${
        danger
          ? 'border-shell-600 text-shell-400 hover:border-[#ff8a7a]/60 hover:text-[#ff8a7a]'
          : 'border-shell-600 text-shell-300 hover:border-shell-500 hover:text-shell-100'
      }`}
    >
      {label}
    </button>
  );
}
