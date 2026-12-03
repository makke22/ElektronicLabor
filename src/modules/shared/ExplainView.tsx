import type { Block, ExplainSection } from '../../content';
import { Callout } from '../../ui/components/Callout';
import { Card } from '../../ui/components/Card';
import { Formula } from '../../ui/components/Formula';
import { RichText } from './RichText';
import styles from './ExplainView.module.css';

function BlockView({ block }: { block: Block }) {
  switch (block.type) {
    case 'p':
      return (
        <p className={styles.p}>
          <RichText text={block.text} />
        </p>
      );
    case 'formula':
      return <Formula display tex={block.tex} label={block.spoken} className={styles.formula} />;
    case 'example':
      return (
        <Card title={block.title} titleAs="h3" className={styles.example}>
          <p className={styles.p}>
            <RichText text={block.text} />
          </p>
        </Card>
      );
    case 'note':
      return (
        <Callout variant={block.variant}>
          <RichText text={block.text} />
        </Callout>
      );
    case 'list':
      return (
        <ul className={styles.list}>
          {block.items.map((item, i) => (
            <li key={i}>
              <RichText text={item} />
            </li>
          ))}
        </ul>
      );
  }
}

/** Erklären-Ansicht: Abschnitte mit Text, Formeln, Beispielen und Hinweisen in lesbarer Zeilenlänge. */
export function ExplainView({ sections }: { sections: readonly ExplainSection[] }) {
  return (
    <article className={styles.article}>
      {sections.map((section) => {
        const headingId = `explain-${section.id}`;
        return (
          <section key={section.id} className={styles.section} aria-labelledby={headingId}>
            <h2 id={headingId} className={styles.title}>
              {section.title}
            </h2>
            {section.body.map((block, i) => (
              <BlockView key={i} block={block} />
            ))}
          </section>
        );
      })}
    </article>
  );
}
