'use client';

import { useRef, useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Delete02Icon, Image01Icon, Upload04Icon } from '@hugeicons/core-free-icons';
import { compressImageFile } from '@/lib/image-upload';

export function ImageUploadField({
  label,
  value,
  onChange,
  aspect = 'cover',
  hint = 'JPG, PNG, or WebP · compressed automatically',
}: {
  label: string;
  value: string;
  onChange: (dataUrl: string) => void;
  aspect?: 'cover' | 'thumb';
  hint?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleFile = async (file?: File | null) => {
    if (!file) return;
    setError('');
    setBusy(true);
    try {
      const compressed = await compressImageFile(file, {
        maxWidth: aspect === 'cover' ? 960 : 480,
        maxHeight: aspect === 'cover' ? 640 : 480,
        quality: 0.78,
      });
      onChange(compressed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not process image.');
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-1.5">
      <label className="block text-[13px] font-medium text-[#404040]">{label}</label>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/*"
        className="sr-only"
        onChange={(e) => handleFile(e.target.files?.[0])}
      />

      {value ? (
        <div className="flex items-center gap-3 rounded-2xl border border-black/[0.08] bg-[#FAFAFA] p-2.5">
          <div
            className={`shrink-0 overflow-hidden rounded-xl bg-[#EAEAEA] ${
              aspect === 'cover' ? 'h-16 w-24' : 'h-14 w-14'
            }`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={value} alt={label} className="h-full w-full object-cover" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[13px] font-medium text-[#111111] truncate">
              Image uploaded
            </p>
            <p className="text-[12px] text-[#6E6E73] truncate">{hint}</p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              disabled={busy}
              onClick={() => inputRef.current?.click()}
              className="piko-press h-8 px-3 rounded-full border border-black/[0.1] bg-white text-[12.5px] font-medium text-[#111111] hover:border-black/25 cursor-pointer"
            >
              {busy ? 'Saving...' : 'Replace'}
            </button>
            <button
              type="button"
              aria-label={`Remove ${label}`}
              onClick={() => onChange('')}
              className="piko-press h-8 w-8 rounded-full border border-black/[0.08] bg-white text-[#6E6E73] hover:text-[#FF0800] hover:border-[#FF0800]/30 flex items-center justify-center cursor-pointer"
            >
              <HugeiconsIcon icon={Delete02Icon} size={14} strokeWidth={1.9} />
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
          className="piko-press flex w-full items-center justify-between gap-3 rounded-2xl border border-dashed border-black/[0.16] bg-[#FAFAFA] px-4 py-3 text-left transition-[border-color,background-color] duration-150 hover:border-[#111111]/40 hover:bg-[#F5F5F7] cursor-pointer"
        >
          <span className="flex items-center gap-3 min-w-0">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white border border-black/[0.06] text-[#111111]">
              <HugeiconsIcon
                icon={busy ? Upload04Icon : Image01Icon}
                size={18}
                strokeWidth={1.8}
              />
            </span>
            <span className="min-w-0">
              <span className="block text-[13.5px] font-medium text-[#111111]">
                {busy ? 'Compressing image...' : `Upload ${label.toLowerCase()}`}
              </span>
              <span className="block text-[12px] text-[#6E6E73] truncate">{hint}</span>
            </span>
          </span>
          <span className="shrink-0 rounded-full bg-white border border-black/[0.08] px-3 py-1 text-[12px] font-medium text-[#111111]">
            Choose
          </span>
        </button>
      )}

      {error && <p className="text-[12px] text-[#FF0800]">{error}</p>}
    </div>
  );
}
