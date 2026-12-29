import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Armchair, Eye, EyeOff, Globe2, X } from 'lucide-react';
import {
  byDepth,
  center,
  kindOf,
  project,
  type DeskItem,
  type ItemId,
  type Placement,
} from '../../types/studio';
import { useWorkspaceStore } from '../../store/useWorkspaceStore';
import { formatClockParts } from '../../lib/dateUtils';
import { WaterCup } from './WaterCup';
import { PenBoxProp } from './PenBoxProp';
import { WorldClocksRow } from './WorldClocksRow';
import { LiquidGlassSurface } from '../../components/glass/LiquidGlassSurface';
import {
  centered,
  itemBounds,
  notebookPose,
  sprite,
  tabletopShift,
  type Lighting,
} from './studioProjection';

export function LocalClock() {
  const [now, setNow] = useState(() => new Date());
  const hour24 = useWorkspaceStore((s) => s.settings.clock24Hour);
  useEffect(() => {
    const update = () => setNow(new Date());
    let id: number;
    const schedule = () => {
      window.clearTimeout(id);
      update();
      id = window.setTimeout(schedule, 60000 - (Date.now() % 60000));
    };
    schedule();
    document.addEventListener('visibilitychange', schedule);
    return () => {
      window.clearTimeout(id);
      document.removeEventListener('visibilitychange', schedule);
    };
  }, []);
  const { hours, minutes, period } = formatClockParts(now, undefined, hour24);
  return (
    <time className="desk-time" dateTime={now.toISOString()}>
      {hours}
      <span>:</span>
      {minutes}
      {period && <small>{period}</small>}
    </time>
  );
}

/**
 * Apple StandBy–style split dual-region clock displayed on the landscape phone.
 * Shows worldClocks[0] on the left and worldClocks[1] on the right.
 */
export function PhoneStandbyClock() {
  const [now, setNow] = useState(() => new Date());
  const worldClocks = useWorkspaceStore((s) => s.worldClocks);
  const clock24Hour = useWorkspaceStore((s) => s.settings.clock24Hour);

  useEffect(() => {
    const update = () => setNow(new Date());
    let id: number;
    const schedule = () => {
      window.clearTimeout(id);
      update();
      id = window.setTimeout(schedule, 60000 - (Date.now() % 60000));
    };
    schedule();
    document.addEventListener('visibilitychange', schedule);
    return () => {
      window.clearTimeout(id);
      document.removeEventListener('visibilitychange', schedule);
    };
  }, []);

  const left = worldClocks[0] ?? { id: 'wc-1', cityZh: '北京', timeZone: 'Asia/Shanghai', style: 'pill' };
  const right = worldClocks[1] ?? { id: 'wc-2', cityZh: '温哥华', timeZone: 'America/Vancouver', style: 'pill' };
  const lp = formatClockParts(now, left.timeZone, clock24Hour);
  const rp = formatClockParts(now, right.timeZone, clock24Hour);

  return (
    <div className="standby-dual" aria-label={`${left.cityZh} ${lp.hours}:${lp.minutes}，${right.cityZh} ${rp.hours}:${rp.minutes}`}>
      <div className="standby-col standby-left">
        <span className="standby-city">{left.cityZh}</span>
        <span className="standby-digits">
          {lp.hours}
          <i>:</i>
          {lp.minutes}
        </span>
      </div>
      <span className="standby-divider" aria-hidden="true" />
      <div className="standby-col standby-right">
        <span className="standby-city">{right.cityZh}</span>
        <span className="standby-digits">
          {rp.hours}
          <i>:</i>
          {rp.minutes}
        </span>
      </div>
    </div>
  );
}

