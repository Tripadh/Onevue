import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Field, FileInput, Group, TextInput, Textarea, Toggle } from './controls';
import { createMediaObjectUrl, revokeMediaObjectUrl, validateMediaFile } from '../utils/media';
import type { ProfileStateApi } from '../utils/use-profile';

export function ContentSettings({ api }: { api: ProfileStateApi }) {
  const { profile, setProfile } = api;
  const content = profile.content;
  const [imageError, setImageError] = useState('');

  function updateContent(patch: Partial<typeof content>) {
    setProfile((current) => ({
      ...current,
      content: { ...current.content, ...patch },
    }));
  }

  const id = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

  /* ---- Hobbies ---------------------------------------------------------- */
  function updateHobby(hobbyId: string, label: string) {
    updateContent({
      hobbies: content.hobbies.map((hobby) =>
        hobby.id === hobbyId ? { ...hobby, label } : hobby,
      ),
    });
  }

  /* ---- Music ------------------------------------------------------------ */
  function updateTrack(trackId: string, patch: { title?: string; artist?: string }) {
    updateContent({
      favouriteMusic: content.favouriteMusic.map((track) =>
        track.id === trackId ? { ...track, ...patch } : track,
      ),
    });
  }

  /* ---- Quotes ----------------------------------------------------------- */
  function updateQuote(quoteId: string, patch: { text?: string; source?: string }) {
    updateContent({
      quotes: content.quotes.map((quote) =>
        quote.id === quoteId ? { ...quote, ...patch } : quote,
      ),
    });
  }

  /* ---- Facts ------------------------------------------------------------ */
  function updateFact(factId: string, text: string) {
    updateContent({
      facts: content.facts.map((fact) => (fact.id === factId ? { ...fact, text } : fact)),
    });
  }

  /* ---- Gallery ---------------------------------------------------------- */
  function onGalleryImage(itemId: string, file: File) {
    const error = validateMediaFile(file, 'image');
    if (error) {
      setImageError(error);
      return;
    }
    setImageError('');
    const item = content.gallery.find((entry) => entry.id === itemId);
    const url = createMediaObjectUrl(file);
    if (item?.imageUrl) revokeMediaObjectUrl(item.imageUrl);
    updateContent({
      gallery: content.gallery.map((entry) =>
        entry.id === itemId ? { ...entry, imageUrl: url } : entry,
      ),
    });
  }

  /* ---- Favourites ------------------------------------------------------ */
  function updateFavourite(itemId: string, patch: { label?: string; detail?: string }) {
    updateContent({
      favourites: content.favourites.map((item) =>
        item.id === itemId ? { ...item, ...patch } : item,
      ),
    });
  }

  /* ---- Custom sections -------------------------------------------------- */
  function updateSection(sectionId: string, patch: Record<string, unknown>) {
    updateContent({
      sections: content.sections.map((section) =>
        section.id === sectionId ? { ...section, ...patch } : section,
      ),
    });
  }

  return (
    <div className="flex flex-col gap-5">
      <Group title="Listening now" description="The track shown in the music panel.">
        <Field label="Track title">
          <TextInput
            value={content.currentlyListening.title}
            onChange={(value) =>
              updateContent({ currentlyListening: { ...content.currentlyListening, title: value } })
            }
            placeholder="Endless Summer"
          />
        </Field>
        <Field label="Artist">
          <TextInput
            value={content.currentlyListening.artist}
            onChange={(value) =>
              updateContent({
                currentlyListening: { ...content.currentlyListening, artist: value },
              })
            }
            placeholder="Wren"
          />
        </Field>
      </Group>

      <Group title="Favourite music" description="A short list of records.">
        <ul className="flex flex-col gap-2">
          {content.favouriteMusic.map((track) => (
            <li key={track.id} className="flex items-center gap-2">
              <TextInput
                value={track.title}
                onChange={(value) => updateTrack(track.id, { title: value })}
                placeholder="Title"
              />
              <TextInput
                value={track.artist}
                onChange={(value) => updateTrack(track.id, { artist: value })}
                placeholder="Artist"
              />
              <button
                type="button"
                onClick={() =>
                  updateContent({
                    favouriteMusic: content.favouriteMusic.filter((item) => item.id !== track.id),
                  })
                }
                aria-label={`Remove ${track.title}`}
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
            updateContent({
              favouriteMusic: [
                ...content.favouriteMusic,
                { id: `track_${id()}`, title: '', artist: '' },
              ],
            })
          }
          className="flex items-center gap-1.5 self-start rounded-[9px] border border-shell-600 px-3 py-[7px] text-[12px] text-shell-200 transition-colors hover:border-shell-500 hover:text-shell-100"
        >
          <Plus size={13} />
          Add record
        </button>
      </Group>

      <Group title="Hobbies" description="What you do when nobody is paying.">
        <ul className="flex flex-col gap-2">
          {content.hobbies.map((hobby) => (
            <li key={hobby.id} className="flex items-center gap-2">
              <TextInput
                value={hobby.label}
                onChange={(value) => updateHobby(hobby.id, value)}
                placeholder="Film photography"
              />
              <button
                type="button"
                onClick={() =>
                  updateContent({
                    hobbies: content.hobbies.filter((item) => item.id !== hobby.id),
                  })
                }
                aria-label={`Remove ${hobby.label}`}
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
            updateContent({
              hobbies: [...content.hobbies, { id: `hobby_${id()}`, label: '' }],
            })
          }
          className="flex items-center gap-1.5 self-start rounded-[9px] border border-shell-600 px-3 py-[7px] text-[12px] text-shell-200 transition-colors hover:border-shell-500 hover:text-shell-100"
        >
          <Plus size={13} />
          Add hobby
        </button>
      </Group>

      <Group title="Quotes" description="Things you keep coming back to.">
        <ul className="flex flex-col gap-3">
          {content.quotes.map((quote) => (
            <li
              key={quote.id}
              className="flex flex-col gap-2 rounded-[10px] border border-shell-700 bg-shell-900 p-3"
            >
              <Textarea
                rows={2}
                value={quote.text}
                onChange={(value) => updateQuote(quote.id, { text: value })}
                placeholder="The tool should disappear."
              />
              <div className="flex items-center gap-2">
                <TextInput
                  value={quote.source ?? ''}
                  onChange={(value) => updateQuote(quote.id, { source: value })}
                  placeholder="Source (optional)"
                />
                <button
                  type="button"
                  onClick={() =>
                    updateContent({
                      quotes: content.quotes.filter((item) => item.id !== quote.id),
                    })
                  }
                  aria-label="Remove quote"
                  className="rounded-[7px] p-1 text-shell-400 transition-colors hover:text-[#ff8a7a]"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </li>
          ))}
        </ul>
        <button
          type="button"
          onClick={() =>
            updateContent({
              quotes: [...content.quotes, { id: `quote_${id()}`, text: '' }],
            })
          }
          className="flex items-center gap-1.5 self-start rounded-[9px] border border-shell-600 px-3 py-[7px] text-[12px] text-shell-200 transition-colors hover:border-shell-500 hover:text-shell-100"
        >
          <Plus size={13} />
          Add quote
        </button>
      </Group>

      <Group title="Fun facts" description="Short, true, slightly pointless.">
        <ul className="flex flex-col gap-2">
          {content.facts.map((fact) => (
            <li key={fact.id} className="flex items-center gap-2">
              <TextInput
                value={fact.text}
                onChange={(value) => updateFact(fact.id, value)}
                placeholder="I have never once successfully used a paper map."
              />
              <button
                type="button"
                onClick={() =>
                  updateContent({ facts: content.facts.filter((item) => item.id !== fact.id) })
                }
                aria-label="Remove fact"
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
            updateContent({ facts: [...content.facts, { id: `fact_${id()}`, text: '' }] })
          }
          className="flex items-center gap-1.5 self-start rounded-[9px] border border-shell-600 px-3 py-[7px] text-[12px] text-shell-200 transition-colors hover:border-shell-500 hover:text-shell-100"
        >
          <Plus size={13} />
          Add fact
        </button>
      </Group>

      <Group title="Favourites" description="Games, films, books, records.">
        <ul className="flex flex-col gap-2">
          {content.favourites.map((item) => (
            <li key={item.id} className="flex items-center gap-2">
              <TextInput
                value={item.label}
                onChange={(value) => updateFavourite(item.id, { label: value })}
                placeholder="Severance"
              />
              <TextInput
                value={item.detail ?? ''}
                onChange={(value) => updateFavourite(item.id, { detail: value })}
                placeholder="series"
              />
              <button
                type="button"
                onClick={() =>
                  updateContent({
                    favourites: content.favourites.filter((entry) => entry.id !== item.id),
                  })
                }
                aria-label={`Remove ${item.label}`}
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
            updateContent({
              favourites: [...content.favourites, { id: `favourite_${id()}`, label: '' }],
            })
          }
          className="flex items-center gap-1.5 self-start rounded-[9px] border border-shell-600 px-3 py-[7px] text-[12px] text-shell-200 transition-colors hover:border-shell-500 hover:text-shell-100"
        >
          <Plus size={13} />
          Add favourite
        </button>
      </Group>

      <Group title="Gallery" description="Photographs shown in the collage.">
        <ul className="flex flex-col gap-3">
          {content.gallery.map((item) => (
            <li
              key={item.id}
              className="flex flex-col gap-2.5 rounded-[10px] border border-shell-700 bg-shell-900 p-3"
            >
              <FileInput
                label="Image"
                accept="image/png,image/jpeg,image/webp,image/gif"
                fileName={item.imageUrl ? 'Uploaded image' : ''}
                onFile={(file) => onGalleryImage(item.id, file)}
                onClear={() =>
                  updateContent({
                    gallery: content.gallery.map((entry) =>
                      entry.id === item.id ? { ...entry, imageUrl: '' } : entry,
                    ),
                  })
                }
                error={imageError}
              />
              <Field label="Alt text">
                <TextInput
                  value={item.alt}
                  onChange={(value) =>
                    updateContent({
                      gallery: content.gallery.map((entry) =>
                        entry.id === item.id ? { ...entry, alt: value } : entry,
                      ),
                    })
                  }
                  placeholder="A flooded street at night"
                />
              </Field>
              <Field label="Caption" hint="Optional.">
                <TextInput
                  value={item.caption ?? ''}
                  onChange={(value) =>
                    updateContent({
                      gallery: content.gallery.map((entry) =>
                        entry.id === item.id ? { ...entry, caption: value } : entry,
                      ),
                    })
                  }
                  placeholder="Flooded, 02:40."
                />
              </Field>
              <button
                type="button"
                onClick={() => {
                  const itemToRemove = content.gallery.find((entry) => entry.id === item.id);
                  if (itemToRemove?.imageUrl) revokeMediaObjectUrl(itemToRemove.imageUrl);
                  updateContent({
                    gallery: content.gallery.filter((entry) => entry.id !== item.id),
                  });
                }}
                className="self-start rounded-[8px] px-2 py-1 text-[11.5px] text-shell-400 transition-colors hover:text-[#ff8a7a]"
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
        <button
          type="button"
          onClick={() =>
            updateContent({
              gallery: [...content.gallery, { id: `gallery_${id()}`, imageUrl: '', alt: '' }],
            })
          }
          className="flex items-center gap-1.5 self-start rounded-[9px] border border-shell-600 px-3 py-[7px] text-[12px] text-shell-200 transition-colors hover:border-shell-500 hover:text-shell-100"
        >
          <Plus size={13} />
          Add photograph
        </button>
      </Group>

      <Group title="Your own sections" description="Anything else you want on the page.">
        <ul className="flex flex-col gap-3">
          {content.sections.map((section) => (
            <li
              key={section.id}
              className="flex flex-col gap-2.5 rounded-[10px] border border-shell-700 bg-shell-900 p-3"
            >
              <TextInput
                value={section.heading}
                onChange={(value) => updateSection(section.id, { heading: value })}
                placeholder="Colophon"
              />
              <Textarea
                rows={4}
                value={section.body}
                onChange={(value) => updateSection(section.id, { body: value })}
                placeholder="How this page was built."
              />
              <div className="flex items-center justify-between gap-2">
                <Toggle
                  label="Show this section"
                  checked={section.visible}
                  onChange={(checked) => updateSection(section.id, { visible: checked })}
                />
                <button
                  type="button"
                  onClick={() =>
                    updateContent({
                      sections: content.sections.filter((item) => item.id !== section.id),
                    })
                  }
                  aria-label={`Remove ${section.heading}`}
                  className="rounded-[7px] p-1 text-shell-400 transition-colors hover:text-[#ff8a7a]"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </li>
          ))}
        </ul>
        <button
          type="button"
          onClick={() =>
            updateContent({
              sections: [
                ...content.sections,
                { id: `section_${id()}`, heading: '', body: '', visible: true },
              ],
            })
          }
          className="flex items-center gap-1.5 self-start rounded-[9px] border border-shell-600 px-3 py-[7px] text-[12px] text-shell-200 transition-colors hover:border-shell-500 hover:text-shell-100"
        >
          <Plus size={13} />
          Add section
        </button>
      </Group>
    </div>
  );
}
