'use client';

import React, { useEffect, useState } from 'react';

interface UserAvatarProps {
  user?: { name?: string; avatarUrl?: string } | null;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<'xs' | 'sm' | 'md' | 'lg', string> = {
  xs: 'h-7 w-7 text-[12.5px]',
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-xs',
  lg: 'h-14 w-14 text-base',
};

const SIZE_PX: Record<'xs' | 'sm' | 'md' | 'lg', number> = {
  xs: 28,
  sm: 32,
  md: 40,
  lg: 56,
};

function optimizeAvatarUrl(raw: string, size: 'xs' | 'sm' | 'md' | 'lg'): string {
  if (!raw) return '';
  if ((size === 'xs' || size === 'sm') && raw.includes('lh3.googleusercontent.com') && raw.includes('=s96-c')) {
    return raw.replace('=s96-c', '=s64-c');
  }
  return raw;
}

export function getInitials(name?: string): string {
  const parts = (name || 'IE').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'IE';
  return parts
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export function UserAvatar({
  user,
  size = 'sm',
  className = '',
}: UserAvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const avatarUrl = user?.avatarUrl?.trim() || '';

  useEffect(() => {
    setImgFailed(false);
  }, [avatarUrl]);

  const sizeCls = SIZE_CLASSES[size];
  const sizePx = SIZE_PX[size];
  const optimizedSrc = optimizeAvatarUrl(avatarUrl, size);

  if (optimizedSrc && !imgFailed) {
    return (
      <span
        className={`relative inline-flex shrink-0 overflow-hidden rounded-full border border-[var(--border-specular)] bg-[var(--bg-subtle)] ${sizeCls} ${className}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={optimizedSrc}
          alt={user?.name || 'User avatar'}
          width={sizePx}
          height={sizePx}
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover"
        />
      </span>
    );
  }

  return (
    <span
      className={`pill-brand inline-flex shrink-0 items-center justify-center rounded-full font-semibold ${sizeCls} ${className}`}
    >
      {getInitials(user?.name)}
    </span>
  );
}

/**
 * Downscales a selected local image file to a compact JPEG data URI (max 180x180)
 * so it uploads cleanly within JSON limits and renders cleanly everywhere.
 */
export async function resizeAvatarFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Unsupported image format'));
      img.onload = () => {
        const maxDim = 180;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas unavailable'));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}
