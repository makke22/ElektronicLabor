import type { HTMLAttributes, ReactNode } from 'react';
import { cx } from '../cx';
import styles from './Card.module.css';

export interface CardProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  title?: ReactNode;
  /** Überschriftenebene des Titels */
  titleAs?: 'h2' | 'h3' | 'h4';
  as?: 'div' | 'section' | 'article';
  padding?: 'regular' | 'none';
  children?: ReactNode;
}

/** Fläche mit sanftem Schatten (Grouped-Stil). */
export function Card({
  title,
  titleAs: Heading = 'h2',
  as: Tag = 'div',
  padding = 'regular',
  className,
  children,
  ...rest
}: CardProps) {
  return (
    <Tag className={cx(styles.card, padding === 'none' && styles.flush, className)} {...rest}>
      {title !== undefined && <Heading className={styles.title}>{title}</Heading>}
      {children}
    </Tag>
  );
}
