import { Card } from '../ui/components/Card';
import { Legend } from '../ui/components/Legend';
import { ChevronRightIcon } from '../ui/icons';
import { modulesByGroup } from './modules';
import { href } from './router';
import { Toolbar } from './Toolbar';
import { useDocumentTitle } from './useDocumentTitle';
import styles from './pages.module.css';

const groups = modulesByGroup();

export function HomePage() {
  useDocumentTitle();
  return (
    <>
      <Toolbar />
      <div className={styles.page}>
        <header className={styles.hero}>
          <h1 className={styles.largeTitle}>ElektroLab</h1>
          <p className={styles.intro}>
            Hier baust du Schaltungen, veränderst Werte und siehst sofort, was passiert. Du misst mit dem
            Multimeter und übst die Formeln. Wähl ein Thema und leg los!
          </p>
        </header>

        {groups.map(({ group, modules }) => {
          const headingId = `home-group-${group.replace(/\W+/g, '-')}`;
          return (
            <section key={group} aria-labelledby={headingId} className={styles.section}>
              <h2 id={headingId} className={styles.sectionTitle}>
                {group}
              </h2>
              <ul className={styles.tiles}>
                {modules.map(({ id, title, summary, Icon }) => (
                  <li key={id}>
                    <a href={href(`/${id}`)} className={styles.tile}>
                      <span className={styles.tileIcon}>
                        <Icon size="var(--icon-size)" />
                      </span>
                      <span className={styles.tileText}>
                        <span className={styles.tileTitle}>{title}</span>
                        <span className={styles.tileSummary}>{summary}</span>
                      </span>
                      <ChevronRightIcon className={styles.tileChevron} size="var(--icon-size-small)" />
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}

        <Card
          as="section"
          title="Farben der Größen"
          aria-label="Farben der Größen"
          className={styles.legendCard}
        >
          <p className={styles.cardText}>
            Jede Größe hat in der ganzen App dieselbe Farbe. Das Formelzeichen steht immer dabei.
          </p>
          <Legend />
        </Card>
      </div>
    </>
  );
}
