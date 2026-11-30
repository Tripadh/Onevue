import { useState } from 'react';
import { HashRouter, Link, Route, Routes } from 'react-router-dom';
import { ExternalLink, Monitor, RotateCcw, Smartphone, Tablet } from 'lucide-react';
import { EditorPanel } from './editor/EditorPanel';
import { PreviewFrame } from './preview/PreviewFrame';
import { PreviewHost, VIEWPORTS, type Viewport } from './preview/PreviewHost';
import { PublicProfilePage } from './public-view/PublicProfilePage';
import { TEMPLATE_DEFINITIONS } from './templates/registry';
import { useProfileState } from './utils/use-profile';

function Workspace() {
  const api = useProfileState();
  const [viewport, setViewport] = useState<Viewport>('desktop');
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-shell-950">
      <header className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 border-b border-shell-800 px-4 py-2.5">
        <div className="flex items-baseline gap-2">
          <span className="font-display text-[13px] font-bold tracking-tight text-shell-100">
            OneVue
          </span>
          <span className="text-[11px] text-shell-400">Personal User · templates 01–06</span>
        </div>

        <div
          role="radiogroup"
          aria-label="Template"
          className="flex items-center gap-1 rounded-[10px] border border-shell-700 bg-shell-900 p-[3px]"
        >
          {TEMPLATE_DEFINITIONS.map((definition, index) => {
            const active = api.templateId === definition.id;
            return (
              <button
                key={definition.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => api.setTemplateId(definition.id)}
                title={definition.description}
                className={`flex items-center gap-1.5 rounded-[7px] px-2.5 py-[5px] text-[11.5px] transition-colors ${
                  active
                    ? 'bg-shell-700 text-shell-100'
                    : 'text-shell-400 hover:text-shell-200'
                }`}
              >
                <span className="font-mono text-[9.5px] text-shell-500">
                  0{index + 1}
                </span>
                {definition.name}
              </button>
            );
          })}
        </div>

        <div className="flex-1" />

        <div
          role="radiogroup"
          aria-label="Preview size"
          className="flex items-center gap-1 rounded-[10px] border border-shell-700 bg-shell-900 p-[3px]"
        >
          {(
            [
              ['desktop', Monitor],
              ['tablet', Tablet],
              ['mobile', Smartphone],
            ] as const
          ).map(([key, Icon]) => {
            const active = viewport === key;
            return (
              <button
                key={key}
                type="button"
                role="radio"
                aria-checked={active}
                aria-label={VIEWPORTS[key].label}
                onClick={() => setViewport(key)}
                className={`grid h-[24px] w-[30px] place-items-center rounded-[7px] transition-colors ${
                  active
                    ? 'bg-shell-700 text-shell-100'
                    : 'text-shell-400 hover:text-shell-200'
                }`}
              >
                <Icon size={13} strokeWidth={1.8} aria-hidden="true" />
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => {
            if (!confirmReset) {
              setConfirmReset(true);
              window.setTimeout(() => setConfirmReset(false), 4000);
              return;
            }
            setConfirmReset(false);
            api.resetAll();
          }}
          className={`flex items-center gap-1.5 rounded-[9px] border px-2.5 py-[6px] text-[11.5px] transition-colors ${
            confirmReset
              ? 'border-[#ff8a7a]/60 bg-[#ff8a7a]/10 text-[#ff8a7a]'
              : 'border-shell-600 text-shell-300 hover:border-shell-500 hover:text-shell-100'
          }`}
        >
          <RotateCcw size={13} strokeWidth={1.9} aria-hidden="true" />
          {confirmReset ? 'Confirm reset' : 'Reset'}
        </button>

        <Link
          to={`/p/${api.profile.meta.username}`}
          className="flex items-center gap-1.5 rounded-[9px] border border-shell-600 px-2.5 py-[6px] text-[11.5px] text-shell-300 transition-colors hover:border-shell-500 hover:text-shell-100"
        >
          <ExternalLink size={13} strokeWidth={1.9} aria-hidden="true" />
          Public view
        </Link>
      </header>

      <div className="flex min-h-0 flex-1">
        <aside className="w-[392px] shrink-0 border-r border-shell-800 bg-shell-900">
          <EditorPanel api={api} />
        </aside>

        <main className="min-w-0 flex-1 bg-shell-950 p-4">
          <PreviewHost
            dto={api.profile}
            customization={api.customization}
            templateId={api.templateId}
            viewport={viewport}
          />
        </main>
      </div>

      <footer className="shrink-0 border-t border-shell-800 px-4 py-1.5 text-[10.5px] text-shell-500">
        Draft saved in this browser. Uploaded media lasts for this session only — it is never
        uploaded anywhere.
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/preview" element={<PreviewFrame />} />
        <Route path="/p/:username" element={<PublicProfilePage />} />
        <Route path="*" element={<Workspace />} />
      </Routes>
    </HashRouter>
  );
}
