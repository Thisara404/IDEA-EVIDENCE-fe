'use client';

import {
  GraduationCap,
  LogOut,
  Sliders,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import React from 'react';
import { useAuth } from '../context/AuthContext';

export function Navbar() {
  const { user, experienceMode, toggleExperienceMode, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-100 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <div className="flex items-center gap-6">
          <Link href={user ? '/dashboard' : '/'} className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-900 text-xs font-bold text-white">
              IE
            </div>
            <span className="text-sm font-bold tracking-tight text-slate-900">
              IdeaEvidence
            </span>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
              Free MVP
            </span>
          </Link>

          {user && (
            <nav className="hidden items-center gap-1 md:flex">
              <Link
                href="/dashboard"
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  pathname === '/dashboard'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                Workspace
              </Link>
              <Link
                href="/admin/methodology"
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  pathname?.startsWith('/admin')
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                Journey & Methodology Admin
              </Link>
            </nav>
          )}
        </div>

        <div className="flex items-center gap-3">
          {user ? (
            <>
              <div
                className="flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-[11px]"
                title="Switch between Guided Beginner Mode and Advanced Mode anytime without data loss"
              >
                <button
                  type="button"
                  onClick={() => toggleExperienceMode('beginner')}
                  className={`flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition ${
                    experienceMode === 'beginner'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <GraduationCap className="h-3 w-3" />
                  <span>Guided</span>
                </button>
                <button
                  type="button"
                  onClick={() => toggleExperienceMode('advanced')}
                  className={`flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition ${
                    experienceMode === 'advanced'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Sliders className="h-3 w-3" />
                  <span>Advanced</span>
                </button>
              </div>

              <span className="hidden text-xs font-medium text-slate-600 sm:inline">
                {user.name}
              </span>

              <button
                type="button"
                onClick={handleLogout}
                className="flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-50 hover:text-slate-900"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/login"
                className="rounded-lg px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
              >
                Sign in
              </Link>
              <Link
                href="/login"
                className="rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
              >
                Get started free
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
