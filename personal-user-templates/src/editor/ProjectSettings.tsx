import { useState } from 'react';
import { ChevronDown, ChevronUp, Plus, Trash2 } from 'lucide-react';
import { Field, FileInput, Group, TextInput, Textarea, Toggle } from './controls';
import { createMediaObjectUrl, revokeMediaObjectUrl, validateMediaFile } from '../utils/media';
import type { IPersonalProject } from '../../shared/personal-profile-contract';
import type { ProfileStateApi } from '../utils/use-profile';

export function ProjectSettings({ api }: { api: ProfileStateApi }) {
  const { profile, setProfile } = api;
  const projects = profile.projects;
  const [imageError, setImageError] = useState('');

  function updateProject(id: string, patch: Partial<IPersonalProject>) {
    setProfile((current) => ({
      ...current,
      projects: current.projects.map((project) =>
        project.id === id ? { ...project, ...patch } : project,
      ),
    }));
  }

  function addProject() {
    setProfile((current) => ({
      ...current,
      projects: [
        ...current.projects,
        {
          id: `project_${Date.now().toString(36)}`,
          title: 'New project',
          summary: '',
          description: '',
          coverImage: '',
          tech: [],
          repoUrl: '',
          liveUrl: '',
          featured: false,
        },
      ],
    }));
  }

  function removeProject(id: string) {
    const project = projects.find((item) => item.id === id);
    if (project?.coverImage) revokeMediaObjectUrl(project.coverImage);
    setProfile((current) => ({
      ...current,
      projects: current.projects.filter((item) => item.id !== id),
    }));
  }

  function moveProject(id: string, direction: -1 | 1) {
    const index = projects.findIndex((item) => item.id === id);
    const target = index + direction;
    if (index === -1 || target < 0 || target >= projects.length) return;
    const next = projects.slice();
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    setProfile((current) => ({ ...current, projects: next }));
  }

  function onCover(id: string, file: File) {
    const error = validateMediaFile(file, 'image');
    if (error) {
      setImageError(error);
      return;
    }
    setImageError('');
    const project = projects.find((item) => item.id === id);
    const url = createMediaObjectUrl(file);
    if (project?.coverImage) revokeMediaObjectUrl(project.coverImage);
    updateProject(id, { coverImage: url });
  }

  function toggleTech(id: string, name: string) {
    const project = projects.find((item) => item.id === id);
    if (!project) return;
    const has = project.tech.includes(name);
    updateProject(id, {
      tech: has ? project.tech.filter((item) => item !== name) : [...project.tech, name],
    });
  }

  return (
    <div className="flex flex-col gap-5">
      <Group
        title="Projects"
        description="The order here is the order on the page. The first one is the lead entry."
      >
        <ul className="flex flex-col gap-3">
          {projects.map((project, index) => (
            <li
              key={project.id}
              className="flex flex-col gap-2.5 rounded-[10px] border border-shell-700 bg-shell-900 p-3"
            >
              <div className="flex items-center gap-2">
                <TextInput
                  value={project.title}
                  onChange={(value) => updateProject(project.id, { title: value })}
                  placeholder="Project name"
                />
                <button
                  type="button"
                  onClick={() => moveProject(project.id, -1)}
                  disabled={index === 0}
                  aria-label={`Move ${project.title} up`}
                  className="rounded-[7px] p-1 text-shell-400 transition-colors hover:text-shell-100 disabled:opacity-30"
                >
                  <ChevronUp size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => moveProject(project.id, 1)}
                  disabled={index === projects.length - 1}
                  aria-label={`Move ${project.title} down`}
                  className="rounded-[7px] p-1 text-shell-400 transition-colors hover:text-shell-100 disabled:opacity-30"
                >
                  <ChevronDown size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => removeProject(project.id)}
                  aria-label={`Remove ${project.title}`}
                  className="rounded-[7px] p-1 text-shell-400 transition-colors hover:text-[#ff8a7a]"
                >
                  <Trash2 size={14} />
                </button>
              </div>

              <Field label="Summary" hint="One line, shown under the title.">
                <TextInput
                  value={project.summary}
                  onChange={(value) => updateProject(project.id, { summary: value })}
                  placeholder="Every stop of one city's transit network, in one page."
                />
              </Field>

              <Field label="Description" hint="Optional. The longer story.">
                <Textarea
                  rows={3}
                  value={project.description ?? ''}
                  onChange={(value) => updateProject(project.id, { description: value })}
                  placeholder="A map that refuses to be a map…"
                />
              </Field>

              <FileInput
                label="Cover image"
                accept="image/png,image/jpeg,image/webp,image/gif"
                fileName={project.coverImage ? 'Uploaded image' : ''}
                onFile={(file) => onCover(project.id, file)}
                onClear={() => updateProject(project.id, { coverImage: '' })}
                error={imageError}
                hint="Optional. Without one the template draws its own fallback."
              />

              {profile.tech.length ? (
                <Field label="Technology" hint="Tick what it was built with.">
                  <div className="flex flex-wrap gap-1.5">
                    {profile.tech.map((item) => {
                      const active = project.tech.includes(item.name);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => toggleTech(project.id, item.name)}
                          aria-pressed={active}
                          className={`rounded-[8px] border px-2 py-[5px] text-[11.5px] transition-colors ${
                            active
                              ? 'border-accent/50 bg-accent/15 text-accent-soft'
                              : 'border-shell-600 text-shell-300 hover:border-shell-500'
                          }`}
                        >
                          {item.name}
                        </button>
                      );
                    })}
                  </div>
                </Field>
              ) : null}

              <div className="grid grid-cols-2 gap-2">
                <Field label="Source URL">
                  <TextInput
                    type="url"
                    value={project.repoUrl ?? ''}
                    onChange={(value) => updateProject(project.id, { repoUrl: value })}
                    placeholder="https://github.com/…"
                  />
                </Field>
                <Field label="Live URL">
                  <TextInput
                    type="url"
                    value={project.liveUrl ?? ''}
                    onChange={(value) => updateProject(project.id, { liveUrl: value })}
                    placeholder="https://…"
                  />
                </Field>
              </div>

              <Toggle
                label="Featured"
                checked={project.featured}
                onChange={(checked) => updateProject(project.id, { featured: checked })}
                hint="A featured project gets the lead treatment."
              />
            </li>
          ))}
        </ul>

        <button
          type="button"
          onClick={addProject}
          className="flex items-center gap-1.5 self-start rounded-[9px] border border-shell-600 px-3 py-[7px] text-[12px] text-shell-200 transition-colors hover:border-shell-500 hover:text-shell-100"
        >
          <Plus size={13} />
          Add project
        </button>

        {projects.length === 0 ? (
          <p className="text-[12px] text-shell-400">
            No projects yet. The project section will be empty.
          </p>
        ) : null}
      </Group>
    </div>
  );
}
