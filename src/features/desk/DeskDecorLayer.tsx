import type { DeskDecorItem } from '../../types/workspace';
import { useWorkspaceStore } from '../../store/useWorkspaceStore';
import { useI18n } from '../../i18n/useI18n';
import { cn } from '../../lib/cn';

export interface DeskDecorLayerProps {
  items?: 'lamp-plant' | 'books' | 'right-mid' | 'left' | 'right' | 'all';
  isLampOn?: boolean;
  className?: string;
}

const GROUP_MAP: Record<NonNullable<DeskDecorLayerProps['items']>, Set<string> | null> = {
  'lamp-plant': new Set(['lamp', 'plant']),
  books: new Set(['books']),
  'right-mid': new Set(['vinyl', 'cat', 'candle']),
  left: new Set(['lamp', 'plant', 'books']),
  right: new Set(['vinyl', 'cat', 'candle']),
  all: null,
};

/**
 * Photorealistic studio-shot & raytraced architectural desk props.
 * Unified under overhead 5000K linear studio light + left 3100K architect lamp glow
 * with dual-layer contact occlusion and directional cast shadows.
 */
export function DeskDecorLayer({
  items = 'all',
  isLampOn = true,
  className,
}: DeskDecorLayerProps) {
  const decorItems = useWorkspaceStore((s) => s.furniture.decorItems);
  const soundscape = useWorkspaceStore((s) => s.soundscape);
  const soundEnabled = useWorkspaceStore((s) => Boolean(s.enabledExtensions['ambient-soundscape']));
  const toggleDecorActive = useWorkspaceStore((s) => s.toggleDecorActive);
  const setMixerOpen = useWorkspaceStore((s) => s.setMixerOpen);
  const pushToast = useWorkspaceStore((s) => s.pushToast);
  const { t } = useI18n();

  const isSoundPlaying =
    soundEnabled &&
    !soundscape.masterMuted &&
    Object.values(soundscape.channels).some((ch) => ch.enabled && ch.volume > 0);

  const allowed = GROUP_MAP[items];
  const visibleItems = [...decorItems]
    .filter((item) => {
      if (!item.enabled) return false;
      return allowed ? allowed.has(item.type) : true;
    })
    .sort((a, b) => a.slot - b.slot);

  if (visibleItems.length === 0) return null;

  return (
    <div className={cn('flex items-end gap-3', className)}>
      {visibleItems.map((item) => (
        <DecorProp
          key={item.id}
          item={item}
          isLampOn={isLampOn}
          isSoundPlaying={isSoundPlaying}
          soundEnabled={soundEnabled}
          labels={{
            lampOn: t.desk.lampOn,
            lampOff: t.desk.lampOff,
            vinylHint: t.desk.vinylHint,
          }}
          onToggleActive={() => toggleDecorActive(item.id)}
          onOpenMixer={() => {
            if (soundEnabled) {
              setMixerOpen(true);
            } else {
              pushToast('白噪音混音台插件已停用，可在扩展中心开启', 'info');
            }
          }}
        />
      ))}
    </div>
  );
}

function DualGroundShadow({
  contactClass = 'w-[78%]',
  castClass = 'w-[92%] ml-4',
}: {
  contactClass?: string;
  castClass?: string;
}) {
  return (
    <div className="pointer-events-none relative -mt-2 flex w-full flex-col items-center" aria-hidden="true">
      <div
        className={cn('h-2 rounded-full blur-[1px]', contactClass)}
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(2, 3, 5, 0.88) 0%, rgba(2, 3, 5, 0.42) 60%, transparent 88%)',
        }}
      />
      <div
        className={cn('-mt-1.5 h-3.5 rounded-full blur-[5px]', castClass)}
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(2, 3, 5, 0.50) 0%, transparent 78%)',
        }}
      />
    </div>
  );
}

