import { useState, type ChangeEvent, type FormEvent } from 'react';
import type { ExtractedFacts, StartupSector, StartupStage, UserProfile } from '@proofr/shared';
import { ArrowRight, FileText, Plus, Sparkles, Upload, X } from 'lucide-react';
import { api } from '../api/client';

const SECTORS: StartupSector[] = [
  'AI & Agents',
  'Developer Tools',
  'Fintech',
  'SaaS',
  'HealthTech',
  'Consumer',
  'SpaceTech & DeepTech',
  'EV & Climate',
];

const STAGES: StartupStage[] = ['Pre-Seed', 'Seed', 'Series A', 'Series B', 'Growth'];
const CITIES = ['Bengaluru', 'Mumbai', 'Chennai', 'Delhi NCR', 'Hyderabad', 'Pune'];

const SAMPLE_CV = `Aarav Sharma — Full-Stack & AI Product Engineer
Education: B.Tech Computer Science, IIT Madras (2023)
Experience:
- Software Engineer Intern, Flipkart (Payments & Checkout Platform)
- Open-source contributor to Developer Tools & TypeScript SDKs
Skills: TypeScript, React, Node.js, Python, LLMs, AI Agents, PostgreSQL, APIs, Open Source
Interests: Building AI Agents, Fintech infrastructure, and Developer Tools in Bengaluru.`;

interface BackgroundPageProps {
  initialProfile: UserProfile | null;
  onSaved: (profile: UserProfile) => void;
}

