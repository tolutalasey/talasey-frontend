import { Button } from '@/ui/Button/Button';
import { staffStyles as styles } from '@/features/staff';
import { loadOldProductWords } from '../actions';

// `after` is where the last run stopped, so the next one carries on from there.
export function OldWordsPanel({ after }: { after?: string }) {
  return (
    <form action={loadOldProductWords} className={`${styles.panel} ${styles.stack}`}>
      {after && <input type="hidden" name="after" value={after} />}
      <h2>Words from the current site</h2>
      <p>
        Product pages that nobody has edited yet show the words copied from talasey.co.uk. Load them
        so they are saved with each product and come in the master sheet&apos;s Page words tab.
        Nothing changes on the site.
      </p>
      <div>
        <Button type="submit" variant="secondary">
          Load the current site&apos;s words
        </Button>
      </div>
    </form>
  );
}
