import { useEffect, useRef, useState, type ComponentProps } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import * as Tooltip from '@radix-ui/react-tooltip';
import {
  AudioLines,
  Camera,
  Eye,
  Image,
  LampDesk,
  LayoutGrid,
  PanelLeft,
  SlidersHorizontal,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { WALLPAPER_PRESETS } from '../../types/workspace';
import { useWorkspaceStore } from '../../store/useWorkspaceStore';
import { DialClock } from '../focus/DialClock';
import { formatClockParts } from '../../lib/dateUtils';
import { FrostedFocusClock } from '../focus/FrostedFocusClock';
import { WorkbenchSidebar } from '../sidebar/WorkbenchSidebar';
import { StudioScene } from './StudioScene';
import { PenBoxProp } from './PenBoxProp';
import { WaterCup } from './WaterCup';
import { WorldClocksRow } from './WorldClocksRow';
import './studio.css';

function Tool({ label, children, ...props }: ComponentProps<'button'> & { label: string }) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild>
        <button type="button" aria-label={label} {...props}>
          {children}
        </button>
      </Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content side="bottom" sideOffset={10} className="studio-hint z-toast">
          {label}
          {props['aria-keyshortcuts'] && <span className="ml-2 text-white/70">Ctrl / ⌘ ⇧ K</span>}
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}

function WorkbenchMenu() {
  return (
    <Dialog.Root>
      <Dialog.Trigger aria-label="工作台导航" title="工作台导航">
        <PanelLeft />
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-sidebar bg-black/20" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed inset-y-3 left-3 z-sidebar focus:outline-none"
        >
          <Dialog.Title className="sr-only">工作台导航</Dialog.Title>
          <WorkbenchSidebar />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function Target({
  className,
  children,
  label,
  ...props
}: ComponentProps<'button'> & { label: string }) {
  return (
    <button className={`studio-target ${className}`} type="button" aria-label={label} {...props}>
      {children}
      <span aria-hidden="true" className="target-tip">
        {label}
      </span>
    </button>
  );
}

function LocalClock({ display, onToggle }: { display: boolean; onToggle: () => void }) {
  const [now, setNow] = useState(() => new Date());
  const use24Hour = useWorkspaceStore((s) => s.settings.clock24Hour);
  const remaining = useWorkspaceStore((s) =>
    s.timer.isRunning && s.timer.mode === 'pomodoro' ? s.timer.remainingSeconds : 0
  );

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const showFinish = !display && remaining > 0;
  const time = showFinish ? new Date(now.getTime() + remaining * 1000) : now;
  const { hours, minutes, seconds, period } = formatClockParts(time, undefined, use24Hour);
  const short = `${hours}:${minutes}`;
  const full = `${short}:${seconds}`;
  const label = display ? '返回专注计时' : '展示本地时钟';
  return (
    <button
      type="button"
      className={display ? 'local-dials' : 'local-time'}
      onClick={onToggle}
      aria-label={label}
      title={label}
    >
      {display ? (
        <DialClock time={full} />
      ) : (
        <span>
          {showFinish && '预计结束 '}
          {short}
        </span>
      )}
      {period && <small>{period}</small>}
    </button>
  );
}

function DeskSign() {
  const enabled = useWorkspaceStore((s) => s.enabledExtensions['world-clocks']);
  const lamp = useWorkspaceStore((s) => s.furniture.studioLampOn);
  const focus = useWorkspaceStore(
    (s) => s.timer.isRunning && (s.timer.phase === 'focus' || s.timer.mode === 'stopwatch')
  );
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented) {
        setOpen(false);
        ref.current?.querySelector('button')?.focus();
      }
    };
    document.addEventListener('pointerdown', outside);
    window.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      window.removeEventListener('keydown', escape);
    };
  }, [open]);

  const text = focus ? 'FOCUS' : 'RELAX';
  return (
    <div className="studio-sign" ref={ref}>
      {enabled ? (
        <Target
          label="世界时钟"
          className="sign-face"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {text}
        </Target>
      ) : (
        text
      )}
      {enabled && open && <WorldClocksRow isLampOn={lamp} className="studio-clocks" />}
    </div>
  );
}

function nextWallpaper(id: string) {
  return WALLPAPER_PRESETS[(WALLPAPER_PRESETS.findIndex((p) => p.id === id) + 1) % WALLPAPER_PRESETS.length];
}

