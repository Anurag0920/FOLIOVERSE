import React, { useEffect, useRef, useState } from 'react';
import { Eraser, Upload, X } from 'lucide-react';

interface SignaturePadModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (dataUrl: string) => void;
}

export const SignaturePadModal: React.FC<SignaturePadModalProps> = ({ open, onClose, onSave }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [inkColor, setInkColor] = useState('#18181B');
  const [lineWidth, setLineWidth] = useState(2.2);
  const [hasStroke, setHasStroke] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const drawing = useRef(false);

  useEffect(() => {
    if (open) {
      setHasStroke(false);
      setUploadError('');
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        ctx?.clearRect(0, 0, canvas.width, canvas.height);
      }
    }
  }, [open]);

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

  const getPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
    setHasStroke(false);
  };

  const handleUpload = (file?: File) => {
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setUploadError('Please select a PNG, JPEG, or WebP signature image.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setUploadError('Signature image exceeds the 5 MB limit.');
      return;
    }
    setUploadError('');
    const reader = new FileReader();
    reader.onerror = () => {
      setUploadError('Could not read the signature image. Please try another file.');
    };
    reader.onload = () => {
      const src = String(reader.result || '');
      if (file.type === 'image/png' || file.type === 'image/jpeg') {
        onSave(src);
        onClose();
        return;
      }
      // Convert WebP to PNG so direct vector PDF export embeds it cleanly
      const img = new Image();
      img.onerror = () => setUploadError('Could not decode the uploaded signature image.');
      img.onload = () => {
        const c = document.createElement('canvas');
        c.width = Math.min(800, img.naturalWidth || 400);
        c.height = Math.round((c.width / (img.naturalWidth || 400)) * (img.naturalHeight || 160));
        const ctx = c.getContext('2d');
        if (!ctx) {
          onSave(src);
          onClose();
          return;
        }
        ctx.drawImage(img, 0, 0, c.width, c.height);
        onSave(c.toDataURL('image/png'));
        onClose();
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  };

  const handleSave = () => {
    const canvas = canvasRef.current;
    if (!canvas || !hasStroke) return;
    onSave(canvas.toDataURL('image/png'));
    onClose();
  };

  return (
    <div
      className="ff-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Add signature"
      onClick={onClose}
    >
      <div
        className="ff-modal-panel bg-white rounded-lg border border-zinc-200 w-full max-w-lg max-h-[94dvh] flex flex-col overflow-hidden shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-3.5 sm:px-5 py-3 sm:py-3.5 border-b border-zinc-200 shrink-0">
          <h3 className="text-sm font-semibold text-zinc-900">Draw or Upload Signature</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close signature dialog"
            className="p-1 text-zinc-500 hover:text-zinc-900 rounded cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto ff-scroll p-3.5 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs text-zinc-600">Ink:</span>
              {['#18181B', '#1E3A8A', '#0F766E'].map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`Ink color ${c}`}
                  onClick={() => setInkColor(c)}
                  className={`w-6 h-6 rounded-full cursor-pointer border-2 ${
                    inkColor === c ? 'border-zinc-900 scale-110' : 'border-transparent'
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-zinc-600">Width:</span>
              <input
                type="range"
                min={1.2}
                max={4.5}
                step={0.3}
                value={lineWidth}
                aria-label="Pen width"
                onChange={(e) => setLineWidth(parseFloat(e.target.value))}
                className="w-24 accent-[#1E40AF]"
              />
            </div>
            <button
              type="button"
              onClick={handleClear}
              className="flex items-center gap-1 text-xs text-zinc-600 hover:text-zinc-900 cursor-pointer"
            >
              <Eraser className="w-3.5 h-3.5" />
              Clear
            </button>
          </div>

          <div className="border border-zinc-300 rounded-md bg-zinc-50/40 relative overflow-hidden">
            <canvas
              ref={canvasRef}
              width={560}
              height={180}
              className="w-full h-36 sm:h-44 touch-none cursor-crosshair block"
              onPointerDown={(e) => {
                const canvas = canvasRef.current;
                if (!canvas) return;
                const ctx = canvas.getContext('2d');
                if (!ctx) return;
                drawing.current = true;
                const { x, y } = getPos(e);
                ctx.beginPath();
                ctx.moveTo(x, y);
                ctx.lineTo(x + 0.01, y);
                ctx.strokeStyle = inkColor;
                ctx.lineWidth = lineWidth;
                ctx.lineCap = 'round';
                ctx.lineJoin = 'round';
                ctx.stroke();
                setHasStroke(true);
                canvas.setPointerCapture(e.pointerId);
              }}
              onPointerMove={(e) => {
                if (!drawing.current) return;
                const canvas = canvasRef.current;
                if (!ctxAvailable(canvas)) return;
                const ctx = canvas!.getContext('2d')!;
                const { x, y } = getPos(e);
                ctx.lineTo(x, y);
                ctx.stroke();
                setHasStroke(true);
              }}
              onPointerUp={() => {
                drawing.current = false;
              }}
              onPointerCancel={() => {
                drawing.current = false;
              }}
            />
            {!hasStroke && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none text-xs text-zinc-400">
                Sign here using mouse, trackpad, or touch
              </div>
            )}
            <div className="absolute bottom-6 left-8 right-8 border-b border-dashed border-zinc-300 pointer-events-none" />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <input
                ref={fileRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => {
                  handleUpload(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="flex items-center gap-1.5 text-xs text-[#1E40AF] hover:underline cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                Upload signature image instead (PNG, JPG, WebP · max 5 MB)
              </button>
            </div>
            {uploadError && (
              <p role="alert" className="text-xs text-red-700 font-medium">
                {uploadError}
              </p>
            )}
          </div>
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
            disabled={!hasStroke}
            onClick={handleSave}
            className="px-4 py-1.5 text-xs font-medium text-white bg-[#1E40AF] rounded-md hover:bg-[#1D4ED8] disabled:opacity-40 cursor-pointer"
          >
            Insert Signature
          </button>
        </div>
      </div>
    </div>
  );
};

function ctxAvailable(canvas: HTMLCanvasElement | null): boolean {
  return Boolean(canvas && canvas.getContext('2d'));
}
