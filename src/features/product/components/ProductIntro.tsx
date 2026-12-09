import styles from './ProductPage.module.css';

const paragraphsOf = (text: string | null | undefined) =>
  (text ?? '')
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

interface Props {
  description: string | null;
  tags: string[];
}

// Under the name: what the product is, then where it sits. Its sizes are in the size picker.
export function ProductIntro({ description, tags }: Props) {
  const paragraphs = [...new Set(paragraphsOf(description))];
  return (
    <>
      {paragraphs.map((paragraph) => (
        <p key={paragraph} className={styles.description}>
          {paragraph}
        </p>
      ))}
      {tags.length > 0 && <p className={styles.tags}>{tags.join(', ')}</p>}
    </>
  );
}
