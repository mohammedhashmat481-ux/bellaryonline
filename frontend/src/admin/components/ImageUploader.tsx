import React, { useState } from 'react';
import { ArrowDown, ArrowUp, ImagePlus, Link2, Trash2 } from 'lucide-react';
import { adminApi, ApiError } from '../../lib/api';
import { useAdminToast } from './AdminUI';

export interface UploadedImageItem {
  url: string;
  alt?: string;
}

export const ImageUploader: React.FC<{
  images: UploadedImageItem[];
  onChange: (next: UploadedImageItem[]) => void;
  maxImages?: number;
}> = ({ images, onChange, maxImages = 8 }) => {
  const { toast } = useAdminToast();
  const [uploading, setUploading] = useState(false);
  const [urlInput, setUrlInput] = useState('');

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList).slice(0, Math.max(1, maxImages - images.length));
    setUploading(true);
    try {
      const urls = await adminApi.uploadImages(files);
      onChange([...images, ...urls.map((url) => ({ url }))]);
      toast(`Uploaded ${urls.length} image(s)`);
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Upload failed', 'error');
    } finally {
      setUploading(false);
    }
  };

  const addUrl = () => {
    const clean = urlInput.trim();
    if (!clean) return;
    onChange([...images, { url: clean }]);
    setUrlInput('');
  };

  const move = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= images.length) return;
    const copy = [...images];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    onChange(copy);
  };

  return (
    <div className="space-y-3">
      <label
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          handleFiles(e.dataTransfer.files);
        }}
        className="flex flex-col items-center justify-center gap-2 p-5 rounded-[12px] border-2 border-dashed border-[#2456E6]/40 bg-[#FAF8F5] hover:bg-[#2456E6]/5 text-center cursor-pointer transition-colors"
      >
        <ImagePlus size={24} className="text-[#2456E6]" />
        <div className="text-sm font-semibold text-[#14213D]">
          {uploading ? 'Uploading images...' : 'Click or drag & drop product photos here'}
        </div>
        <div className="text-xs text-[#5B6372]">JPEG, PNG, WebP or AVIF up to 5 MB each</div>
        <input
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp,image/avif"
          disabled={uploading}
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
      </label>

      <div className="flex gap-2">
        <div className="relative flex-1">
          <Link2 size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#5B6372]" />
          <input
            type="url"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="Or paste an image URL..."
            className="w-full min-h-[42px] pl-9 pr-3 rounded-[10px] border border-[#E5E1D8] bg-white text-sm focus:border-[#2456E6] focus:outline-none"
          />
        </div>
        <button
          type="button"
          onClick={addUrl}
          className="min-h-[42px] px-4 rounded-[10px] bg-[#14213D] text-white text-xs font-bold cursor-pointer"
        >
          Add URL
        </button>
      </div>

      {images.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
          {images.map((img, idx) => (
            <div
              key={`${img.url}-${idx}`}
              className="rounded-[10px] border border-[#E5E1D8] bg-white overflow-hidden flex flex-col"
            >
              <div className="relative aspect-square bg-[#F3EFE8]">
                <img src={img.url} alt={img.alt || 'Product'} className="w-full h-full object-cover" />
                {idx === 0 && (
                  <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded bg-[#14213D] text-[#F59E0B] text-[10px] font-extrabold">
                    Main
                  </span>
                )}
              </div>
              <div className="p-1.5 flex items-center justify-between border-t border-[#E5E1D8]">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => move(idx, -1)}
                    className="p-1.5 rounded hover:bg-[#FAF8F5] disabled:opacity-30 cursor-pointer"
                    title="Move up"
                  >
                    <ArrowUp size={14} />
                  </button>
                  <button
                    type="button"
                    disabled={idx === images.length - 1}
                    onClick={() => move(idx, 1)}
                    className="p-1.5 rounded hover:bg-[#FAF8F5] disabled:opacity-30 cursor-pointer"
                    title="Move down"
                  >
                    <ArrowDown size={14} />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => onChange(images.filter((_, i) => i !== idx))}
                  className="p-1.5 rounded hover:bg-[#C62828]/10 text-[#C62828] cursor-pointer"
                  title="Remove image"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
