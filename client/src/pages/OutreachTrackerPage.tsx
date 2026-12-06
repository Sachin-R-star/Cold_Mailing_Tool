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
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          gap: 16,
          marginBottom: 20,
          flexWrap: 'wrap',
        }}
      >
        <div>
          <h1 style={{ margin: 0, fontSize: 26, letterSpacing: '-0.02em' }}>
            Step 5 · Track outreach
          </h1>
          <p style={{ margin: '6px 0 0', color: 'var(--text-secondary)', fontSize: 14 }}>
            Track who you drafted or test-sent to, follow-up dates, replies, and coffee chats.
          </p>
        </div>

        <button type="button" className="btn btn-primary" onClick={onGoToMatches}>
          <Users size={15} />
          Find More Founders
        </button>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))',
          gap: 10,
          marginBottom: 20,
        }}
      >
        {STATUSES.map((status) => (
          <div key={status} className="card" style={{ padding: 12 }}>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{status}</div>
            <div style={{ fontSize: 22, fontWeight: 700, marginTop: 2 }}>{counts[status] ?? 0}</div>
          </div>
        ))}
      </div>

      {records.length === 0 ? (
        <div className="card" style={{ padding: 32, textAlign: 'center', color: 'var(--text-muted)' }}>
          No outreach logged yet. Pick a founder in Step 2, review your draft in Step 4, and save
          or test-send to start tracking.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {records.map((rec) => {
            const currentNotes = noteEdits[rec.id] ?? rec.notes;
            return (
              <div key={rec.id} className="card" style={{ padding: 16 }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: 12,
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
                    </div>
                    <div style={{ fontSize: 13, marginTop: 4, fontWeight: 600 }}>
                      Subject: {rec.subject}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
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
                        style={{ padding: '6px 10px', fontSize: 12 }}
                      >
                        Preview <ExternalLink size={12} />
                      </a>
                    )}

                    <select
                      className="select"
                      style={{ width: 'auto', padding: '6px 10px', fontSize: 13 }}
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
                      style={{ padding: '6px 10px', color: 'var(--danger)' }}
                      disabled={busyId === rec.id}
                      onClick={() => handleDelete(rec.id)}
                      title="Delete outreach entry"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                <div style={{ marginTop: 10, display: 'flex', gap: 8 }}>
                  <input
                    className="input"
                    style={{ fontSize: 13, padding: '7px 10px' }}
                    placeholder="Add outcome notes (e.g. Replied asking for portfolio link)..."
                    value={currentNotes}
                    onChange={(e) =>
                      setNoteEdits((prev) => ({ ...prev, [rec.id]: e.target.value }))
                    }
                  />
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ fontSize: 13, padding: '7px 12px', whiteSpace: 'nowrap' }}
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
