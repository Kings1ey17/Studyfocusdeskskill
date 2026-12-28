import { useEffect, useState } from 'react';
import {
  Armchair,
  Check,
  Coffee,
  Keyboard,
  LampDesk,
  Mouse,
  Plus,
  RectangleHorizontal,
  Speaker,
  Trash2,
  X,
} from 'lucide-react';
import {
  placementBlocker,
  placeItem,
  slotOrder,
  slots,
  type Placement,
  type Slot,
} from '../../types/studio';
import { useWorkspaceStore } from '../../store/useWorkspaceStore';
import { formatClockParts } from '../../lib/dateUtils';
import { WaterCup } from './WaterCup';
import type { WallpaperPreset } from '../../types/workspace';

const items = {
  phone: { name: '横屏手机', icon: RectangleHorizontal },
  keyboard: { name: '键盘', icon: Keyboard },
  speaker: { name: '音箱', icon: Speaker },
  mouse: { name: '鼠标', icon: Mouse },
  lamp: { name: '氛围灯', icon: LampDesk },
  cup: { name: '陶瓷杯', icon: Coffee },
};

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

export function objectLayers(placement: Placement, lighting: WallpaperPreset['id'], lamp: boolean) {
  return slotOrder.flatMap((slot) => {
    const item = placement[slot];
    if (!item) return [];
    const kind = item === 'lamp' && !lamp ? 'lampOff' : item;
    return [{ slot, item, kind, src: `/studio/${slot}-${kind}-${lighting}.webp` }];
  });
}

// Each sprite was rendered at this exact location. Its transparent crop includes
// surrounding space, so the hit target and contact shadow use the smaller footprint.
export function ItemLayer({
  layer,
  phoneOn,
}: {
  layer: ReturnType<typeof objectLayers>[number];
  phoneOn: boolean;
}) {
  return (
    <div data-slot={layer.slot} data-item={layer.item} data-kind={layer.kind} className="prop-layer">
      {layer.kind === 'lamp' && <span className="lamp-spill" />}
      <div className="footprint">
        <span className="cast" />
        <span className="contact" />
      </div>
      <img className="prop-sprite" alt="" draggable={false} src={layer.src} />
      {layer.item === 'phone' && phoneOn && (
        <div className="phone-face">
          <LocalClock />
        </div>
      )}
    </div>
  );
}

export function ItemTargets({
  placement,
  phoneOn,
  togglePhone,
}: {
  placement: Placement;
  phoneOn: boolean;
  togglePhone: () => void;
}) {
  const extensions = useWorkspaceStore((s) => s.enabledExtensions);
  const lamp = useWorkspaceStore((s) => s.furniture.studioLampOn);
  const actions = {
    phone: { label: phoneOn ? '关闭手机时钟' : '开启手机时钟', click: togglePhone },
    keyboard: {
      label: '打开 GlassBoard',
      click: () => useWorkspaceStore.getState().setGlassBoardOpen(true),
    },
    lamp: {
      label: lamp ? '关闭氛围灯' : '打开氛围灯',
      click: useWorkspaceStore.getState().toggleStudioLamp,
    },
    speaker: {
      label: '环境音混音器',
      click: () => useWorkspaceStore.getState().setMixerOpen(true),
      disabled: !extensions['ambient-soundscape'],
    },
    mouse: {
      label: '命令面板',
      click: () => useWorkspaceStore.getState().setCommandPaletteOpen(true),
      disabled: !extensions['command-palette'],
    },
  };
  return slotOrder.map((slot) => {
    const item = placement[slot];
    if (!item) return null;
    if (item === 'cup')
      return (
        <div key={slot} data-slot={slot} data-item={item} className="prop-anchor">
          <WaterCup studio />
        </div>
      );
    const action = actions[item];
    if ('disabled' in action && action.disabled) return null;
    return (
      <div key={slot} className="prop-anchor" data-slot={slot} data-item={item}>
        <button
          type="button"
          className="studio-target"
          aria-label={action.label}
          onClick={action.click}
          data-mixer-trigger={item === 'speaker' || undefined}
        >
          <span aria-hidden="true" className="target-tip">
            {action.label}
          </span>
        </button>
      </div>
    );
  });
}

export function ArrangeButton({ edit }: { edit: () => void }) {
  return (
    <button type="button" aria-label="布置桌面" onClick={edit}>
      <Armchair />
      <span>布置</span>
    </button>
  );
}

export function ArrangeDesk({
  draft,
  change,
  close,
}: {
  draft: Placement;
  change: (d: Placement) => void;
  close: () => void;
}) {
  const [slot, pick] = useState<Slot>('rearLeft');
  const setPlacement = useWorkspaceStore((s) => s.setPlacement);
  const current = draft[slot];
  useEffect(() => {
    const cancel = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented) close();
    };
    window.addEventListener('keydown', cancel);
    return () => window.removeEventListener('keydown', cancel);
  }, [close]);
  return (
    <>
      <div className="arrange-grid" role="group" aria-label="摆放位置">
        {slotOrder.map((key) => {
          const item = draft[key];
          const Icon = item ? items[item].icon : Plus;
          return (
            <button
              type="button"
              key={key}
              data-slot={key}
              aria-pressed={slot === key}
              onClick={() => pick(key)}
              aria-label={slots[key].name + (item ? ' · ' + items[item].name : ' · 空位')}
            >
              <Icon size={18} />
              <span>{slots[key].name}</span>
            </button>
          );
        })}
      </div>
      <div className="arrange-bar" role="group" aria-label="布置桌面">
        <div className="arrange-head">
          <button type="button" onClick={close}>
            <X />
            取消
          </button>
          <strong>
            {slots[slot].name} · {current ? items[current].name : '添加物品'}
          </strong>
          <button
            type="button"
            className="confirm"
            onClick={() => {
              setPlacement(draft);
              close();
            }}
          >
            <Check />
            完成
          </button>
        </div>
        <div className="arrange-options">
          {slots[slot].choices.map((kind) => {
            const { icon: Icon, name } = items[kind];
            const reason = placementBlocker(draft, slot, kind);
            const move = kind !== 'speaker' && Object.values(draft).includes(kind) && kind !== current;
            return (
              <button
                type="button"
                key={kind}
                aria-pressed={kind === current}
                disabled={!!reason}
                title={reason}
                onClick={() => {
                  if (current !== kind) change(placeItem(draft, slot, kind));
                }}
              >
                <Icon />
                {move ? '移来' : ''}
                {name}
                {reason && <small>{reason}</small>}
              </button>
            );
          })}
          <button type="button" disabled={!current} onClick={() => change(placeItem(draft, slot))}>
            <Trash2 />
            移除
          </button>
        </div>
      </div>
    </>
  );
}
