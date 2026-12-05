'use client';

import { Camera, LogOut, Monitor, Moon, Sun, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import React, { useEffect, useRef, useState } from 'react';
import { useAppShell } from '../../context/AppShellContext';
import { useAuth } from '../../context/AuthContext';
import { ThemePreference, useTheme } from '../../context/ThemeContext';
import { api } from '../../lib/api';
import { getVerdict } from '../../lib/score-utils';
import {
  validatePersonName,
  validatePhoneOptional,
  validateUrlOptional,
} from '../../lib/validation';
import { resizeAvatarFile, UserAvatar } from '../profile/UserAvatar';
import { PrismSelect } from '../ui/PrismSelect';
import { SegmentedControl } from '../ui/SegmentedControl';
import { useToast } from '../ui/ToastProvider';

const EXPERIENCE_OPTIONS = [
  { value: 'First-time founder', label: 'First-time founder (< 1 yr)' },
  { value: '1-3 years', label: '1–3 years building / operating' },
  { value: '3-7 years', label: '3–7 years industry experience' },
  { value: '7+ years', label: '7+ years senior / repeat founder' },
];

interface SettingsTabProps {
  initialSection?: 'profile' | 'archived' | 'appearance';
}

export function SettingsTab({
  initialSection = 'profile',
}: SettingsTabProps) {
  const { user, profile, refreshProfile, logout } = useAuth();
  const { archivedProjects, refreshProjects } = useAppShell();
  const { preference, setPreference } = useTheme();
  const { showToast } = useToast();
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [section, setSection] = useState<'profile' | 'archived' | 'appearance'>(
    initialSection,
  );
  const [name, setName] = useState(user?.name || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || '');
  const [phoneNumber, setPhoneNumber] = useState(profile?.phoneNumber || '');
  const [address, setAddress] = useState(profile?.address || '');
  const [careerRole, setCareerRole] = useState(profile?.careerRole || '');
  const [company, setCompany] = useState(profile?.company || '');
  const [domain, setDomain] = useState(
    profile?.domain || profile?.industryBackground || '',
  );
  const [yearsExperience, setYearsExperience] = useState(
    profile?.yearsExperience || '1-3 years',
  );
  const [educationBackground, setEducationBackground] = useState(
    profile?.educationBackground || '',
  );
  const [pastProjects, setPastProjects] = useState(profile?.pastProjects || '');
  const [linkedinOrWebsite, setLinkedinOrWebsite] = useState(
    profile?.linkedinOrWebsite || '',
  );
  const [saving, setSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    setSection(initialSection);
  }, [initialSection]);

  useEffect(() => {
    if (!user) return;
    setName(user.name || '');
    setAvatarUrl(user.avatarUrl || '');
  }, [user]);

  useEffect(() => {
    if (!profile) return;
    setPhoneNumber(profile.phoneNumber || '');
    setAddress(profile.address || '');
    setCareerRole(profile.careerRole || '');
    setCompany(profile.company || '');
    setDomain(profile.domain || profile.industryBackground || '');
    setYearsExperience(profile.yearsExperience || '1-3 years');
    setEducationBackground(profile.educationBackground || '');
    setPastProjects(profile.pastProjects || '');
    setLinkedinOrWebsite(profile.linkedinOrWebsite || '');
  }, [profile]);

  const completionPct = profile?.profileCompletionPercent ?? 0;

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUri = await resizeAvatarFile(file);
      setAvatarUrl(dataUri);
      showToast('Photo loaded — click Save Profile to apply', 'brand');
    } catch (err: any) {
      showToast(err.message || 'Could not read photo', 'risk');
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    const nameCheck = validatePersonName(name);
    if (!nameCheck.valid && nameCheck.error) errs.name = nameCheck.error;
    const phoneCheck = validatePhoneOptional(phoneNumber);
    if (!phoneCheck.valid && phoneCheck.error) errs.phone = phoneCheck.error;
    const urlCheck = validateUrlOptional(linkedinOrWebsite);
    if (!urlCheck.valid && urlCheck.error) errs.url = urlCheck.error;

    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      showToast('Please fix the highlighted profile fields.', 'risk');
      return;
    }
    setFieldErrors({});
    setSaving(true);
    try {
      await api.auth.updateProfile({
        name: name.trim(),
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
      showToast('Profile settings saved', 'verified');
    } catch (err: any) {
      showToast(err.message || 'Could not update profile', 'risk');
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = () => {
    logout();
    showToast('Signed out', 'brand');
    router.push('/dashboard');
  };

  const handleRestoreWorkspace = async (project: any) => {
    try {
      await api.projects.update(project._id, { status: 'active' });
      await refreshProjects();
      showToast(`Restored "${project.title}"`, 'verified');
    } catch (err: any) {
      showToast(err.message || 'Could not restore workspace', 'risk');
    }
  };

  return (
    <div className="max-w-3xl space-y-5">
      <SegmentedControl
        value={section}
        onChange={setSection}
        options={[
          { value: 'profile', label: 'Profile' },
          {
            value: 'archived',
            label: `Archived Workspaces (${archivedProjects.length})`,
          },
          { value: 'appearance', label: 'Appearance' },
        ]}
      />

      {section === 'profile' && (
        <form
          onSubmit={handleSaveProfile}
          noValidate
          className="prism-card space-y-5 rounded-3xl p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-def pb-5">
            <div className="flex items-center gap-3.5">
              <UserAvatar
                user={{ name: name || user?.name, avatarUrl }}
                size="lg"
              />
              <div>
                <h2 className="text-base font-semibold text-pri">{user?.name}</h2>
                <p className="text-xs text-mut">{user?.email}</p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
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
                    className="btn-ghost inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1 text-[12.5px] font-semibold"
                  >
                    <Camera className="h-3 w-3" />
                    <span>Upload Photo</span>
                  </button>
                  {avatarUrl && (
                    <button
                      type="button"
                      onClick={() => setAvatarUrl('')}
                      className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-mut hover:text-pri"
                    >
                      <Trash2 className="h-3 w-3" />
                      <span>Remove</span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="w-full sm:w-44">
              <div className="mb-1 flex items-center justify-between text-[12.5px] font-semibold">
                <span className="text-mut">Profile Complete</span>
                <span className="tabular-nums text-pri">{completionPct}%</span>
              </div>
              <div className="subtle-bg h-1.5 w-full overflow-hidden rounded-full">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${completionPct}%`,
                    background:
                      completionPct >= 80
                        ? 'var(--verified-solid)'
                        : 'var(--brand-solid)',
                  }}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-sec">
                Current Career / Role
              </label>
              <input
                type="text"
                value={careerRole}
                onChange={(e) => setCareerRole(e.target.value)}
                placeholder="e.g., Founder & Product Builder"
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
                placeholder="e.g., YourLab"
                className="input-field w-full rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-sec">
                Primary Domain / Industry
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
                ariaLabel="Experience level"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-sec">
                Address / Location
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="e.g., Colombo, Sri Lanka"
                className="input-field w-full rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-sec">
                Education Background
              </label>
              <input
                type="text"
                value={educationBackground}
                onChange={(e) => setEducationBackground(e.target.value)}
                placeholder="e.g., BSc Computer Science, MBA"
                className="input-field w-full rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-sec">
              Past Projects / Ventures Built
            </label>
            <textarea
              rows={2}
              value={pastProjects}
              onChange={(e) => setPastProjects(e.target.value)}
              placeholder="List previous products, startups, or major projects..."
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

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-def pt-4">
            <button
              type="button"
              onClick={handleSignOut}
              className="btn-ghost inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold"
              style={{ color: 'var(--risk-fg)' }}
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Log Out</span>
            </button>

            <button
              type="submit"
              disabled={saving}
              className="btn-brand rounded-xl px-5 py-2 text-xs font-semibold"
            >
              {saving ? 'Saving...' : 'Save Profile'}
            </button>
          </div>
        </form>
      )}

      {section === 'archived' && (
        <div className="space-y-3">
          {archivedProjects.length === 0 ? (
            <div className="prism-card rounded-3xl p-8 text-center text-xs text-mut">
              No archived workspaces right now.
            </div>
          ) : (
            archivedProjects.map((ap) => {
              const score = ap.metrics?.scorePercent ?? 45;
              const v = getVerdict(score);
              return (
                <div
                  key={ap._id}
                  className="prism-card flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5"
                >
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`tabular-nums rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${v.pill}`}
                      >
                        Score {score}%
                      </span>
                      <span className="text-[12.5px] text-mut">
                        Archived{' '}
                        {ap.updatedAt
                          ? new Date(ap.updatedAt).toLocaleDateString()
                          : 'Recently'}
                      </span>
                    </div>
                    <h3 className="text-sm font-semibold text-pri">{ap.title}</h3>
                    <p className="text-xs text-sec">{ap.shortSummary}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRestoreWorkspace(ap)}
                    className="btn-brand shrink-0 rounded-xl px-4 py-2 text-xs font-semibold"
                  >
                    Restore Workspace
                  </button>
                </div>
              );
            })
          )}
        </div>
      )}

      {section === 'appearance' && (
        <div className="prism-card space-y-4 rounded-3xl p-6">
          <div>
            <h2 className="text-base font-semibold text-pri">
              Appearance &amp; Theme
            </h2>
            <p className="mt-0.5 text-xs text-sec">
              Follows your device theme automatically for new visitors, or pick Dark / Light manually
            </p>
          </div>

          <SegmentedControl
            value={preference}
            onChange={(val) => {
              const nextPref = val as ThemePreference;
              setPreference(nextPref);
              showToast(
                nextPref === 'system'
                  ? 'Theme set to follow your device'
                  : `Switched to ${nextPref === 'dark' ? 'Dark' : 'Light'} Mode`,
                'brand',
              );
            }}
            options={[
              {
                value: 'system',
                label: 'System (Default)',
                icon: <Monitor className="h-3.5 w-3.5" />,
              },
              {
                value: 'dark',
                label: 'Dark Mode',
                icon: <Moon className="h-3.5 w-3.5" />,
              },
              {
                value: 'light',
                label: 'Light Mode',
                icon: <Sun className="h-3.5 w-3.5" />,
              },
            ]}
          />
        </div>
      )}
    </div>
  );
}
