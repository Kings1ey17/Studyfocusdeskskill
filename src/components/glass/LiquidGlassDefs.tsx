/**
 * Static SVG optical filter definition for Tier-2 Chromium/WebView2 Liquid Glass edge refraction.
 * Computed once and never animated per frame (per ibelick/skills/fixing-motion-performance).
 */
export function LiquidGlassDefs() {
  return (
    <svg
      width="0"
      height="0"
      className="pointer-events-none absolute"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <filter
          id="liquid-glass-refract"
          x="-6%"
          y="-6%"
          width="112%"
          height="112%"
          colorInterpolationFilters="sRGB"
        >
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.012 0.016"
            numOctaves="2"
            seed="7"
            result="noise"
          />
          <feGaussianBlur in="noise" stdDeviation="1.8" result="softNoise" />
          <feDisplacementMap
            in="SourceGraphic"
            in2="softNoise"
            scale="6"
            xChannelSelector="R"
            yChannelSelector="G"
            result="refracted"
          />
        </filter>
      </defs>
    </svg>
  );
}
