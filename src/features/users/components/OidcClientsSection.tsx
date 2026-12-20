import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { ToggleSwitch } from '@/components/ui/ToggleSwitch';
import { IconTrash2 } from '@/components/ui/icons';
import { useNotificationStore } from '@/stores';
import type { OidcClient } from '../model';
import { MachineIcon } from './bits';
import styles from '../users.module.scss';

export interface OidcClientOps {
  update: (clientId: string, patch: { disabled?: boolean; label?: string }) => Promise<unknown>;
  remove: (clientId: string) => Promise<unknown>;
}

const errorText = (err: unknown) => (err instanceof Error ? err.message : String(err));

export function OidcClientsSection({
  clients,
  ops,
  onChanged,
}: {
  clients: OidcClient[];
  ops: OidcClientOps;
  onChanged: () => void;
}) {
  const { i18n } = useTranslation();
  const showNotification = useNotificationStore((s) => s.showNotification);
  const showConfirmation = useNotificationStore((s) => s.showConfirmation);

  const toggle = async (c: OidcClient, enabled: boolean) => {
    try {
      await ops.update(c.id, { disabled: !enabled });
      onChanged();
    } catch (err) {
      showNotification(errorText(err), 'error');
    }
  };

  const remove = (c: OidcClient) =>
    showConfirmation({
      title: 'Remove OIDC machine',
      message: `Remove ${c.label || c.id} from the list? It will reappear if that machine signs in again.`,
      confirmText: 'Remove',
      variant: 'danger',
      onConfirm: async () => {
        try {
          await ops.remove(c.id);
          onChanged();
        } catch (err) {
          showNotification(errorText(err), 'error');
        }
      },
    });

  const formatDate = (iso: string) =>
    iso
      ? new Date(iso).toLocaleString(i18n.language, { dateStyle: 'medium', timeStyle: 'short' })
      : '';

  return (
    <div className={styles.keys}>
      <div className={styles.sectionHead}>
        <strong>OIDC machines ({clients.length})</strong>
      </div>
      {clients.length === 0 && (
        <div className={styles.muted}>No OIDC machines seen yet.</div>
      )}
      {clients.map((c) => (
        <div key={c.id} className={c.disabled ? styles.keyRowDisabled : styles.keyRow}>
          <div className={styles.keyMain}>
            <div className={styles.keyTitle}>
              <MachineIcon kind={c.kind} />
              <strong>{c.label || c.id}</strong>
              {c.os && <span className={styles.tag}>{c.os}</span>}
              {c.ip && <code className={styles.muted}>{c.ip}</code>}
              {c.disabled && <span className={styles.tag}>Disabled</span>}
            </div>
            {c.userAgent && (
              <div className={styles.muted} title={c.userAgent}>
                UA: <code>{c.userAgent}</code>
              </div>
            )}
            <div className={styles.muted}>
              {c.lastSeen ? `Last seen ${formatDate(c.lastSeen)}` : ''}
              {c.firstSeen ? ` · First seen ${formatDate(c.firstSeen)}` : ''}
              {` · ID ${c.id}`}
            </div>
          </div>
          <div className={styles.keyActions}>
            <ToggleSwitch
              checked={!c.disabled}
              onChange={(value) => void toggle(c, value)}
              ariaLabel="Enable OIDC machine"
            />
            <Button
              variant="ghost"
              size="sm"
              aria-label="Remove OIDC machine"
              onClick={() => remove(c)}
            >
              <IconTrash2 size={14} />
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
}
