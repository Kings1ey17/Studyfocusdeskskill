import { lazy, Suspense } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import * as Tabs from '@radix-ui/react-tabs';
import { FileText, GitFork, PenTool, X } from 'lucide-react';
import { LiquidGlassSurface } from '../../components/glass/LiquidGlassSurface';
import { useI18n } from '../../i18n/useI18n';
import { cn } from '../../lib/cn';
import { useWorkspaceStore } from '../../store/useWorkspaceStore';
import { NotesPanel } from './NotesPanel';

const DrawingBoardPanel = lazy(() =>
  import('./DrawingBoardPanel').then((mod) => ({ default: mod.DrawingBoardPanel }))
);
const MindMapPanel = lazy(() =>
  import('./MindMapPanel').then((mod) => ({ default: mod.MindMapPanel }))
);

type PenBoxTab = 'mindmap' | 'drawing' | 'notes';

export interface PenBoxStudioContentProps {
  compact?: boolean;
  className?: string;
  headerRight?: React.ReactNode;
}

export function PenBoxStudioContent({
  compact = false,
  className,
  headerRight,
}: PenBoxStudioContentProps) {
  const { t } = useI18n();
  const penBoxActiveTab = useWorkspaceStore((s) => s.penBoxActiveTab);
  const setPenBoxActiveTab = useWorkspaceStore((s) => s.setPenBoxActiveTab);

  const tabs: Array<{
    id: PenBoxTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'mindmap', label: t.penbox.tabMindmap, icon: GitFork },
    { id: 'drawing', label: t.penbox.tabDrawing, icon: PenTool },
    { id: 'notes', label: t.penbox.tabNotes, icon: FileText },
  ];

  const inner = (
    <>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--glass-divider)] pb-3">
        <div className="flex items-center gap-2.5">
          <span
            className="flex size-8 items-center justify-center rounded-xl text-white shadow-xs"
            style={{ backgroundColor: 'var(--scene-accent)' }}
          >
            <PenTool className="size-4" />
          </span>
          <h1 className="text-balance text-base font-semibold tracking-tight text-[var(--glass-text)]">
            {t.penbox.title}
          </h1>
        </div>

        <div className="flex items-center gap-2.5">
          <Tabs.List
            aria-label={t.penbox.title}
            className="inline-flex rounded-2xl border border-[var(--glass-border-subtle)] bg-black/15 p-1"
          >
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const active = penBoxActiveTab === tab.id;
              return (
                <Tabs.Trigger
                  key={tab.id}
                  value={tab.id}
                  className={cn(
                    'inline-flex h-8 items-center gap-1.5 rounded-xl px-3 text-xs font-medium transition-[background-color,color,transform] duration-150 ease-out active:scale-[0.98]',
                    active
                      ? 'bg-[var(--glass-surface-active)] text-[var(--glass-text)] shadow-xs'
                      : 'text-[var(--glass-text-secondary)] hover:text-[var(--glass-text)]'
                  )}
                >
                  <Icon className="size-3.5" />
                  <span>{tab.label}</span>
                </Tabs.Trigger>
              );
            })}
          </Tabs.List>

          {headerRight}
        </div>
      </div>

      <Tabs.Content
        value="mindmap"
        className="flex min-h-0 flex-1 flex-col outline-none data-[state=inactive]:hidden"
      >
        <Suspense fallback={<p role="status">正在打开思维导图…</p>}>
          <MindMapPanel />
        </Suspense>
      </Tabs.Content>

      <Tabs.Content
        value="drawing"
        className="flex min-h-0 flex-1 flex-col outline-none data-[state=inactive]:hidden"
      >
        <Suspense fallback={<p role="status">正在打开绘图板…</p>}>
          <DrawingBoardPanel />
        </Suspense>
      </Tabs.Content>

      <Tabs.Content
        value="notes"
        className="flex min-h-0 flex-1 flex-col outline-none data-[state=inactive]:hidden"
      >
        <NotesPanel />
      </Tabs.Content>
    </>
  );

  return (
    <Tabs.Root
      value={penBoxActiveTab}
      onValueChange={(value) => setPenBoxActiveTab(value as PenBoxTab)}
      className={cn('flex h-full min-h-0 w-full flex-col overflow-hidden', 'p-4', className)}
    >
      {compact ? (
        <div className="flex h-full min-h-0 flex-col overflow-hidden">{inner}</div>
      ) : (
        <LiquidGlassSurface
          variant="frosted"
          className="flex h-full min-h-0 flex-col overflow-hidden rounded-3xl p-4"
        >
          {inner}
        </LiquidGlassSurface>
      )}
    </Tabs.Root>
  );
}

export function PenBoxStudioModal() {
  const { t } = useI18n();
  const penBoxModalOpen = useWorkspaceStore((s) => s.penBoxModalOpen);
  const closePenBoxStudio = useWorkspaceStore((s) => s.closePenBoxStudio);

  return (
    <Dialog.Root
      open={penBoxModalOpen}
      onOpenChange={(open) => {
        if (!open) closePenBoxStudio();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-modal bg-black/50 backdrop-blur-sm" />
        <Dialog.Content
          aria-describedby="penbox-modal-desc"
          className="fixed inset-3 z-modal mx-auto flex max-w-[1440px] flex-col outline-none sm:inset-6"
        >
          <Dialog.Title className="sr-only">{t.penbox.title}</Dialog.Title>
          <Dialog.Description id="penbox-modal-desc" className="sr-only">
            笔盒灵感工作室，包含思维导图、自由绘图与 Markdown 学习笔记。
          </Dialog.Description>

          <LiquidGlassSurface
            variant="elevated"
            className="flex h-full min-h-0 w-full flex-col overflow-hidden rounded-3xl"
          >
            <PenBoxStudioContent
              compact
              className="p-0"
              headerRight={
                <Dialog.Close asChild>
                  <button
                    type="button"
                    aria-label={t.common.close}
                    className="flex size-8 items-center justify-center rounded-xl border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] text-[var(--glass-text-secondary)] transition-[background-color,color,transform] duration-150 hover:bg-[var(--glass-surface-hover)] hover:text-[var(--glass-text)] active:scale-95"
                  >
                    <X className="size-4" />
                  </button>
                </Dialog.Close>
              }
            />
          </LiquidGlassSurface>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
