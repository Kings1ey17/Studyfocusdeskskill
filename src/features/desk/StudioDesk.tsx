import { useState, type ComponentProps, type CSSProperties } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import * as Tooltip from '@radix-ui/react-tooltip';
import {
  AudioLines,
  Ellipsis,
  ChevronLeft,
  ChevronRight,
  Eye,
  Image,
  Power,
  LayoutGrid,
  PanelLeft,
  SlidersHorizontal,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { WALLPAPER_PRESETS } from '../../types/workspace';
import { useWorkspaceStore } from '../../store/useWorkspaceStore';
import { ArrangeButton, StudioItems, LocalClock } from './StudioItems';
import { center, project, type ItemId } from '../../types/studio';
import { DeskGrid, DeskMesh, DeskShelf } from './DeskGrid';
import { useDeskEditor } from './useDeskEditor';
import { notebookPose } from './studioProjection';
import { FrostedFocusClock } from '../focus/FrostedFocusClock';
import { WorkbenchSidebar } from '../sidebar/WorkbenchSidebar';
import { StudioScene } from './StudioScene';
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

function nextWallpaper(id: string) {
  return WALLPAPER_PRESETS[
    (WALLPAPER_PRESETS.findIndex((p) => p.id === id) + 1) % WALLPAPER_PRESETS.length
  ];
}

export function StudioDesk() {
  const placement = useWorkspaceStore((s) => s.furniture.placement);
  const awake = useWorkspaceStore((s) => s.notebookAwake);
  const focus = useWorkspaceStore((s) => s.studioFocus);
  const power = useWorkspaceStore((s) => s.toggleNotebook);
  const editor = useDeskEditor(placement);
  const draft = editor.active;
  const focal = notebookPose(placement.laptop).focus;
  const wallpaper = useWorkspaceStore((s) => s.furniture.wallpaperId);
  const setWallpaper = useWorkspaceStore((s) => s.setWallpaper);
  const board = useWorkspaceStore((s) => s.setGlassBoardOpen);
  const mixer = useWorkspaceStore((s) => s.setMixerOpen);
  const drawer = useWorkspaceStore((s) => s.setFurnitureDrawerOpen);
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
  const [zoom, setZoom] = useState(false);
  const [pan, setPan] = useState(0);
  const powerLabel = awake ? '笔记本熄屏' : '唤醒笔记本';
  const audio = extensions['ambient-soundscape'];
  const next = nextWallpaper(wallpaper);
  const cycle = () =>
    setWallpaper(nextWallpaper(useWorkspaceStore.getState().furniture.wallpaperId).id);
  const toggleMixer = () => mixer(!useWorkspaceStore.getState().mixerOpen);

  return (
    <section
      className="studio"
      aria-label="主页"
      data-running={running}
      data-zoom={zoom}
      data-editing={!!draft}
      data-pan={pan}
      {...editor.events}
      style={
        {
          '--focus-x': (0.5 - focal.x) * 100 + '%',
          '--focus-y': (0.44 - focal.y) * 100 + '%',
        } as CSSProperties
      }
      onFocusCapture={(event) => {
        if (draft || !event.target.matches(':focus-visible')) return;
        const id = event.target.closest<HTMLElement>('.prop-layer')?.dataset.item as ItemId | undefined;
        if (id && placement[id]) {
          const x = project(center(id, placement[id])).x;
          setPan(id === 'laptop' ? 0 : x < 0.33 ? -1 : x > 0.67 ? 1 : 0);
        }
      }}
    >
      {!draft && (
        <header className="studio-tools">
          <div className="studio-dock lg-surface lg-clear">
            <WorkbenchMenu />
            <Tool
              label="GlassBoard 大面板"
              aria-keyshortcuts="Control+Shift+K Meta+Shift+K"
              onClick={() => {
                setPan(0);
                board(true);
              }}
            >
              <LayoutGrid />
              <span>GlassBoard</span>
            </Tool>
          </div>
          {eyeBreak && extensions['hydration-guard'] && (
            <button
              type="button"
              className="studio-eye lg-surface lg-clear"
              onClick={() => resetEyeBreak()}
            >
              <Eye size={15} className="text-sky-200" />
              远眺 20 秒
            </button>
          )}
          <div className="studio-dock lg-surface lg-clear">
            {audio && (
              <Tool
                label="环境音"
                data-mixer-trigger="true"
                aria-pressed={playing}
                onClick={toggleMixer}
              >
                <AudioLines />
              </Tool>
            )}
            <Tool label={'切换窗景 · ' + next.nameZh} onClick={cycle}>
              <Image />
            </Tool>
            {extensions['furniture-studio'] && (
              <>
                <Tool label="家具与窗景工坊" onClick={() => drawer(true)}>
                  <SlidersHorizontal />
                </Tool>
                <ArrangeButton
                  edit={() => {
                    setPan(0);
                    setZoom(false);
                    editor.open();
                  }}
                />
              </>
            )}
            <Dialog.Root>
              <Dialog.Trigger aria-label="更多桌面控制">
                <Ellipsis />
              </Dialog.Trigger>
              <Dialog.Portal>
                <Dialog.Overlay className="fixed inset-0 z-sidebar" />
                <Dialog.Content
                  aria-describedby={undefined}
                  className="studio-extra fixed right-4 top-16 z-sidebar"
                >
                  <Dialog.Title className="sr-only">桌面控制</Dialog.Title>
                  <Dialog.Close onClick={power}>
                    <Power />
                    {powerLabel}
                  </Dialog.Close>
                  <Dialog.Close
                    className="zoom-tool"
                    onClick={() => {
                      setPan(0);
                      setZoom((z) => !z);
                    }}
                  >
                    {zoom ? <ZoomOut /> : <ZoomIn />}
                    {zoom ? '返回全景' : '靠近笔记本'}
                  </Dialog.Close>
                </Dialog.Content>
              </Dialog.Portal>
            </Dialog.Root>
          </div>
        </header>
      )}
      {!draft && zoom && (
        <button
          type="button"
          className="zoom-exit lg-surface lg-clear"
          onClick={() => setZoom(false)}
          aria-label="返回全景"
        >
          <ZoomOut size={15} />
          返回全景
        </button>
      )}
      {!draft && (
        <div className="desk-pan">
          {pan > -1 && (pan !== 0 || focal.x > 0.56 || editor.order.length > 1) && (
            <button
              className="pan-left"
              aria-label={pan === 1 ? '返回笔记本' : '查看左侧桌搭'}
              onClick={() => setPan(pan - 1)}
            >
              <ChevronLeft />
            </button>
          )}
          {pan < 1 && (pan !== 0 || focal.x < 0.44 || editor.order.length > 1) && (
            <button
              className="pan-right"
              aria-label={pan === -1 ? '返回笔记本' : '查看右侧桌搭'}
              onClick={() => setPan(pan + 1)}
            >
              <ChevronRight />
            </button>
          )}
        </div>
      )}
      <div className="studio-stage" ref={editor.stage}>
        <StudioScene>
          {(lighting) => (
            <>
              {draft && <DeskMesh />}
              <StudioItems
                layout={editor.scene}
                lighting={lighting}
                moving={editor.preview?.id}
                editing={draft}
                zoom={zoom}
                controls={
                  <>
                    <Target
                      className="obj-keyboard"
                      label={awake ? '键盘 · GlassBoard' : '键盘唤醒'}
                      onClick={() => (awake ? board(true) : power())}
                    />
                    <Target
                      className="obj-power"
                      label={awake ? '电源键 · 熄屏' : '电源键 · 唤醒'}
                      onClick={power}
                    />
                  </>
                }
                monitor={
                  <div className="studio-monitor" data-awake={awake} data-focus={focus}>
                    {!awake ? (
                      <button
                        type="button"
                        className="screen-wake"
                        onClick={power}
                        aria-label="点亮屏幕"
                      />
                    ) : focus ? (
                      <FrostedFocusClock />
                    ) : (
                      <LocalClock />
                    )}
                  </div>
                }
              />
            </>
          )}
        </StudioScene>
        {draft && <DeskGrid editor={editor} />}
      </div>
      {draft && <DeskShelf editor={editor} />}
    </section>
  );
}
