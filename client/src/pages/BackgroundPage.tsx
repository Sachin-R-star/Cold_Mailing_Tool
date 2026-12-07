import { useState, type ChangeEvent, type FormEvent } from 'react';
import type { ExtractedFacts, StartupSector, StartupStage, UserProfile } from '@proofr/shared';
import { extractFactsFromInput } from '@proofr/shared/factExtractor';
import {
  ArrowRight,
  Briefcase,
  Building2,
  CheckCircle2,
  Code2,
  Compass,
  FileText,
  GraduationCap,
  Mail,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Upload,
  User,
  X,
  Zap,
} from 'lucide-react';
import { api, setCachedProfile } from '../api/client';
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

const ROLE_CATALOG = [
  'Founding Engineer',
  'Full-Stack Engineer',
  'AI / ML Engineer',
  'Backend Engineer',
  'Frontend Engineer',
  'Product Engineer',
  'Product Manager',
  "Founder's Office",
  'Developer Advocate (DevRel)',
  'GTM Engineer',
  'Forward Deployed Engineer',
  'LLM Post-Training Engineer',
  'Systems / Rust Engineer',
  'Platform / Infra Engineer',
  'Security / AppSec Engineer',
  'Data / Analytics Engineer',
  'Growth Engineer',
  'Design Engineer',
  'Mobile Engineer (React Native / Flutter)',
  'Embedded / Firmware Engineer',
  'Chief of Staff',
  'Technical Product Manager',
  'Solutions Architect',
  'AI Safety / Red-Teaming Engineer',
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
  onReset?: () => void;
}

