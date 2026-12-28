import { useEffect, type ReactNode } from 'react';
import { useI18n } from '../i18n/I18nProvider.tsx';
import { CloseIcon, PearlIcon, ShellIcon } from './icons.tsx';
import { useSave } from './useSave.ts';

/** Bảng lớn nằm gọn trong khung game, header luôn hiện hai loại tiền. */
export function Sheet({ title, onClose, tabs, children, kind }: { title: string; onClose: () => void; tabs?: ReactNode; children: ReactNode; kind: string }) {
  const { t, locale } = useI18n();
  const save = useSave();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="veil">
      <div className={`modal card sheet ${kind}`} role="dialog" aria-modal="true" aria-label={title}>
        <header>
          <h2>{title}</h2>
          <button className="btn icon coral" data-act="close" onClick={onClose} aria-label={t('btn.close')}>
            <CloseIcon />
          </button>
        </header>
        <div className="sheet-wallet">
          <span className="pill" aria-label={`${t('currency.pearls')}: ${save.pearls}`}>
            <PearlIcon />
            <b>{save.pearls.toLocaleString(locale)}</b>
          </span>
          <span className="pill" aria-label={`${t('currency.shells')}: ${save.shells}`}>
            <ShellIcon />
            <b>{save.shells.toLocaleString(locale)}</b>
          </span>
        </div>
        {tabs}
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}