export function StudioDesk() {
  const lamp = useWorkspaceStore((s) => s.furniture.studioLampOn);
  const wallpaper = useWorkspaceStore((s) => s.furniture.wallpaperId);
  const toggleLamp = useWorkspaceStore((s) => s.toggleStudioLamp);
  const setWallpaper = useWorkspaceStore((s) => s.setWallpaper);
  const setRoute = useWorkspaceStore((s) => s.setActiveRoute);
  const board = useWorkspaceStore((s) => s.setGlassBoardOpen);
  const mixer = useWorkspaceStore((s) => s.setMixerOpen);
  const drawer = useWorkspaceStore((s) => s.setFurnitureDrawerOpen);
  const commands = useWorkspaceStore((s) => s.setCommandPaletteOpen);
  const extensions = useWorkspaceStore((s) => s.enabledExtensions);
  const running = useWorkspaceStore((s) => s.timer.isRunning);
  const eyeBreak = useWorkspaceStore(
    (s) =>
      s.hydration.eyeCare202020Enabled &&
      s.hydration.eyeBreakDue &&
      (!s.timer.isRunning ||
        s.focusModes.find((m) => m.id === s.timer.activeFocusModeId)?.hydrationAlertMode !== 'paused')
  );
  const resetEyeBreak = useWorkspaceStore((s) => s.resetEyeBreak);
  const playing = useWorkspaceStore(
    (s) =>
      !s.soundscape.masterMuted &&
      Object.values(s.soundscape.channels).some((ch) => ch.enabled && ch.volume > 0)
  );
  // Keep the monitor controls reachable when a phone rotates from a zoomed landscape view.
  const [zoom, setZoom] = useState(false);
  useEffect(() => {
    const portrait = window.matchMedia('(max-aspect-ratio: 1/1)');
    const fit = () => {
      if (portrait.matches) setZoom(false);
    };
    portrait.addEventListener('change', fit);
    return () => portrait.removeEventListener('change', fit);
  }, []);
  const [display, setDisplay] = useState(false);
  const toggleDisplay = () => setDisplay((previous) => !previous);
  useEffect(() => {
    if (!display) return;
    const exit = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented && !document.querySelector('[role=dialog]'))
        setDisplay(false);
    };
    window.addEventListener('keydown', exit);
    return () => window.removeEventListener('keydown', exit);
  }, [display]);
  useEffect(() => {
    setDisplay(false);
  }, [running]);
  const [oblique, setOblique] = useState(false);
  const side = useWorkspaceStore((s) => s.furniture.studioView === 'side');
  const setStudioView = useWorkspaceStore((s) => s.setStudioView);
  const lampLabel = lamp ? '关闭桌面灯' : '打开桌面灯';
  const audio = extensions['ambient-soundscape'];
  const next = nextWallpaper(wallpaper);
  const cycle = () => setWallpaper(nextWallpaper(useWorkspaceStore.getState().furniture.wallpaperId).id);
  const toggleMixer = () => mixer(!useWorkspaceStore.getState().mixerOpen);

  return (
    <section
      className="studio"
      aria-label="窗边工作室"
      data-running={running}
      data-zoom={zoom}
      data-display={display}
      data-oblique={oblique}
    >
      <header className="studio-tools">
        <div className="studio-dock lg-surface lg-clear">
          <WorkbenchMenu />
          <Tool
            label="GlassBoard 大面板"
            aria-keyshortcuts="Control+Shift+K Meta+Shift+K"
            onClick={() => board(true)}
          >
            <LayoutGrid />
            <span>GlassBoard</span>
          </Tool>
        </div>
        {eyeBreak && extensions['hydration-guard'] && (
          <button className="studio-eye" onClick={() => resetEyeBreak()}>
            <Eye size={16} />
            远眺 20 秒
          </button>
        )}
        <div className="studio-dock lg-surface lg-clear">
          <Tool
            label={side ? '切换正面视角' : '切换侧面视角'}
            aria-pressed={side}
            onClick={() => setStudioView(side ? 'front' : 'side')}
          >
            <Camera />
          </Tool>
          <Tool
            label={zoom ? '返回全景' : '靠近显示器'}
            aria-pressed={zoom}
            onClick={() => setZoom(!zoom)}
          >
            {zoom ? <ZoomOut /> : <ZoomIn />}
          </Tool>
          <Tool label={lampLabel} aria-pressed={lamp} onClick={toggleLamp}>
            <LampDesk />
          </Tool>
          {audio && (
            <Tool label="环境音" data-mixer-trigger="true" aria-pressed={playing} onClick={toggleMixer}>
              <AudioLines />
            </Tool>
          )}
          <Tool label={'切换窗景 · ' + next.nameZh} onClick={cycle}>
            <Image />
          </Tool>
          {extensions['furniture-studio'] && (
            <Tool label="家具与窗景工坊" onClick={() => drawer(true)}>
              <SlidersHorizontal />
            </Tool>
          )}
        </div>
      </header>
      <div className="studio-stage">
        <StudioScene onViewReady={setOblique} />
        <div className="studio-planes">
          <div className="studio-monitor">
            {!display && <FrostedFocusClock studio />}
            <LocalClock display={display} onToggle={toggleDisplay} />
          </div>
          <DeskSign />
        </div>
        <div className="studio-objects" inert={zoom}>
          <Target className="obj-light" label={lampLabel} onClick={toggleLamp} />
          <Target className="obj-window" label={'切换至' + next.nameZh} onClick={cycle} />
          <Target
            className="obj-controller"
            label={display ? '返回计时器' : '时钟展示模式'}
            onClick={toggleDisplay}
          />
          <Target className="obj-tablet" label="日历与待办" onClick={() => setRoute('calendar')} />
          <Target className="obj-keyboard" label="打开 GlassBoard" onClick={() => board(true)} />
          {extensions['command-palette'] && (
            <Target className="obj-mouse" label="命令面板" onClick={() => commands(true)} />
          )}
          {audio && (
            <>
              <Target
                className="obj-hifi"
                label="环境音混音器"
                data-mixer-trigger="true"
                onClick={toggleMixer}
              />
              <Target
                className="obj-speaker"
                label="混音器"
                data-mixer-trigger="true"
                onClick={toggleMixer}
              />
            </>
          )}
          <PenBoxProp studio />
          <WaterCup studio />
        </div>
      </div>
    </section>
  );
}
