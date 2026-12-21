import { useRef } from 'react';
import { Camera, User } from 'lucide-react';
import { readImageFileAsDataUrl } from '../utils/format';

interface OwnerPhotoSlotProps {
  photoDataUrl: string;
  ownerName: string;
  ownerRole: string;
  shape: 'circle' | 'rounded' | 'square';
  size?: 'sm' | 'md' | 'lg';
  editable?: boolean;
  darkBg?: boolean;
  onPhotoChange?: (dataUrl: string) => void;
  onError?: (msg: string) => void;
}

export function OwnerPhotoSlot({
  photoDataUrl,
  ownerName,
  ownerRole,
  shape,
  size = 'md',
  editable = true,
  darkBg = false,
  onPhotoChange,
  onError,
}: OwnerPhotoSlotProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const shapeClass =
    shape === 'circle'
      ? 'rounded-full'
      : shape === 'rounded'
      ? 'rounded-xl'
      : 'rounded-sm';

  const dimClass =
    size === 'sm'
      ? 'h-10 w-10'
      : size === 'lg'
      ? 'h-24 w-24'
      : 'h-12 w-12';

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !onPhotoChange) return;
    if (!file.type.startsWith('image/')) {
      onError?.('Pilih file gambar (JPG, PNG, atau WEBP).');
      return;
    }
    try {
      const dataUrl = await readImageFileAsDataUrl(file, 480, 0.85, false);
      onPhotoChange(dataUrl);
    } catch {
      onError?.('Gagal memproses foto pemilik.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="flex items-center gap-2.5 shrink-0">
      <div className="relative group">
        <button
          type="button"
          onClick={() => editable && inputRef.current?.click()}
          disabled={!editable}
          title={editable ? 'Klik untuk mengganti foto pemilik' : ownerName}
          className={`${dimClass} ${shapeClass} relative flex items-center justify-center overflow-hidden border-2 border-[#C9A227] ${
            darkBg ? 'bg-[#164B8A] text-[#FBF5E1]' : 'bg-[#E3ECF5] text-[#0B2D5B]'
          } transition-transform duration-150 ${
            editable ? 'cursor-pointer hover:scale-[1.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A227]' : ''
          }`}
        >
          {photoDataUrl ? (
            <img
              src={photoDataUrl}
              alt={ownerName || 'Foto Pemilik'}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          ) : (
            <User className={size === 'lg' ? 'h-10 w-10 opacity-75' : 'h-5 w-5 opacity-80'} />
          )}

          {editable && (
            <span className="absolute inset-0 flex items-center justify-center bg-[#0B2D5B]/60 text-white opacity-0 transition-opacity duration-150 group-hover:opacity-100">
              <Camera className={size === 'lg' ? 'h-6 w-6' : 'h-4 w-4'} />
            </span>
          )}
        </button>

        {editable && (
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            onChange={handleFile}
            className="hidden"
          />
        )}
      </div>

      {size !== 'sm' && (
        <div className="hidden xl:block leading-tight text-left max-w-[160px]">
          <p className={`text-xs font-semibold truncate ${darkBg ? 'text-white' : 'text-[#0B2D5B]'}`}>
            {ownerName || 'Foto Pemilik'}
          </p>
          <p className={`text-[11px] truncate ${darkBg ? 'text-[#DEC26B]' : 'text-slate-500'}`}>
            {ownerRole || 'Klik foto untuk ganti'}
          </p>
        </div>
      )}
    </div>
  );
}
