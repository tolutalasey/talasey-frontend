import styles from './ProductPage.module.css';

const paragraphsOf = (text: string | null | undefined) =>
  (text ?? '')
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

const sameWords = (a: string, b: string) =>
  a.replace(/\s+/g, ' ').trim().toLowerCase() === b.replace(/\s+/g, ' ').trim().toLowerCase();

interface Props {
  description: string | null;
  // Shown just above, so a paragraph that repeats it is left out.
  subtitle?: string | null;
  tags: string[];
}

// Under the name: what the product is, then where it sits. Its sizes are in the size picker.
export function ProductIntro({ description, subtitle, tags }: Props) {
  const paragraphs = [...new Set(paragraphsOf(description))].filter(
    (paragraph) => !subtitle || !sameWords(paragraph, subtitle),
  );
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
