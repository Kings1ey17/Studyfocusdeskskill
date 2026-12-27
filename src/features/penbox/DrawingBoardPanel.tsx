import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as AlertDialog from '@radix-ui/react-alert-dialog';
import { Excalidraw, exportToSvg, getNonDeletedElements } from '@excalidraw/excalidraw';
import '@excalidraw/excalidraw/index.css';
import {
  AlertTriangle,
  Download,
  FileCode2,
  PenTool,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { GlassButton, LiquidGlassSurface } from '../../components/glass/LiquidGlassSurface';
import { useI18n } from '../../i18n/useI18n';
import { makeId } from '../../lib/dateUtils';
import { desktopBridge } from '../../platform/desktopBridge';
import { useWorkspaceStore } from '../../store/useWorkspaceStore';
import type { PenBoxDrawingDoc } from '../../types/workspace';

type ExcalidrawComponentProps = React.ComponentProps<typeof Excalidraw>;
type ExcalidrawOnChange = NonNullable<ExcalidrawComponentProps['onChange']>;
type ExcalidrawElementsArg = Parameters<ExcalidrawOnChange>[0];
type ExcalidrawAppStateArg = Parameters<ExcalidrawOnChange>[1];
type ExcalidrawFilesArg = Parameters<ExcalidrawOnChange>[2];
type ExcalidrawInitialData = Exclude<
  ExcalidrawComponentProps['initialData'],
  (() => unknown) | Promise<unknown> | null | undefined
>;

interface ErrorBoundaryProps {
  children: React.ReactNode;
  isZh: boolean;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

class ExcalidrawErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, errorMessage: error.message || 'Canvas initialization failed' };
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full min-h-[420px] w-full flex-col items-center justify-center gap-3 rounded-2xl border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] p-8 text-center">
          <AlertTriangle className="size-9 text-amber-300" />
          <p className="text-sm font-semibold text-[var(--glass-text)]">
            {this.props.isZh ? '绘图画板加载遇到问题' : 'Whiteboard canvas failed to initialize'}
          </p>
          <p className="max-w-md text-pretty text-xs text-[var(--glass-text-secondary)]">
            {this.state.errorMessage}
          </p>
          <GlassButton
            size="sm"
            variant="default"
            onClick={() => this.setState({ hasError: false, errorMessage: '' })}
          >
            <RotateCcw className="size-3.5" />
            {this.props.isZh ? '重新加载画板' : 'Reload whiteboard'}
          </GlassButton>
        </div>
      );
    }
    return this.props.children;
  }
}

