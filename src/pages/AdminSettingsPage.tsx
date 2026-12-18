import React, { useState } from 'react';
import { AdminLayout } from '../components/AdminLayout';
import { GlassButton } from '../components/ui/GlassButton';
import { GlassInput, GlassSelect } from '../components/ui/GlassInput';
import { useStore } from '../context/StoreContext';
import { StudioSettings } from '../types/store';

export const AdminSettingsPage: React.FC = () => {
  const {
    adminRole,
    settings,
    updateSettings,
    auditLog,
    lastBackupAt,
    backupSchedule,
    setBackupSchedule,
    exportBackupJson,
    restoreBackupJson,
    resetDemoData,
    navigate,
  } = useStore();

  const [draft, setDraft] = useState<StudioSettings>(settings);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [restoreJsonText, setRestoreJsonText] = useState('');
  const [auditQuery, setAuditQuery] = useState('');

  if (adminRole === 'Support Staff') {
    return (
      <AdminLayout
        title="Access Restricted — Owner Only"
        subtitle="Role-based access control (PRD Section 02 & 14)"
      >
        <section className="glass-card-elevated rounded-2xl border border-error/40 p-6 sm:p-8 max-w-xl flex flex-col gap-4">
          <h2 className="font-headline text-headline-md text-error">Website Settings &amp; Backups Restricted</h2>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Support / Operations Staff accounts can process orders, tickets, and consultation bookings, and do not have
            access to statutory GST configuration, notification credentials, or JSON database backups.
          </p>
          <GlassButton
            type="button"
            variant="primary"
            onClick={() => navigate('admin-dashboard')}
            className="self-start"
          >
            Return to Dashboard
          </GlassButton>
        </section>
      </AdminLayout>
    );
  }

  const handleSave = () => {
    updateSettings(draft);
    setSavedNotice('Settings, GSTIN & notification templates saved and synced across invoices.');
    setTimeout(() => setSavedNotice(null), 4000);
  };

  const handleDownloadBackup = () => {
    const json = exportBackupJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `astro-logical-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setSavedNotice('Full store backup JSON exported.');
  };

  const handleRestore = () => {
    if (!restoreJsonText.trim()) return;
    const ok = restoreBackupJson(restoreJsonText);
    setSavedNotice(ok ? 'Backup JSON restored successfully.' : 'Invalid backup JSON payload.');
    if (ok) setRestoreJsonText('');
  };

  return (
    <AdminLayout
      title="Website Settings, Notification Templates & Backups"
      subtitle="General GST/legal config, DLT/WhatsApp message templates, JSON backup/restore & security audit trail"
      headerActions={
        <GlassButton type="button" size="sm" variant="primary" onClick={handleSave}>
          Save Settings
        </GlassButton>
      }
    >
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-7 flex flex-col gap-6">
          <section className="glass-card rounded-2xl p-5 sm:p-6 flex flex-col gap-4">
            <h2 className="font-title text-title-lg text-light-on-surface">Business, GST &amp; Fulfillment Config</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <GlassInput
                label="Legal Business Name (GST Invoices)"
                type="text"
                value={draft.businessLegalName}
                onChange={(e) => setDraft({ ...draft, businessLegalName: e.target.value })}
              />
              <GlassInput
                label="GSTIN"
                type="text"
                value={draft.gstin}
                onChange={(e) => setDraft({ ...draft, gstin: e.target.value.toUpperCase() })}
                className="font-mono text-mono-sm"
              />
              <GlassInput
                label="Default GST %"
                type="number"
                value={draft.defaultGstPercent}
                onChange={(e) => setDraft({ ...draft, defaultGstPercent: Number(e.target.value) || 3 })}
                className="font-mono text-mono-sm tabular-nums"
              />
              <GlassInput
                label="India Shipping SLA"
                type="text"
                value={draft.shippingSla}
                onChange={(e) => setDraft({ ...draft, shippingSla: e.target.value })}
              />
              <GlassInput
                label="Support Email"
                type="email"
                value={draft.supportEmail}
                onChange={(e) => setDraft({ ...draft, supportEmail: e.target.value })}
              />
              <GlassInput
                label="Support Phone"
                type="tel"
                value={draft.supportPhone}
                onChange={(e) => setDraft({ ...draft, supportPhone: e.target.value })}
                className="font-mono text-mono-sm tabular-nums"
              />
            </div>
            <GlassInput
              label="Studio Dispatch & Office Address"
              type="text"
              value={draft.dispatchAddress}
              onChange={(e) => setDraft({ ...draft, dispatchAddress: e.target.value })}
            />
          </section>

          <section className="glass-card rounded-2xl p-5 sm:p-6 flex flex-col gap-4">
            <h2 className="font-title text-title-lg text-light-on-surface">
              Customer Notification Templates (Email / DLT SMS / Pre-approved WhatsApp)
            </h2>
            <GlassInput
              label="Order Confirmation SMS (India DLT)"
              type="text"
              value={draft.notificationTemplates.orderConfirmSms}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  notificationTemplates: { ...draft.notificationTemplates, orderConfirmSms: e.target.value },
                })
              }
              className="font-mono text-mono-sm"
            />
            <GlassInput
              label="WhatsApp Shipped & Tracking Alert"
              type="text"
              value={draft.notificationTemplates.whatsappDispatch}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  notificationTemplates: { ...draft.notificationTemplates, whatsappDispatch: e.target.value },
                })
              }
              className="font-mono text-mono-sm"
            />
            <GlassInput
              label="Consultation Booking Reminder"
              type="text"
              value={draft.notificationTemplates.consultationReminder}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  notificationTemplates: { ...draft.notificationTemplates, consultationReminder: e.target.value },
                })
              }
              className="font-mono text-mono-sm"
            />
            {savedNotice && <p className="font-mono text-mono-sm text-success">{savedNotice}</p>}
          </section>

          <section className="glass-card rounded-2xl p-5 sm:p-6 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-title text-title-lg text-light-on-surface">
                  Security, Backup &amp; Restore Procedure
                </h2>
                <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                  Last backup recorded: {lastBackupAt} · Schedule: {backupSchedule}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <GlassSelect
                  value={backupSchedule}
                  onChange={(e) =>
                    setBackupSchedule(e.target.value as 'Manual' | 'Daily 02:00 IST' | 'Weekly Sunday')
                  }
                  aria-label="Automated Backup Frequency"
                >
                  <option value="Manual">Manual Only</option>
                  <option value="Daily 02:00 IST">Daily 02:00 IST</option>
                  <option value="Weekly Sunday">Weekly Sunday</option>
                </GlassSelect>
                <GlassButton type="button" size="sm" variant="primary" onClick={handleDownloadBackup}>
                  Download Backup JSON
                </GlassButton>
                <GlassButton type="button" size="sm" variant="secondary" onClick={resetDemoData}>
                  Reset Studio Seed
                </GlassButton>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <GlassInput
                type="text"
                value={restoreJsonText}
                onChange={(e) => setRestoreJsonText(e.target.value)}
                placeholder="Paste exported JSON backup string to verify restore..."
                className="font-mono text-mono-sm"
                containerClassName="flex-1"
              />
              <GlassButton type="button" size="sm" variant="outline" onClick={handleRestore}>
                Restore JSON
              </GlassButton>
            </div>
          </section>
        </div>

        <section className="xl:col-span-5 glass-card rounded-2xl p-5 sm:p-6 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-title text-title-lg text-light-on-surface">Security &amp; Operations Audit Trail</h2>
            <div className="w-full sm:w-56">
              <GlassInput
                type="search"
                leadingIcon="search"
                value={auditQuery}
                onChange={(e) => setAuditQuery(e.target.value)}
                placeholder="Filter actor or action..."
                className="rounded-full"
              />
            </div>
          </div>
          <div className="flex flex-col gap-3 font-body text-body-md max-h-[600px] overflow-y-auto">
            {auditLog
              .filter((entry) => {
                const q = auditQuery.trim().toLowerCase();
                return !q || entry.action.toLowerCase().includes(q) || entry.timestamp.toLowerCase().includes(q);
              })
              .map((entry) => (
                <div key={entry.id} className="glass-subtle rounded-xl p-3.5 flex flex-col gap-1">
                  <span className="font-mono text-mono-sm text-light-primary tabular-nums">{entry.timestamp}</span>
                  <span className="text-light-on-surface-variant">{entry.action}</span>
                </div>
              ))}
          </div>
        </section>
      </div>
    </AdminLayout>
  );
};