function DecorProp({
  item,
  isLampOn,
  isSoundPlaying,
  soundEnabled,
  labels,
  onToggleActive,
  onOpenMixer,
}: {
  item: DeskDecorItem;
  isLampOn: boolean;
  isSoundPlaying: boolean;
  soundEnabled: boolean;
  labels: { lampOn: string; lampOff: string; vinylHint: string };
  onToggleActive: () => void;
  onOpenMixer: () => void;
}) {
  if (item.type === 'lamp') {
    const isOn = item.active !== false;
    return (
      <button
        type="button"
        onClick={onToggleActive}
        aria-label={isOn ? labels.lampOn : labels.lampOff}
        aria-pressed={isOn}
        title={isOn ? labels.lampOn : labels.lampOff}
        className="lg-prop-btn group relative flex flex-col items-center focus:outline-none"
      >
        <div className="relative h-[172px] w-[118px] [@media(max-height:800px)]:h-[140px] [@media(max-height:800px)]:w-[96px]">
          {/* Soft volumetric 3100K warm cone cascading from dome shade */}
          {isOn && (
            <div
              className="pointer-events-none absolute left-[48%] top-[34%] h-[138px] w-[160px] -translate-x-1/4 transition-opacity duration-200 ease-out"
              style={{
                background:
                  'radial-gradient(ellipse 68% 82% at 32% 6%, rgba(255, 224, 158, 0.56) 0%, rgba(255, 198, 114, 0.22) 38%, rgba(255, 180, 90, 0.05) 68%, transparent 86%)',
                filter: 'blur(9px)',
                mixBlendMode: 'screen',
                transform: 'rotate(-8deg)',
              }}
              aria-hidden="true"
            />
          )}

          {/* Warm bulb filament halo peeking under the matte-black shade */}
          {isOn && (
            <div
              className="pointer-events-none absolute left-[63%] top-[34.5%] h-[12px] w-[26px] -translate-x-1/2 rounded-full"
              style={{
                background: 'radial-gradient(ellipse, #fff6dc 0%, rgba(255,212,130,0.85) 55%, transparent 85%)',
                filter: 'blur(2px)',
                transform: 'rotate(-14deg)',
              }}
              aria-hidden="true"
            />
          )}

          <img
            src="/props/lamp_architect.png"
            alt=""
            aria-hidden="true"
            draggable={false}
            className="relative z-10 h-full w-full select-none object-contain object-bottom"
            style={{
              filter: isOn
                ? 'drop-shadow(0 2px 3px rgba(0,0,0,0.65)) brightness(1.04) contrast(1.03)'
                : 'drop-shadow(0 2px 3px rgba(0,0,0,0.65)) brightness(0.92)',
            }}
          />
        </div>
        <DualGroundShadow contactClass="w-[52%] -ml-8" castClass="w-[70%] -ml-2" />
      </button>
    );
  }

  if (item.type === 'plant') {
    return (
      <div className="relative flex flex-col items-center" title="黑叶芋陶瓷盆栽">
        <div className="relative h-[148px] w-[106px] [@media(max-height:800px)]:h-[120px] [@media(max-height:800px)]:w-[86px]">
          <img
            src="/props/plant_alocasia.png"
            alt=""
            aria-hidden="true"
            draggable={false}
            className="h-full w-full select-none object-contain object-bottom"
            style={{
              filter: isLampOn
                ? 'brightness(1.02) saturate(1.04) drop-shadow(0 4px 6px rgba(0,0,0,0.45))'
                : 'brightness(0.90) saturate(0.96) drop-shadow(0 4px 6px rgba(0,0,0,0.45))',
            }}
          />
          {isLampOn && (
            <div
              className="pointer-events-none absolute inset-y-4 left-0 w-[44%] rounded-full"
              style={{
                background: 'radial-gradient(ellipse at 0% 45%, rgba(255,212,140,0.22) 0%, transparent 72%)',
                mixBlendMode: 'screen',
              }}
              aria-hidden="true"
            />
          )}
        </div>
        <DualGroundShadow contactClass="w-[54%]" castClass="w-[72%] ml-5" />
      </div>
    );
  }

  if (item.type === 'books') {
    return (
      <div className="relative flex flex-col items-center" title="亚麻精装参考书">
        <div className="relative h-[68px] w-[124px] [@media(max-height:800px)]:h-[56px] [@media(max-height:800px)]:w-[104px]">
          <img
            src="/props/books_stack.png"
            alt=""
            aria-hidden="true"
            draggable={false}
            className="h-full w-full select-none object-contain object-bottom"
            style={{
              filter: isLampOn
                ? 'brightness(1.0) contrast(1.02) sepia(0.06)'
                : 'brightness(0.90) contrast(1.02)',
            }}
          />
        </div>
        <DualGroundShadow contactClass="w-[88%]" castClass="w-[96%] ml-4" />
      </div>
    );
  }

  if (item.type === 'vinyl') {
    return (
      <button
        type="button"
        onClick={onOpenMixer}
        aria-label={labels.vinylHint}
        title={labels.vinylHint}
        className={cn(
          'lg-prop-btn group relative flex flex-col items-center focus:outline-none',
          !soundEnabled && 'opacity-55'
        )}
      >
        <div className="relative h-[86px] w-[156px] [@media(max-height:800px)]:h-[72px] [@media(max-height:800px)]:w-[130px]">
          <img
            src="/props/turntable_metal.png"
            alt=""
            aria-hidden="true"
            draggable={false}
            className="h-full w-full select-none object-contain object-bottom"
            style={{
              filter: isLampOn
                ? 'brightness(1.02) contrast(1.04)'
                : 'brightness(0.92) contrast(1.04)',
            }}
          />
          {/* Subtle active audio indicator LED */}
          <span
            className={cn(
              'pointer-events-none absolute bottom-[22%] left-[18%] size-[4.5px] rounded-full transition-colors duration-200',
              isSoundPlaying
                ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]'
                : 'bg-slate-500/70'
            )}
            aria-hidden="true"
          />
          {isSoundPlaying && (
            <div
              className="anim-vinyl-spin pointer-events-none absolute left-[24%] top-[16%] h-[42%] w-[44%] rounded-full border border-white/10"
              style={{
                background:
                  'conic-gradient(from 0deg, transparent 0deg, rgba(255,255,255,0.12) 40deg, transparent 90deg, rgba(255,255,255,0.10) 210deg, transparent 270deg)',
              }}
              aria-hidden="true"
            />
          )}
        </div>
        <DualGroundShadow contactClass="w-[88%]" castClass="w-[96%] ml-3" />
      </button>
    );
  }

  if (item.type === 'candle') {
    const lit = item.active !== false;
    return (
      <button
        type="button"
        onClick={onToggleActive}
        aria-label={lit ? '熄灭香薰蜡烛' : '点燃香薰蜡烛'}
        className="lg-prop-btn group relative flex flex-col items-center focus:outline-none"
      >
        <div className="relative h-[80px] w-[58px] [@media(max-height:800px)]:h-[66px] [@media(max-height:800px)]:w-[48px]">
          {lit && (
            <div className="anim-candle-flicker pointer-events-none absolute left-1/2 top-[13%] z-20 -translate-x-1/2" aria-hidden="true">
              <div
                className="h-7 w-7 rounded-full"
                style={{
                  background: 'radial-gradient(circle, rgba(255,204,116,0.58) 0%, rgba(255,168,72,0.12) 56%, transparent 78%)',
                  filter: 'blur(3px)',
                }}
              />
              <div
                className="mx-auto -mt-5 h-3.5 w-1.5 rounded-full"
                style={{
                  background: 'linear-gradient(180deg, #fffbe6 0%, #f5b449 70%, rgba(210,110,20,0.6) 100%)',
                }}
              />
            </div>
          )}
          <img
            src="/props/candle_amber.png"
            alt=""
            aria-hidden="true"
            draggable={false}
            className="h-full w-full select-none object-contain object-bottom"
            style={{
              filter: lit ? 'brightness(1.06)' : 'brightness(0.92)',
            }}
          />
        </div>
        <DualGroundShadow contactClass="w-[74%]" castClass="w-[88%] ml-3" />
      </button>
    );
  }

  // 'cat' — Minimalist Nordic gallery stoneware sculpture
  return (
    <div className="relative flex flex-col items-center" title="北欧雕塑小猫">
      <div className="relative h-[48px] w-[76px] [@media(max-height:800px)]:h-[40px] [@media(max-height:800px)]:w-[64px]">
        <img
          src="/props/cat_ceramic.png"
          alt=""
          aria-hidden="true"
          draggable={false}
          className="h-full w-full select-none object-contain object-bottom"
          style={{
            filter: isLampOn
              ? 'brightness(0.84) contrast(1.06) sepia(0.08) drop-shadow(0 2px 3px rgba(0,0,0,0.75))'
              : 'brightness(0.74) contrast(1.05) drop-shadow(0 2px 3px rgba(0,0,0,0.75))',
          }}
        />
      </div>
      <DualGroundShadow contactClass="w-[88%]" castClass="w-[96%] ml-3" />
    </div>
  );
}
