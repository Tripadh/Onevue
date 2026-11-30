/**
 * The profile renderer.
 *
 * One component, two mounts: the editor's live preview and the public profile
 * page both render this. It is the actual template — not a re-implementation
 * that can drift from it.
 *
 * The renderer owns the shared chrome (background layer stack, music player,
 * enter gate) and hands the template nothing but the DTO, the customization
 * blob and the resolved theme.
 */

import { useEffect, useMemo, useState } from 'react';
import type {
  IPersonalCustomization,
  PersonalProfileDTO_v1,
} from '../../shared/personal-profile-contract';
import { IdentityArchive } from '../templates/IdentityArchive/IdentityArchive';
import { NightShift } from '../templates/NightShift/NightShift';
import { OpenCanvas } from '../templates/OpenCanvas/OpenCanvas';
import { Brutalist } from '../templates/Brutalist/Brutalist';
import { Scrapbook } from '../templates/Scrapbook/Scrapbook';
import { Terminal } from '../templates/Terminal/Terminal';
import { templateMedia } from '../templates/default-media';
import { TEMPLATE_STYLES } from '../templates/registry';
import { BackgroundEffectLayer } from '../effects/BackgroundEffectLayer';
import { CursorLayer } from '../effects/CursorLayer';
import { EffectsProvider } from '../effects/EffectsProvider';
import { resolveTemplateMedia } from '../utils/resolve-media';
import { resolveTheme } from '../utils/theme';
import { EnterGate } from './EnterGate';
import { MusicProvider, useMusic } from './MusicProvider';
import { ProfileBackground } from './ProfileBackground';

export interface ProfileRendererProps {
  dto: PersonalProfileDTO_v1;
  customization: IPersonalCustomization;
  /** Which template to render. */
  templateId: string;
  /** Force the enter gate on or off, overriding the profile's own setting. */
  enterGate?: boolean;
  /** Called after the visitor dismisses the enter gate. */
  onEnter?: () => void;
}

function GateLayer({
  enabled,
  text,
  subtitle,
  onEnter,
  onDismiss,
}: {
  enabled: boolean;
  text: string;
  subtitle: string;
  onEnter?: () => void;
  onDismiss?: () => void;
}) {
  const music = useMusic();
  if (!enabled) return null;

  return (
    <EnterGate
      enabled
      text={text}
      subtitle={subtitle}
      onEnter={() => {
        // The gate's click is the autoplay unlock. When the gate is off, the
        // music control is the gesture instead.
        music?.start();
        onEnter?.();
      }}
      onDismiss={onDismiss}
    />
  );
}

export function ProfileRenderer({
  dto,
  customization,
  templateId,
  enterGate,
  onEnter,
}: ProfileRendererProps) {
  const style = TEMPLATE_STYLES[templateId] ?? TEMPLATE_STYLES['identity-archive'];
  const media = templateMedia(templateId);

  // The template's own default media is substituted here, at render time,
  // so that switching templates swaps it for free and an owner's upload is
  // never overwritten.
  const resolved = useMemo(
    () => resolveTemplateMedia(customization, templateId),
    [customization, templateId],
  );

  // A template's own default media carries the tone it implies; an owner
  // upload keeps the generic "media is dark" rule.
  const usesTemplateMedia = resolved.background.mediaOrigin === 'template';
  const mediaTone =
    usesTemplateMedia && (resolved.background.type === 'video' || resolved.background.type === 'image')
      ? media.tone
      : undefined;

  const theme = resolveTheme(resolved, style.font, style.tone, style.palette, mediaTone);

  const gateEnabled = enterGate ?? dto.personal.enterGate.enabled;

  // The page arrives with the curtain. While the gate is up the templates
  // hold their entrance, so the identity card is the first thing a visitor
  // actually sees rather than something that happened behind the blur.
  const [entered, setEntered] = useState(!gateEnabled);

  useEffect(() => {
    setEntered(!gateEnabled);
  }, [gateEnabled]);

  let template = (
    <IdentityArchive dto={dto} customization={resolved} theme={theme} entered={entered} />
  );
  if (templateId === 'night-shift') {
    template = (
      <NightShift dto={dto} customization={resolved} theme={theme} entered={entered} />
    );
  } else if (templateId === 'open-canvas') {
    template = (
      <OpenCanvas dto={dto} customization={resolved} theme={theme} entered={entered} />
    );
  } else if (templateId === 'terminal') {
    template = (
      <Terminal dto={dto} customization={resolved} theme={theme} entered={entered} />
    );
  } else if (templateId === 'scrapbook') {
    template = (
      <Scrapbook dto={dto} customization={resolved} theme={theme} entered={entered} />
    );
  } else if (templateId === 'brutalist') {
    template = (
      <Brutalist dto={dto} customization={resolved} theme={theme} entered={entered} />
    );
  }

  return (
    <MusicProvider music={resolved.music}>
      <EffectsProvider effects={resolved.effects}>
        <ProfileBackground
          background={resolved.background}
          isDark={theme.isDark}
          pageColor={style.palette.page}
          poster={usesTemplateMedia ? media.video.poster : ''}
          overlay={usesTemplateMedia ? media.overlay : undefined}
          effectLayer={
            <BackgroundEffectLayer
              effect={resolved.effects.background.effect}
              color={resolved.effects.background.color}
              speed={resolved.effects.background.speed}
            />
          }
        >
          {template}
        </ProfileBackground>
        <GateLayer
          enabled={gateEnabled}
          text={dto.personal.enterGate.text}
          subtitle={dto.personal.enterGate.subtitle}
          onEnter={onEnter}
          onDismiss={() => setEntered(true)}
        />
        <CursorLayer
          mode={resolved.effects.cursor.mode}
          preset={resolved.effects.cursor.preset}
          customUrl={resolved.effects.cursor.customUrl}
          hotspotX={resolved.effects.cursor.hotspotX}
          hotspotY={resolved.effects.cursor.hotspotY}
        />
      </EffectsProvider>
    </MusicProvider>
  );
}
