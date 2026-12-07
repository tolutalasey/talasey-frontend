'use client';

import { useRef, useState, type ReactNode } from 'react';
import { Modal } from '@/ui/Modal/Modal';
import { TrashIcon } from '../components/icons';
import { useBesideSideMenu } from '../components/side-menu';
import staff from '../components/Staff.module.css';
import styles from './ConfirmButton.module.css';

interface Props {
  // The button on the page, such as "Delete file".
  label: string;
  title: string;
  children: ReactNode;
  // The button in the dialog; it repeats what happens, such as "Delete this file".
  confirm: string;
}

// For actions that can't be undone: asks first, naming the thing and what will happen, then
// sends its form with confirm=on.
export function ConfirmButton({ label, title, children, confirm }: Props) {
  const [open, setOpen] = useState(false);
  const holder = useRef<HTMLSpanElement>(null);
  const beside = useBesideSideMenu(open);
  const go = () => {
    const form = holder.current?.closest('form');
    setOpen(false);
    form?.requestSubmit();
  };
  return (
    <span ref={holder} className={styles.holder}>
      <input type="hidden" name="confirm" value="on" />
      <button type="button" className={staff.dangerButton} onClick={() => setOpen(true)}>
        <TrashIcon />
        {label}
      </button>
      <Modal title={title} isOpen={open} onOpenChange={setOpen} style={beside}>
        <div className={styles.body}>
          {children}
          <div className={styles.actions}>
            <button type="button" className={staff.secondaryLink} onClick={() => setOpen(false)}>
              Keep it
            </button>
            <button type="button" className={styles.confirm} onClick={go} autoFocus>
              {confirm}
            </button>
          </div>
        </div>
      </Modal>
    </span>
  );
}