function PhoneAction() {
  const phoneOn = useWorkspaceStore((s) => s.furniture.phoneOn);
  const togglePhone = useWorkspaceStore((s) => s.togglePhoneDisplay);
  const worldClocks = useWorkspaceStore((s) => s.worldClocks);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative size-full">
      {open && (
        <LiquidGlassSurface
          variant="elevated"
          role="dialog"
          aria-label="双时区手机与世界时钟"
          className="anim-glass-enter phone-popover absolute bottom-full left-1/2 z-popover mb-3 w-[280px] -translate-x-1/2 rounded-2xl p-3 text-left"
        >
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-white">
              <Globe2 className="size-3.5 text-amber-200" aria-hidden="true" />
              双时区手机 · 世界时钟
            </span>
            <button
              type="button"
              aria-label="关闭手机面板"
              onClick={() => setOpen(false)}
              className="rounded-lg p-1 text-white/60 hover:bg-white/10 hover:text-white"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          </div>
          <p className="mb-2.5 text-[11px] leading-snug text-white/65">
            手机左右并排显示前两个地区（{worldClocks[0]?.cityZh} / {worldClocks[1]?.cityZh}），点击下方任一地区即可修改时区。
          </p>
          <WorldClocksRow className="phone-world-clocks" />
          <button
            type="button"
            onClick={togglePhone}
            className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl bg-white/10 px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-white/18"
          >
            {phoneOn ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
            {phoneOn ? '熄灭手机屏幕' : '点亮手机屏幕'}
          </button>
        </LiquidGlassSurface>
      )}
      <button
        type="button"
        className="studio-target size-full"
        aria-expanded={open}
        aria-label={phoneOn ? '双时区手机 · 编辑或熄屏' : '双时区手机 · 点亮屏幕'}
        onClick={() => setOpen((prev) => !prev)}
      >
        {!open && (
          <span aria-hidden="true" className="target-tip">
            双时区时钟 · 点击编辑
          </span>
        )}
      </button>
    </div>
  );
}

export function ArrangeButton({ edit }: { edit: () => void }) {
  return (
    <button type="button" aria-label="布置桌面" onClick={edit}>
      <Armchair />
      <span>布置</span>
    </button>
  );
}

type Accessory = Exclude<DeskItem, 'laptop'>;

function Action({ item }: { item: Accessory }) {
  const extensions = useWorkspaceStore((s) => s.enabledExtensions);
  const lamp = useWorkspaceStore((s) => s.furniture.studioLampOn);
  const candle = useWorkspaceStore((s) => s.furniture.studioCandleOn);

  if (item === 'cup') return <WaterCup />;
  if (item === 'penbox') return <PenBoxProp />;
  if (item === 'phone') return <PhoneAction />;

  const toggleMixer = () => {
    const s = useWorkspaceStore.getState();
    s.setMixerOpen(!s.mixerOpen);
  };
  const openBoardOrWake = () => {
    const s = useWorkspaceStore.getState();
    if (s.notebookAwake) s.setGlassBoardOpen(true);
    else s.toggleNotebook();
  };

  const actions: Record<
    Exclude<Accessory, 'cup' | 'penbox' | 'phone'>,
    { label: string; click?: () => void; disabled?: boolean; mixer?: boolean }
  > = {
    keyboard: {
      label: useWorkspaceStore.getState().notebookAwake ? '键盘 · GlassBoard' : '键盘唤醒笔记本',
      click: openBoardOrWake,
    },
    lamp: {
      label: lamp ? '关闭氛围灯' : '打开氛围灯',
      click: useWorkspaceStore.getState().toggleStudioLamp,
    },
    candle: {
      label: candle ? '吹灭香薰蜡烛' : '点燃香薰蜡烛',
      click: useWorkspaceStore.getState().toggleStudioCandle,
    },
    speaker: {
      label: '环境音混音器',
      click: toggleMixer,
      disabled: !extensions['ambient-soundscape'],
      mixer: true,
    },
    vinyl: {
      label: '唱片机 · 白噪音混音台',
      click: toggleMixer,
      disabled: !extensions['ambient-soundscape'],
      mixer: true,
    },
    mouse: {
      label: '命令面板',
      click: () => useWorkspaceStore.getState().setCommandPaletteOpen(true),
      disabled: !extensions['command-palette'],
    },
    plant: { label: '黑叶芋盆栽' },
    books: { label: '精装参考书' },
    cat: { label: '打盹瓷猫' },
  };

  const action = actions[item];
  if (action.disabled) return null;
  if (!action.click) {
    return (
      <div className="studio-target pointer-events-auto size-full" aria-label={action.label}>
        <span aria-hidden="true" className="target-tip">
          {action.label}
        </span>
      </div>
    );
  }
  return (
    <button
      type="button"
      className="studio-target"
      aria-label={action.label}
      onClick={action.click}
      data-mixer-trigger={action.mixer || undefined}
    >
      <span aria-hidden="true" className="target-tip">
        {action.label}
      </span>
    </button>
  );
}

