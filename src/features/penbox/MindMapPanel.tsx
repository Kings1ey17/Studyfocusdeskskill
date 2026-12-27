import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import * as AlertDialog from '@radix-ui/react-alert-dialog';
import {
  Background,
  BackgroundVariant,
  Controls,
  EdgeChangeset,
  Handle,
  MiniMap,
  NodeChangeset,
  Position,
  ReactFlow,
  ReactFlowProvider,
  addEdge,
  useReactFlow,
  type Connection,
  type Edge,
  type Node,
  type NodeProps,
  type NodeTypes,
  type OnConnect,
  type OnEdgesChange,
  type OnNodesChange,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import {
  Download,
  GitFork,
  LayoutGrid,
  Plus,
  Trash2,
} from 'lucide-react';
import { GlassButton, LiquidGlassSurface } from '../../components/glass/LiquidGlassSurface';
import { useI18n } from '../../i18n/useI18n';
import { cn } from '../../lib/cn';
import { makeId } from '../../lib/dateUtils';
import { desktopBridge } from '../../platform/desktopBridge';
import { useWorkspaceStore } from '../../store/useWorkspaceStore';
import type {
  MindMapEdgeData,
  MindMapNodeData,
  MindMapNodeRecord,
  PenBoxMindMapDoc,
} from '../../types/workspace';

type MindMapFlowNode = Node<MindMapNodeData, 'glass'>;
type MindMapFlowEdge = Edge;

const NODE_ACCENT_COLORS = [
  '#d9913b',
  '#5b8def',
  '#5fa378',
  '#de8352',
  '#c97e91',
  '#7da2d4',
  '#64748b',
];

interface MindMapActions {
  editingNodeId: string | null;
  setEditingNodeId: (id: string | null) => void;
  commitLabel: (id: string, label: string) => void;
  isLight: boolean;
}

const MindMapActionsContext = createContext<MindMapActions>({
  editingNodeId: null,
  setEditingNodeId: () => {},
  commitLabel: () => {},
  isLight: false,
});

function MindMapGlassNode({ id, data, selected }: NodeProps<MindMapFlowNode>) {
  const { editingNodeId, setEditingNodeId, commitLabel, isLight } =
    useContext(MindMapActionsContext);
  const isEditing = editingNodeId === id;
  const [draft, setDraft] = useState(data.label);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setDraft(data.label);
  }, [data.label]);

  useEffect(() => {
    if (isEditing) {
      requestAnimationFrame(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
      });
    }
  }, [isEditing]);

  const accent = data.color ?? '#5b8def';
  const isRoot = Boolean(data.isRoot);

  function finishEdit() {
    const trimmed = draft.trim();
    if (trimmed && trimmed !== data.label) {
      commitLabel(id, trimmed);
    } else {
      setDraft(data.label);
    }
    setEditingNodeId(null);
  }

  return (
    <div
      onDoubleClick={(e) => {
        e.stopPropagation();
        setEditingNodeId(id);
      }}
      className={cn(
        'relative min-w-[136px] max-w-[240px] rounded-2xl border px-3.5 py-2.5 shadow-sm backdrop-blur-md transition-[border-color,box-shadow,transform] duration-150',
        isLight
          ? 'bg-white/88 text-slate-900'
          : 'bg-slate-900/78 text-slate-100',
        isRoot ? 'px-4 py-3 font-semibold' : 'font-medium',
        selected ? 'shadow-md' : ''
      )}
      style={{
        borderColor: selected ? accent : isLight ? 'rgba(48,38,26,0.18)' : 'rgba(255,255,255,0.22)',
        borderLeftWidth: 3.5,
        borderLeftColor: accent,
        boxShadow: selected ? `0 0 0 2px ${accent}45` : undefined,
      }}
    >
      {!isRoot && (
        <Handle
          type="target"
          position={Position.Left}
          className="!size-2.5 !border-2 !border-white/70"
          style={{ backgroundColor: accent }}
        />
      )}

      {isEditing ? (
        <input
          ref={inputRef}
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={finishEdit}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === 'Enter') {
              e.preventDefault();
              finishEdit();
            } else if (e.key === 'Escape') {
              e.preventDefault();
              setDraft(data.label);
              setEditingNodeId(null);
            }
          }}
          className={cn(
            'nodrag nopan nowheel w-full rounded-lg border border-[var(--scene-accent)] px-1.5 py-0.5 text-xs focus:outline-none',
            isLight ? 'bg-white text-slate-900' : 'bg-black/35 text-slate-100'
          )}
        />
      ) : (
        <div className="flex items-center gap-2">
          <span
            className="size-2 shrink-0 rounded-full"
            style={{ backgroundColor: accent }}
          />
          <span className={cn('break-words leading-snug', isRoot ? 'text-sm' : 'text-xs')}>
            {data.label}
          </span>
        </div>
      )}

      <Handle
        type="source"
        position={Position.Right}
        className="!size-2.5 !border-2 !border-white/70"
        style={{ backgroundColor: accent }}
      />
    </div>
  );
}