export function BackgroundPage({ initialProfile, onSaved, onReset }: BackgroundPageProps) {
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
  const [roleSearch, setRoleSearch] = useState('');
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
    setRoleSearch('');
    setPreferredSectors(['AI & Agents', 'Developer Tools', 'Fintech']);
    setPreferredStages(['Seed', 'Series A']);
    setPreferredCities(['Bengaluru']);
    setQuickPitch('Shipped an open-source TypeScript agent workflow debugger used by 400+ devs');
    setRawCvText(SAMPLE_CV);
    setExtractedFacts({
      education: ['IIT Madras'],
      pastCompanies: ['Flipkart'],
      skills: [
        'TypeScript',
        'React',
        'Node.js',
        'Python',
        'LLMs',
        'AI Agents',
        'PostgreSQL',
        'APIs',
        'Open Source',
      ],
      interests: ['AI & Agents', 'Developer Tools', 'Fintech'],
      cities: ['Bengaluru'],
    });
    setHasEditedFacts(true);
    setStatusMsg('Sample candidate loaded — click "Save Background & Find Founders" to see ranked matches.');
  }

  function resetForNewPerson() {
    setFullName('');
    setEmail('');
    setCurrentRole('');
    setTargetRoles([]);
    setRoleSearch('');
    setPreferredSectors([]);
    setPreferredStages([]);
    setPreferredCities([]);
    setQuickPitch('');
    setRawCvText('');
    setExtractedFacts({
      education: [],
      pastCompanies: [],
      skills: [],
      interests: [],
      cities: [],
    });
    setHasEditedFacts(false);
    setErrorMsg(null);
    setStatusMsg('Cleared all fields and extracted data — ready for a new person.');
    setCachedProfile(null);
    onReset?.();
  }

  function toggleValue<T>(list: T[], value: T, setter: (next: T[]) => void) {
    setter(list.includes(value) ? list.filter((item) => item !== value) : [...list, value]);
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
    setErrorMsg(null);

    const pendingRole = roleSearch.trim();
    const finalRoles =
      pendingRole &&
      !ROLE_CATALOG.some((r) => r.toLowerCase() === pendingRole.toLowerCase()) &&
      !targetRoles.some((r) => r.toLowerCase() === pendingRole.toLowerCase())
        ? [...targetRoles, pendingRole]
        : targetRoles;

    if (!fullName.trim()) {
      setErrorMsg('Please enter your Full Name.');
      return;
    }
    if (finalRoles.length === 0) {
      setErrorMsg('Please select or add at least one Target Role.');
      return;
    }

    if (finalRoles.length !== targetRoles.length) {
      setTargetRoles(finalRoles);
      setRoleSearch('');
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

  const trimmedRoleQuery = roleSearch.trim();
  const visibleCatalogRoles = trimmedRoleQuery
    ? ROLE_CATALOG.filter((r) => r.toLowerCase().includes(trimmedRoleQuery.toLowerCase()))
    : ROLE_CATALOG.slice(0, 12);

  const exactCatalogOrSelectedMatch =
    trimmedRoleQuery &&
    (ROLE_CATALOG.some((r) => r.toLowerCase() === trimmedRoleQuery.toLowerCase()) ||
      targetRoles.some((r) => r.toLowerCase() === trimmedRoleQuery.toLowerCase()));

  const totalExtractedCount =
    extractedFacts.education.length +
    extractedFacts.pastCompanies.length +
    extractedFacts.skills.length +
    extractedFacts.interests.length;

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
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 16, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-primary" onClick={loadSampleCandidate}>
              <Sparkles size={15} />
              Load Sample Candidate (1-Click Demo)
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={resetForNewPerson}
              title="Clear all fields and extracted facts for a new person"
            >
              <RotateCcw size={14} />
              Refresh / New Person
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
        <div className="card" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 22 }}>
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
                    Parsed 100% locally in your browser — zero external API calls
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
              Basic Details & Target Roles
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              <div>
                <label className="label" htmlFor="fullName">Full Name *</label>
                <div className="input-wrap">
                  <span className="input-icon"><User size={15} /></span>
                  <input
                    id="fullName"
                    className="input input-with-icon"
                    required
                    placeholder="e.g. Aarav Sharma"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                  />
                </div>
              </div>
              <div>
                <label className="label" htmlFor="email">Your Test Email</label>
                <div className="input-wrap">
                  <span className="input-icon"><Mail size={15} /></span>
                  <input
                    id="email"
                    type="email"
                    className="input input-with-icon"
                    placeholder="you@gmail.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>
              <div>
                <label className="label" htmlFor="currentRole">Current Role / Student</label>
                <div className="input-wrap">
                  <span className="input-icon"><Briefcase size={15} /></span>
                  <input
                    id="currentRole"
                    className="input input-with-icon"
                    placeholder="e.g. Final-year B.Tech / SWE"
                    value={currentRole}
                    onChange={(e) => setCurrentRole(e.target.value)}
                  />
                </div>
              </div>
              <div>
                <label className="label" htmlFor="quickPitch">1-Sentence Shipped Highlight</label>
                <div className="input-wrap">
                  <span className="input-icon"><Zap size={15} /></span>
                  <input
                    id="quickPitch"
                    className="input input-with-icon"
                    placeholder="e.g. Built a UPI tool handling 50k rows/min"
                    value={quickPitch}
                    onChange={(e) => setQuickPitch(e.target.value)}
                  />
                </div>
              </div>
            </div>

            <div
              style={{
                marginTop: 18,
                padding: 16,
                borderRadius: 10,
                background: '#f8fafc',
                border: '1px solid var(--border)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 10,
                  gap: 8,
                  flexWrap: 'wrap',
                }}
              >
                <span className="label" style={{ margin: 0 }}>
                  Target Roles * (pick multiple or search niche roles)
                </span>
                <span
                  className="pill pill-accent"
                  style={{ fontFamily: 'var(--mono)', fontSize: 11 }}
                >
                  {targetRoles.length} selected
                </span>
              </div>

              {targetRoles.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
                  {targetRoles.map((role) => (
                    <span key={role} className="pill pill-selected">
                      {role}
                      <button
                        type="button"
                        aria-label={`Remove ${role}`}
                        onClick={() => removeTargetRole(role)}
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
              )}

              <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
                <div className="input-wrap" style={{ flex: 1 }}>
                  <span className="input-icon"><Search size={15} /></span>
                  <input
                    id="targetRoleSearch"
                    className="input input-with-icon"
                    style={{ background: '#ffffff' }}
                    placeholder="Search roles or type a niche role (e.g. GTM Engineer, DevRel, Rust)..."
                    value={roleSearch}
                    onChange={(e) => setRoleSearch(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        if (trimmedRoleQuery) {
                          addTargetRole(trimmedRoleQuery);
                          setRoleSearch('');
                        }
                      }
                    }}
                  />
                </div>
                {trimmedRoleQuery && !exactCatalogOrSelectedMatch && (
                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{ height: 40, whiteSpace: 'nowrap' }}
                    onClick={() => {
                      addTargetRole(trimmedRoleQuery);
                      setRoleSearch('');
                    }}
                  >
                    <Plus size={14} />
                    Add “{trimmedRoleQuery}”
                  </button>
                )}
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {visibleCatalogRoles.map((role) => {
                  const active = targetRoles.some((r) => r.toLowerCase() === role.toLowerCase());
                  return (
                    <button
                      key={role}
                      type="button"
                      onClick={() => (active ? removeTargetRole(role) : addTargetRole(role))}
                      className={`pill ${active ? 'pill-selected' : 'pill-neutral'}`}
                      style={{ cursor: 'pointer', background: active ? undefined : '#ffffff' }}
                    >
                      {active ? '✓ ' : '+ '}
                      {role}
                    </button>
                  );
                })}
                {!trimmedRoleQuery && (
                  <span style={{ fontSize: 11.5, color: 'var(--text-muted)', alignSelf: 'center', marginLeft: 4 }}>
                    +{ROLE_CATALOG.length - 12} more via search
                  </span>
                )}
                {trimmedRoleQuery && visibleCatalogRoles.length === 0 && (
                  <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    No preset match — press Enter or click “Add” above to attach this custom role.
                  </span>
                )}
              </div>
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

        <div className="card" style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          <div
            style={{
              padding: '16px 24px',
              background: 'linear-gradient(135deg, #f0fdfa 0%, #f8fafc 100%)',
              borderBottom: '1px solid var(--border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <FileText size={16} color="var(--accent)" />
              <h2 className="section-heading">Extracted Facts</h2>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span className={`pill ${totalExtractedCount > 0 ? 'pill-emerald' : 'pill-neutral'}`}>
                {totalExtractedCount > 0 && <CheckCircle2 size={12} />}
                {totalExtractedCount} {totalExtractedCount === 1 ? 'fact' : 'facts'} ready
              </span>
              <button
                type="button"
                className="btn btn-secondary"
                style={{ height: 28, padding: '0 9px', fontSize: 11.5 }}
                onClick={resetForNewPerson}
                title="Clear all extracted facts & form for a new person"
              >
                <RotateCcw size={12} />
                Refresh
              </button>
            </div>
          </div>

          <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14, flex: 1 }}>
            <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)' }}>
              Verified profile facts used to rank founders and ground every cold email sentence.
            </p>

            <FactGroup
              icon={<GraduationCap size={14} color="var(--accent)" />}
              title="Education & Alma Mater"
              placeholder="Add college (e.g. BITS Pilani)"
              items={extractedFacts.education}
              onAdd={(v) => addFact('education', v)}
              onRemove={(v) => removeFact('education', v)}
            />
            <FactGroup
              icon={<Building2 size={14} color="var(--accent)" />}
              title="Past Companies / Labs"
              placeholder="Add company (e.g. Razorpay)"
              items={extractedFacts.pastCompanies}
              onAdd={(v) => addFact('pastCompanies', v)}
              onRemove={(v) => removeFact('pastCompanies', v)}
            />
            <FactGroup
              icon={<Code2 size={14} color="var(--accent)" />}
              title="Technical & Domain Skills"
              placeholder="Add skill (e.g. TypeScript, LLMs)"
              items={extractedFacts.skills}
              onAdd={(v) => addFact('skills', v)}
              onRemove={(v) => removeFact('skills', v)}
            />
            <FactGroup
              icon={<Compass size={14} color="var(--accent)" />}
              title="Interests"
              placeholder="Add interest (e.g. Developer Tools)"
              items={extractedFacts.interests}
              onAdd={(v) => addFact('interests', v)}
              onRemove={(v) => removeFact('interests', v)}
            />

            <div style={{ paddingTop: 14, borderTop: '1px solid var(--border)' }}>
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
  icon,
  title,
  placeholder,
  items,
  onAdd,
  onRemove,
}: {
  icon: React.ReactNode;
  title: string;
  placeholder: string;
  items: string[];
  onAdd: (val: string) => void;
  onRemove: (val: string) => void;
}) {
  const [draft, setDraft] = useState('');

  return (
    <div className="fact-box">
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 8,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 600, color: 'var(--text-primary)' }}>
          {icon}
          <span>{title}</span>
        </div>
        <span
          style={{
            fontFamily: 'var(--mono)',
            fontSize: 11,
            fontWeight: 600,
            color: items.length > 0 ? 'var(--accent)' : 'var(--text-muted)',
          }}
        >
          {items.length}
        </span>
      </div>

      {items.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
          {items.map((item) => (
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
          ))}
        </div>
      )}

      <div style={{ display: 'flex', gap: 8 }}>
        <input
          className="input"
          style={{ height: 36, fontSize: 13, background: '#ffffff' }}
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
          style={{ height: 36, padding: '0 10px' }}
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
