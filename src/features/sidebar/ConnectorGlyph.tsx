import { AppWindow, Globe, Terminal } from 'lucide-react';
import type { ConnectorIconKey } from '../../types/workspace';
import { cn } from '../../lib/cn';

export interface ConnectorGlyphProps {
  iconKey: ConnectorIconKey;
  accentColor?: string;
  className?: string;
}

/**
 * Clean monochrome/tinted custom SVG glyphs inspired by popular study tools
 * plus Lucide fallbacks for custom connectors. No neon or purple gradients.
 */
export function ConnectorGlyph({ iconKey, accentColor, className }: ConnectorGlyphProps) {
  const iconClass = cn('size-4 shrink-0', className);

  switch (iconKey) {
    case 'google':
      return (
        <svg viewBox="0 0 24 24" className={iconClass} fill="none" aria-hidden="true">
          <path
            d="M21.35 12.23c0-.72-.06-1.42-.19-2.09H12v3.96h5.24a4.48 4.48 0 0 1-1.94 2.94v2.45h3.14c1.84-1.69 2.91-4.19 2.91-7.26Z"
            fill="#4285F4"
          />
          <path
            d="M12 21.75c2.63 0 4.84-.87 6.45-2.36l-3.14-2.45c-.87.58-1.99.93-3.31.93-2.54 0-4.7-1.72-5.47-4.03H3.29v2.52A9.74 9.74 0 0 0 12 21.75Z"
            fill="#34A853"
          />
          <path
            d="M6.53 13.84a5.86 5.86 0 0 1 0-3.68V7.64H3.29a9.74 9.74 0 0 0 0 8.72l3.24-2.52Z"
            fill="#FBBC05"
          />
          <path
            d="M12 6.13c1.43 0 2.71.49 3.72 1.46l2.79-2.79C16.83 3.24 14.63 2.25 12 2.25a9.74 9.74 0 0 0-8.71 5.39l3.24 2.52C7.3 7.85 9.46 6.13 12 6.13Z"
            fill="#EA4335"
          />
        </svg>
      );

    case 'chatgpt':
      return (
        <svg viewBox="0 0 24 24" className={iconClass} fill="none" aria-hidden="true">
          <path
            d="M12 3.2a4.6 4.6 0 0 1 4.1 2.54 4.6 4.6 0 0 1 3.77 5.79 4.6 4.6 0 0 1-1.98 6.06 4.6 4.6 0 0 1-5.89 2.9 4.6 4.6 0 0 1-4.1-2.54 4.6 4.6 0 0 1-3.77-5.79 4.6 4.6 0 0 1 1.98-6.06A4.6 4.6 0 0 1 12 3.2Z"
            stroke={accentColor || '#10a37f'}
            strokeWidth="1.6"
          />
          <circle cx="12" cy="12" r="3" stroke={accentColor || '#10a37f'} strokeWidth="1.6" />
          <path
            d="M12 3.4v5.6M12 15v5.6M4.6 8l4.8 2.8M14.6 13.2l4.8 2.8M19.4 8l-4.8 2.8M9.4 13.2 4.6 16"
            stroke={accentColor || '#10a37f'}
            strokeWidth="1.35"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'gemini':
      return (
        <svg viewBox="0 0 24 24" className={iconClass} fill="none" aria-hidden="true">
          <path
            d="M12 2.5c.82 5.04 4.46 8.68 9.5 9.5-5.04.82-8.68 4.46-9.5 9.5-.82-5.04-4.46-8.68-9.5-9.5 5.04-.82 8.68-4.46 9.5-9.5Z"
            fill={accentColor || '#5b8def'}
          />
        </svg>
      );

    case 'github':
      return (
        <svg viewBox="0 0 24 24" className={iconClass} fill="currentColor" aria-hidden="true">
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M12 2.25a9.75 9.75 0 0 0-3.08 19c.49.09.67-.21.67-.47v-1.7c-2.72.59-3.29-1.15-3.29-1.15-.44-1.13-1.08-1.43-1.08-1.43-.89-.6.07-.59.07-.59.98.07 1.49 1 1.49 1 .87 1.49 2.28 1.06 2.84.81.09-.63.34-1.06.62-1.3-2.17-.25-4.45-1.09-4.45-4.83 0-1.07.38-1.94 1-2.62-.1-.25-.44-1.24.09-2.59 0 0 .82-.26 2.69 1a9.35 9.35 0 0 1 4.9 0c1.87-1.26 2.69-1 2.69-1 .53 1.35.19 2.34.1 2.59.62.68 1 1.55 1 2.62 0 3.75-2.29 4.58-4.47 4.82.35.3.66.9.66 1.81v2.68c0 .26.18.57.68.47A9.75 9.75 0 0 0 12 2.25Z"
          />
        </svg>
      );

    case 'notion':
      return (
        <svg viewBox="0 0 24 24" className={iconClass} fill="none" aria-hidden="true">
          <rect
            x="4"
            y="4"
            width="16"
            height="16"
            rx="3.2"
            stroke="currentColor"
            strokeWidth="1.7"
          />
          <path
            d="M8.8 16.2V8.2l6.4 8V8.2"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'terminal':
      return <Terminal className={iconClass} style={{ color: accentColor }} aria-hidden="true" />;

    case 'app':
      return <AppWindow className={iconClass} style={{ color: accentColor }} aria-hidden="true" />;

    case 'globe':
    default:
      return <Globe className={iconClass} style={{ color: accentColor }} aria-hidden="true" />;
  }
}

export const CONNECTOR_ICON_KEYS: Array<{ key: ConnectorIconKey; labelZh: string; labelEn: string }> = [
  { key: 'google', labelZh: 'Google', labelEn: 'Google' },
  { key: 'chatgpt', labelZh: 'ChatGPT', labelEn: 'ChatGPT' },
  { key: 'gemini', labelZh: 'Gemini', labelEn: 'Gemini' },
  { key: 'github', labelZh: 'GitHub', labelEn: 'GitHub' },
  { key: 'notion', labelZh: 'Notion', labelEn: 'Notion' },
  { key: 'globe', labelZh: '网页', labelEn: 'Web' },
  { key: 'terminal', labelZh: '终端', labelEn: 'Terminal' },
  { key: 'app', labelZh: '应用', labelEn: 'App' },
];
