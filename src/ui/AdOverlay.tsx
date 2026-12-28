import { useEffect, useState, useSyncExternalStore } from 'react';
import { AD_CONFIG } from '../ads/adConfig.ts';
import { getAdRequest, subscribeAds, type AdRequest } from '../ads/ads.ts';
import { useI18n } from '../i18n/I18nProvider.tsx';
import { paintItem } from '../render/skins.ts';
import { useBack } from './back.ts';
import { Thumb } from './Thumb.tsx';

/** Video mô phỏng cho bản web: đếm ngược, hủy trước khi hết giờ thì không có thưởng. */
export function AdOverlay() {
  const request = useSyncExternalStore(subscribeAds, getAdRequest);
  return request ? <Video key={request.id} request={request} /> : null;
}

function Video({ request }: { request: AdRequest }) {
  const { t } = useI18n();
  const [left, setLeft] = useState(AD_CONFIG.rewardedSeconds * 1000);

  useBack(() => request.finish(false));

  useEffect(() => {
    let previous = performance.now();
    // Chỉ đếm lúc người chơi đang nhìn màn hình.
    const id = setInterval(() => {
      const now = performance.now();
      // Tính trước khi đổi `previous`: hàm cập nhật state có thể chạy trễ.
      const passed = Math.min(250, now - previous);
      previous = now;
      if (!document.hidden) setLeft((ms) => Math.max(0, ms - passed));
    }, 100);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (left <= 0) request.finish(true);
  }, [left, request]);

  const gift = request.placement === 'shopShells' ? 'shells' : request.placement === 'shopPearls' ? 'pearls' : request.placement === 'whale' ? 'shield' : 'chest';
  return (
    <div className="veil ad" role="dialog" aria-modal="true" aria-label={t('ad.title')}>
      <div className="modal card">
        <header>
          <h2>{t('ad.title')}</h2>
        </header>
        <div className="modal-body">
          <div className="ad-screen">
            <Thumb id={gift} draw={(c, w, h) => paintItem(c, gift, w / 2, h / 2, Math.min(w, h) * 0.8)} />
            <strong aria-live="polite">{Math.ceil(left / 1000)}</strong>
            <span className="ad-bar">
              <i style={{ width: `${100 - (left / (AD_CONFIG.rewardedSeconds * 1000)) * 100}%` }} />
            </span>
          </div>
          <p className="fine">{t('ad.note')}</p>
          <button className="btn pale wide" data-act="ad-cancel" onClick={() => request.finish(false)}>
            {t('ad.cancel')}
          </button>
        </div>
      </div>
    </div>
  );
}
