import React, { useRef, useState } from 'react';
import { Upload } from 'lucide-react';
import { apiFetch } from '../../lib/api';

interface ImageUploadButtonProps {
  folder: 'logos' | 'hero' | 'categories' | 'products';
  variant?: 'desktop' | 'mobile';
  label?: string;
  onUploaded: (url: string) => void;
  className?: string;
}

export function ImageUploadButton({
  folder,
  variant,
  label = 'ছবি আপলোড করুন',
  onUploaded,
  className = '',
}: ImageUploadButtonProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);

    if (file.size > 5 * 1024 * 1024) {
      setError('ফাইলের আকার সর্বোচ্চ ৫ মেগাবাইট হতে পারবে');
      return;
    }

    const formData = new FormData();
    formData.append('folder', folder);
    if (variant) formData.append('variant', variant);
    formData.append('file', file);

    setUploading(true);
    try {
      const res = await apiFetch<{ url: string }>('/api/admin/upload', {
        method: 'POST',
        body: formData,
      });
      onUploaded(res.url);
    } catch (err: any) {
      setError(err.message || 'আপলোড ব্যর্থ হয়েছে');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="inline-flex flex-col items-start gap-1">
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        onChange={handleFile}
        className="hidden"
      />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={uploading}
        className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-[#EFF3FA] hover:border-[#173568] text-xs sm:text-sm font-semibold text-[#173568] transition-colors disabled:opacity-60 ${className}`}
      >
        <Upload className="w-4 h-4" />
        <span>{uploading ? 'আপলোড হচ্ছে...' : label}</span>
      </button>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
