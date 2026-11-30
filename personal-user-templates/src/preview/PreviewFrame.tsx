/**
 * The document rendered inside the preview iframe.
 *
 * It receives the profile state over `postMessage` and renders it with the
 * same `ProfileRenderer` the public page uses. Nothing here knows about the
 * editor.
 */

import { useEffect, useState } from 'react';
import { ProfileRenderer } from '../components/ProfileRenderer';
import {
  PREVIEW_MESSAGE,
  PREVIEW_READY_MESSAGE,
  type PreviewPayload,
} from './PreviewHost';

export function PreviewFrame() {
  const [payload, setPayload] = useState<PreviewPayload | null>(null);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (event.data?.type !== PREVIEW_MESSAGE) return;
      setPayload(event.data.payload as PreviewPayload);
    };

    window.addEventListener('message', onMessage);
    // Announce that the listener is attached, so the host can push state.
    window.parent?.postMessage({ type: PREVIEW_READY_MESSAGE }, window.location.origin);

    return () => window.removeEventListener('message', onMessage);
  }, []);

  if (!payload) {
    return <div style={{ minHeight: '100dvh', background: '#0a0a0a' }} />;
  }

  return (
    <ProfileRenderer
      dto={payload.dto}
      customization={payload.customization}
      templateId={payload.templateId}
    />
  );
}
