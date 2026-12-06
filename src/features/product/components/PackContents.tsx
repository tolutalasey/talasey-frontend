import styles from './ProductPage.module.css';

// What comes in the chosen project pack, under the price.
export function PackContents({ items }: { items: string[] }) {
  if (items.length === 0) return null;
  return (
    <section className={styles.packContents} aria-labelledby="pack-contents-title">
      <h2 id="pack-contents-title">What&rsquo;s in the pack</h2>
      <ul>
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </section>
  );
}
