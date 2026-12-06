import { useCallback, useEffect, useState } from 'react';
import type { OutreachRecord, UserProfile } from '@proofr/shared';
import { api } from './api/client';
import { Layout, type AppStep } from './components/Layout';
import { BackgroundPage } from './pages/BackgroundPage';
import { MatchesPage } from './pages/MatchesPage';
import { FounderProfilePage } from './pages/FounderProfilePage';
import { ReviewSendPage } from './pages/ReviewSendPage';
import { OutreachTrackerPage } from './pages/OutreachTrackerPage';

export function App() {
  const [step, setStep] = useState<AppStep>('background');
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [selectedFounderId, setSelectedFounderId] = useState<string | null>(null);
  const [outreachRecords, setOutreachRecords] = useState<OutreachRecord[]>([]);
  const [booting, setBooting] = useState(true);

  const refreshOutreach = useCallback(async () => {
    try {
      const res = await api.listOutreach();
      setOutreachRecords(res.records);
    } catch {
      // Ignore refresh error on initial empty state
    }
  }, []);

  useEffect(() => {
    Promise.all([api.getProfile(), api.listOutreach()])
      .then(([profileRes, outreachRes]) => {
        if (profileRes.profile) {
          setProfile(profileRes.profile);
          setStep('matches');
        }
        setOutreachRecords(outreachRes.records);
      })
      .catch(() => {
        // Initial boot with empty state is fine
      })
      .finally(() => setBooting(false));
  }, []);

  if (booting) {
    return (
      <div className="container" style={{ paddingTop: 64 }}>
        <div className="card muted">Loading FounderReach India...</div>
      </div>
    );
  }

  return (
    <Layout
      currentStep={step}
      onSelectStep={setStep}
      hasProfile={Boolean(profile)}
      hasSelectedFounder={Boolean(selectedFounderId)}
      outreachCount={outreachRecords.length}
    >
      {step === 'background' && (
        <BackgroundPage
          initialProfile={profile}
          onSaved={(saved) => {
            setProfile(saved);
            setStep('matches');
          }}
        />
      )}

      {step === 'matches' && profile && (
        <MatchesPage
          onEditBackground={() => setStep('background')}
          onSelectProfile={(founderId) => {
            setSelectedFounderId(founderId);
            setStep('profile');
          }}
          onDirectDraft={(founderId) => {
            setSelectedFounderId(founderId);
            setStep('review');
          }}
        />
      )}

      {step === 'profile' && selectedFounderId && (
        <FounderProfilePage
          founderId={selectedFounderId}
          onBack={() => setStep('matches')}
          onDraftEmail={(founderId) => {
            setSelectedFounderId(founderId);
            setStep('review');
          }}
        />
      )}

      {step === 'review' && selectedFounderId && profile && (
        <ReviewSendPage
          founderId={selectedFounderId}
          defaultTestEmail={profile.email}
          onBackToProfile={() => setStep('profile')}
          onSentOrSaved={(record) => {
            setOutreachRecords((prev) => [record, ...prev.filter((r) => r.id !== record.id)]);
          }}
        />
      )}

      {step === 'tracker' && (
        <OutreachTrackerPage
          records={outreachRecords}
          onRefresh={() => void refreshOutreach()}
          onGoToMatches={() => setStep(profile ? 'matches' : 'background')}
        />
      )}
    </Layout>
  );
}

export default App;
