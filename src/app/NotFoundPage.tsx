import { Button } from '../ui/components/Button';
import { navigate } from './router';
import { Toolbar } from './Toolbar';
import { useDocumentTitle } from './useDocumentTitle';
import styles from './pages.module.css';

export function NotFoundPage() {
  useDocumentTitle('Seite nicht gefunden');
  return (
    <>
      <Toolbar title="Seite nicht gefunden" />
      <div className={styles.page}>
        <div className={styles.empty}>
          <p className={styles.intro}>
            Diese Seite gibt es nicht. Vielleicht hat sich ein Tippfehler im Link versteckt.
          </p>
          <Button onClick={() => navigate('/')}>Zur Übersicht</Button>
        </div>
      </div>
    </>
  );
}
