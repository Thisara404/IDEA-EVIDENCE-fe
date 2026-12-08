'use client';

import { Camera, CheckCircle2, X } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { useAppShell } from '../../context/AppShellContext';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import {
  validatePersonName,
  validatePhoneOptional,
  validateUrlOptional,
} from '../../lib/validation';
import { PrismSelect } from '../ui/PrismSelect';
import { useToast } from '../ui/ToastProvider';
import { resizeAvatarFile, UserAvatar } from './UserAvatar';

const EXPERIENCE_OPTIONS = [
  { value: 'First-time founder', label: 'First-time founder (< 1 yr)' },
  { value: '1-3 years', label: '1–3 years building / operating' },
  { value: '3-7 years', label: '3–7 years industry experience' },
  { value: '7+ years', label: '7+ years senior / repeat founder' },
];

export function ProfileCompletionModal() {
  const { user, profile, refreshProfile } = useAuth();
  const { profileCompletionOpen, closeProfileCompletion } = useAppShell();
  const { showToast } = useToast();
  const wasOpenRef = useRef(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [step, setStep] = useState<1 | 2>(1);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [address, setAddress] = useState('');

  const [careerRole, setCareerRole] = useState('');
  const [company, setCompany] = useState('');
  const [domain, setDomain] = useState('');
  const [yearsExperience, setYearsExperience] = useState('1-3 years');
  const [educationBackground, setEducationBackground] = useState('');
  const [pastProjects, setPastProjects] = useState('');
  const [linkedinOrWebsite, setLinkedinOrWebsite] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // Populate fields ONLY on false -> true modal open transition so background user/profile refreshes never reset Step 2 -> Step 1
  useEffect(() => {
    if (!profileCompletionOpen) {
      wasOpenRef.current = false;
      return;
    }
    if (wasOpenRef.current || !user) return;
    wasOpenRef.current = true;
    setStep(1);
    setFieldErrors({});
    setName(user.name || '');
    setAvatarUrl(user.avatarUrl || '');
    setPhoneNumber(profile?.phoneNumber || '');
    setAddress(profile?.address || '');
    setCareerRole(profile?.careerRole || '');
    setCompany(profile?.company || '');
    setDomain(profile?.domain || profile?.industryBackground || '');
    setYearsExperience(profile?.yearsExperience || '1-3 years');
    setEducationBackground(profile?.educationBackground || '');
    setPastProjects(profile?.pastProjects || '');
    setLinkedinOrWebsite(profile?.linkedinOrWebsite || '');
  }, [profileCompletionOpen, user, profile]);

  useEffect(() => {
    if (!profileCompletionOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeProfileCompletion();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [profileCompletionOpen, closeProfileCompletion]);

  if (!profileCompletionOpen || !user) return null;

  const filledCount = [
    name,
    avatarUrl,
    phoneNumber,
    address,
    careerRole,
    company,
    domain,
    educationBackground,
    pastProjects,
  ].filter((v) => v.trim().length > 0).length;
  const livePercent = Math.round((filledCount / 9) * 100);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUri = await resizeAvatarFile(file);
      setAvatarUrl(dataUri);
      showToast('Profile photo ready', 'verified');
    } catch (err: any) {
      showToast(err.message || 'Could not process image', 'risk');
    }
  };

  const handleSkipForNow = async () => {
    try {
      await api.auth.updateProfile({ profilePromptDismissed: true });
      await refreshProfile();
    } catch {
      // ignore dismiss error
    }
    closeProfileCompletion();
  };

  const handleAdvanceToStep2 = (e?: React.SyntheticEvent) => {
    e?.preventDefault();
    const errs: Record<string, string> = {};
    const nameCheck = validatePersonName(name);
    if (!nameCheck.valid && nameCheck.error) errs.name = nameCheck.error;
    const phoneCheck = validatePhoneOptional(phoneNumber);
    if (!phoneCheck.valid && phoneCheck.error) errs.phone = phoneCheck.error;

    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      return;
    }
    setFieldErrors({});
    setStep(2);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (step === 1) {
      handleAdvanceToStep2();
      return;
    }
    const errs: Record<string, string> = {};
    const nameCheck = validatePersonName(name);
    if (!nameCheck.valid && nameCheck.error) errs.name = nameCheck.error;
    const phoneCheck = validatePhoneOptional(phoneNumber);
    if (!phoneCheck.valid && phoneCheck.error) errs.phone = phoneCheck.error;
    const urlCheck = validateUrlOptional(linkedinOrWebsite);
    if (!urlCheck.valid && urlCheck.error) errs.url = urlCheck.error;

    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      setStep(errs.name || errs.phone ? 1 : 2);
      return;
    }
    setFieldErrors({});
    setSaving(true);
    try {
      await api.auth.updateProfile({
        name: name.trim() || user.name,
        avatarUrl: avatarUrl.trim(),
        phoneNumber: phoneNumber.trim(),
        address: address.trim(),
        careerRole: careerRole.trim(),
        company: company.trim(),
        domain: domain.trim(),
        industryBackground: domain.trim() || careerRole.trim(),
        yearsExperience,
        educationBackground: educationBackground.trim(),
        pastProjects: pastProjects.trim(),
        linkedinOrWebsite: linkedinOrWebsite.trim(),
        profileCompleted: true,
        profilePromptDismissed: true,
      });
      await refreshProfile();
      showToast('Founder profile saved & completed!', 'verified');
      closeProfileCompletion();
    } catch (err: any) {
      showToast(err.message || 'Could not save founder profile', 'risk');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
      <div
        className="fixed inset-0 bg-black/60"
        onClick={handleSkipForNow}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label="Complete Founder Profile"
        className="prism-card animate-in relative z-10 max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-t-2xl p-6 shadow-2xl sm:rounded-2xl sm:p-7"
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <span className="text-[13px] font-medium text-mut">
              Step {step} of 2 · Founder profile
            </span>
            <h2 className="mt-1 text-lg font-semibold text-pri sm:text-xl">
              Tell us about your background
            </h2>
            <p className="mt-0.5 text-xs text-sec">
              Helps IdeaEvidence tailor Founder Fit scoring and validation advice to your domain.
            </p>
          </div>
          <button
            type="button"
            onClick={handleSkipForNow}
            className="rounded-lg p-1.5 text-mut transition hover:bg-white/10 hover:text-pri"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Completion progress bar */}
        <div className="mb-5">
          <div className="mb-1 flex items-center justify-between text-[12.5px] font-semibold">
            <span className="text-mut">Profile Completeness</span>
            <span className="tabular-nums text-pri">{livePercent}%</span>
          </div>
          <div className="subtle-bg h-1.5 w-full overflow-hidden rounded-full">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${livePercent}%`,
                background:
                  'var(--brand-solid)',
              }}
            />
          </div>
        </div>

        <form onSubmit={handleSaveProfile} noValidate className="space-y-4">
          {step === 1 ? (
            <>
              <div className="subtle-bg flex flex-wrap items-center gap-4 rounded-2xl border border-def p-4">
                <UserAvatar
                  user={{ name: name || user.name, avatarUrl }}
                  size="lg"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-pri">Profile Picture</p>
                  <p className="mt-0.5 text-[12.5px] text-mut">
                    Upload a headshot or use your synced Google photo.
                  </p>
                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="btn-ghost inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold"
                    >
                      <Camera className="h-3.5 w-3.5" />
                      <span>Upload Photo</span>
                    </button>
                    {avatarUrl && (
                      <button
                        type="button"
                        onClick={() => setAvatarUrl('')}
                        className="text-[12.5px] font-semibold text-mut hover:text-pri"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-sec">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (fieldErrors.name) setFieldErrors((p) => ({ ...p, name: '' }));
                    }}
                    placeholder="Alex Founder"
                    className="input-field w-full rounded-xl px-3.5 py-2.5 text-sm"
                  />
                  {fieldErrors.name && (
                    <p className="mt-1 text-[11.5px] font-medium" style={{ color: 'var(--risk-fg)' }}>
                      {fieldErrors.name}
                    </p>
                  )}
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-sec">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={phoneNumber}
                    onChange={(e) => {
                      setPhoneNumber(e.target.value);
                      if (fieldErrors.phone) setFieldErrors((p) => ({ ...p, phone: '' }));
                    }}
                    placeholder="+1 555 234 5678"
                    className="input-field w-full rounded-xl px-3.5 py-2.5 text-sm"
                  />
                  {fieldErrors.phone && (
                    <p className="mt-1 text-[11.5px] font-medium" style={{ color: 'var(--risk-fg)' }}>
                      {fieldErrors.phone}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-sec">
                  Address / City &amp; Country
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="e.g., Austin, TX · USA or Colombo, Sri Lanka"
                  className="input-field w-full rounded-xl px-3.5 py-2.5 text-sm"
                />
              </div>
            </>
          ) : (
            <>
              <div className="grid gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-sec">
                    Current Career / Role
                  </label>
                  <input
                    type="text"
                    value={careerRole}
                    onChange={(e) => setCareerRole(e.target.value)}
                    placeholder="e.g., Product Manager / Software Engineer"
                    className="input-field w-full rounded-xl px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-sec">
                    Company / Organization
                  </label>
                  <input
                    type="text"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="e.g., Acme Labs or Independent"
                    className="input-field w-full rounded-xl px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div className="grid gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-sec">
                    Primary Industry / Domain
                  </label>
                  <input
                    type="text"
                    value={domain}
                    onChange={(e) => setDomain(e.target.value)}
                    placeholder="e.g., B2B SaaS, FinTech, HealthTech"
                    className="input-field w-full rounded-xl px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-sec">
                    Experience Level
                  </label>
                  <PrismSelect
                    value={yearsExperience}
                    onChange={setYearsExperience}
                    options={EXPERIENCE_OPTIONS}
                    ariaLabel="Years of experience"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-sec">
                  Education Background
                </label>
                <input
                  type="text"
                  value={educationBackground}
                  onChange={(e) => setEducationBackground(e.target.value)}
                  placeholder="e.g., BSc Computer Science, MBA, Self-taught"
                  className="input-field w-full rounded-xl px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-sec">
                  Past Projects / Startups Built
                </label>
                <textarea
                  rows={2}
                  value={pastProjects}
                  onChange={(e) => setPastProjects(e.target.value)}
                  placeholder="Brief summary of products, side-projects, or research you've shipped..."
                  className="input-field w-full rounded-xl p-3 text-sm"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-sec">
                  LinkedIn or Portfolio URL
                </label>
                <input
                  type="url"
                  value={linkedinOrWebsite}
                  onChange={(e) => {
                    setLinkedinOrWebsite(e.target.value);
                    if (fieldErrors.url) setFieldErrors((p) => ({ ...p, url: '' }));
                  }}
                  placeholder="https://linkedin.com/in/..."
                  className="input-field w-full rounded-xl px-3.5 py-2.5 text-sm"
                />
                {fieldErrors.url && (
                  <p className="mt-1 text-[11.5px] font-medium" style={{ color: 'var(--risk-fg)' }}>
                    {fieldErrors.url}
                  </p>
                )}
              </div>
            </>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-def pt-4">
            <button
              type="button"
              onClick={handleSkipForNow}
              className="text-xs font-semibold text-mut transition hover:text-pri"
            >
              Skip for now
            </button>

            <div className="flex items-center gap-2">
              {step === 2 && (
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="btn-ghost rounded-xl px-4 py-2 text-xs font-semibold"
                >
                  Back
                </button>
              )}

              {step === 1 ? (
                <button
                  key="profile-step1-continue"
                  type="button"
                  onClick={handleAdvanceToStep2}
                  className="btn-brand rounded-xl px-5 py-2 text-xs font-semibold"
                >
                  Continue →
                </button>
              ) : (
                <button
                  key="profile-step2-submit"
                  type="submit"
                  disabled={saving}
                  className="btn-brand inline-flex items-center gap-1.5 rounded-xl px-5 py-2 text-xs font-semibold disabled:opacity-60"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>{saving ? 'Saving...' : 'Complete Profile'}</span>
                </button>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
