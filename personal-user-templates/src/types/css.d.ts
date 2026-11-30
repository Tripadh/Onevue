import 'react';

/**
 * `@types/react` v19 removed the index signature from `CSSProperties` to
 * enable closed typing, which means custom properties are rejected by the
 * type checker. The templates pass their resolved theme as `--ov-*` custom
 * properties, so the index signature is added back here — narrowly, for
 * custom properties only.
 */
declare module 'react' {
  interface CSSProperties {
    [key: `--${string}`]: string | number | undefined;
  }
}
