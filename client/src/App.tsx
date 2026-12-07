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
import { AboutPage } from './pages/AboutPage';
import { BackgroundPage } from './pages/BackgroundPage';
import { MatchesPage } from './pages/MatchesPage';
import { FounderProfilePage } from './pages/FounderProfilePage';
import { ReviewSendPage } from './pages/ReviewSendPage';
import { OutreachTrackerPage } from './pages/OutreachTrackerPage';

export function App() {
  const [profile, setProfile] = useState<UserProfile | null>(() => getCachedProfile());
  const [step, setStep] = useState<AppStep>(() => (getCachedProfile() ? 'matches' : 'about'));
  const [selectedFounderId, setSelectedFounderId] = useState<string | null>(null);
  const [outreachRecords, setOutreachRecords] = useState<OutreachRecord[]>(() =>
    getCachedOutreach(),
  );

  const refreshOutreach = useCallback(async () => {
    setOutreachRecords(getCachedOutreach());
    try {
      const res = await api.listOutreach();
      if (res.records.length > 0) {
        setOutreachRecords(res.records);
        setCachedOutreach(res.records);
      }
    } catch {
      // Cached localStorage records remain active
    }
  }, []);

  // Non-blocking background sync with server (never delays first paint)
  useEffect(() => {
    let active = true;
    Promise.all([api.getProfile(), api.listOutreach()])
      .then(([profileRes, outreachRes]) => {
        if (!active) return;
        if (profileRes.profile && !getCachedProfile()) {
          setProfile(profileRes.profile);
          setCachedProfile(profileRes.profile);
          setStep('matches');
        }
        if (outreachRes.records.length > 0 && getCachedOutreach().length === 0) {
          setOutreachRecords(outreachRes.records);
          setCachedOutreach(outreachRes.records);
        }
      })
      .catch(() => {
        // Silent background sync failure; localStorage cache is already rendered
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <Layout
      currentStep={step}
      onSelectStep={setStep}
      hasProfile={Boolean(profile)}
      hasSelectedFounder={Boolean(selectedFounderId)}
      outreachCount={outreachRecords.length}
    >
      {step === 'about' && (
        <AboutPage
          hasProfile={Boolean(profile)}
          onStartBackground={() => setStep('background')}
          onGoToMatches={() => setStep('matches')}
        />
      )}

      {step === 'background' && (
        <BackgroundPage
          initialProfile={profile}
          onSaved={(savedProfile) => {
            setProfile(savedProfile);
            setStep('matches');
          }}
          onReset={() => {
            setProfile(null);
            setSelectedFounderId(null);
          }}
        />
      )}

      {step === 'matches' && (
        <MatchesPage
          onEditBackground={() => setStep('background')}
          onSelectProfile={(id) => {
            setSelectedFounderId(id);
            setStep('profile');
          }}
          onDirectDraft={(id) => {
            setSelectedFounderId(id);
            setStep('review');
          }}
        />
      )}

      {step === 'profile' && selectedFounderId && (
        <FounderProfilePage
          founderId={selectedFounderId}
          onBack={() => setStep('matches')}
          onDraftEmail={(id) => {
            setSelectedFounderId(id);
            setStep('review');
          }}
        />
      )}

      {step === 'review' && selectedFounderId && (
        <ReviewSendPage
          founderId={selectedFounderId}
          defaultTestEmail={profile?.email ?? ''}
          onBackToProfile={() => setStep('profile')}
          onSentOrSaved={(record) => {
            setOutreachRecords((prev) => {
              const next = [record, ...prev.filter((r) => r.id !== record.id)];
              setCachedOutreach(next);
              return next;
            });
            setStep('tracker');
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
