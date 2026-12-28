import { useI18n } from '../i18n/I18nProvider.tsx';
import { LanguageList } from './LanguageList.tsx';
import { Modal } from './Modal.tsx';

export type Info = 'language' | 'help';

export function InfoModal({ kind, onClose }: { kind: Info; onClose: () => void }) {
  const { t } = useI18n();
  if (kind === 'language')
    return (
      <Modal title={t('lang.title')} onClose={onClose}>
        <LanguageList />
      </Modal>
    );
  return (
    <Modal title={t('help.title')} onClose={onClose}>
      <ol className="steps">
        <li>{t('help.merge')}</li>
        <li>{t('help.defend')}</li>
        <li>{t('help.skill')}</li>
      </ol>
    </Modal>
  );
}
