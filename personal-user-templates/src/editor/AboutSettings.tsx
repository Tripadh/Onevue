import { useState } from 'react';
import { Image, Plus, Type, Trash2 } from 'lucide-react';
import { Field, FileInput, Group, TextInput, Textarea } from './controls';
import { createMediaObjectUrl, revokeMediaObjectUrl, validateMediaFile } from '../utils/media';
import type { ProfileStateApi } from '../utils/use-profile';

export function AboutSettings({ api }: { api: ProfileStateApi }) {
  const { profile, setProfile } = api;
  const about = profile.about;
  const [imageError, setImageError] = useState('');

  function updateAbout(patch: Partial<typeof about>) {
    setProfile((current) => ({ ...current, about: { ...current.about, ...patch } }));
  }

  function updateBlock(id: string, patch: Record<string, unknown>) {
    updateAbout({
      blocks: about.blocks.map((block) =>
        block.id === id ? { ...block, ...patch } : block,
      ),
    });
  }

  function addBlock(kind: 'text' | 'image') {
    const id = `about_block_${Date.now().toString(36)}`;
    updateAbout({
      blocks: [
        ...about.blocks,
        kind === 'text'
          ? { id, kind: 'text', heading: '', body: '' }
          : { id, kind: 'image', imageUrl: '', alt: '', caption: '' },
      ],
    });
  }

  function removeBlock(id: string) {
    const block = about.blocks.find((item) => item.id === id);
    if (block?.kind === 'image') revokeMediaObjectUrl(block.imageUrl);
    updateAbout({ blocks: about.blocks.filter((item) => item.id !== id) });
  }

  function onImage(id: string, file: File) {
    const error = validateMediaFile(file, 'image');
    if (error) {
      setImageError(error);
      return;
    }
    setImageError('');
    const block = about.blocks.find((item) => item.id === id);
    const url = createMediaObjectUrl(file);
    if (block?.imageUrl) revokeMediaObjectUrl(block.imageUrl);
    updateBlock(id, { imageUrl: url });
  }

  function updateDetail(id: string, patch: Record<string, unknown>) {
    updateAbout({
      details: about.details.map((detail) =>
        detail.id === id ? { ...detail, ...patch } : detail,
      ),
    });
  }

  return (
    <div className="flex flex-col gap-5">
      <Group title="About" description="The section that explains the person.">
        <Field label="Heading">
          <TextInput
            value={about.heading}
            onChange={(value) => updateAbout({ heading: value })}
            placeholder="What I do with my time"
          />
        </Field>

        <Field label="Description" hint="The lead paragraph. Keep it to a few sentences.">
          <Textarea
            rows={4}
            value={about.description}
            onChange={(value) => updateAbout({ description: value })}
            placeholder="I design and build small, careful things for the web."
          />
        </Field>
      </Group>

      <Group
        title="Blocks"
        description="Text and images, in the order they appear."
      >
        <ul className="flex flex-col gap-3">
          {about.blocks.map((block, index) => (
            <li
              key={block.id}
              className="flex flex-col gap-2.5 rounded-[10px] border border-shell-700 bg-shell-900 p-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-[11px] uppercase tracking-[0.14em] text-shell-300">
                  {block.kind === 'image' ? (
                    <Image size={13} strokeWidth={1.9} aria-hidden="true" />
                  ) : (
                    <Type size={13} strokeWidth={1.9} aria-hidden="true" />
                  )}
                  {block.kind === 'image' ? 'Image' : 'Text'} block {index + 1}
                </span>
                <button
                  type="button"
                  onClick={() => removeBlock(block.id)}
                  aria-label="Remove block"
                  className="rounded-[7px] p-1 text-shell-400 transition-colors hover:text-[#ff8a7a]"
                >
                  <Trash2 size={14} />
                </button>
              </div>

              {block.kind === 'text' ? (
                <>
                  <Field label="Heading" hint="Optional.">
                    <TextInput
                      value={block.heading ?? ''}
                      onChange={(value) => updateBlock(block.id, { heading: value })}
                      placeholder="How I work"
                    />
                  </Field>
                  <Field label="Body">
                    <Textarea
                      rows={4}
                      value={block.body ?? ''}
                      onChange={(value) => updateBlock(block.id, { body: value })}
                      placeholder="I start with the slowest possible version…"
                    />
                  </Field>
                </>
              ) : (
                <>
                  <FileInput
                    label="Image"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    fileName={block.imageUrl ? 'Uploaded image' : ''}
                    onFile={(file) => onImage(block.id, file)}
                    onClear={() => updateBlock(block.id, { imageUrl: '' })}
                    error={imageError}
                  />
                  <Field label="Alt text" hint="Describes the image for screen readers.">
                    <TextInput
                      value={block.alt ?? ''}
                      onChange={(value) => updateBlock(block.id, { alt: value })}
                      placeholder="A desk at night with a lamp"
                    />
                  </Field>
                  <Field label="Caption" hint="Optional.">
                    <TextInput
                      value={block.caption ?? ''}
                      onChange={(value) => updateBlock(block.id, { caption: value })}
                      placeholder="The desk, roughly one in the morning."
                    />
                  </Field>
                </>
              )}
            </li>
          ))}
        </ul>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => addBlock('text')}
            className="flex items-center gap-1.5 rounded-[9px] border border-shell-600 px-3 py-[7px] text-[12px] text-shell-200 transition-colors hover:border-shell-500 hover:text-shell-100"
          >
            <Plus size={13} />
            Text block
          </button>
          <button
            type="button"
            onClick={() => addBlock('image')}
            className="flex items-center gap-1.5 rounded-[9px] border border-shell-600 px-3 py-[7px] text-[12px] text-shell-200 transition-colors hover:border-shell-500 hover:text-shell-100"
          >
            <Plus size={13} />
            Image block
          </button>
        </div>
      </Group>

      <Group title="Details" description="Short facts shown as a small table.">
        <ul className="flex flex-col gap-2">
          {about.details.map((detail) => (
            <li
              key={detail.id}
              className="flex items-center gap-2 rounded-[10px] border border-shell-700 bg-shell-900 p-2"
            >
              <div className="flex-1">
                <TextInput
                  value={detail.label}
                  onChange={(value) => updateDetail(detail.id, { label: value })}
                  placeholder="Based in"
                />
              </div>
              <div className="flex-1">
                <TextInput
                  value={detail.value}
                  onChange={(value) => updateDetail(detail.id, { value })}
                  placeholder="Berlin"
                />
              </div>
              <button
                type="button"
                onClick={() =>
                  updateAbout({
                    details: about.details.filter((item) => item.id !== detail.id),
                  })
                }
                aria-label="Remove detail"
                className="rounded-[7px] p-1 text-shell-400 transition-colors hover:text-[#ff8a7a]"
              >
                <Trash2 size={14} />
              </button>
            </li>
          ))}
        </ul>

        <button
          type="button"
          onClick={() =>
            updateAbout({
              details: [
                ...about.details,
                {
                  id: `detail_${Date.now().toString(36)}`,
                  label: '',
                  value: '',
                },
              ],
            })
          }
          className="flex items-center gap-1.5 self-start rounded-[9px] border border-shell-600 px-3 py-[7px] text-[12px] text-shell-200 transition-colors hover:border-shell-500 hover:text-shell-100"
        >
          <Plus size={13} />
          Add detail
        </button>
      </Group>
    </div>
  );
}
