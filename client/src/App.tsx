import { useCallback, useEffect, useState } from 'react';
import type { OutreachRecord, UserProfile } from '@proofr/shared';
import {
  api,
  getCachedOutreach,
  getCachedProfile,
  setCachedOutreach,
  setCachedProfile,
} from './api/client';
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
      if (res.records.length > 0) {
        setOutreachRecords(res.records);
        setCachedOutreach(res.records);
      } else {
        setOutreachRecords(getCachedOutreach());
      }
    } catch {
      setOutreachRecords(getCachedOutreach());
    }
  }, []);

  useEffect(() => {
    Promise.all([api.getProfile(), api.listOutreach()])
      .then(([profileRes, outreachRes]) => {
        const activeProfile = profileRes.profile ?? getCachedProfile();
        if (activeProfile) {
          setProfile(activeProfile);
          setCachedProfile(activeProfile);
          setStep('matches');
        }
        const activeOutreach =
          outreachRes.records.length > 0 ? outreachRes.records : getCachedOutreach();
        setOutreachRecords(activeOutreach);
        setCachedOutreach(activeOutreach);
      })
      .catch(() => {
        const cachedProfile = getCachedProfile();
        if (cachedProfile) {
          setProfile(cachedProfile);
          setStep('matches');
        }
        setOutreachRecords(getCachedOutreach());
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
            setOutreachRecords((prev) => {
              const next = [record, ...prev.filter((r) => r.id !== record.id)];
              setCachedOutreach(next);
              return next;
            });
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
