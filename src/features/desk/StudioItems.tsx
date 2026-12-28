import { useEffect, useState, type ReactNode } from 'react';
import { Armchair } from 'lucide-react';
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

export function ArrangeButton({ edit }: { edit: () => void }) {
  return (
    <button type="button" aria-label="布置桌面" onClick={edit}>
      <Armchair />
      <span>布置</span>
    </button>
  );
}

type Accessory = Exclude<DeskItem, 'laptop'>;
interface PhoneControls {
  phoneOn: boolean;
  togglePhone: () => void;
}

function Action({ item, phoneOn, togglePhone }: { item: Accessory } & PhoneControls) {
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

  if (item === 'cup') return <WaterCup studio />;
  const action = actions[item];
  if ('disabled' in action && action.disabled) return null;
  return (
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
  );
}

// Contact shadows share the table plane. Draw them before the solids so a
// nearby shadow never darkens the face of a device behind it.
const contactWidth = { lamp: 0.13, phone: 0.099, mouse: 0.063, speaker: 0.092, cup: 0.063 };

interface DeskProps extends PhoneControls {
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
  ...phone
}: DeskProps) {
  const lamp = useWorkspaceStore((s) => s.furniture.studioLampOn);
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
            <span className="cast" />
            <span className="contact" />
          </div>
        );
      })}
      {order.map((id) => {
        const cell = layout[id]!,
          item = kindOf(id),
          p = center(id, cell);
        const depth = 0.98 + p.y;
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
                    {...sprite(item, p, lighting, lamp)}
                  />
                )}
                {item === 'lamp' && lamp && (
                  <span
                    className="lamp-bloom"
                    style={centered(project(p, 0.156), 0.32 / depth, 0.49 / depth)}
                  />
                )}
                {item === 'phone' && phone.phoneOn && (
                  <div
                    className="phone-face"
                    style={centered(
                      project({ ...p, y: p.y - 0.005 }, 0.069),
                      0.141 / depth,
                      0.1 / depth
                    )}
                  >
                    <LocalClock />
                  </div>
                )}
                <div className="prop-anchor" style={itemBounds(id, cell)}>
                  <Action item={item} {...phone} />
                </div>
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}
