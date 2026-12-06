import { useEffect, useState, type FormEvent } from 'react';
import type { EmailAngle, FounderMatch, GeneratedEmailDraft, OutreachRecord } from '@proofr/shared';
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Save,
  Send,
  ShieldCheck,
  Sparkles,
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

  const liveWordCount = body.trim().split(/\s+/).filter(Boolean).length;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <button type="button" className="btn btn-secondary" onClick={onBackToProfile}>
          <ArrowLeft size={15} />
          Back to Founder Profile
        </button>
      </div>

      <h1 style={{ margin: '0 0 6px', fontSize: 26, letterSpacing: '-0.02em' }}>
        Step 4 · Review & test-send cold email
      </h1>
      <p style={{ margin: '0 0 20px', color: 'var(--text-secondary)', fontSize: 14 }}>
        Every line is grounded in real overlapping facts from your background and{' '}
        {match?.founder.founderName ?? 'the founder'}. In assignment mode, emails are only
        delivered safely to your own test inbox.
      </p>

      {error && (
        <div
          className="card"
          style={{
            padding: 12,
            marginBottom: 16,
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
            marginBottom: 16,
            background: 'var(--emerald-soft)',
            borderColor: '#a7f3d0',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--emerald)' }}>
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
              style={{ fontSize: 13 }}
            >
              Open Ethereal Email Preview <ExternalLink size={14} />
            </a>
          )}
        </div>
      )}

      {loading || !match || !draft ? (
        <div className="card" style={{ padding: 28, textAlign: 'center', color: 'var(--text-muted)' }}>
          Composing personalized cold email...
        </div>
      ) : (
        <div className="grid-2">
          <form
            onSubmit={handleSendTest}
            className="card"
            style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}
          >
            <div>
              <span className="label">Choose Personalization Angle</span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {ANGLES.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setAngle(item.id)}
                    className={`btn ${angle === item.id ? 'btn-primary' : 'btn-secondary'}`}
                    style={{ padding: '7px 12px', fontSize: 13 }}
                    title={item.desc}
                  >
                    <Sparkles size={13} />
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div
              style={{
                padding: 10,
                borderRadius: 9,
                background: 'var(--bg-muted)',
                fontSize: 12,
                display: 'flex',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 8,
              }}
            >
              <span>
                Intended Founder: <strong>{match.founder.founderName}</strong> (
                <code>{match.founder.inferredEmailPattern}</code>)
              </span>
              <span style={{ color: liveWordCount <= 125 ? 'var(--emerald)' : 'var(--amber)' }}>
                {liveWordCount} words
              </span>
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
              <label className="label" htmlFor="body">Email Body (editable)</label>
              <textarea
                id="body"
                className="textarea"
                rows={10}
                required
                value={body}
                onChange={(e) => setBody(e.target.value)}
              />
            </div>

            <div
              style={{
                padding: 12,
                borderRadius: 9,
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
                <Send size={15} />
                {submitting ? 'Sending Test...' : 'Send Test Email to Yourself'}
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={submitting}
                onClick={handleSaveDraft}
              >
                <Save size={15} />
                Save Draft to Tracker
              </button>
            </div>
          </form>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="card" style={{ padding: 20 }}>
              <h2 style={{ margin: '0 0 8px', fontSize: 16 }}>Fact-Grounding Proof (Anti-Hallucination)</h2>
              <p style={{ margin: '0 0 12px', fontSize: 13, color: 'var(--text-secondary)' }}>
                Every personalized sentence maps directly to a verified user fact and founder fact:
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {draft.citations.map((cit, i) => (
                  <div
                    key={i}
                    style={{
                      padding: 10,
                      borderRadius: 9,
                      background: 'var(--bg-muted)',
                      border: '1px solid var(--border)',
                      fontSize: 12,
                    }}
                  >
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 6 }}>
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

            <div className="card" style={{ padding: 20 }}>
              <h2 style={{ margin: '0 0 8px', fontSize: 16 }}>Suggested Day-4 Follow-Up</h2>
              <pre
                style={{
                  margin: 0,
                  whiteSpace: 'pre-wrap',
                  fontFamily: 'var(--font)',
                  fontSize: 13,
                  color: 'var(--text-secondary)',
                  background: 'var(--bg-muted)',
                  padding: 12,
                  borderRadius: 9,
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
