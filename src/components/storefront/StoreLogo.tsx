import { useStore } from '../../context/StoreContext';

interface StoreLogoProps {
  variant?: 'light' | 'dark';
  className?: string;
}

export function StoreLogo({ variant = 'dark', className = '' }: StoreLogoProps) {
  const { storefront } = useStore();
  const branding = storefront?.branding;
  const brandName = branding?.brandName || 'MenStyle';

  if (branding?.logoUrl) {
    return (
      <img
        src={branding.logoUrl}
        alt={brandName}
        referrerPolicy="no-referrer"
        className={`h-8 md:h-9 w-auto object-contain ${className}`}
      />
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-2 whitespace-nowrap shrink-0 select-none ${className}`}
    >
      <span
        className={`inline-flex items-center justify-center w-8 h-8 rounded-lg font-bold text-sm tracking-tight ${
          variant === 'light'
            ? 'bg-white text-[#173568]'
            : 'bg-[#173568] text-white'
        }`}
      >
        M
      </span>
      <span
        className={`font-bold text-xl tracking-tight ${
          variant === 'light' ? 'text-white' : 'text-[#173568]'
        }`}
        style={{ fontFamily: 'Inter, sans-serif' }}
      >
        {brandName}
      </span>
    </span>
  );
}