const NODE_TYPES: NodeTypes = {
  glass: MindMapGlassNode as NodeTypes[string],
};

function toFlowNodes(records: MindMapNodeRecord[]): MindMapFlowNode[] {
  return records.map((n) => ({
    id: n.id,
    type: 'glass',
    position: n.position,
    data: { ...n.data },
  }));
}

function toFlowEdges(records: MindMapEdgeData[]): MindMapFlowEdge[] {
  return records.map((e) => ({
    id: e.id,
    source: e.source,
    target: e.target,
    type: 'smoothstep',
    style: { strokeWidth: 1.75, stroke: 'rgba(148, 163, 184, 0.72)' },
  }));
}

function fromFlowNodes(nodes: MindMapFlowNode[]): MindMapNodeRecord[] {
  return nodes.map((n) => ({
    id: n.id,
    type: 'glass',
    position: { x: Math.round(n.position.x), y: Math.round(n.position.y) },
    data: {
      label: n.data.label,
      color: n.data.color,
      isRoot: n.data.isRoot,
    },
  }));
}

function fromFlowEdges(edges: MindMapFlowEdge[]): MindMapEdgeData[] {
  return edges.map((e) => ({
    id: e.id,
    source: e.source,
    target: e.target,
  }));
}

function computeHorizontalTreeLayout(
  nodes: MindMapFlowNode[],
  edges: MindMapFlowEdge[]
): MindMapFlowNode[] {
  if (nodes.length === 0) return nodes;

  const nodeIds = new Set(nodes.map((n) => n.id));
  const childrenMap = new Map<string, string[]>();
  const hasParent = new Set<string>();

  for (const edge of edges) {
    if (!nodeIds.has(edge.source) || !nodeIds.has(edge.target)) continue;
    const list = childrenMap.get(edge.source) ?? [];
    if (!list.includes(edge.target)) list.push(edge.target);
    childrenMap.set(edge.source, list);
    hasParent.add(edge.target);
  }

  const explicitRoots = nodes.filter((n) => n.data.isRoot).map((n) => n.id);
  const naturalRoots = nodes.filter((n) => !hasParent.has(n.id)).map((n) => n.id);
  const orderedRoots = Array.from(new Set([...explicitRoots, ...naturalRoots]));
  if (orderedRoots.length === 0) orderedRoots.push(nodes[0].id);

  const X_SPACING = 250;
  const Y_SPACING = 84;
  const START_X = 60;
  const START_Y = 60;

  const visited = new Set<string>();
  const subtreeHeight = new Map<string, number>();

  function measure(id: string): number {
    if (visited.has(id)) return Y_SPACING;
    visited.add(id);
    const children = (childrenMap.get(id) ?? []).filter((c) => !visited.has(c));
    if (children.length === 0) {
      subtreeHeight.set(id, Y_SPACING);
      return Y_SPACING;
    }
    const total = children.reduce((acc, c) => acc + measure(c), 0);
    const h = Math.max(Y_SPACING, total);
    subtreeHeight.set(id, h);
    return h;
  }

  const placed = new Set<string>();
  const positions = new Map<string, { x: number; y: number }>();

  function place(id: string, depth: number, topY: number) {
    if (placed.has(id)) return;
    placed.add(id);
    const children = (childrenMap.get(id) ?? []).filter((c) => !placed.has(c));
    const span = subtreeHeight.get(id) ?? Y_SPACING;
    if (children.length === 0) {
      positions.set(id, { x: START_X + depth * X_SPACING, y: topY + span / 2 - 22 });
      return;
    }
    let cursorY = topY;
    for (const childId of children) {
      const childSpan = subtreeHeight.get(childId) ?? Y_SPACING;
      place(childId, depth + 1, cursorY);
      cursorY += childSpan;
    }
    const firstChildY = positions.get(children[0])?.y ?? topY;
    const lastChildY = positions.get(children[children.length - 1])?.y ?? topY;
    positions.set(id, {
      x: START_X + depth * X_SPACING,
      y: (firstChildY + lastChildY) / 2,
    });
  }

  let currentTop = START_Y;
  for (const rootId of orderedRoots) {
    if (visited.has(rootId)) continue;
    const h = measure(rootId);
    place(rootId, 0, currentTop);
    currentTop += h + Y_SPACING * 0.6;
  }

  // Handle any disconnected cycle members
  for (const node of nodes) {
    if (!placed.has(node.id)) {
      positions.set(node.id, { x: START_X, y: currentTop });
      currentTop += Y_SPACING;
    }
  }

  return nodes.map((node) => ({
    ...node,
    position: positions.get(node.id) ?? node.position,
  }));
}

