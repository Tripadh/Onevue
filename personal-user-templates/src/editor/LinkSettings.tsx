import { useState } from 'react';
import { ChevronDown, ChevronUp, Plus, Trash2 } from 'lucide-react';
import { Field, Group, Select, TextInput } from './controls';
import { SOCIAL_PLATFORMS } from '../data/social-platforms';
import type { IPersonalSocialLink } from '../../shared/personal-profile-contract';
import type { ProfileStateApi } from '../utils/use-profile';
import { detectPlatform, validateSocialUrl } from '../utils/validation';

const PLATFORM_OPTIONS = SOCIAL_PLATFORMS.map((platform) => ({
  value: platform.key,
  label: platform.label,
}));

interface LinkDraft {
  id: string;
  platform: string;
  url: string;
  username: string;
}

function toDraft(link: IPersonalSocialLink): LinkDraft {
  return {
    id: link.id,
    platform: link.platform,
    url: link.url,
    username: link.username ?? '',
  };
}

export function LinkSettings({ api }: { api: ProfileStateApi }) {
  const { profile, setProfile } = api;
  const links = profile.contact.socialLinks;
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<LinkDraft | null>(null);
  const [error, setError] = useState('');

  function commit(next: IPersonalSocialLink[]) {
    setProfile((current) => ({
      ...current,
      contact: { ...current.contact, socialLinks: next },
    }));
    setEditingId(null);
    setDraft(null);
    setError('');
  }

  function startEdit(link: IPersonalSocialLink) {
    setEditingId(link.id);
    setDraft(toDraft(link));
    setError('');
  }

  function addLink() {
    const id = `link_${Date.now().toString(36)}`;
    setEditingId(id);
    setDraft({ id, platform: 'link', url: '', username: '' });
    setError('');
  }

  function saveDraft() {
    if (!draft) return;
    const check = validateSocialUrl(draft.url);
    if (!check.ok) {
      setError(check.message);
      return;
    }

    const next: IPersonalSocialLink = {
      id: draft.id,
      platform: draft.platform === 'link' ? detectPlatform(check.href) : draft.platform,
      url: check.href,
      category: 'social',
      username: draft.username.trim() || undefined,
    };

    const index = links.findIndex((link) => link.id === draft.id);
    if (index === -1) {
      commit([...links, next]);
    } else {
      commit(links.map((link, i) => (i === index ? next : link)));
    }
  }

  function remove(id: string) {
    commit(links.filter((link) => link.id !== id));
  }

  function move(id: string, direction: -1 | 1) {
    const index = links.findIndex((link) => link.id === id);
    const target = index + direction;
    if (index === -1 || target < 0 || target >= links.length) return;
    const next = links.slice();
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    commit(next);
  }

  function cancel() {
    setEditingId(null);
    setDraft(null);
    setError('');
  }

  /** The edit form, used both for a saved link and for a new one. */
  function renderForm() {
    if (!draft) return null;
    return (
      <div className="flex flex-col gap-2.5">
        <Field label="Platform">
          <Select
            value={draft.platform}
            onChange={(value) => setDraft({ ...draft, platform: value })}
            options={PLATFORM_OPTIONS}
          />
        </Field>
        <Field label="URL" error={error || undefined}>
          <TextInput
            type="url"
            value={draft.url}
            onChange={(value) => setDraft({ ...draft, url: value })}
            placeholder="github.com/you"
          />
        </Field>
        <Field label="Handle" hint="Optional. Shown instead of the platform name.">
          <TextInput
            value={draft.username}
            onChange={(value) => setDraft({ ...draft, username: value })}
            placeholder="yourhandle"
          />
        </Field>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={saveDraft}
            className="rounded-[8px] bg-accent/20 px-3 py-[6px] text-[11.5px] text-accent-soft transition-colors hover:bg-accent/30"
          >
            Save link
          </button>
          <button
            type="button"
            onClick={cancel}
            className="rounded-[8px] border border-shell-600 px-3 py-[6px] text-[11.5px] text-shell-300 transition-colors hover:text-shell-100"
          >
            Cancel
          </button>
        </div>
      </div>
    );
  }

  const adding = Boolean(draft) && !links.some((link) => link.id === editingId);

  return (
    <div className="flex flex-col gap-5">
      <Group
        title="Social links"
        description="Only http and https links are accepted."
      >
        <ul className="flex flex-col gap-2">
          {links.map((link, index) => {
            const isEditing = editingId === link.id;
            const platform = SOCIAL_PLATFORMS.find((item) => item.key === link.platform);

            return (
              <li
                key={link.id}
                className="rounded-[10px] border border-shell-700 bg-shell-900 p-2.5"
              >
                {isEditing ? (
                  renderForm()
                ) : (
                  <div className="flex items-center gap-2">
                    <span className="min-w-0 flex-1 truncate text-[12.5px] text-shell-100">
                      <span className="text-shell-300">{platform?.label ?? link.platform}</span>
                      {link.username ? (
                        <span className="ml-1.5 text-shell-400">@{link.username}</span>
                      ) : null}
                      <span className="ml-2 truncate font-mono text-[11px] text-shell-400">
                        {link.url.replace(/^https?:\/\//, '')}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => move(link.id, -1)}
                      disabled={index === 0}
                      aria-label={`Move ${link.platform} link up`}
                      className="rounded-[7px] p-1 text-shell-400 transition-colors hover:text-shell-100 disabled:opacity-30"
                    >
                      <ChevronUp size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => move(link.id, 1)}
                      disabled={index === links.length - 1}
                      aria-label={`Move ${link.platform} link down`}
                      className="rounded-[7px] p-1 text-shell-400 transition-colors hover:text-shell-100 disabled:opacity-30"
                    >
                      <ChevronDown size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => startEdit(link)}
                      className="rounded-[7px] px-2 py-1 text-[11px] text-shell-300 transition-colors hover:text-shell-100"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => remove(link.id)}
                      aria-label={`Remove ${link.platform} link`}
                      className="rounded-[7px] p-1 text-shell-400 transition-colors hover:text-[#ff8a7a]"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                )}
              </li>
            );
          })}

          {adding ? (
            <li className="rounded-[10px] border border-accent/40 bg-shell-900 p-2.5">
              {renderForm()}
            </li>
          ) : null}
        </ul>

        <button
          type="button"
          onClick={addLink}
          className="flex items-center gap-1.5 self-start rounded-[9px] border border-shell-600 px-3 py-[7px] text-[12px] text-shell-200 transition-colors hover:border-shell-500 hover:text-shell-100"
        >
          <Plus size={13} />
          Add link
        </button>
      </Group>
    </div>
  );
}