function sanitizeFilename(name: string, ext: string): string {
  const cleaned = name
    .trim()
    .replace(/[\\/:*?"<>|]/g, '_')
    .replace(/\s+/g, '_')
    .slice(0, 64);
  return `${cleaned || 'whiteboard'}.${ext}`;
}

function pickPersistableAppState(appState: ExcalidrawAppStateArg): Record<string, unknown> {
  return {
    viewBackgroundColor: appState.viewBackgroundColor,
    gridSize: appState.gridSize,
  };
}

function computeSceneSignature(
  elements: ExcalidrawElementsArg,
  appState: ExcalidrawAppStateArg
): string {
  let versionSum = 0;
  for (const el of elements) {
    versionSum += el.version;
  }
  return `${elements.length}:${versionSum}:${appState.viewBackgroundColor}`;
}

export function DrawingBoardPanel() {
  const { t, isZh } = useI18n();
  const drawings = useWorkspaceStore((s) => s.drawings);
  const studyFolders = useWorkspaceStore((s) => s.studyFolders);
  const glassTone = useWorkspaceStore((s) => s.settings.glassTone);
  const upsertDrawing = useWorkspaceStore((s) => s.upsertDrawing);
  const deleteDrawing = useWorkspaceStore((s) => s.deleteDrawing);
  const pushToast = useWorkspaceStore((s) => s.pushToast);

  const excalidrawTheme: 'light' | 'dark' = glassTone === 'warm-mist' ? 'light' : 'dark';

  const [activeDocId, setActiveDocId] = useState<string>(() => drawings[0]?.id ?? '');
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const activeDoc = useMemo(
    () => drawings.find((d) => d.id === activeDocId) ?? drawings[0] ?? null,
    [drawings, activeDocId]
  );

  // Snapshot initial data once per board ID to prevent onChange -> store -> re-render loops
  const drawingsRef = useRef<PenBoxDrawingDoc[]>(drawings);
  drawingsRef.current = drawings;

  const activeDocRef = useRef<PenBoxDrawingDoc | null>(activeDoc);
  activeDocRef.current = activeDoc;

  const latestSceneRef = useRef<{
    elements: ExcalidrawElementsArg;
    appState: ExcalidrawAppStateArg | null;
    files: ExcalidrawFilesArg;
  }>({
    elements: [],
    appState: null,
    files: {},
  });

  const lastSignatureRef = useRef<string>('');
  const persistTimerRef = useRef<number | null>(null);

  const initialData = useMemo<ExcalidrawInitialData | undefined>(() => {
    const id = activeDoc?.id;
    if (!id) return undefined;
    const snapshot = drawingsRef.current.find((d) => d.id === id);
    if (!snapshot) return undefined;
    const rawElements = Array.isArray(snapshot.elements) ? snapshot.elements : [];
    const safeState =
      snapshot.appState && typeof snapshot.appState === 'object' ? snapshot.appState : {};
    return {
      elements: rawElements as ExcalidrawInitialData['elements'],
      appState: {
        ...safeState,
      } as ExcalidrawInitialData['appState'],
    };
  }, [activeDoc?.id]);

  // Reset signature & timer on board switch
  useEffect(() => {
    lastSignatureRef.current = '';
    latestSceneRef.current = { elements: [], appState: null, files: {} };
    if (persistTimerRef.current !== null) {
      window.clearTimeout(persistTimerRef.current);
      persistTimerRef.current = null;
    }
  }, [activeDoc?.id]);

  useEffect(() => {
    return () => {
      if (persistTimerRef.current !== null) {
        window.clearTimeout(persistTimerRef.current);
      }
    };
  }, []);

  const handleChange = useCallback<ExcalidrawOnChange>(
    (elements, appState, files) => {
      latestSceneRef.current = { elements, appState, files };
      const sig = computeSceneSignature(elements, appState);
      if (sig === lastSignatureRef.current) return;
      lastSignatureRef.current = sig;

      const currentDoc = activeDocRef.current;
      if (!currentDoc) return;

      if (persistTimerRef.current !== null) {
        window.clearTimeout(persistTimerRef.current);
      }
      persistTimerRef.current = window.setTimeout(() => {
        persistTimerRef.current = null;
        const latest = activeDocRef.current;
        if (!latest || latest.id !== currentDoc.id) return;
        upsertDrawing({
          id: latest.id,
          title: latest.title,
          updatedAt: new Date().toISOString(),
          elements: elements.map((el) => ({ ...el })),
          appState: pickPersistableAppState(appState),
        });
      }, 450);
    },
    [upsertDrawing]
  );

  function handleCreateBoard() {
    const doc: PenBoxDrawingDoc = {
      id: makeId('draw'),
      title: isZh ? '新绘图画板' : 'New Whiteboard',
      updatedAt: new Date().toISOString(),
      elements: [],
      appState: {},
    };
    upsertDrawing(doc);
    setActiveDocId(doc.id);
    pushToast(isZh ? '已新建画板' : 'New board created', 'success');
  }

  function handleRenameBoard(title: string) {
    if (!activeDoc) return;
    upsertDrawing({
      ...activeDoc,
      title,
      updatedAt: new Date().toISOString(),
    });
  }

  async function handleExportJson() {
    if (!activeDoc) return;
    const folderPath = studyFolders[0]?.path ?? '~/Documents/StudyVault';
    const filename = sanitizeFilename(activeDoc.title, 'json');
    const elements =
      latestSceneRef.current.elements.length > 0
        ? latestSceneRef.current.elements
        : activeDoc.elements;
    const payload = {
      type: 'excalidraw',
      version: 2,
      source: 'Studyfocusdeskskill',
      elements,
      appState: latestSceneRef.current.appState
        ? pickPersistableAppState(latestSceneRef.current.appState)
        : activeDoc.appState ?? {},
    };

    try {
      const result = await desktopBridge.saveFileToStudyFolder(
        folderPath,
        filename,
        JSON.stringify(payload, null, 2),
        'application/json;charset=utf-8'
      );
      pushToast(
        result.simulated
          ? isZh
            ? `已下载 ${filename}`
            : `Downloaded ${filename}`
          : isZh
            ? `已保存至 ${result.savedPath}`
            : `Saved to ${result.savedPath}`,
        'success'
      );
    } catch {
      pushToast(isZh ? '导出 JSON 失败' : 'JSON export failed', 'warning');
    }
  }

  async function handleExportSvg() {
    if (!activeDoc) return;
    const rawElements =
      latestSceneRef.current.elements.length > 0
        ? latestSceneRef.current.elements
        : (activeDoc.elements as ExcalidrawElementsArg);
    const nonDeleted = getNonDeletedElements(rawElements);
    if (nonDeleted.length === 0) {
      pushToast(
        isZh ? '画板暂无内容，先画几笔再导出 SVG 吧' : 'Draw something first before exporting SVG',
        'info'
      );
      return;
    }

    const folderPath = studyFolders[0]?.path ?? '~/Documents/StudyVault';
    const filename = sanitizeFilename(activeDoc.title, 'svg');
    try {
      const svgEl = await exportToSvg({
        elements: nonDeleted,
        appState: {
          exportBackground: true,
          viewBackgroundColor:
            latestSceneRef.current.appState?.viewBackgroundColor ??
            (excalidrawTheme === 'dark' ? '#121212' : '#ffffff'),
          exportWithDarkMode: excalidrawTheme === 'dark',
        },
        files: latestSceneRef.current.files,
      });
      const serialized = svgEl.outerHTML;
      const result = await desktopBridge.saveFileToStudyFolder(
        folderPath,
        filename,
        serialized,
        'image/svg+xml;charset=utf-8'
      );
      pushToast(
        result.simulated
          ? isZh
            ? `已下载 ${filename}`
            : `Downloaded ${filename}`
          : isZh
            ? `已保存至 ${result.savedPath}`
            : `Saved to ${result.savedPath}`,
        'success'
      );
    } catch {
      pushToast(
        isZh ? '当前环境无法导出 SVG，请尝试导出 JSON' : 'SVG export unavailable — try JSON export',
        'warning'
      );
    }
  }

  return (
    <div className="flex h-full min-h-[480px] w-full flex-col gap-3">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] px-3 py-2">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          {drawings.length > 0 && (
            <select
              value={activeDoc?.id ?? ''}
              onChange={(e) => setActiveDocId(e.target.value)}
              aria-label={isZh ? '选择绘图画板' : 'Select whiteboard'}
              className="h-8 max-w-[180px] rounded-xl border border-[var(--glass-border-subtle)] bg-black/20 px-2.5 text-xs text-[var(--glass-text)] focus:border-[var(--scene-accent)] focus:outline-none"
            >
              {drawings.map((doc) => (
                <option key={doc.id} value={doc.id}>
                  {doc.title}
                </option>
              ))}
            </select>
          )}

          {activeDoc && (
            <input
              type="text"
              value={activeDoc.title}
              onChange={(e) => handleRenameBoard(e.target.value)}
              aria-label={isZh ? '画板标题' : 'Whiteboard title'}
              className="h-8 w-40 rounded-xl border border-transparent bg-black/10 px-2.5 text-xs font-medium text-[var(--glass-text)] hover:border-[var(--glass-border-subtle)] focus:border-[var(--scene-accent)] focus:outline-none"
            />
          )}

          <GlassButton size="sm" variant="accent" onClick={handleCreateBoard} className="h-8">
            <Plus className="size-3.5" />
            {isZh ? '新建画板' : 'New Board'}
          </GlassButton>

          {activeDoc && (
            <GlassButton
              size="sm"
              variant="ghost"
              onClick={() => setConfirmDeleteOpen(true)}
              aria-label={isZh ? '删除当前画板' : 'Delete whiteboard'}
              className="h-8 px-2 text-rose-300 hover:bg-rose-500/15 hover:text-rose-200"
            >
              <Trash2 className="size-3.5" />
            </GlassButton>
          )}
        </div>

        {activeDoc && (
          <div className="flex items-center gap-2">
            <GlassButton size="sm" variant="default" onClick={handleExportSvg} className="h-8">
              <FileCode2 className="size-3.5" />
              SVG
            </GlassButton>
            <GlassButton size="sm" variant="default" onClick={handleExportJson} className="h-8">
              <Download className="size-3.5" />
              JSON
            </GlassButton>
          </div>
        )}
      </div>

      {/* Excalidraw Canvas */}
      <div className="relative h-full min-h-[420px] w-full flex-1 overflow-hidden rounded-2xl border border-[var(--glass-border-subtle)]">
        {!activeDoc ? (
          <div className="flex h-full min-h-[420px] flex-col items-center justify-center gap-3 bg-[var(--glass-input-bg)] p-8 text-center">
            <PenTool className="size-10 text-[var(--glass-text-muted)] opacity-70" />
            <p className="text-sm text-[var(--glass-text-secondary)]">
              {isZh ? '还没有自由绘图画板，新建一张开始草绘。' : 'No whiteboards yet. Create one to start sketching.'}
            </p>
            <GlassButton variant="accent" size="sm" onClick={handleCreateBoard}>
              <Plus className="size-4" />
              {isZh ? '新建画板' : 'New Board'}
            </GlassButton>
          </div>
        ) : (
          <ExcalidrawErrorBoundary key={activeDoc.id} isZh={isZh}>
            <div className="h-full min-h-[420px] w-full">
              <Excalidraw
                key={activeDoc.id}
                theme={excalidrawTheme}
                langCode={isZh ? 'zh-CN' : 'en'}
                initialData={initialData}
                onChange={handleChange}
                UIOptions={{
                  canvasActions: {
                    export: false,
                    loadScene: false,
                    saveToActiveFile: false,
                  },
                }}
              />
            </div>
          </ExcalidrawErrorBoundary>
        )}
      </div>

      {/* Delete Board AlertDialog */}
      <AlertDialog.Root open={confirmDeleteOpen} onOpenChange={setConfirmDeleteOpen}>
        <AlertDialog.Portal>
          <AlertDialog.Overlay className="fixed inset-0 z-modal bg-black/45 backdrop-blur-xs" />
          <AlertDialog.Content className="fixed left-1/2 top-1/2 z-modal w-[min(92vw,420px)] -translate-x-1/2 -translate-y-1/2 outline-none">
            <LiquidGlassSurface variant="elevated" className="rounded-2xl p-6">
              <AlertDialog.Title className="text-balance text-base font-semibold text-[var(--glass-text)]">
                {isZh ? '确认删除该画板？' : 'Delete this whiteboard?'}
              </AlertDialog.Title>
              <AlertDialog.Description className="mt-2 text-pretty text-sm text-[var(--glass-text-secondary)]">
                {activeDoc
                  ? isZh
                    ? `「${activeDoc.title}」的草图内容将被永久移除。`
                    : `"${activeDoc.title}" will be permanently removed.`
                  : ''}
              </AlertDialog.Description>
              <div className="mt-6 flex items-center justify-end gap-2.5">
                <AlertDialog.Cancel asChild>
                  <GlassButton variant="default" size="sm">
                    {t.common.cancel}
                  </GlassButton>
                </AlertDialog.Cancel>
                <AlertDialog.Action asChild>
                  <GlassButton
                    variant="danger"
                    size="sm"
                    onClick={() => {
                      if (!activeDoc) return;
                      const id = activeDoc.id;
                      deleteDrawing(id);
                      const next = drawings.find((d) => d.id !== id);
                      setActiveDocId(next?.id ?? '');
                      pushToast(isZh ? '已删除画板' : 'Whiteboard deleted', 'info');
                    }}
                  >
                    {t.common.delete}
                  </GlassButton>
                </AlertDialog.Action>
              </div>
            </LiquidGlassSurface>
          </AlertDialog.Content>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </div>
  );
}