// Contact shadows share the table plane. Draw them before solids so nearby shadows never darken a device face.
const contactWidth: Record<Exclude<DeskItem, 'laptop' | 'keyboard'>, number> = {
  lamp: 0.13,
  phone: 0.099,
  penbox: 0.088,
  mouse: 0.063,
  speaker: 0.092,
  cup: 0.063,
  plant: 0.125,
  books: 0.165,
  vinyl: 0.215,
  cat: 0.095,
  candle: 0.072,
};

interface DeskProps {
  layout: Placement;
  lighting: Lighting;
  moving?: ItemId;
  editing: boolean;
  zoom: boolean;
  monitor: ReactNode;
  controls: ReactNode;
}

export function StudioItems({
  layout,
  lighting,
  moving,
  editing,
  zoom,
  monitor,
  controls,
}: DeskProps) {
  const lamp = useWorkspaceStore((s) => s.furniture.studioLampOn);
  const candle = useWorkspaceStore((s) => s.furniture.studioCandleOn);
  const phoneOn = useWorkspaceStore((s) => s.furniture.phoneOn);
  const pose = notebookPose(layout.laptop);
  const order: ItemId[] = zoom ? ['laptop'] : byDepth(layout);
  return (
    <div className="studio-objects" inert={editing} data-light={lighting}>
      {order.map((id) => {
        const item = kindOf(id),
          p = center(id, layout[id]!);
        if (item === 'laptop' || item === 'keyboard') {
          return (
            <div className="flat-rig" key={id}>
              <div
                className="flat-plane"
                style={tabletopShift(p.x, p.y + (item === 'laptop' ? 0.065 : 0.265), 0)}
              >
                <div className={'shadow-' + item} />
              </div>
            </div>
          );
        }
        const depth = 0.985 + p.y;
        return (
          <div
            key={id}
            className="prop-shadow"
            data-item={item}
            style={centered(project(p), contactWidth[item] / depth, 0.039 / depth ** 2)}
          >
            {item === 'lamp' && lamp && <span className="lamp-spill" />}
            {item === 'candle' && candle && <span className="candle-spill" />}
            <span className="cast" />
            <span className="contact" />
          </div>
        );
      })}
      {order.map((id) => {
        const cell = layout[id]!,
          item = kindOf(id),
          p = center(id, cell);
        const depth = 0.985 + p.y;
        return (
          <div key={id} className="prop-layer" data-item={id} data-moving={moving === id}>
            {item === 'laptop' ? (
              <>
                <div className="flat-rig">
                  <div className="flat-plane" style={pose.base}>
                    <img
                      className="notebook-base"
                      src={`/studio/base-${lighting}.webp`}
                      draggable={false}
                      alt=""
                    />
                    {!zoom && controls}
                  </div>
                </div>
                <div className="studio-planes" style={pose.lid}>
                  <img
                    className="notebook-lid"
                    src={`/studio/lid-${lighting}.webp`}
                    draggable={false}
                    alt=""
                  />
                  {monitor}
                </div>
              </>
            ) : (
              <>
                {item === 'keyboard' ? (
                  <div className="flat-rig">
                    <div className="flat-plane" style={tabletopShift(p.x, p.y + 0.265)}>
                      <img
                        className="prop-sprite external-keys"
                        draggable={false}
                        alt=""
                        src={`/studio/center-keyboard-${lighting}.webp`}
                      />
                    </div>
                  </div>
                ) : (
                  <img
                    className="prop-sprite"
                    alt=""
                    draggable={false}
                    {...sprite(item, p, lighting, lamp, candle)}
                  />
                )}
                {item === 'lamp' && lamp && (
                  <span
                    className="lamp-bloom"
                    style={centered(project(p, 0.156), 0.32 / depth, 0.49 / depth)}
                  />
                )}
                {item === 'candle' && candle && (
                  <span
                    className="candle-bloom"
                    style={centered(project(p, 0.088), 0.13 / depth, 0.18 / depth)}
                  />
                )}
                {item === 'phone' && phoneOn && (
                  <div
                    className="phone-face"
                    style={centered(
                      project({ ...p, y: p.y - 0.005 }, 0.069),
                      0.146 / depth,
                      0.106 / depth
                    )}
                  >
                    <PhoneStandbyClock />
                  </div>
                )}
                <div className="prop-anchor" style={itemBounds(id, cell)}>
                  <Action item={item} />
                </div>
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}
