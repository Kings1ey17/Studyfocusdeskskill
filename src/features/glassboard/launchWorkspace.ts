import { useWorkspaceStore } from '../../store/useWorkspaceStore';
import { desktopBridge } from '../../platform/desktopBridge';
import type { GlassBoardWorkspace } from '../../types/workspace';

// Allow a running or paused study session to keep its mode and progress.
// Apply the effective mode's whitelist to every target, including grouped launches.
export async function launchWorkspace(ws: GlassBoardWorkspace) {
  const { timer, focusModes, setActiveFocusMode, checkConnectorAccess, connectors, studyFolders } =
    useWorkspaceStore.getState();
  const messages: string[] = [];
  const ongoing =
    timer.isRunning ||
    (timer.mode === 'stopwatch'
      ? timer.elapsedSeconds > 0
      : timer.remainingSeconds < timer.totalPhaseSeconds);
  if (ws.focusModeId && ws.focusModeId !== timer.activeFocusModeId) {
    if (ongoing) messages.push('保留本轮计时与模式');
    else if (focusModes.some((mode) => mode.id === ws.focusModeId)) setActiveFocusMode(ws.focusModeId);
    else messages.push('原专注模式已移除');
  }

  const skipped: string[] = [];
  const operations: Promise<{ simulated?: boolean } | void>[] = [];
  for (const id of new Set(ws.connectorIds)) {
    const connector = connectors.find((c) => c.id === id);
    if (!connector || !checkConnectorAccess(connector).allowed) {
      skipped.push(connector?.name ?? '已移除的应用');
      continue;
    }
    operations.push(
      connector.kind === 'url'
        ? desktopBridge.openExternalUrl(connector.target)
        : desktopBridge.launchLocalApp(connector.target)
    );
  }
  for (const id of new Set(ws.folderIds)) {
    const folder = studyFolders.find((f) => f.id === id);
    if (folder) operations.push(desktopBridge.openLocalPath(folder.path));
    else skipped.push('已移除的文件夹');
  }

  const results = await Promise.allSettled(operations);
  const failed = results.filter((r) => r.status === 'rejected').length;
  const simulated = results.filter((r) => r.status === 'fulfilled' && r.value?.simulated).length;
  const requested = results.length - failed - simulated;
  if (requested) messages.push(`已请求打开 ${requested} 项`);
  if (simulated) messages.push(`${simulated} 项仅桌面端可用`);
  if (skipped.length) messages.push('已跳过 ' + skipped.join('、'));
  if (failed) messages.push(`${failed} 项打开失败`);
  return {
    message: `${ws.name} · ${messages.join(' · ') || '没有待打开的入口'}`,
    warning: Boolean(failed || skipped.length),
  };
}
