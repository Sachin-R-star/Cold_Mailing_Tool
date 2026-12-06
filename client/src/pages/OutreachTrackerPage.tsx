import { useState } from 'react';
import type { OutreachRecord, OutreachStatus } from '@proofr/shared';
import { ExternalLink, Trash2, Users } from 'lucide-react';
import { api } from '../api/client';

const STATUSES: OutreachStatus[] = [
  'Drafted',
  'Test Sent',
  'Sent',
  'Replied',
  'Coffee Chat Scheduled',
  'No Response',
];

const STATUS_STYLE: Record<
  OutreachStatus,
  { color: string; bg: string; border: string; shortLabel: string }
> = {
  Drafted: { color: '#64748B', bg: '#F1F5F9', border: '#CBD5E1', shortLabel: 'Drafted' },
  'Test Sent': { color: '#2563EB', bg: '#EFF6FF', border: '#BFDBFE', shortLabel: 'Test Sent' },
  Sent: { color: '#4F46E5', bg: '#EEF2FF', border: '#C7D2FE', shortLabel: 'Sent' },
  Replied: { color: '#059669', bg: '#ECFDF5', border: '#A7F3D0', shortLabel: 'Replied' },
  'Coffee Chat Scheduled': {
    color: '#7C3AED',
    bg: '#F5F3FF',
    border: '#DDD6FE',
    shortLabel: 'Coffee Chat',
  },
  'No Response': { color: '#D97706', bg: '#FFFBEB', border: '#FDE68A', shortLabel: 'No Response' },
};

interface OutreachTrackerPageProps {
  records: OutreachRecord[];
  onRefresh: () => void;
  onGoToMatches: () => void;
}

export function OutreachTrackerPage({
  records,
  onRefresh,
  onGoToMatches,
}: OutreachTrackerPageProps) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [noteEdits, setNoteEdits] = useState<Record<string, string>>({});

  async function changeStatus(id: string, status: OutreachStatus) {
    setBusyId(id);
    try {
      await api.updateOutreach(id, { status });
      onRefresh();
    } finally {
      setBusyId(null);
    }
  }

  async function saveNotes(id: string) {
    if (noteEdits[id] === undefined) return;
    setBusyId(id);
    try {
      await api.updateOutreach(id, { notes: noteEdits[id] });
      onRefresh();
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(id: string) {
    setBusyId(id);
    try {
      await api.deleteOutreach(id);
      onRefresh();
    } finally {
      setBusyId(null);
    }
  }

  const counts = STATUSES.reduce<Record<string, number>>((acc, status) => {
    acc[status] = records.filter((r) => r.status === status).length;
    return acc;
  }, {});

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Step 5 · Track outreach</h1>
          <p className="page-subtitle">
            Track who you drafted or test-sent to, follow-up dates, replies, and coffee chats.
          </p>
        </div>

        <button type="button" className="btn btn-primary" onClick={onGoToMatches}>
          <Users size={15} />
          Find More Founders
        </button>
      </div>

      <div className="stats-grid">
        {STATUSES.map((status) => {
          const style = STATUS_STYLE[status];
          return (
            <div
              key={status}
              className="card"
              style={{
                padding: 16,
                borderTop: `3px solid ${style.color}`,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 600, color: style.color }}>
                <span
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: '50%',
                    background: style.color,
                    display: 'inline-block',
                  }}
                />
                {style.shortLabel}
              </div>
              <div style={{ fontSize: 24, fontWeight: 700, marginTop: 8, color: 'var(--text-primary)' }}>
                {counts[status] ?? 0}
              </div>
            </div>
          );
        })}
      </div>

      {records.length === 0 ? (
        <div
          className="card"
          style={{
            padding: 48,
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <img
            src="/images/empty-outreach.jpg"
            alt="Empty outreach inbox illustration"
            style={{
              width: 180,
              height: 120,
              objectFit: 'cover',
              borderRadius: 12,
              border: '1px solid var(--border)',
              marginBottom: 4,
            }}
          />
          <div style={{ fontSize: 17, fontWeight: 600, color: 'var(--text-primary)' }}>
            No outreach logged yet
          </div>
          <p style={{ margin: 0, maxWidth: 420, fontSize: 14, color: 'var(--text-muted)' }}>
            Pick a matched founder, review your personalized cold email in Step 4, and save a draft
            or send a test email to start tracking replies here.
          </p>
          <button type="button" className="btn btn-primary" style={{ marginTop: 8 }} onClick={onGoToMatches}>
            <Users size={15} />
            Find Founders
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {records.map((rec) => {
            const currentNotes = noteEdits[rec.id] ?? rec.notes;
            const statusStyle = STATUS_STYLE[rec.status] ?? STATUS_STYLE.Drafted;
            return (
              <div key={rec.id} className="card" style={{ padding: 24 }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: 16,
                    flexWrap: 'wrap',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <strong style={{ fontSize: 16 }}>{rec.founderName}</strong>
                      <span style={{ color: 'var(--text-secondary)', fontSize: 14 }}>
                        {rec.role} @ <strong>{rec.startupName}</strong>
                      </span>
                      <span className="pill pill-neutral" style={{ fontFamily: 'var(--mono)' }}>
                        {rec.targetInferredEmail}
                      </span>
                      <span
                        className="pill"
                        style={{
                          background: statusStyle.bg,
                          color: statusStyle.color,
                          borderColor: statusStyle.border,
                        }}
                      >
                        {rec.status}
                      </span>
                    </div>
                    <div style={{ fontSize: 14, marginTop: 8, fontWeight: 600, color: 'var(--text-primary)' }}>
                      Subject: {rec.subject}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
                      Updated {new Date(rec.updatedAt).toLocaleString()} · Follow-up due{' '}
                      {new Date(rec.followUpDueAt).toLocaleDateString()} · Test inbox:{' '}
                      {rec.testRecipientEmail}
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    {rec.previewUrl && (
                      <a
                        href={rec.previewUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-secondary"
                        style={{ height: 36, padding: '0 12px', fontSize: 12 }}
                      >
                        Preview <ExternalLink size={12} />
                      </a>
                    )}

                    <select
                      className="select"
                      style={{ width: 'auto', height: 36, padding: '0 10px', fontSize: 13 }}
                      disabled={busyId === rec.id}
                      value={rec.status}
                      onChange={(e) => changeStatus(rec.id, e.target.value as OutreachStatus)}
                    >
                      {STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      className="btn btn-secondary"
                      style={{ height: 36, padding: '0 10px', color: 'var(--danger)' }}
                      disabled={busyId === rec.id}
                      onClick={() => handleDelete(rec.id)}
                      title="Delete outreach entry"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                <div style={{ marginTop: 16, display: 'flex', gap: 8 }}>
                  <input
                    className="input"
                    placeholder="Add outcome notes (e.g. Replied asking for portfolio link)..."
                    value={currentNotes}
                    onChange={(e) =>
                      setNoteEdits((prev) => ({ ...prev, [rec.id]: e.target.value }))
                    }
                  />
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ height: 44, padding: '0 16px', whiteSpace: 'nowrap' }}
                    disabled={busyId === rec.id || currentNotes === rec.notes}
                    onClick={() => saveNotes(rec.id)}
                  >
                    Save Note
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
