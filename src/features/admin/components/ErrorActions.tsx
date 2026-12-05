import { SaveButton, StaffForm } from '@/features/staff';
import { TextAreaField } from '@/ui/TextAreaField/TextAreaField';
import { setErrorStatus } from '../error-actions';
import type { ErrorGroupEntry } from '../types';
import log from './ErrorLog.module.css';

const FORM = 'error-status';

// Mark a problem fixed once it's sorted. It opens again by itself if it happens after that.
export function ErrorActions({ group }: { group: ErrorGroupEntry }) {
  return (
    <StaffForm id={FORM} action={setErrorStatus} className={log.actions}>
      <input type="hidden" name="id" value={group.id} />
      <TextAreaField
        label="Note"
        name="note"
        defaultValue={group.note ?? ''}
        description="What was wrong and what you did, for whoever sees it next."
      />
      <div className={log.buttons}>
        {group.status !== 'fixed' && (
          <SaveButton
            form={FORM}
            name="status"
            value="fixed"
            label="Mark as fixed"
            busyLabel="Saving…"
          />
        )}
        {group.status !== 'ignored' && (
          <SaveButton
            form={FORM}
            name="status"
            value="ignored"
            label="Ignore"
            busyLabel="Saving…"
            variant="secondary"
          />
        )}
        {group.status !== 'new' && (
          <SaveButton
            form={FORM}
            name="status"
            value="new"
            label="Open again"
            busyLabel="Saving…"
            variant="secondary"
          />
        )}
      </div>
    </StaffForm>
  );
}
