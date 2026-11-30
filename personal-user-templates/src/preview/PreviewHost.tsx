/**
 * Live preview host.
 *
 * The preview is a **real iframe**, not a scaled copy of the editor's DOM.
 * That matters for three reasons:
 *   - the template gets a genuine viewport, so `100dvh` and every media query
 *     behave exactly as they will for a visitor;
 *   - the template runs in its own document, which is how OneVue renders
 *     templates in production (an iframe `srcDoc`);
 *   - a template that only works inside the editor's page cannot slip
 *     through.
 *
 * State travels over `postMessage`. The parent posts the DTO and the
 * customization blob on every change; the frame renders them.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import type {
  IPersonalCustomization,
  PersonalProfileDTO_v1,
} from '../../shared/personal-profile-contract';

export type Viewport = 'desktop' | 'tablet' | 'mobile';

export const VIEWPORTS: Record<Viewport, { width: number; height: number; label: string }> = {
  desktop: { width: 1440, height: 900, label: 'Desktop' },
  tablet: { width: 834, height: 1112, label: 'Tablet' },
  mobile: { width: 390, height: 844, label: 'Mobile' },
};

export const PREVIEW_MESSAGE = 'onevue:preview';
export const PREVIEW_READY_MESSAGE = 'onevue:preview-ready';

export interface PreviewPayload {
  dto: PersonalProfileDTO_v1;
  customization: IPersonalCustomization;
  templateId: string;
}

export interface PreviewHostProps {
  dto: PersonalProfileDTO_v1;
  customization: IPersonalCustomization;
  templateId: string;
  viewport: Viewport;
}

export function PreviewHost({ dto, customization, templateId, viewport }: PreviewHostProps) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [ready, setReady] = useState(false);

  const payload = useMemo<PreviewPayload>(
    () => ({ dto, customization, templateId }),
    [dto, customization, templateId],
  );

  // Scale the frame down to the space available, never up.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return undefined;

    const update = () => {
      const available = stage.clientWidth;
      if (available <= 0) return;
      setScale(Math.min(1, available / VIEWPORTS[viewport].width));
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(stage);
    return () => observer.disconnect();
  }, [viewport]);

  // Wait for the frame to announce that its listener is attached, then push
  // the current state across.
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (event.data?.type === PREVIEW_READY_MESSAGE) setReady(true);
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  useEffect(() => {
    if (!ready) return;
    frameRef.current?.contentWindow?.postMessage(
      { type: PREVIEW_MESSAGE, payload },
      window.location.origin,
    );
  }, [payload, ready]);

  const { width, height } = VIEWPORTS[viewport];

  return (
    <div ref={stageRef} className="flex h-full w-full items-start justify-center overflow-hidden">
      <div className="relative" style={{ width: width * scale, height: height * scale }}>
        <iframe
          ref={frameRef}
          title="Profile preview"
          src="#/preview"
          style={{
            width,
            height,
            border: 'none',
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
            borderRadius: viewport === 'desktop' ? 8 : 20,
            background: '#0a0a0a',
            boxShadow: '0 18px 50px rgb(0 0 0 / 0.45)',
            display: 'block',
          }}
        />
      </div>
    </div>
  );
}
