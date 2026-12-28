import React from 'react';
import { Camera, ImagePlus, PenTool, Trash2 } from 'lucide-react';
import {
  AspectRatioPreset,
  ExtraMediaItem,
  FolioDocument,
  PhotoShape,
} from '../../types/document';
import { normalizeHexColor } from '../../utils/documentUtils';

interface MediaPanelProps {
  doc: FolioDocument;
  onUpdate: (updater: (d: FolioDocument) => FolioDocument, recordHistory?: boolean, historyGroup?: string) => void;
  onOpenPhotoCrop: () => void;
  onOpenSignature: () => void;
  onOpenLogoUpload: () => void;
}

export const MediaPanel: React.FC<MediaPanelProps> = ({
  doc,
  onUpdate,
  onOpenPhotoCrop,
  onOpenSignature,
  onOpenLogoUpload,
}) => {
  const photo = doc.personal.photo;
  const sig = doc.signature;

  const updatePhoto = (patch: Partial<NonNullable<typeof photo>>, group?: string) => {
    onUpdate(
      (curr) => ({
        ...curr,
        personal: {
          ...curr.personal,
          photo: curr.personal.photo ? { ...curr.personal.photo, ...patch } : null,
        },
      }),
      true,
      group
    );
  };

  const updateSig = (patch: Partial<NonNullable<typeof sig>>, group?: string) => {
    onUpdate(
      (curr) => ({
        ...curr,
        signature: curr.signature ? { ...curr.signature, ...patch } : null,
      }),
      true,
      group
    );
  };

  const updateExtra = (
    id: string,
    patch: Partial<ExtraMediaItem> | { assetPatch: Partial<ExtraMediaItem['asset']> }
  ) => {
    onUpdate((curr) => ({
      ...curr,
      extraMedia: curr.extraMedia.map((item) => {
        if (item.id !== id) return item;
        if ('assetPatch' in patch) {
          return { ...item, asset: { ...item.asset, ...patch.assetPatch } };
        }
        return { ...item, ...patch };
      }),
    }));
  };

  const sigAlign =
    doc.type === 'cover-letter' ? doc.coverLetter.signatureAlign : sig?.align ?? 'left';
  const sigWidth =
    doc.type === 'cover-letter' ? doc.coverLetter.signatureWidth || 150 : sig?.width || 130;

  return (
    <div className="space-y-3">
      {/* 6. Profile photograph */}
      <section className="bg-white border border-zinc-200 rounded-md p-3 space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-[12px] font-semibold text-zinc-900 flex items-center gap-1.5">
            <Camera className="w-3.5 h-3.5 text-[#1E40AF]" />
            6. Profile Photograph
          </h4>
          {photo && (
            <button
              type="button"
              onClick={() => onUpdate((c) => ({ ...c, personal: { ...c.personal, photo: null } }))}
              className="text-[11px] text-red-600 hover:underline flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
              Remove
            </button>
          )}
        </div>

        {photo?.dataUrl ? (
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <img
                src={photo.dataUrl}
                alt="Profile preview"
                className="w-14 h-14 object-cover"
                style={{
                  borderRadius:
                    photo.borderRadius !== undefined
                      ? `${photo.borderRadius}px`
                      : photo.shape === 'circle'
                      ? '9999px'
                      : photo.shape === 'rounded'
                      ? '10px'
                      : '2px',
                  border: `${photo.borderWidth ?? 2}px solid ${
                    photo.borderColor || `${doc.design.accentColor}44`
                  }`,
                }}
              />
              <button
                type="button"
                onClick={onOpenPhotoCrop}
                className="px-3 py-1.5 text-xs font-medium border border-zinc-200 rounded hover:bg-zinc-50 cursor-pointer"
              >
                Replace / Crop
              </button>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-[11px] text-zinc-600">Shape</span>
              <div className="flex items-center gap-0.5 p-0.5 bg-zinc-100 rounded">
                {(['circle', 'rounded', 'square'] as PhotoShape[]).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() =>
                      updatePhoto({
                        shape: s,
                        borderRadius: undefined,
                      })
                    }
                    className={`px-2 py-0.5 text-[11px] capitalize rounded cursor-pointer ${
                      (photo.shape ?? 'circle') === s
                        ? 'bg-white text-zinc-900 shadow-xs font-medium'
                        : 'text-zinc-500'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-[11px] text-zinc-600">Aspect Ratio</span>
              <div className="flex items-center gap-0.5 p-0.5 bg-zinc-100 rounded">
                {(['1:1', '4:5', '16:9', 'free'] as AspectRatioPreset[]).map((ar) => (
                  <button
                    key={ar}
                    type="button"
                    onClick={() => updatePhoto({ aspectRatio: ar })}
                    className={`px-1.5 py-0.5 text-[10px] rounded cursor-pointer ${
                      (photo.aspectRatio ?? '1:1') === ar
                        ? 'bg-white text-zinc-900 shadow-xs font-medium'
                        : 'text-zinc-500'
                    }`}
                  >
                    {ar}
                  </button>
                ))}
              </div>
            </div>

            <MiniSliderNumber
              label="Size"
              value={photo.width || 72}
              min={44}
              max={150}
              unit="px"
              onChange={(v) => updatePhoto({ width: v }, 'photo-size')}
            />
            <MiniSliderNumber
              label="Border Radius"
              value={
                photo.borderRadius !== undefined
                  ? photo.borderRadius
                  : photo.shape === 'circle'
                  ? 99
                  : photo.shape === 'rounded'
                  ? 10
                  : 2
              }
              min={0}
              max={99}
              unit="px"
              onChange={(v) => updatePhoto({ borderRadius: v }, 'photo-radius')}
            />
            <MiniSliderNumber
              label="Border Width"
              value={photo.borderWidth ?? 2}
              min={0}
              max={8}
              unit="px"
              onChange={(v) => updatePhoto({ borderWidth: v }, 'photo-bw')}
            />

            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-zinc-600">Border Color</span>
              <div className="flex items-center gap-1.5">
                <input
                  type="color"
                  aria-label="Photo border color"
                  value={normalizeHexColor(photo.borderColor || doc.design.accentColor) ?? '#1E40AF'}
                  onChange={(e) => updatePhoto({ borderColor: e.target.value.toUpperCase() }, 'photo-bc')}
                  className="w-5 h-5 border-0 p-0 bg-transparent cursor-pointer"
                />
                <span className="text-[10px] font-mono text-zinc-600">
                  {normalizeHexColor(photo.borderColor || doc.design.accentColor) ?? '#1E40AF'}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <MiniSliderNumber
                label="X Offset"
                value={photo.offsetX || 0}
                min={-40}
                max={40}
                unit="px"
                onChange={(v) => updatePhoto({ offsetX: v }, 'photo-ox')}
              />
              <MiniSliderNumber
                label="Y Offset"
                value={photo.offsetY || 0}
                min={-40}
                max={40}
                unit="px"
                onChange={(v) => updatePhoto({ offsetY: v }, 'photo-oy')}
              />
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={onOpenPhotoCrop}
            className="w-full py-5 border border-dashed border-zinc-300 rounded text-xs text-zinc-600 hover:border-[#1E40AF] hover:bg-blue-50/40 flex flex-col items-center gap-1 cursor-pointer"
          >
            <Camera className="w-4 h-4 text-zinc-400" />
            <span>Upload & Crop Photo</span>
          </button>
        )}
      </section>

      {/* Signature Placement */}
      <section className="bg-white border border-zinc-200 rounded-md p-3 space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-[12px] font-semibold text-zinc-900 flex items-center gap-1.5">
            <PenTool className="w-3.5 h-3.5 text-[#1E40AF]" />
            Signature Placement
          </h4>
          {sig && (
            <button
              type="button"
              onClick={() => onUpdate((c) => ({ ...c, signature: null }))}
              className="text-[11px] text-red-600 hover:underline flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
              Remove
            </button>
          )}
        </div>

        {sig?.dataUrl ? (
          <div className="space-y-3">
            {/* Checkerboard background reveals transparency */}
            <div
              className="p-2.5 border border-zinc-200 rounded flex justify-center"
              style={{
                backgroundImage:
                  'linear-gradient(45deg, #f4f4f5 25%, transparent 25%), linear-gradient(-45deg, #f4f4f5 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #f4f4f5 75%), linear-gradient(-45deg, transparent 75%, #f4f4f5 75%)',
                backgroundSize: '12px 12px',
                backgroundPosition: '0 0, 0 6px, 6px -6px, -6px 0px',
              }}
            >
              <img src={sig.dataUrl} alt="Signature preview" className="max-h-14 w-auto" />
            </div>
            <button
              type="button"
              onClick={onOpenSignature}
              className="w-full py-1.5 text-xs font-medium border border-zinc-200 rounded hover:bg-zinc-50 cursor-pointer"
            >
              Redraw or Replace Signature
            </button>

            <div className="flex items-center justify-between">
              <span className="text-[11px] text-zinc-600">Alignment</span>
              <div className="flex items-center gap-0.5 p-0.5 bg-zinc-100 rounded">
                {(['left', 'center', 'right'] as const).map((al) => (
                  <button
                    key={al}
                    type="button"
                    onClick={() => {
                      onUpdate((c) => ({
                        ...c,
                        ...(c.type === 'cover-letter'
                          ? { coverLetter: { ...c.coverLetter, signatureAlign: al } }
                          : {}),
                        signature: c.signature ? { ...c.signature, align: al } : null,
                      }));
                    }}
                    className={`px-2 py-0.5 text-[11px] capitalize rounded cursor-pointer ${
                      sigAlign === al ? 'bg-white text-zinc-900 shadow-xs font-medium' : 'text-zinc-500'
                    }`}
                  >
                    {al}
                  </button>
                ))}
              </div>
            </div>

            <MiniSliderNumber
              label="Signature Width"
              value={sigWidth}
              min={70}
              max={280}
              unit="px"
              onChange={(v) => {
                onUpdate(
                  (c) => ({
                    ...c,
                    ...(c.type === 'cover-letter'
                      ? { coverLetter: { ...c.coverLetter, signatureWidth: v } }
                      : {}),
                    signature: c.signature ? { ...c.signature, width: v } : null,
                  }),
                  true,
                  'sig-w'
                );
              }}
            />
            <div className="grid grid-cols-2 gap-2">
              <MiniSliderNumber
                label="X Nudge"
                value={sig.offsetX || 0}
                min={-60}
                max={60}
                unit="px"
                onChange={(v) => updateSig({ offsetX: v }, 'sig-ox')}
              />
              <MiniSliderNumber
                label="Y Nudge"
                value={sig.offsetY || 0}
                min={-40}
                max={40}
                unit="px"
                onChange={(v) => updateSig({ offsetY: v }, 'sig-oy')}
              />
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={onOpenSignature}
            className="w-full py-5 border border-dashed border-zinc-300 rounded text-xs text-zinc-600 hover:border-[#1E40AF] hover:bg-blue-50/40 flex flex-col items-center gap-1 cursor-pointer"
          >
            <PenTool className="w-4 h-4 text-zinc-400" />
            <span>Draw or Upload Signature</span>
          </button>
        )}
      </section>

      {/* Logos & Additional Images */}
      <section className="bg-white border border-zinc-200 rounded-md p-3 space-y-3">
        <h4 className="text-[12px] font-semibold text-zinc-900 flex items-center gap-1.5">
          <ImagePlus className="w-3.5 h-3.5 text-[#1E40AF]" />
          Logos & Additional Images
        </h4>

        {doc.extraMedia?.map((item) => (
          <div key={item.id} className="p-2 bg-zinc-50 border border-zinc-200 rounded space-y-2">
            <div className="flex items-center justify-between gap-2">
              <img
                src={item.asset.dataUrl}
                alt={item.label}
                className="w-10 h-10 object-contain bg-white border border-zinc-200 rounded"
              />
              <select
                aria-label="Logo placement"
                value={item.placement}
                onChange={(e) =>
                  updateExtra(item.id, {
                    placement: e.target.value as ExtraMediaItem['placement'],
                  })
                }
                className="flex-1 px-2 py-1 text-[11px] bg-white border border-zinc-200 rounded outline-none"
              >
                <option value="header-right">Top Right</option>
                <option value="header-left">Top Left</option>
                <option value="footer-left">Bottom Left</option>
                <option value="footer-right">Bottom Right</option>
              </select>
              <button
                type="button"
                aria-label={`Remove ${item.label}`}
                onClick={() =>
                  onUpdate((c) => ({
                    ...c,
                    extraMedia: c.extraMedia.filter((m) => m.id !== item.id),
                  }))
                }
                className="p-1 text-zinc-400 hover:text-red-600 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
            <MiniSliderNumber
              label="Width"
              value={item.asset.width || 56}
              min={24}
              max={150}
              unit="px"
              onChange={(v) => updateExtra(item.id, { assetPatch: { width: v } })}
            />
            <div className="grid grid-cols-2 gap-2">
              <MiniSliderNumber
                label="X Offset"
                value={item.asset.offsetX || 0}
                min={-40}
                max={40}
                unit="px"
                onChange={(v) => updateExtra(item.id, { assetPatch: { offsetX: v } })}
              />
              <MiniSliderNumber
                label="Y Offset"
                value={item.asset.offsetY || 0}
                min={-40}
                max={40}
                unit="px"
                onChange={(v) => updateExtra(item.id, { assetPatch: { offsetY: v } })}
              />
            </div>
          </div>
        ))}

        <button
          type="button"
          onClick={onOpenLogoUpload}
          className="w-full py-2 text-xs font-medium text-[#1E40AF] border border-dashed border-blue-300 rounded hover:bg-blue-50/40 flex items-center justify-center gap-1 cursor-pointer"
        >
          <ImagePlus className="w-3.5 h-3.5" />
          Add Logo or Badge Image
        </button>
        <p className="text-[10px] text-zinc-500">
          PNG and JPG images supported.
        </p>
      </section>
    </div>
  );
};

function MiniSliderNumber({
  label,
  value,
  min,
  max,
  unit,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  unit: string;
  onChange: (v: number) => void;
}) {
  return (
    <div>
      <div className="flex items-center justify-between gap-2 text-[11px] mb-1">
        <span className="text-zinc-600 truncate">{label}</span>
        <div className="flex items-center gap-1 shrink-0">
          <input
            type="number"
            aria-label={`${label} numeric`}
            min={min}
            max={max}
            value={value}
            onChange={(e) => {
              const v = Number(e.target.value);
              if (!Number.isNaN(v)) onChange(Math.max(min, Math.min(max, v)));
            }}
            className="w-12 px-1 py-0.5 text-[10px] font-mono tabular-nums text-right border border-zinc-200 rounded bg-white outline-none"
          />
          <span className="text-[10px] text-zinc-400">{unit}</span>
        </div>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        aria-label={label}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-[#1E40AF] h-1.5 bg-zinc-200 rounded-lg cursor-pointer"
      />
    </div>
  );
}
