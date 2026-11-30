/**
 * Enter gate.
 *
 * The curtain that covers the profile until the visitor commits. It does
 * three jobs at once: it creates a moment, it hides an arbitrary owner-supplied
 * background, and it is the autoplay unlock for background music.
 *
 * It is appropriate for a Personal User and emphatically wrong for a
 * recruiter-facing résumé, so it is opt-in per profile — on by default for
 * Afterhours, off for Mono Identity and Bare.
 *
 * Measured treatment: `rgb(0 0 0 / 0.776)` background, `blur(15px)` backdrop,
 * 0.75 s dismissal.
 */

import { useEffect, useState } from 'react';

export interface EnterGateProps {
  enabled: boolean;
  text: string;
  subtitle: string;
  /** Called once, on the visitor's gesture. */
  onEnter: () => void;
  /** Called as the curtain starts to lift, so the page can arrive with it. */
  onDismiss?: () => void;
}

export function EnterGate({ enabled, text, subtitle, onEnter, onDismiss }: EnterGateProps) {
  const [leaving, setLeaving] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (!enabled) {
      setDismissed(false);
      setLeaving(false);
    }
  }, [enabled]);

  useEffect(() => {
    if (!enabled || dismissed) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' || event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        dismiss();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // `dismiss` is stable enough for this effect: it only touches local state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, dismissed]);

  if (!enabled || dismissed) return null;

  function dismiss() {
    setLeaving(true);
    // The gesture is the autoplay unlock, so start playback immediately.
    onEnter();
    // The page starts arriving as the curtain lifts, not after it has gone.
    onDismiss?.();
    window.setTimeout(() => setDismissed(true), 750);
  }

  return (
    <div
      className="ov-enter-gate"
      data-leaving={leaving ? 'true' : 'false'}
      role="button"
      tabIndex={0}
      aria-label={text || 'Enter'}
      onClick={dismiss}
    >
      <span
        style={{
          fontFamily: 'var(--font-display)',
          fontSize: 'clamp(20px, 3.4vw, 30px)',
          fontWeight: 600,
          letterSpacing: '-0.02em',
        }}
      >
        {text || 'click to enter'}
      </span>
      {subtitle ? (
        <span style={{ fontSize: 13, opacity: 0.55, maxWidth: '38ch', textAlign: 'center' }}>
          {subtitle}
        </span>
      ) : null}
    </div>
  );
}