function sanitizeFilename(name: string, ext: string): string {
  const cleaned = name
    .trim()
    .replace(/[\\/:*?"<>|]/g, '_')
    .replace(/\s+/g, '_')
    .slice(0, 64);
  return `${cleaned || 'mindmap'}.${ext}`;
}

function MindMapCanvasInner() {
  const { t, isZh } = useI18n();
  const { fitView } = useReactFlow<MindMapFlowNode, MindMapFlowEdge>();
  const mindMaps = useWorkspaceStore((s) => s.mindMaps);
  const studyFolders = useWorkspaceStore((s) => s.studyFolders);
  const glassTone = useWorkspaceStore((s) => s.settings.glassTone);
  const upsertMindMap = useWorkspaceStore((s) => s.upsertMindMap);
  const deleteMindMap = useWorkspaceStore((s) => s.deleteMindMap);
  const pushToast = useWorkspaceStore((s) => s.pushToast);

  const isLight = glassTone === 'warm-mist';

  const [activeDocId, setActiveDocId] = useState<string>(() => mindMaps[0]?.id ?? '');
  const activeDoc = useMemo(
    () => mindMaps.find((m) => m.id === activeDocId) ?? mindMaps[0] ?? null,
    [mindMaps, activeDocId]
  );

  const [nodes, setNodes] = useState<MindMapFlowNode[]>(() =>
    activeDoc ? toFlowNodes(activeDoc.nodes) : []
  );
  const [edges, setEdges] = useState<MindMapFlowEdge[]>(() =>
    activeDoc ? toFlowEdges(activeDoc.edges) : []
  );
  const [editingNodeId, setEditingNodeId] = useState<string | null>(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const nodesRef = useRef<MindMapFlowNode[]>(nodes);
  const edgesRef = useRef<MindMapFlowEdge[]>(edges);
  const activeDocRef = useRef<PenBoxMindMapDoc | null>(activeDoc);
  const persistTimerRef = useRef<number | null>(null);
  const loadedDocIdRef = useRef<string | null>(activeDoc?.id ?? null);

  nodesRef.current = nodes;
  edgesRef.current = edges;
  activeDocRef.current = activeDoc;

  // Load new document when activeDoc switches
  useEffect(() => {
    const nextId = activeDoc?.id ?? null;
    if (loadedDocIdRef.current === nextId) return;
    if (persistTimerRef.current !== null) {
      window.clearTimeout(persistTimerRef.current);
      persistTimerRef.current = null;
    }
    loadedDocIdRef.current = nextId;
    const nextNodes = activeDoc ? toFlowNodes(activeDoc.nodes) : [];
    const nextEdges = activeDoc ? toFlowEdges(activeDoc.edges) : [];
    nodesRef.current = nextNodes;
    edgesRef.current = nextEdges;
    setNodes(nextNodes);
    setEdges(nextEdges);
    setEditingNodeId(null);
    requestAnimationFrame(() => {
      fitView({ padding: 0.22, duration: 200 });
    });
  }, [activeDoc, fitView]);

  useEffect(() => {
    return () => {
      if (persistTimerRef.current !== null) {
        window.clearTimeout(persistTimerRef.current);
      }
    };
  }, []);

  const persistImmediate = useCallback(
    (nextNodes: MindMapFlowNode[], nextEdges: MindMapFlowEdge[], titleOverride?: string) => {
      const current = activeDocRef.current;
      if (!current) return;
      upsertMindMap({
        id: current.id,
        title: titleOverride ?? current.title,
        updatedAt: new Date().toISOString(),
        nodes: fromFlowNodes(nextNodes),
        edges: fromFlowEdges(nextEdges),
      });
    },
    [upsertMindMap]
  );

  const schedulePersist = useCallback(
    (nextNodes: MindMapFlowNode[], nextEdges: MindMapFlowEdge[]) => {
      if (persistTimerRef.current !== null) {
        window.clearTimeout(persistTimerRef.current);
      }
      persistTimerRef.current = window.setTimeout(() => {
        persistTimerRef.current = null;
        persistImmediate(nextNodes, nextEdges);
      }, 240);
    },
    [persistImmediate]
  );

  const onNodesChange: OnNodesChange<MindMapFlowNode> = useCallback(
    (changes: NodeChangeset<MindMapFlowNode>) => {
      const next = changes.applyTo(nodesRef.current);
      nodesRef.current = next;
      setNodes(next);
      schedulePersist(next, edgesRef.current);
    },
    [schedulePersist]
  );

  const onEdgesChange: OnEdgesChange<MindMapFlowEdge> = useCallback(
    (changes: EdgeChangeset<MindMapFlowEdge>) => {
      const next = changes.applyTo(edgesRef.current);
      edgesRef.current = next;
      setEdges(next);
      schedulePersist(nodesRef.current, next);
    },
    [schedulePersist]
  );

  const onConnect: OnConnect = useCallback(
    (connection: Connection) => {
      if (!connection.source || !connection.target || connection.source === connection.target) return;
      const nextEdges = addEdge(
        {
          ...connection,
          id: makeId('edge'),
          type: 'smoothstep',
          style: { strokeWidth: 1.75, stroke: 'rgba(148, 163, 184, 0.72)' },
        },
        edgesRef.current
      );
      edgesRef.current = nextEdges;
      setEdges(nextEdges);
      persistImmediate(nodesRef.current, nextEdges);
    },
    [persistImmediate]
  );

  const commitLabel = useCallback(
    (id: string, label: string) => {
      const nextNodes = nodesRef.current.map((n) =>
        n.id === id ? { ...n, data: { ...n.data, label } } : n
      );
      nodesRef.current = nextNodes;
      setNodes(nextNodes);
      persistImmediate(nextNodes, edgesRef.current);
    },
    [persistImmediate]
  );

  const selectedNode = useMemo(() => nodes.find((n) => n.selected) ?? null, [nodes]);

  const addChildToNode = useCallback(
    (parentNode: MindMapFlowNode) => {
      const newId = makeId('node');
      const siblingEdges = edgesRef.current.filter((e) => e.source === parentNode.id);
      const yOffset = siblingEdges.length * 80 - (siblingEdges.length > 0 ? 40 : 0);
      const accent = parentNode.data.color ?? NODE_ACCENT_COLORS[siblingEdges.length % NODE_ACCENT_COLORS.length];

      const newNode: MindMapFlowNode = {
        id: newId,
        type: 'glass',
        selected: true,
        position: {
          x: parentNode.position.x + 250,
          y: parentNode.position.y + yOffset,
        },
        data: {
          label: isZh ? '新主题' : 'New Topic',
          color: accent,
          isRoot: false,
        },
      };

      const newEdge: MindMapFlowEdge = {
        id: makeId('edge'),
        source: parentNode.id,
        target: newId,
        type: 'smoothstep',
        style: { strokeWidth: 1.75, stroke: 'rgba(148, 163, 184, 0.72)' },
      };

      const nextNodes = [...nodesRef.current.map((n) => ({ ...n, selected: false })), newNode];
      const nextEdges = [...edgesRef.current, newEdge];
      nodesRef.current = nextNodes;
      edgesRef.current = nextEdges;
      setNodes(nextNodes);
      setEdges(nextEdges);
      persistImmediate(nextNodes, nextEdges);
      setEditingNodeId(newId);
    },
    [isZh, persistImmediate]
  );

  const addSiblingToNode = useCallback(
    (node: MindMapFlowNode) => {
      const incoming = edgesRef.current.find((e) => e.target === node.id);
      if (!incoming || node.data.isRoot) {
        addChildToNode(node);
        return;
      }
      const parent = nodesRef.current.find((n) => n.id === incoming.source);
      if (!parent) {
        addChildToNode(node);
        return;
      }
      addChildToNode(parent);
    },
    [addChildToNode]
  );

  const removeSelectedNonRootNodes = useCallback(() => {
    const removableIds = new Set(
      nodesRef.current.filter((n) => n.selected && !n.data.isRoot).map((n) => n.id)
    );
    if (removableIds.size === 0) return;

    const nextNodes = nodesRef.current.filter((n) => !removableIds.has(n.id));
    const nextEdges = edgesRef.current.filter(
      (e) => !removableIds.has(e.source) && !removableIds.has(e.target)
    );
    nodesRef.current = nextNodes;
    edgesRef.current = nextEdges;
    setNodes(nextNodes);
    setEdges(nextEdges);
    persistImmediate(nextNodes, nextEdges);
  }, [persistImmediate]);

  // Keyboard shortcuts: Tab (child), Enter (sibling), Delete/Backspace (remove non-root)
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (!activeDocRef.current || editingNodeId) return;

      const selected = nodesRef.current.find((n) => n.selected);
      if (!selected) return;

      if (e.key === 'Tab') {
        e.preventDefault();
        addChildToNode(selected);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        addSiblingToNode(selected);
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (!selected.data.isRoot) {
          e.preventDefault();
          removeSelectedNonRootNodes();
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [addChildToNode, addSiblingToNode, removeSelectedNonRootNodes, editingNodeId]);

  function handleCreateDoc() {
    const newDoc: PenBoxMindMapDoc = {
      id: makeId('mm'),
      title: isZh ? '未命名思维导图' : 'Untitled Mind Map',
      updatedAt: new Date().toISOString(),
      nodes: [
        {
          id: 'root',
          position: { x: 80, y: 180 },
          data: {
            label: isZh ? '中心主题' : 'Central Idea',
            color: NODE_ACCENT_COLORS[0],
            isRoot: true,
          },
        },
      ],
      edges: [],
    };
    upsertMindMap(newDoc);
    setActiveDocId(newDoc.id);
    pushToast(isZh ? '已新建思维导图' : 'New mind map created', 'success');
  }

  function handleAutoLayout() {
    const laidOut = computeHorizontalTreeLayout(nodesRef.current, edgesRef.current);
    nodesRef.current = laidOut;
    setNodes(laidOut);
    persistImmediate(laidOut, edgesRef.current);
    requestAnimationFrame(() => {
      fitView({ padding: 0.22, duration: 220 });
    });
    pushToast(isZh ? '已自动水平排布' : 'Auto layout applied', 'info');
  }

  function handleChangeSelectedColor(hex: string) {
    if (!selectedNode) return;
    const nextNodes = nodesRef.current.map((n) =>
      n.id === selectedNode.id ? { ...n, data: { ...n.data, color: hex } } : n
    );
    nodesRef.current = nextNodes;
    setNodes(nextNodes);
    persistImmediate(nextNodes, edgesRef.current);
  }

  async function handleExportJson() {
    if (!activeDoc) return;
    const folderPath = studyFolders[0]?.path ?? '~/Documents/StudyVault';
    const filename = sanitizeFilename(activeDoc.title, 'json');
    const payload: PenBoxMindMapDoc = {
      id: activeDoc.id,
      title: activeDoc.title,
      updatedAt: new Date().toISOString(),
      nodes: fromFlowNodes(nodesRef.current),
      edges: fromFlowEdges(edgesRef.current),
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
      pushToast(isZh ? '导出失败' : 'Export failed', 'warning');
    }
  }

  const actionsValue = useMemo<MindMapActions>(
    () => ({
      editingNodeId,
      setEditingNodeId,
      commitLabel,
      isLight,
    }),
    [editingNodeId, commitLabel, isLight]
  );

  return (
    <div className="flex h-full min-h-[460px] w-full flex-col gap-3">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] px-3 py-2">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          {mindMaps.length > 0 && (
            <select
              value={activeDoc?.id ?? ''}
              onChange={(e) => setActiveDocId(e.target.value)}
              aria-label={isZh ? '选择思维导图文档' : 'Select mind map document'}
              className="h-8 max-w-[180px] rounded-xl border border-[var(--glass-border-subtle)] bg-black/20 px-2.5 text-xs text-[var(--glass-text)] focus:border-[var(--scene-accent)] focus:outline-none"
            >
              {mindMaps.map((doc) => (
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
              onChange={(e) =>
                persistImmediate(nodesRef.current, edgesRef.current, e.target.value)
              }
              aria-label={isZh ? '思维导图标题' : 'Mind map title'}
              className="h-8 w-40 rounded-xl border border-transparent bg-black/10 px-2.5 text-xs font-medium text-[var(--glass-text)] hover:border-[var(--glass-border-subtle)] focus:border-[var(--scene-accent)] focus:outline-none"
            />
          )}

          <GlassButton size="sm" variant="accent" onClick={handleCreateDoc} className="h-8">
            <Plus className="size-3.5" />
            {isZh ? '新建导图' : 'New Map'}
          </GlassButton>

          {activeDoc && (
            <GlassButton
              size="sm"
              variant="ghost"
              onClick={() => setConfirmDeleteOpen(true)}
              aria-label={isZh ? '删除当前导图' : 'Delete mind map'}
              className="h-8 px-2 text-rose-300 hover:bg-rose-500/15 hover:text-rose-200"
            >
              <Trash2 className="size-3.5" />
            </GlassButton>
          )}
        </div>

        {activeDoc && (
          <div className="flex flex-wrap items-center gap-2">
            {/* Color swatches for selected node */}
            <div className="flex items-center gap-1 rounded-xl border border-[var(--glass-border-subtle)] bg-black/15 px-2 py-1">
              {NODE_ACCENT_COLORS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  disabled={!selectedNode}
                  onClick={() => handleChangeSelectedColor(hex)}
                  aria-label={isZh ? `设置节点颜色 ${hex}` : `Set node color ${hex}`}
                  className={cn(
                    'size-4 rounded-full border transition-transform duration-150 disabled:opacity-35',
                    selectedNode?.data.color === hex
                      ? 'scale-110 border-white'
                      : 'border-white/25 hover:scale-105'
                  )}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>

            <GlassButton
              size="sm"
              variant="default"
              disabled={!selectedNode}
              onClick={() => selectedNode && addChildToNode(selectedNode)}
              className="h-8"
            >
              <GitFork className="size-3.5" />
              <span className="hidden sm:inline">{isZh ? '子节点' : 'Child'}</span>
            </GlassButton>

            <GlassButton size="sm" variant="default" onClick={handleAutoLayout} className="h-8">
              <LayoutGrid className="size-3.5" />
              <span className="hidden sm:inline">{t.penbox.autoLayout}</span>
            </GlassButton>

            <GlassButton size="sm" variant="default" onClick={handleExportJson} className="h-8">
              <Download className="size-3.5" />
              <span className="hidden sm:inline">JSON</span>
            </GlassButton>
          </div>
        )}
      </div>

      {/* Canvas Container */}
      <div className="relative h-full min-h-[400px] w-full flex-1 overflow-hidden rounded-2xl border border-[var(--glass-border-subtle)]">
        {!activeDoc ? (
          <div className="flex h-full min-h-[400px] flex-col items-center justify-center gap-3 bg-[var(--glass-input-bg)] p-8 text-center">
            <GitFork className="size-10 text-[var(--glass-text-muted)] opacity-70" />
            <p className="text-sm text-[var(--glass-text-secondary)]">
              {isZh ? '还没有思维导图文档，新建一张开始整理知识。' : 'No mind maps yet. Create one to organize your ideas.'}
            </p>
            <GlassButton variant="accent" size="sm" onClick={handleCreateDoc}>
              <Plus className="size-4" />
              {isZh ? '新建导图' : 'New Mind Map'}
            </GlassButton>
          </div>
        ) : (
          <MindMapActionsContext.Provider value={actionsValue}>
            <ReactFlow
              nodes={nodes}
              edges={edges}
              nodeTypes={NODE_TYPES}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onConnect={onConnect}
              forceColorMode={isLight ? 'light' : 'dark'}
              fitView
              fitViewOptions={{ padding: 0.22 }}
              deleteKeyCode={null}
              proOptions={{ hideAttribution: true }}
              className="h-full w-full"
            >
              <Background
                variant={BackgroundVariant.Dots}
                gap={22}
                size={1.25}
                color={isLight ? 'rgba(68,56,42,0.18)' : 'rgba(255,255,255,0.15)'}
              />
              <Controls showInteractive={false} />
              <MiniMap
                pannable
                zoomable
                nodeColor={(n) => ((n.data as MindMapNodeData | undefined)?.color ?? '#5b8def')}
              />
            </ReactFlow>
            <div className="pointer-events-none absolute right-3 top-3 z-popover rounded-full border border-[var(--glass-border-subtle)] bg-black/45 px-3 py-1 text-[11px] text-white/85 backdrop-blur-md">
              {t.penbox.addChildHint}
            </div>
          </MindMapActionsContext.Provider>
        )}
      </div>

      {/* Delete Mind Map AlertDialog */}
      <AlertDialog.Root open={confirmDeleteOpen} onOpenChange={setConfirmDeleteOpen}>
        <AlertDialog.Portal>
          <AlertDialog.Overlay className="fixed inset-0 z-modal bg-black/45 backdrop-blur-xs" />
          <AlertDialog.Content className="fixed left-1/2 top-1/2 z-modal w-[min(92vw,420px)] -translate-x-1/2 -translate-y-1/2 outline-none">
            <LiquidGlassSurface variant="elevated" className="rounded-2xl p-6">
              <AlertDialog.Title className="text-balance text-base font-semibold text-[var(--glass-text)]">
                {isZh ? '确认删除该思维导图？' : 'Delete this mind map?'}
              </AlertDialog.Title>
              <AlertDialog.Description className="mt-2 text-pretty text-sm text-[var(--glass-text-secondary)]">
                {activeDoc
                  ? isZh
                    ? `「${activeDoc.title}」及其所有节点将被永久移除。`
                    : `"${activeDoc.title}" and all its nodes will be deleted.`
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
                      deleteMindMap(id);
                      const next = mindMaps.find((m) => m.id !== id);
                      setActiveDocId(next?.id ?? '');
                      pushToast(isZh ? '已删除思维导图' : 'Mind map deleted', 'info');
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

export function MindMapPanel() {
  return (
    <ReactFlowProvider>
      <MindMapCanvasInner />
    </ReactFlowProvider>
  );
}
