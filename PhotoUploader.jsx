import React, { useRef, useState } from 'react';
import { Upload, X, Link2, Image as ImageIcon, Loader2 } from 'lucide-react';

function compressImage(file, maxWidth = 960, quality = 0.72) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new window.Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let { width, height } = img;
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = reject;
      img.src = event.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function PhotoUploader({
  label = 'Foto',
  value = '',
  onChange,
  compact = false,
  helperText = 'Upload langsung dari galeri HP/Laptop (otomatis dikompresi agar ringan) atau tempel URL gambar.',
}) {
  const fileRef = useRef(null);
  const [processing, setProcessing] = useState(false);
  const [showUrlInput, setShowUrlInput] = useState(false);

  async function handleFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setProcessing(true);
    try {
      const compressed = await compressImage(file, 960, 0.72);
      onChange(compressed);
    } catch {
      alert('Gagal memproses gambar. Pastikan file berupa JPG/PNG/WebP.');
    } finally {
      setProcessing(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  return (
    <div className="space-y-2">
      {label && (
        <label className="block text-xs font-bold text-slate-700">{label}</label>
      )}

      <div className="flex flex-wrap items-center gap-3">
        {value ? (
          <div className="relative group">
            <img
              src={value}
              alt="Preview"
              className={`${
                compact ? 'w-16 h-16 rounded-xl' : 'w-28 h-20 rounded-xl'
              } object-cover border border-slate-200 bg-slate-100`}
            />
            <button
              type="button"
              onClick={() => onChange('')}
              title="Hapus foto"
              className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-red-600 text-white flex items-center justify-center shadow hover:bg-red-700"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <div
            className={`${
              compact ? 'w-16 h-16' : 'w-28 h-20'
            } rounded-xl border border-dashed border-slate-300 bg-slate-50 flex items-center justify-center text-slate-400`}
          >
            <ImageIcon className="w-5 h-5" />
          </div>
        )}

        <div className="flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={processing}
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0F4C28] text-white text-xs font-semibold hover:bg-[#168A45] transition disabled:opacity-60"
            >
              {processing ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Upload className="w-3.5 h-3.5" />
              )}
              {processing ? 'Memproses...' : value ? 'Ganti Foto' : 'Upload dari HP/Laptop'}
            </button>

            <button
              type="button"
              onClick={() => setShowUrlInput(!showUrlInput)}
              className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg border border-slate-300 text-slate-700 text-xs font-medium hover:bg-slate-50"
            >
              <Link2 className="w-3.5 h-3.5" />
              URL
            </button>
          </div>

          {!compact && (
            <p className="text-[11px] text-slate-500">{helperText}</p>
          )}
        </div>

        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          onChange={handleFile}
          className="hidden"
        />
      </div>

      {showUrlInput && (
        <input
          type="url"
          value={value.startsWith('data:') ? '' : value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="https://contoh.com/foto.jpg"
          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-[#168A45]"
        />
      )}
    </div>
  );
}
