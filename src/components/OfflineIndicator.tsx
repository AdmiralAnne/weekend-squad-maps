import React, { useEffect, useState } from 'react';

export const OfflineIndicator: React.FC = () => {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-[62px] left-1/2 -translate-x-1/2 z-[900] bg-[#D9A441] border border-[#B58429] rounded-full shadow-[0_3px_10px_rgba(43,33,24,0.14)] px-3.5 py-1.5 font-sans text-xs font-semibold tracking-tight text-[#2B2118] whitespace-nowrap"
    >
      Offline mode · Showing saved pages
    </div>
  );
};
