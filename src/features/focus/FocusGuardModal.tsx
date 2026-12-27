import * as AlertDialog from '@radix-ui/react-alert-dialog';
import { Clock, ExternalLink, ShieldCheck } from 'lucide-react';
import { GlassButton, LiquidGlassSurface } from '../../components/glass/LiquidGlassSurface';
import { useI18n } from '../../i18n/useI18n';
import { formatDurationMMSS } from '../../lib/dateUtils';
import { desktopBridge } from '../../platform/desktopBridge';
import { useWorkspaceStore } from '../../store/useWorkspaceStore';
import { FocusModeIcon } from './focusMeta';

export function FocusGuardModal() {
  const { t, isZh } = useI18n();
  const pendingGuardConnector = useWorkspaceStore((s) => s.pendingGuardConnector);
  const setPendingGuardConnector = useWorkspaceStore((s) => s.setPendingGuardConnector);
  const focusModes = useWorkspaceStore((s) => s.focusModes);
  const timer = useWorkspaceStore((s) => s.timer);
  const pushToast = useWorkspaceStore((s) => s.pushToast);

  const activeMode =
    focusModes.find((m) => m.id === timer.activeFocusModeId) ?? focusModes[0];
  const modeName = activeMode ? (isZh ? activeMode.nameZh : activeMode.nameEn) : '';
  const accentColor = activeMode?.color || 'var(--scene-accent)';
  const displaySeconds =
    timer.mode === 'stopwatch' ? timer.elapsedSeconds : timer.remainingSeconds;

  const handleAllowOnce = async () => {
    const connector = pendingGuardConnector;
    setPendingGuardConnector(null);
    if (!connector) return;

    try {
      if (connector.kind === 'url') {
        await desktopBridge.openExternalUrl(connector.target);
        pushToast(
          isZh ? `已临时打开「${connector.name}」` : `Temporarily opened "${connector.name}"`,
          'info'
        );
      } else {
        const res = await desktopBridge.launchLocalApp(connector.target);
        pushToast(
          res.simulated
            ? isZh
              ? `网页预览：桌面端将启动「${connector.name}」`
              : `Web preview: desktop app would launch "${connector.name}"`
            : isZh
              ? `已临时启动「${connector.name}」`
              : `Temporarily launched "${connector.name}"`,
          'info'
        );
      }
    } catch {
      pushToast(
        isZh ? `无法打开「${connector.name}」，请检查地址或路径` : `Unable to open "${connector.name}"`,
        'warning'
      );
    }
  };

  const descriptionText = pendingGuardConnector
    ? t.focus.guardDescription
        .replace('{app}', pendingGuardConnector.name)
        .replace('{mode}', modeName)
    : '';

  return (
    <AlertDialog.Root
      open={pendingGuardConnector !== null}
      onOpenChange={(open) => {
        if (!open) setPendingGuardConnector(null);
      }}
    >
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-modal bg-black/45 backdrop-blur-sm data-[state=open]:animate-[glass-enter_180ms_ease-out]" />
        <AlertDialog.Content className="fixed left-1/2 top-1/2 z-modal w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 outline-none">
          <LiquidGlassSurface
            variant="elevated"
            refractionLens
            className="anim-glass-enter rounded-[28px] p-6"
          >
            <div className="flex items-start gap-4">
              <div
                className="flex size-12 shrink-0 items-center justify-center rounded-2xl border border-[var(--glass-border-subtle)]"
                style={{
                  backgroundColor: `${accentColor}26`,
                  color: accentColor,
                }}
              >
                <ShieldCheck className="size-6" aria-hidden="true" />
              </div>

              <div className="min-w-0 flex-1">
                <AlertDialog.Title className="text-balance text-lg font-semibold tracking-tight text-[var(--glass-text)]">
                  {t.focus.guardTitle}
                </AlertDialog.Title>

                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {activeMode && (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] px-2.5 py-0.5 text-xs font-medium text-[var(--glass-text-secondary)]">
                      <FocusModeIcon
                        iconKey={activeMode.icon}
                        className="size-3.5"
                        style={{ color: accentColor }}
                      />
                      <span>{modeName}</span>
                    </span>
                  )}

                  <span className="font-numeric inline-flex items-center gap-1.5 rounded-full border border-[var(--glass-border-subtle)] bg-[var(--glass-input-bg)] px-2.5 py-0.5 text-xs font-medium text-[var(--glass-text)]">
                    <Clock className="size-3.5 text-[var(--glass-text-muted)]" aria-hidden="true" />
                    <span>
                      {timer.mode === 'stopwatch'
                        ? formatDurationMMSS(displaySeconds)
                        : isZh
                          ? `剩余 ${formatDurationMMSS(displaySeconds)}`
                          : `${formatDurationMMSS(displaySeconds)} left`}
                    </span>
                  </span>
                </div>
              </div>
            </div>

            <AlertDialog.Description className="mt-4 text-pretty text-sm leading-relaxed text-[var(--glass-text-secondary)]">
              {descriptionText}
            </AlertDialog.Description>

            <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <AlertDialog.Action asChild>
                <GlassButton
                  variant="default"
                  size="md"
                  className="sm:w-auto"
                  onClick={() => {
                    void handleAllowOnce();
                  }}
                >
                  <ExternalLink className="size-4 opacity-80" aria-hidden="true" />
                  <span>{t.focus.guardAllowOnce}</span>
                </GlassButton>
              </AlertDialog.Action>

              <AlertDialog.Cancel asChild>
                <GlassButton
                  variant="accent"
                  size="md"
                  className="sm:w-auto"
                  style={{ backgroundColor: accentColor }}
                >
                  <span>{t.focus.guardStay}</span>
                </GlassButton>
              </AlertDialog.Cancel>
            </div>
          </LiquidGlassSurface>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