export function BackgroundPage({ initialProfile, onSaved }: BackgroundPageProps) {
  const [fullName, setFullName] = useState(initialProfile?.fullName ?? '');
  const [email, setEmail] = useState(initialProfile?.email ?? '');
  const [currentRole, setCurrentRole] = useState(initialProfile?.currentRole ?? '');
  const [targetRole, setTargetRole] = useState(
    initialProfile?.targetRole ?? 'Founding Full-Stack Engineer',
  );
  const [preferredSectors, setPreferredSectors] = useState<StartupSector[]>(
    initialProfile?.preferredSectors ?? ['AI & Agents', 'Developer Tools'],
  );
  const [preferredStages, setPreferredStages] = useState<StartupStage[]>(
    initialProfile?.preferredStages ?? ['Seed', 'Series A'],
  );
  const [preferredCities, setPreferredCities] = useState<string[]>(
    initialProfile?.preferredCities ?? ['Bengaluru'],
  );
  const [quickPitch, setQuickPitch] = useState(initialProfile?.quickPitch ?? '');
  const [rawCvText, setRawCvText] = useState(initialProfile?.rawCvText ?? '');
  const [extractedFacts, setExtractedFacts] = useState<ExtractedFacts>(
    initialProfile?.extractedFacts ?? {
      education: [],
      pastCompanies: [],
      skills: [],
      interests: [],
      cities: [],
    },
  );
  const [hasEditedFacts, setHasEditedFacts] = useState(Boolean(initialProfile));
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleFileUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const res = await api.parseCvFile(file);
      setRawCvText(res.rawCvText);
      setExtractedFacts(res.extractedFacts);
      setHasEditedFacts(true);
      setStatusMsg(`Extracted facts from ${res.fileName}. Review or adjust tags on the right.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to parse CV.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  function loadSampleCandidate() {
    setFullName('Aarav Sharma');
    setEmail('aarav.test@example.com');
    setCurrentRole('Full-Stack Engineer');
    setTargetRole('Founding Full-Stack Engineer');
    setPreferredSectors(['AI & Agents', 'Developer Tools', 'Fintech']);
    setPreferredStages(['Seed', 'Series A']);
    setPreferredCities(['Bengaluru']);
    setQuickPitch('Shipped an open-source TypeScript agent workflow debugger used by 400+ devs');
    setRawCvText(SAMPLE_CV);
    setExtractedFacts({
      education: ['IIT Madras'],
      pastCompanies: ['Flipkart'],
      skills: ['TypeScript', 'React', 'Node.js', 'Python', 'LLMs', 'AI Agents', 'PostgreSQL', 'APIs', 'Open Source'],
      interests: ['AI & Agents', 'Developer Tools', 'Fintech'],
      cities: ['Bengaluru'],
    });
    setHasEditedFacts(true);
    setStatusMsg('Sample candidate loaded — click "Save & Find Founders" to see ranked matches.');
    setErrorMsg(null);
  }

  function toggleValue<T>(list: T[], value: T, setter: (next: T[]) => void) {
    setter(list.includes(value) ? list.filter((item) => item !== value) : [...list, value]);
  }

  function addFact(category: keyof ExtractedFacts, value: string) {
    const clean = value.trim();
    if (!clean) return;
    setHasEditedFacts(true);
    setExtractedFacts((prev) => ({
      ...prev,
      [category]: prev[category].some((item) => item.toLowerCase() === clean.toLowerCase())
        ? prev[category]
        : [...prev[category], clean],
    }));
  }

  function removeFact(category: keyof ExtractedFacts, value: string) {
    setHasEditedFacts(true);
    setExtractedFacts((prev) => ({
      ...prev,
      [category]: prev[category].filter((item) => item !== value),
    }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);
    try {
      const { profile } = await api.saveProfile({
        fullName,
        email,
        currentRole,
        targetRole,
        preferredSectors,
        preferredStages,
        preferredCities,
        quickPitch,
        rawCvText,
        extractedFacts: hasEditedFacts ? extractedFacts : undefined,
      });
      setExtractedFacts(profile.extractedFacts);
      onSaved(profile);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save profile.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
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
            Step 1 · Add your background
          </h1>
          <p style={{ margin: '6px 0 0', color: 'var(--text-secondary)', fontSize: 14 }}>
            Upload a CV or share a few answers. We extract your real education, past companies,
            skills, and interests to rank Indian startup founders you actually share context with.
          </p>
        </div>

        <button type="button" className="btn btn-secondary" onClick={loadSampleCandidate}>
          <Sparkles size={15} color="var(--accent)" />
          Load Sample Candidate
        </button>
      </div>

      {errorMsg && (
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
          {errorMsg}
        </div>
      )}

      {statusMsg && (
        <div
          className="card"
          style={{
            padding: 12,
            marginBottom: 16,
            background: 'var(--emerald-soft)',
            borderColor: '#a7f3d0',
            color: 'var(--emerald)',
            fontSize: 13,
          }}
        >
          {statusMsg}
        </div>
      )}

      <div className="grid-2">
        <div className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ margin: 0, fontSize: 16 }}>Your Profile & Answers</h2>
            <label className="btn btn-secondary" style={{ fontSize: 13, padding: '6px 12px' }}>
              <Upload size={14} />
              {uploading ? 'Parsing...' : 'Upload CV (PDF / TXT)'}
              <input
                type="file"
                accept=".pdf,.txt,.md"
                onChange={handleFileUpload}
                style={{ display: 'none' }}
              />
            </label>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <label className="label" htmlFor="fullName">Full Name *</label>
              <input
                id="fullName"
                className="input"
                required
                placeholder="e.g. Aarav Sharma"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </div>
            <div>
              <label className="label" htmlFor="email">Your Test Email</label>
              <input
                id="email"
                type="email"
                className="input"
                placeholder="you@gmail.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <label className="label" htmlFor="currentRole">Current Role / Student</label>
              <input
                id="currentRole"
                className="input"
                placeholder="e.g. Final-year B.Tech / SWE"
                value={currentRole}
                onChange={(e) => setCurrentRole(e.target.value)}
              />
            </div>
            <div>
              <label className="label" htmlFor="targetRole">Target Role *</label>
              <input
                id="targetRole"
                className="input"
                required
                placeholder="e.g. Founding Engineer"
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="label" htmlFor="quickPitch">1-sentence highlight (something real you shipped)</label>
            <input
              id="quickPitch"
              className="input"
              placeholder="e.g. Built a real-time UPI reconciliation tool handling 50k rows/min"
              value={quickPitch}
              onChange={(e) => setQuickPitch(e.target.value)}
            />
          </div>

          <div>
            <span className="label">Preferred Startup Sectors</span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {SECTORS.map((sector) => {
                const active = preferredSectors.includes(sector);
                return (
                  <button
                    key={sector}
                    type="button"
                    onClick={() => toggleValue(preferredSectors, sector, setPreferredSectors)}
                    className={`pill ${active ? 'pill-accent' : 'pill-neutral'}`}
                    style={{ cursor: 'pointer' }}
                  >
                    {sector}
                  </button>
                );
              })}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <span className="label">Preferred Stage</span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {STAGES.map((stage) => {
                  const active = preferredStages.includes(stage);
                  return (
                    <button
                      key={stage}
                      type="button"
                      onClick={() => toggleValue(preferredStages, stage, setPreferredStages)}
                      className={`pill ${active ? 'pill-accent' : 'pill-neutral'}`}
                      style={{ cursor: 'pointer' }}
                    >
                      {stage}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <span className="label">Preferred Hubs</span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {CITIES.map((city) => {
                  const active = preferredCities.includes(city);
                  return (
                    <button
                      key={city}
                      type="button"
                      onClick={() => toggleValue(preferredCities, city, setPreferredCities)}
                      className={`pill ${active ? 'pill-accent' : 'pill-neutral'}`}
                      style={{ cursor: 'pointer' }}
                    >
                      {city}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div>
            <label className="label" htmlFor="rawCv">CV / Resume Text (auto-filled on upload, or paste directly)</label>
            <textarea
              id="rawCv"
              className="textarea"
              rows={5}
              placeholder="Paste resume text here (education, past internships/companies, technical skills)..."
              value={rawCvText}
              onChange={(e) => {
                setRawCvText(e.target.value);
                setHasEditedFacts(false);
              }}
            />
          </div>
        </div>

        <div className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <FileText size={18} color="var(--accent)" />
            <h2 style={{ margin: 0, fontSize: 16 }}>Extracted Facts Used for Matching</h2>
          </div>
          <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)' }}>
            Only these verified facts are used to rank founders and write cold emails. Click any
            tag to remove it, or add custom ones below.
          </p>

          <FactGroup
            title="Education & Alma Mater"
            placeholder="Add college (e.g. BITS Pilani)"
            items={extractedFacts.education}
            onAdd={(v) => addFact('education', v)}
            onRemove={(v) => removeFact('education', v)}
          />
          <FactGroup
            title="Past Companies / Labs"
            placeholder="Add company (e.g. Razorpay)"
            items={extractedFacts.pastCompanies}
            onAdd={(v) => addFact('pastCompanies', v)}
            onRemove={(v) => removeFact('pastCompanies', v)}
          />
          <FactGroup
            title="Technical & Domain Skills"
            placeholder="Add skill (e.g. TypeScript, LLMs)"
            items={extractedFacts.skills}
            onAdd={(v) => addFact('skills', v)}
            onRemove={(v) => removeFact('skills', v)}
          />
          <FactGroup
            title="Interests"
            placeholder="Add interest (e.g. Developer Tools)"
            items={extractedFacts.interests}
            onAdd={(v) => addFact('interests', v)}
            onRemove={(v) => removeFact('interests', v)}
          />

          <div style={{ marginTop: 'auto', paddingTop: 12, borderTop: '1px solid var(--border)' }}>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={saving}
              style={{ width: '100%', padding: '12px 16px', fontSize: 15 }}
            >
              {saving ? 'Extracting & Ranking Founders...' : 'Save Background & Find Founders'}
              <ArrowRight size={16} />
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}

function FactGroup({
  title,
  placeholder,
  items,
  onAdd,
  onRemove,
}: {
  title: string;
  placeholder: string;
  items: string[];
  onAdd: (val: string) => void;
  onRemove: (val: string) => void;
}) {
  const [draft, setDraft] = useState('');

  return (
    <div>
      <div className="label">{title}</div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
        {items.length === 0 ? (
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            None yet — will auto-extract on save, or add manually.
          </span>
        ) : (
          items.map((item) => (
            <span key={item} className="pill pill-accent">
              {item}
              <button
                type="button"
                aria-label={`Remove ${item}`}
                onClick={() => onRemove(item)}
                style={{
                  border: 0,
                  background: 'transparent',
                  padding: 0,
                  display: 'inline-flex',
                  cursor: 'pointer',
                  color: 'inherit',
                }}
              >
                <X size={12} />
              </button>
            </span>
          ))
        )}
      </div>

      <div style={{ display: 'flex', gap: 6 }}>
        <input
          className="input"
          style={{ padding: '6px 10px', fontSize: 13 }}
          placeholder={placeholder}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              onAdd(draft);
              setDraft('');
            }
          }}
        />
        <button
          type="button"
          className="btn btn-secondary"
          style={{ padding: '6px 10px' }}
          onClick={() => {
            onAdd(draft);
            setDraft('');
          }}
        >
          <Plus size={14} />
        </button>
      </div>
    </div>
  );
}
