import { useEffect, useState, type FormEvent } from 'react';
import type { EmailAngle, FounderMatch, GeneratedEmailDraft, OutreachRecord } from '@proofr/shared';
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  RotateCcw,
  Save,
  Send,
  ShieldCheck,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { api } from '../api/client';

interface ReviewSendPageProps {
  founderId: string;
  defaultTestEmail: string;
  onBackToProfile: () => void;
  onSentOrSaved: (record: OutreachRecord) => void;
}

const ANGLES: Array<{ id: EmailAngle; label: string; desc: string }> = [
  { id: 'builder', label: 'Builder / Stack Fit', desc: 'Leads with shared tech/domain skills' },
  { id: 'shared_roots', label: 'Shared Roots / Alumni', desc: 'Leads with shared college or company' },
  { id: 'direct_short', label: 'Ultra-Short Direct', desc: 'Punchy < 75 word founder cold note' },
];

export function ReviewSendPage({
  founderId,
  defaultTestEmail,
  onBackToProfile,
  onSentOrSaved,
}: ReviewSendPageProps) {
  const [angle, setAngle] = useState<EmailAngle>('builder');
  const [match, setMatch] = useState<FounderMatch | null>(null);
  const [draft, setDraft] = useState<GeneratedEmailDraft | null>(null);
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [testRecipientEmail, setTestRecipientEmail] = useState(defaultTestEmail || '');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [polishing, setPolishing] = useState(false);
  const [polishInstruction, setPolishInstruction] = useState('');
  const [polishStatus, setPolishStatus] = useState<string | null>(null);
  const [previousDraft, setPreviousDraft] = useState<{ subject: string; body: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sentRecord, setSentRecord] = useState<OutreachRecord | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setSentRecord(null);

    api
      .generateDraft(founderId, angle)
      .then((res) => {
        if (!active) return;
        setMatch(res.match);
        setDraft(res.draft);
        setSubject(res.draft.subject);
        setBody(res.draft.body);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Failed to generate email draft.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [founderId, angle]);

  async function handleSendTest(e: FormEvent) {
    e.preventDefault();
    if (!match) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await api.sendTestOrSaveDraft({
        founderId,
        testRecipientEmail,
        targetInferredEmail: match.founder.inferredEmailPattern,
        angle,
        subject,
        body,
        saveAsDraftOnly: false,
      });
      setSentRecord(res.record);
      onSentOrSaved(res.record);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send test email.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSaveDraft() {
    if (!match) return;
    if (!subject.trim() || !body.trim()) {
      setError('Please enter both Subject Line and Email Body before saving the draft.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await api.sendTestOrSaveDraft({
        founderId,
        testRecipientEmail: testRecipientEmail || 'draft@local',
        targetInferredEmail: match.founder.inferredEmailPattern,
        angle,
        subject,
        body,
        saveAsDraftOnly: true,
      });
      setSentRecord(res.record);
      onSentOrSaved(res.record);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save draft.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handlePolish(mode: 'polish' | 'shorten' | 'formal' | 'casual') {
    if (!body.trim()) {
      setError('Type your rough email or notes in the Email Body first, then click Polish.');
      return;
    }
    setPolishing(true);
    setError(null);
    setPolishStatus(null);
    setPreviousDraft({ subject, body });
    try {
      const res = await api.polishEmail({
        founderId,
        subject,
        body,
        mode,
        instruction: polishInstruction.trim() || undefined,
      });
      setSubject(res.subject);
      setBody(res.body);
      setPolishStatus(
        res.source === 'ai'
          ? 'Polished with Groq AI — review or undo anytime.'
          : 'Polished cleanly with local grammar & tone rules.',
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to polish email.');
    } finally {
      setPolishing(false);
    }
  }

  const liveWordCount = body.trim().split(/\s+/).filter(Boolean).length;

  return (
    <div>
      <div className="page-header" style={{ marginBottom: 16 }}>
        <div>
          <h1 className="page-title">Step 4 · Review & test-send cold email</h1>
          <p className="page-subtitle">
            Every line is grounded in real overlapping facts from your background and{' '}
            {match?.founder.founderName ?? 'the founder'}. In assignment mode, emails are only
            delivered safely to your own test inbox.
          </p>
        </div>

        <button type="button" className="btn btn-secondary" onClick={onBackToProfile}>
          <ArrowLeft size={15} />
          Back to Founder Profile
        </button>
      </div>

      {error && (
        <div
          className="card"
          style={{
            padding: 16,
            marginBottom: 24,
            background: '#fef2f2',
            borderColor: '#fecaca',
            color: 'var(--danger)',
            fontSize: 13,
          }}
        >
          {error}
        </div>
      )}

      {sentRecord && (
        <div
          className="card"
          style={{
            padding: 16,
            marginBottom: 24,
            background: 'var(--emerald-soft)',
            borderColor: '#a7f3d0',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 16,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, color: 'var(--emerald)' }}>
            <CheckCircle2 size={18} />
            <div>
              <strong>
                {sentRecord.status === 'Drafted'
                  ? 'Saved to Outreach Tracker'
                  : `Test email sent safely to ${sentRecord.testRecipientEmail}`}
              </strong>
              <div style={{ fontSize: 12 }}>
                Mode: {sentRecord.deliveryMode} · Logged in Step 5 (Track Outreach)
              </div>
            </div>
          </div>

          {sentRecord.previewUrl && (
            <a
              href={sentRecord.previewUrl}
              target="_blank"
              rel="noreferrer"
              className="btn btn-emerald"
              style={{ height: 36, fontSize: 13 }}
            >
              Open Ethereal Email Preview <ExternalLink size={14} />
            </a>
          )}
        </div>
      )}

      {loading || !match || !draft ? (
        <div className="card" style={{ padding: 32, textAlign: 'center', color: 'var(--text-muted)' }}>
          Composing personalized cold email...
        </div>
      ) : (
        <div className="grid-asymmetric">
          <form
            onSubmit={handleSendTest}
            className="card"
            style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column' }}
          >
            <div
              style={{
                padding: '16px 24px',
                background: 'var(--bg-subtle)',
                borderBottom: '1px solid var(--border)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 12,
              }}
            >
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {ANGLES.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setAngle(item.id)}
                    className={`btn ${angle === item.id ? 'btn-primary' : 'btn-secondary'}`}
                    style={{ height: 32, padding: '0 10px', fontSize: 12 }}
                    title={item.desc}
                  >
                    <Sparkles size={12} />
                    {item.label}
                  </button>
                ))}
              </div>
              <span style={{ fontSize: 12, color: liveWordCount <= 125 ? 'var(--emerald)' : 'var(--amber)', fontWeight: 600 }}>
                {liveWordCount} words
              </span>
            </div>

            <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: 8,
                  background: 'var(--bg-subtle)',
                  border: '1px solid var(--border)',
                  fontSize: 12.5,
                  color: 'var(--text-secondary)',
                }}
              >
                Intended Founder: <strong>{match.founder.founderName}</strong> (
                <code style={{ fontFamily: 'var(--mono)' }}>{match.founder.inferredEmailPattern}</code>)
              </div>

              <div>
                <label className="label" htmlFor="subject">Subject Line</label>
                <input
                  id="subject"
                  className="input"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                />
              </div>

              <div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: 6,
                    gap: 8,
                    flexWrap: 'wrap',
                  }}
                >
                  <label className="label" htmlFor="body" style={{ marginBottom: 0 }}>
                    Email Body (editable — write manually & polish with AI)
                  </label>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    {previousDraft && (
                      <button
                        type="button"
                        className="btn btn-secondary"
                        style={{ height: 28, padding: '0 9px', fontSize: 11.5 }}
                        onClick={() => {
                          setSubject(previousDraft.subject);
                          setBody(previousDraft.body);
                          setPreviousDraft(null);
                          setPolishStatus('Restored previous draft.');
                        }}
                      >
                        <RotateCcw size={11} />
                        Undo Polish
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-secondary"
                      style={{ height: 28, padding: '0 9px', fontSize: 11.5 }}
                      onClick={() => {
                        setPreviousDraft({ subject, body });
                        setSubject('');
                        setBody('');
                        setPolishStatus('Cleared — write your own notes and click Polish with AI.');
                      }}
                    >
                      Clear & Write Manually
                    </button>
                  </div>
                </div>
                <textarea
                  id="body"
                  className="textarea"
                  rows={10}
                  required
                  placeholder="Write your own email or rough bullet notes here, then use Polish with AI below..."
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                />

                {/* Gmail-style AI Polish Bar */}
                <div
                  style={{
                    marginTop: 10,
                    padding: 12,
                    borderRadius: 10,
                    background: '#fffbeb',
                    border: '1px solid #fde68a',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: 12, fontWeight: 700, color: '#92400e', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      <Wand2 size={13} />
                      Refine like Gmail:
                    </span>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      style={{ height: 28, padding: '0 10px', fontSize: 11.5 }}
                      disabled={polishing}
                      onClick={() => void handlePolish('polish')}
                    >
                      <Sparkles size={11} />
                      {polishing ? 'Polishing...' : 'Polish & Fix'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      style={{ height: 28, padding: '0 10px', fontSize: 11.5 }}
                      disabled={polishing}
                      onClick={() => void handlePolish('shorten')}
                    >
                      Shorten
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      style={{ height: 28, padding: '0 10px', fontSize: 11.5 }}
                      disabled={polishing}
                      onClick={() => void handlePolish('formal')}
                    >
                      More Formal
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      style={{ height: 28, padding: '0 10px', fontSize: 11.5 }}
                      disabled={polishing}
                      onClick={() => void handlePolish('casual')}
                    >
                      Warmer / Casual
                    </button>
                  </div>

                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <input
                      className="input"
                      style={{ height: 34, fontSize: 12.5, background: '#ffffff' }}
                      placeholder="Optional AI instruction (e.g. mention my React project, make the ask shorter)..."
                      value={polishInstruction}
                      onChange={(e) => setPolishInstruction(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !polishing) {
                          e.preventDefault();
                          void handlePolish('polish');
                        }
                      }}
                    />
                    <button
                      type="button"
                      className="btn btn-primary"
                      style={{ height: 34, padding: '0 12px', fontSize: 12, whiteSpace: 'nowrap' }}
                      disabled={polishing}
                      onClick={() => void handlePolish('polish')}
                    >
                      <Wand2 size={12} />
                      Apply AI Polish
                    </button>
                  </div>

                  {polishStatus && (
                    <div style={{ fontSize: 11.5, color: '#92400e', fontWeight: 500 }}>
                      {polishStatus}
                    </div>
                  )}
                </div>
              </div>

              <div
                style={{
                  padding: 16,
                  borderRadius: 8,
                  background: 'var(--emerald-soft)',
                  border: '1px solid #a7f3d0',
                }}
              >
                <label
                  className="label"
                  htmlFor="testEmail"
                  style={{ color: 'var(--emerald)', display: 'flex', alignItems: 'center', gap: 6 }}
                >
                  <ShieldCheck size={14} />
                  Your Test Email Address (Safe Mode blocks real founder domains)
                </label>
                <input
                  id="testEmail"
                  type="email"
                  className="input"
                  required
                  placeholder="your.personal.email@gmail.com"
                  value={testRecipientEmail}
                  onChange={(e) => setTestRecipientEmail(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  <Send size={14} />
                  {submitting ? 'Sending Test...' : 'Send Test Email to Yourself'}
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={submitting}
                  onClick={handleSaveDraft}
                >
                  <Save size={14} />
                  Save Draft to Tracker
                </button>
              </div>
            </div>
          </form>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            <div className="card" style={{ padding: 24 }}>
              <h2 style={{ margin: '0 0 8px', fontSize: 16, fontWeight: 600 }}>Fact-Grounding Proof (Anti-Hallucination)</h2>
              <p style={{ margin: '0 0 16px', fontSize: 13, color: 'var(--text-muted)' }}>
                Every personalized sentence maps directly to a verified user fact and founder fact:
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {draft.citations.map((cit, i) => (
                  <div
                    key={i}
                    style={{
                      padding: 12,
                      borderRadius: 8,
                      background: 'var(--bg-muted)',
                      border: '1px solid var(--border)',
                      fontSize: 12,
                    }}
                  >
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
                      <span className="pill pill-accent">{cit.userFact}</span>
                      <span className="pill pill-emerald">{cit.founderFact}</span>
                    </div>
                    <div style={{ color: 'var(--text-primary)', fontStyle: 'italic' }}>
                      “{cit.usedInSentence}”
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="card" style={{ padding: 24 }}>
              <h2 style={{ margin: '0 0 12px', fontSize: 16, fontWeight: 600 }}>Suggested Day-4 Follow-Up</h2>
              <pre
                style={{
                  margin: 0,
                  whiteSpace: 'pre-wrap',
                  fontFamily: 'var(--font)',
                  fontSize: 13,
                  color: 'var(--text-secondary)',
                  background: 'var(--bg-muted)',
                  border: '1px solid var(--border)',
                  padding: 16,
                  borderRadius: 8,
                }}
              >
                {draft.followUpDay4}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
