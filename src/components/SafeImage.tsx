import { useState } from 'react';
import { Code2 } from 'lucide-react';

interface SafeImageProps {
  src: string;
  alt: string;
  fallbackTitle: string;
  className?: string;
}

export function SafeImage({
  src,
  alt,
  fallbackTitle,
  className = 'w-full h-full object-cover',
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className="w-full h-full min-h-[200px] bg-gradient-to-br from-slate-100 via-indigo-50/60 to-slate-200 flex flex-col items-center justify-center p-6 text-center">
        <Code2 className="w-9 h-9 text-indigo-600 mb-3" aria-hidden="true" />
        <p className="text-sm font-medium text-slate-700">{fallbackTitle}</p>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
