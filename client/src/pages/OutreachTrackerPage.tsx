import { useMemo, useState } from 'react';
import type { OutreachRecord, OutreachStatus } from '@proofr/shared';
import {
  CalendarClock,
  Check,
  Copy,
  ExternalLink,
  Kanban,
  List,
  Mail,
  Search,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react';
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
  Drafted: { color: '#475569', bg: '#F1F5F9', border: '#CBD5E1', shortLabel: 'Drafted' },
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

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase() || 'F';
}

function getFollowUpLabel(isoDate: string): { text: string; urgent: boolean } {
  const due = new Date(isoDate);
  if (Number.isNaN(due.getTime())) return { text: 'Scheduled', urgent: false };
  const diffDays = Math.ceil((due.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return { text: `Overdue ${Math.abs(diffDays)}d`, urgent: true };
  if (diffDays === 0) return { text: 'Follow-up today', urgent: true };
  return { text: `Follow-up in ${diffDays}d`, urgent: false };
}

export function OutreachTrackerPage({
  records,
  onRefresh,
  onGoToMatches,
}: OutreachTrackerPageProps) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [noteEdits, setNoteEdits] = useState<Record<string, string>>({});
  const [savedNoteId, setSavedNoteId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'ALL' | OutreachStatus>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'list' | 'board'>('list');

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
      setSavedNoteId(id);
      setTimeout(() => setSavedNoteId((prev) => (prev === id ? null : prev)), 1600);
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

  function handleCopyEmail(id: string, email: string) {
    void navigator.clipboard?.writeText(email);
    setCopiedId(id);
    setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1500);
  }

  const counts = useMemo(
    () =>
      STATUSES.reduce<Record<string, number>>((acc, status) => {
        acc[status] = records.filter((r) => r.status === status).length;
        return acc;
      }, {}),
    [records],
  );

  const followUpsDue = useMemo(
    () =>
      records.filter((r) => {
        if (r.status === 'Replied' || r.status === 'Coffee Chat Scheduled') return false;
        return getFollowUpLabel(r.followUpDueAt).urgent;
      }).length,
    [records],
  );

  const positiveCount = (counts['Replied'] ?? 0) + (counts['Coffee Chat Scheduled'] ?? 0);
  const responseRate =
    records.length > 0 ? Math.round((positiveCount / records.length) * 100) : 0;

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return records.filter((rec) => {
      if (statusFilter !== 'ALL' && rec.status !== statusFilter) return false;
      if (!q) return true;
      return (
        rec.founderName.toLowerCase().includes(q) ||
        rec.startupName.toLowerCase().includes(q) ||
        rec.subject.toLowerCase().includes(q) ||
        rec.targetInferredEmail.toLowerCase().includes(q) ||
        rec.notes.toLowerCase().includes(q)
      );
    });
  }, [records, statusFilter, searchQuery]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="page-title">Outreach Pipeline</h1>
          <p className="page-subtitle">
            Manage founder conversations, follow-up reminders, replies, and coffee chats in one workspace.
          </p>
        </div>

        <button type="button" className="btn btn-primary" onClick={onGoToMatches}>
          <Users size={15} />
          Find More Founders
        </button>
      </div>

      <div className="crm-shell">
        <div className="crm-toolbar">
          <div className="crm-metrics">
            <div className="crm-metric">
              <span className="crm-metric-label">Tracked</span>
              <span className="crm-metric-value">{records.length}</span>
            </div>
            <div className="crm-divider-v" />
            <div className="crm-metric">
              <span className="crm-metric-label">Follow-ups Due</span>
              <span
                className="crm-metric-value"
                style={{ color: followUpsDue > 0 ? '#d97706' : 'var(--text-primary)' }}
              >
                {followUpsDue}
              </span>
            </div>
            <div className="crm-divider-v" />
            <div className="crm-metric">
              <span className="crm-metric-label">Positive Replies</span>
              <span
                className="crm-metric-value"
                style={{ color: positiveCount > 0 ? '#059669' : 'var(--text-primary)' }}
              >
                {positiveCount}
                <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', marginLeft: 5 }}>
                  ({responseRate}%)
                </span>
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <div style={{ position: 'relative', minWidth: 230 }}>
              <Search
                size={14}
                style={{
                  position: 'absolute',
                  left: 11,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-muted)',
                  pointerEvents: 'none',
                }}
              />
              <input
                className="input"
                style={{ height: 36, paddingLeft: 32, fontSize: 13 }}
                placeholder="Search founder, startup, subject..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <div className="crm-view-toggle" role="group" aria-label="Pipeline view">
              <button
                type="button"
                className={`crm-view-btn ${viewMode === 'list' ? 'is-active' : ''}`}
                onClick={() => setViewMode('list')}
              >
                <List size={14} />
                List
              </button>
              <button
                type="button"
                className={`crm-view-btn ${viewMode === 'board' ? 'is-active' : ''}`}
                onClick={() => setViewMode('board')}
              >
                <Kanban size={14} />
                Board
              </button>
            </div>
          </div>
        </div>

        <div className="crm-stage-bar">
          <button
            type="button"
            className={`crm-stage-tab ${statusFilter === 'ALL' ? 'is-active' : ''}`}
            onClick={() => setStatusFilter('ALL')}
          >
            All
            <span style={{ opacity: 0.75, fontFamily: 'var(--mono)', fontSize: 11 }}>
              {records.length}
            </span>
          </button>

          {STATUSES.map((status) => {
            const st = STATUS_STYLE[status];
            const active = statusFilter === status;
            return (
              <button
                key={status}
                type="button"
                className={`crm-stage-tab ${active ? 'is-active' : ''}`}
                onClick={() => setStatusFilter(status)}
              >
                <span
                  style={{
                    width: 7,
                    height: 7,
                    borderRadius: '50%',
                    background: active ? '#f59e0b' : st.color,
                  }}
                />
                {st.shortLabel}
                <span style={{ opacity: 0.75, fontFamily: 'var(--mono)', fontSize: 11 }}>
                  {counts[status] ?? 0}
                </span>
              </button>
            );
          })}
        </div>

        {records.length === 0 ? (
          <div className="crm-empty-split">
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 12 }}>
              <span className="pill pill-amber">
                <Sparkles size={12} />
                Pipeline Ready
              </span>
              <h2
                style={{
                  margin: 0,
                  fontFamily: 'var(--font-display)',
                  fontSize: 22,
                  lineHeight: 1.25,
                }}
              >
                Your founder outreach CRM starts here
              </h2>
              <p style={{ margin: 0, fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                Every cold email you draft or test-send in <strong>Review & Send</strong> is
                automatically logged here with its corporate email, Ethereal preview link, Day-4
                follow-up reminder, and editable outcome notes.
              </p>
              <div style={{ display: 'flex', gap: 10, marginTop: 4, flexWrap: 'wrap' }}>
                <button type="button" className="btn btn-primary" onClick={onGoToMatches}>
                  <Users size={15} />
                  Browse Ranked Founders
                </button>
              </div>
            </div>

            <div
              style={{
                border: '1px dashed var(--border-strong)',
                borderRadius: 12,
                padding: 16,
                background: '#f8fafc',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 12,
                }}
              >
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    letterSpacing: '0.05em',
                    textTransform: 'uppercase',
                    color: 'var(--text-muted)',
                  }}
                >
                  Sample Tracked Entry Preview
                </span>
                <span
                  className="pill"
                  style={{
                    background: STATUS_STYLE['Test Sent'].bg,
                    color: STATUS_STYLE['Test Sent'].color,
                    borderColor: STATUS_STYLE['Test Sent'].border,
                  }}
                >
                  Test Sent
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div
                  className="founder-avatar"
                  style={{ background: '#e6f4f1', color: '#0a8276', width: 38, height: 38, fontSize: 13 }}
                >
                  PK
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--text-primary)' }}>
                    Pratyush Kumar · Sarvam AI
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', fontFamily: 'var(--mono)' }}>
                    pratyush@sarvam.ai
                  </div>
                </div>
              </div>

              <div
                style={{
                  marginTop: 12,
                  padding: '9px 11px',
                  borderRadius: 8,
                  background: '#ffffff',
                  border: '1px solid var(--border)',
                  fontSize: 12.5,
                  color: 'var(--text-secondary)',
                }}
              >
                <strong style={{ color: 'var(--text-primary)' }}>Subject:</strong> Building Indic voice agents — quick hello
              </div>

              <div
                style={{
                  marginTop: 10,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  fontSize: 12,
                  color: 'var(--text-muted)',
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <CalendarClock size={13} />
                  Follow-up in 4d
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <Mail size={13} />
                  Ethereal preview saved
                </span>
              </div>
            </div>
          </div>
        ) : filteredRecords.length === 0 ? (
          <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)', fontSize: 14 }}>
            No outreach entries match your current filter or search.
          </div>
        ) : viewMode === 'board' ? (
          <div className="crm-board">
            {STATUSES.map((status) => {
              const st = STATUS_STYLE[status];
              const colItems = filteredRecords.filter((r) => r.status === status);
              return (
                <div key={status} className="crm-col">
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      paddingBottom: 8,
                      borderBottom: `2px solid ${st.color}`,
                    }}
                  >
                    <span style={{ fontSize: 12.5, fontWeight: 700, color: st.color }}>
                      {st.shortLabel}
                    </span>
                    <span
                      style={{
                        fontFamily: 'var(--mono)',
                        fontSize: 11,
                        fontWeight: 700,
                        color: 'var(--text-muted)',
                      }}
                    >
                      {colItems.length}
                    </span>
                  </div>

                  {colItems.length === 0 ? (
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', padding: '12px 4px' }}>
                      No items
                    </div>
                  ) : (
                    colItems.map((rec) => {
                      const follow = getFollowUpLabel(rec.followUpDueAt);
                      return (
                        <div
                          key={rec.id}
                          style={{
                            border: '1px solid var(--border)',
                            borderRadius: 10,
                            padding: 10,
                            background: '#f8fafc',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 6,
                          }}
                        >
                          <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--text-primary)' }}>
                            {rec.founderName}
                          </div>
                          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                            {rec.startupName}
                          </div>
                          <div style={{ fontSize: 11.5, color: 'var(--text-muted)', lineHeight: 1.4 }}>
                            {rec.subject}
                          </div>
                          <div
                            style={{
                              fontSize: 11,
                              fontWeight: 600,
                              color: follow.urgent ? '#d97706' : 'var(--text-muted)',
                            }}
                          >
                            {follow.text}
                          </div>
                          <select
                            className="select"
                            style={{ height: 30, fontSize: 11.5, padding: '0 8px', marginTop: 2 }}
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
                        </div>
                      );
                    })
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div>
            {filteredRecords.map((rec) => {
              const currentNotes = noteEdits[rec.id] ?? rec.notes;
              const statusStyle = STATUS_STYLE[rec.status] ?? STATUS_STYLE.Drafted;
              const follow = getFollowUpLabel(rec.followUpDueAt);
              const noteDirty = currentNotes !== rec.notes;

              return (
                <div key={rec.id} className="crm-row">
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      gap: 16,
                      flexWrap: 'wrap',
                    }}
                  >
                    <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', minWidth: 0, flex: '1 1 360px' }}>
                      <div
                        className="founder-avatar"
                        style={{
                          background: statusStyle.bg,
                          color: statusStyle.color,
                          border: `1px solid ${statusStyle.border}`,
                        }}
                      >
                        {getInitials(rec.founderName)}
                      </div>

                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                          <strong style={{ fontSize: 15.5 }}>{rec.founderName}</strong>
                          <span style={{ color: 'var(--text-secondary)', fontSize: 13.5 }}>
                            {rec.role} @ <strong>{rec.startupName}</strong>
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopyEmail(rec.id, rec.targetInferredEmail)}
                            title="Copy founder email"
                            className="pill pill-neutral"
                            style={{ fontFamily: 'var(--mono)', cursor: 'pointer' }}
                          >
                            {rec.targetInferredEmail}
                            {copiedId === rec.id ? <Check size={11} /> : <Copy size={11} />}
                          </button>
                          <span
                            className="pill"
                            style={{
                              background: follow.urgent ? '#fffbeb' : '#f8fafc',
                              color: follow.urgent ? '#b45309' : 'var(--text-muted)',
                              borderColor: follow.urgent ? '#fde68a' : 'var(--border)',
                            }}
                          >
                            <CalendarClock size={11} />
                            {follow.text}
                          </span>
                        </div>

                        <div style={{ fontSize: 13.5, marginTop: 6, fontWeight: 600, color: 'var(--text-primary)' }}>
                          {rec.subject}
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 3 }}>
                          Updated {new Date(rec.updatedAt).toLocaleString()} · Test inbox: {rec.testRecipientEmail}
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      {rec.previewUrl && (
                        <a
                          href={rec.previewUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="btn btn-secondary"
                          style={{ height: 34, padding: '0 12px', fontSize: 12 }}
                        >
                          Preview <ExternalLink size={12} />
                        </a>
                      )}

                      <select
                        className="select"
                        style={{
                          width: 'auto',
                          height: 34,
                          padding: '0 10px',
                          fontSize: 12.5,
                          fontWeight: 600,
                          color: statusStyle.color,
                          background: statusStyle.bg,
                          borderColor: statusStyle.border,
                        }}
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
                        style={{ height: 34, padding: '0 10px', color: 'var(--danger)' }}
                        disabled={busyId === rec.id}
                        onClick={() => handleDelete(rec.id)}
                        title="Delete outreach entry"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  <div style={{ marginTop: 12, paddingLeft: 56, display: 'flex', gap: 8, alignItems: 'center' }}>
                    <input
                      className="input"
                      style={{ height: 38, fontSize: 13 }}
                      placeholder="Add outcome note (press Enter to save)..."
                      value={currentNotes}
                      onChange={(e) =>
                        setNoteEdits((prev) => ({ ...prev, [rec.id]: e.target.value }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && noteDirty) {
                          e.preventDefault();
                          void saveNotes(rec.id);
                        }
                      }}
                    />
                    {(noteDirty || savedNoteId === rec.id) && (
                      <button
                        type="button"
                        className="btn btn-secondary"
                        style={{ height: 38, padding: '0 14px', whiteSpace: 'nowrap', fontSize: 12.5 }}
                        disabled={busyId === rec.id || !noteDirty}
                        onClick={() => saveNotes(rec.id)}
                      >
                        {savedNoteId === rec.id ? (
                          <>
                            <Check size={13} /> Saved
                          </>
                        ) : (
                          'Save Note'
                        )}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
