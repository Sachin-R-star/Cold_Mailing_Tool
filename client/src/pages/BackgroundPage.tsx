import { useState, type ChangeEvent, type FormEvent } from 'react';
import type { ExtractedFacts, StartupSector, StartupStage, UserProfile } from '@proofr/shared';
import { extractFactsFromInput } from '@proofr/shared/factExtractor';
import { ArrowRight, FileText, Plus, Sparkles, Upload, X } from 'lucide-react';
import { api } from '../api/client';
import { HeroCarousel } from '../components/HeroCarousel';
import { extractCvTextInBrowser } from '../utils/cvTextExtractor';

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
const SUGGESTED_ROLES = [
  'Founding Engineer',
  'Full-Stack Engineer',
  'AI / ML Engineer',
  'Backend Engineer',
  'Frontend Engineer',
  'Product Engineer',
  'Product Manager',
  "Founder's Office",
];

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
  const [targetRoles, setTargetRoles] = useState<string[]>(
    initialProfile?.targetRoles && initialProfile.targetRoles.length > 0
      ? initialProfile.targetRoles
      : initialProfile?.targetRole
        ? [initialProfile.targetRole]
        : [],
  );
  const [roleDraft, setRoleDraft] = useState('');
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
      const extractedText = await extractCvTextInBrowser(file);
      const facts = extractFactsFromInput({ rawCvText: extractedText });
      setRawCvText(extractedText);
      setExtractedFacts(facts);
      setHasEditedFacts(true);
      setStatusMsg(`Extracted facts from ${file.name}. Review or adjust tags on the right.`);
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
    setTargetRoles(['Founding Engineer', 'Full-Stack Engineer']);
    setRoleDraft('');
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

  function addTargetRole(role: string) {
    const clean = role.trim();
    if (!clean) return;
    setTargetRoles((prev) =>
      prev.some((r) => r.toLowerCase() === clean.toLowerCase()) ? prev : [...prev, clean],
    );
  }

  function removeTargetRole(role: string) {
    setTargetRoles((prev) => prev.filter((r) => r !== role));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    const pendingRole = roleDraft.trim();
    const finalRoles = pendingRole
      ? targetRoles.some((r) => r.toLowerCase() === pendingRole.toLowerCase())
        ? targetRoles
        : [...targetRoles, pendingRole]
      : targetRoles;

    if (!fullName.trim()) {
      setErrorMsg('Please enter your Full Name.');
      return;
    }
    if (finalRoles.length === 0) {
      setErrorMsg('Please select or add at least one Target Role.');
      return;
    }

    if (pendingRole) {
      setTargetRoles(finalRoles);
      setRoleDraft('');
    }

    setSaving(true);
    try {
      const computedFacts = hasEditedFacts
        ? extractedFacts
        : extractFactsFromInput({
            rawCvText,
            quickPitch,
            preferredSectors,
            preferredCities,
          });

      const { profile } = await api.saveProfile({
        fullName: fullName.trim(),
        email,
        currentRole,
        targetRole: finalRoles.join(' / '),
        targetRoles: finalRoles,
        preferredSectors,
        preferredStages,
        preferredCities,
        quickPitch,
        rawCvText,
        extractedFacts: computedFacts,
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
      <div className="hero-card">
        <div style={{ flex: '0 1 460px' }}>
          <span className="pill pill-amber" style={{ marginBottom: 12 }}>
            <span
              style={{
                width: 7,
                height: 7,
                borderRadius: '50%',
                background: '#d97706',
                display: 'inline-block',
              }}
            />
            Indian Startup Outreach · 24 Curated Founders
          </span>
          <h1 className="hero-title">
            Add your <span className="gradient-text">background</span>
          </h1>
          <p style={{ margin: '8px 0 0', fontSize: 14.5, color: 'var(--text-secondary)', maxWidth: 460 }}>
            Upload your CV or fill in your profile. We match you with curated Indian startup
            founders based on shared colleges, skills, and ecosystems.
          </p>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 16, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-primary" onClick={loadSampleCandidate}>
              <Sparkles size={15} />
              Load Sample Candidate (1-Click Demo)
            </button>
            <div style={{ display: 'flex', gap: 10, fontSize: 12, color: 'var(--text-muted)', fontWeight: 500 }}>
              <span>✓ Zero API keys</span>
              <span>✓ Live MX check</span>
              <span>✓ Safe test-send</span>
            </div>
          </div>
        </div>

        <HeroCarousel />
      </div>

      {errorMsg && (
        <div
          className="card"
          style={{
            padding: 14,
            marginBottom: 20,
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
            padding: 14,
            marginBottom: 20,
            background: 'var(--emerald-soft)',
            borderColor: '#a7f3d0',
            color: 'var(--emerald)',
            fontSize: 13,
          }}
        >
          {statusMsg}
        </div>
      )}

      <div className="grid-asymmetric">
        <div className="card" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div>
            <h2 className="section-heading" style={{ marginBottom: 12 }}>
              <span className="step-chip">01</span>
              Resume / CV Upload
            </h2>
            <label className="dropzone">
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 10,
                    background: '#ffffff',
                    border: '1px solid var(--border)',
                    display: 'grid',
                    placeItems: 'center',
                    color: 'var(--accent)',
                  }}
                >
                  <Upload size={18} />
                </div>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--text-primary)' }}>
                    {uploading ? 'Parsing CV...' : 'Upload PDF, TXT, or Markdown CV'}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    Parsed 100% locally — zero external API calls
                  </div>
                </div>
              </div>
              <span className="btn btn-secondary" style={{ height: 34, fontSize: 12 }}>
                Choose File
              </span>
              <input
                type="file"
                accept=".pdf,.txt,.md"
                onChange={handleFileUpload}
                style={{ display: 'none' }}
              />
            </label>
          </div>

          <hr className="section-divider" />

          <div>
            <h2 className="section-heading" style={{ marginBottom: 14 }}>
              <span className="step-chip">02</span>
              Basic Details & Goal
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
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
                <label className="label" htmlFor="targetRole">Add Custom Target Role</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    id="targetRole"
                    className="input"
                    placeholder="e.g. Founding Engineer"
                    value={roleDraft}
                    onChange={(e) => setRoleDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addTargetRole(roleDraft);
                        setRoleDraft('');
                      }
                    }}
                  />
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ height: 42, padding: '0 12px', flexShrink: 0 }}
                    onClick={() => {
                      addTargetRole(roleDraft);
                      setRoleDraft('');
                    }}
                  >
                    <Plus size={15} />
                  </button>
                </div>
              </div>
            </div>

            <div style={{ marginTop: 14 }}>
              <span className="label">Target Roles * (pick one or multiple)</span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {SUGGESTED_ROLES.map((role) => {
                  const active = targetRoles.some((r) => r.toLowerCase() === role.toLowerCase());
                  return (
                    <button
                      key={role}
                      type="button"
                      onClick={() => (active ? removeTargetRole(role) : addTargetRole(role))}
                      className={`pill ${active ? 'pill-selected' : 'pill-neutral'}`}
                      style={{ cursor: 'pointer' }}
                    >
                      {role}
                    </button>
                  );
                })}
                {targetRoles
                  .filter(
                    (r) => !SUGGESTED_ROLES.some((s) => s.toLowerCase() === r.toLowerCase()),
                  )
                  .map((customRole) => (
                    <span key={customRole} className="pill pill-selected">
                      {customRole}
                      <button
                        type="button"
                        aria-label={`Remove ${customRole}`}
                        onClick={() => removeTargetRole(customRole)}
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
                  ))}
              </div>
            </div>

            <div style={{ marginTop: 16 }}>
              <label className="label" htmlFor="quickPitch">1-sentence highlight (something real you shipped)</label>
              <input
                id="quickPitch"
                className="input"
                placeholder="e.g. Built a real-time UPI reconciliation tool handling 50k rows/min"
                value={quickPitch}
                onChange={(e) => setQuickPitch(e.target.value)}
              />
            </div>
          </div>

          <hr className="section-divider" />

          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <h2 className="section-heading">
              <span className="step-chip">03</span>
              Startup Preferences
            </h2>

            <div>
              <span className="label">Preferred Sectors</span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {SECTORS.map((sector) => {
                  const active = preferredSectors.includes(sector);
                  return (
                    <button
                      key={sector}
                      type="button"
                      onClick={() => toggleValue(preferredSectors, sector, setPreferredSectors)}
                      className={`pill ${active ? 'pill-selected' : 'pill-neutral'}`}
                      style={{ cursor: 'pointer' }}
                    >
                      {sector}
                    </button>
                  );
                })}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <div>
                <span className="label">Preferred Stage</span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {STAGES.map((stage) => {
                    const active = preferredStages.includes(stage);
                    return (
                      <button
                        key={stage}
                        type="button"
                        onClick={() => toggleValue(preferredStages, stage, setPreferredStages)}
                        className={`pill ${active ? 'pill-selected' : 'pill-neutral'}`}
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
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {CITIES.map((city) => {
                    const active = preferredCities.includes(city);
                    return (
                      <button
                        key={city}
                        type="button"
                        onClick={() => toggleValue(preferredCities, city, setPreferredCities)}
                        className={`pill ${active ? 'pill-selected' : 'pill-neutral'}`}
                        style={{ cursor: 'pointer' }}
                      >
                        {city}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          <hr className="section-divider" />

          <div>
            <label className="label" htmlFor="rawCv">Raw CV / Resume Text (editable)</label>
            <textarea
              id="rawCv"
              className="textarea"
              rows={4}
              placeholder="Paste resume text here (education, past internships/companies, technical skills)..."
              value={rawCvText}
              onChange={(e) => {
                setRawCvText(e.target.value);
                setHasEditedFacts(false);
              }}
            />
          </div>
        </div>

        <div
          className="card"
          style={{ overflow: 'hidden' }}
        >
          <div
            style={{
              padding: '16px 24px',
              background: 'var(--bg-subtle)',
              borderBottom: '1px solid var(--border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <FileText size={16} color="var(--accent)" />
              <h2 className="section-heading">Extracted Facts</h2>
            </div>
            <span className="pill pill-accent">Matching Input</span>
          </div>

          <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
            <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)' }}>
              Only these verified facts are used to rank founders and write cold emails.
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

            <div style={{ paddingTop: 16, borderTop: '1px solid var(--border)' }}>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={saving}
                style={{ width: '100%', height: 44, fontSize: 14 }}
              >
                {saving ? 'Extracting & Ranking Founders...' : 'Save Background & Find Founders'}
                <ArrowRight size={16} />
              </button>
            </div>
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
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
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

      <div style={{ display: 'flex', gap: 8 }}>
        <input
          className="input"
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
          style={{ height: 44, padding: '0 14px' }}
          onClick={() => {
            onAdd(draft);
            setDraft('');
          }}
        >
          <Plus size={16} />
        </button>
      </div>
    </div>
  );
}
