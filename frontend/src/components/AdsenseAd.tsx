import React, { useEffect } from 'react';

interface AdsenseAdProps {
  adSlotId: string;
  style?: React.CSSProperties;
}

const AdsenseAd: React.FC<AdsenseAdProps> = ({ adSlotId, style }) => {
  useEffect(() => {
    try {
      ((window as any).adsbygoogle = (window as any).adsbygoogle || []).push({});
    } catch (e) {
      console.error('AdSense error:', e);
    }
  }, []);

  return (
    <ins
      className="adsbygoogle"
      style={{ display: 'block', ...style }}
      data-ad-client="ca-pub-XXXXXXXXXXXXXXXX" // Replace with your Publisher ID
      data-ad-slot={adSlotId}
      data-ad-format="auto"
      data-full-width-responsive="true"
    ></ins>
  );
};

export default AdsenseAd;
