import { CheckCircleIcon } from './icons';
import styles from './ReadyChecklist.module.css';

export interface ReadyItem {
  label: string;
  done: boolean;
  optional?: boolean;
}

interface Props {
  title: string;
  items: ReadyItem[];
  note?: string;
}

// A short list of what is still missing, ticked off as the form is filled in.
export function ReadyChecklist({ title, items, note }: Props) {
  const needed = items.filter((item) => !item.optional);
  const done = needed.filter((item) => item.done).length;
  return (
    <section className={styles.panel} aria-label={title}>
      <div className={styles.head}>
        <h2 className={styles.title}>{title}</h2>
        <span className={styles.count}>
          {done} of {needed.length}
        </span>
      </div>
      <div
        className={styles.bar}
        role="progressbar"
        aria-label={`${done} of ${needed.length} done`}
        aria-valuemin={0}
        aria-valuemax={needed.length}
        aria-valuenow={done}
      >
        <span style={{ width: `${needed.length ? (done / needed.length) * 100 : 100}%` }} />
      </div>
      <ul className={styles.list}>
        {items.map((item) => (
          <li key={item.label} data-done={item.done || undefined}>
            {item.done ? (
              <CheckCircleIcon className={styles.tick} />
            ) : (
              <span className={styles.ring} aria-hidden="true" />
            )}
            <span>
              {item.label}
              {item.optional && <span className={styles.optional}> (optional)</span>}
              <span className={styles.hidden}>{item.done ? ', done' : ', still to do'}</span>
            </span>
          </li>
        ))}
      </ul>
      {note && <p className={styles.note}>{note}</p>}
    </section>
  );
}
