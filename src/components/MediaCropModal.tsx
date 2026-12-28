import React, { useEffect, useRef, useState } from 'react';
import { RotateCw, Upload, X, ZoomIn, ZoomOut } from 'lucide-react';
import { AspectRatioPreset, PhotoShape } from '../types/document';

interface MediaCropModalProps {
  open: boolean;
  title: string;
  initialShape?: PhotoShape;
  initialAspectRatio?: AspectRatioPreset;
  allowShape?: boolean;
  onClose: () => void;
  onSave: (dataUrl: string, shape: PhotoShape, aspectRatio?: AspectRatioPreset) => void;
}

export const MediaCropModal: React.FC<MediaCropModalProps> = ({
  open,
  title,
  initialShape = 'circle',
  initialAspectRatio = '1:1',
  allowShape = true,
  onClose,
  onSave,
}) => {
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [shape, setShape] = useState<PhotoShape>(initialShape);
  const [aspectRatio, setAspectRatio] = useState<AspectRatioPreset>(initialAspectRatio);
  const [dragging, setDragging] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const dragStart = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setShape(initialShape);
      setAspectRatio(initialAspectRatio);
      setZoom(1);
      setRotation(0);
      setOffsetX(0);
      setOffsetY(0);
      setUploadError('');
    }
  }, [open, initialShape, initialAspectRatio]);

  useEffect(() => {
    if (!open) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      previousFocus?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;

  const frameDims =
    aspectRatio === '4:5'
      ? { w: 192, h: 240, outW: 320, outH: 400 }
      : aspectRatio === '16:9'
      ? { w: 256, h: 144, outW: 480, outH: 270 }
      : { w: 224, h: 224, outW: 360, outH: 360 };

  const handleFile = (file?: File) => {
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setUploadError('Please select a PNG, JPEG, or WebP image file.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setUploadError('Image exceeds the 5 MB limit. Please choose a smaller file.');
      return;
    }
    setUploadError('');
    const reader = new FileReader();
    reader.onerror = () => {
      setUploadError('Could not read the selected image. Please try another file.');
    };
    reader.onload = () => {
      const src = String(reader.result || '');
      const img = new Image();
      img.onerror = () => {
        setUploadError('The selected file appears corrupted or unsupported.');
      };
      img.onload = () => {
        imgRef.current = img;
        setImageSrc(src);
        setZoom(1);
        setRotation(0);
        setOffsetX(0);
        setOffsetY(0);
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  };

  const handleCropSave = () => {
    const img = imgRef.current;
    if (!img || !imageSrc) return;
    const outW = allowShape ? frameDims.outW : Math.min(480, img.naturalWidth);
    const outH = allowShape
      ? frameDims.outH
      : Math.round((outW / img.naturalWidth) * img.naturalHeight);
    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Preserve transparency for badges/logos
    if (allowShape) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, outW, outH);
    }
    ctx.translate(outW / 2 + offsetX * 1.4, outH / 2 + offsetY * 1.4);
    ctx.rotate((rotation * Math.PI) / 180);

    const scaleBase = allowShape
      ? Math.max(outW / img.naturalWidth, outH / img.naturalHeight)
      : Math.min(outW / img.naturalWidth, outH / img.naturalHeight);
    const drawW = img.naturalWidth * scaleBase * zoom;
    const drawH = img.naturalHeight * scaleBase * zoom;
    ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);

    const dataUrl = allowShape
      ? canvas.toDataURL('image/jpeg', 0.9)
      : canvas.toDataURL('image/png');
    onSave(dataUrl, shape, aspectRatio);
    setImageSrc(null);
    onClose();
  };

  const borderRadius = !allowShape
    ? '6px'
    : shape === 'circle' && aspectRatio === '1:1'
    ? '9999px'
    : shape === 'rounded' || shape === 'circle'
    ? '16px'
    : '4px';

  return (
    <div
      className="ff-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className="ff-modal-panel bg-white rounded-lg border border-zinc-200 w-full max-w-md max-h-[94dvh] flex flex-col overflow-hidden shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-3.5 sm:px-5 py-3 sm:py-3.5 border-b border-zinc-200 shrink-0">
          <h3 className="text-sm font-semibold text-zinc-900">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1 text-zinc-500 hover:text-zinc-900 rounded cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto ff-scroll p-3.5 sm:p-5 space-y-4">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(e) => {
              handleFile(e.target.files?.[0]);
              e.target.value = '';
            }}
          />

          {uploadError && (
            <div role="alert" className="px-3 py-2 text-xs text-red-800 bg-red-50 border border-red-200 rounded-md">
              {uploadError}
            </div>
          )}

          {!imageSrc ? (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full h-56 border border-dashed border-zinc-300 rounded-md flex flex-col items-center justify-center gap-2 text-zinc-600 hover:border-[#1E40AF] hover:bg-blue-50/40 transition-colors cursor-pointer"
            >
              <Upload className="w-6 h-6 text-zinc-400" />
              <span className="text-sm font-medium">Choose an image from your device</span>
              <span className="text-xs text-zinc-400">PNG, JPG, or WebP (max 5 MB)</span>
            </button>
          ) : (
            <>
              <div className="flex flex-col items-center gap-3">
                <div
                  className="relative overflow-hidden bg-zinc-100 border border-zinc-300 cursor-grab active:cursor-grabbing select-none"
                  style={{ width: frameDims.w, maxWidth: '100%', aspectRatio: `${frameDims.w} / ${frameDims.h}`, borderRadius }}
                  onPointerDown={(e) => {
                    setDragging(true);
                    dragStart.current = { x: e.clientX, y: e.clientY, ox: offsetX, oy: offsetY };
                    (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
                  }}
                  onPointerMove={(e) => {
                    if (!dragging || !dragStart.current) return;
                    setOffsetX(dragStart.current.ox + (e.clientX - dragStart.current.x));
                    setOffsetY(dragStart.current.oy + (e.clientY - dragStart.current.y));
                  }}
                  onPointerUp={() => setDragging(false)}
                  onPointerCancel={() => setDragging(false)}
                >
                  <img
                    src={imageSrc}
                    alt="Crop preview"
                    draggable={false}
                    style={{
                      position: 'absolute',
                      top: '50%',
                      left: '50%',
                      maxWidth: 'none',
                      minWidth: '100%',
                      minHeight: '100%',
                      width: 'auto',
                      height: '100%',
                      transform: `translate(calc(-50% + ${offsetX}px), calc(-50% + ${offsetY}px)) scale(${zoom}) rotate(${rotation}deg)`,
                      pointerEvents: 'none',
                    }}
                  />
                </div>
                <p className="text-xs text-zinc-500">Drag image to reposition</p>
              </div>

              <div className="flex items-center gap-3">
                <ZoomOut className="w-4 h-4 text-zinc-500 shrink-0" />
                <input
                  type="range"
                  min={0.8}
                  max={2.8}
                  step={0.05}
                  value={zoom}
                  aria-label="Zoom image"
                  onChange={(e) => setZoom(parseFloat(e.target.value))}
                  className="flex-1 accent-[#1E40AF]"
                />
                <ZoomIn className="w-4 h-4 text-zinc-500 shrink-0" />
                <button
                  type="button"
                  onClick={() => setRotation((r) => (r + 90) % 360)}
                  aria-label="Rotate image 90 degrees"
                  className="px-2.5 py-1.5 border border-zinc-200 rounded text-xs text-zinc-700 hover:bg-zinc-50 flex items-center gap-1 cursor-pointer"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  Rotate
                </button>
              </div>

              {allowShape && (
                <div className="space-y-2.5 pt-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-medium text-zinc-700">Frame shape</span>
                    <div className="flex items-center gap-1 p-0.5 bg-zinc-100 rounded-md">
                      {(['circle', 'rounded', 'square'] as PhotoShape[]).map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => setShape(s)}
                          className={`px-2.5 py-1 text-xs rounded capitalize cursor-pointer ${
                            shape === s ? 'bg-white text-zinc-900 shadow-xs font-medium' : 'text-zinc-600'
                          }`}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-medium text-zinc-700">Aspect ratio</span>
                    <div className="flex items-center gap-1 p-0.5 bg-zinc-100 rounded-md">
                      {(['1:1', '4:5', '16:9', 'free'] as AspectRatioPreset[]).map((ar) => (
                        <button
                          key={ar}
                          type="button"
                          onClick={() => setAspectRatio(ar)}
                          className={`px-2 py-1 text-xs rounded cursor-pointer ${
                            aspectRatio === ar ? 'bg-white text-zinc-900 shadow-xs font-medium' : 'text-zinc-600'
                          }`}
                        >
                          {ar}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="text-xs text-[#1E40AF] hover:underline cursor-pointer"
              >
                Choose a different file
              </button>
            </>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 px-3.5 sm:px-5 py-3 bg-zinc-50 border-t border-zinc-200 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 text-xs font-medium text-zinc-700 border border-zinc-200 rounded-md hover:bg-white cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!imageSrc}
            onClick={handleCropSave}
            className="px-4 py-1.5 text-xs font-medium text-white bg-[#1E40AF] rounded-md hover:bg-[#1D4ED8] disabled:opacity-40 cursor-pointer"
          >
            Apply Image
          </button>
        </div>
      </div>
    </div>
  );
};
