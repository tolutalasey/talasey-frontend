'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Button, Dialog, Heading, Modal, ModalOverlay } from 'react-aria-components';
import { SaveButton } from '../forms/SaveButton';
import { setFormState, useFormState } from '../forms/form-state';
import { CloseIcon } from '@/ui/icons';
import { ChevronLeftIcon, PlusIcon } from './icons';
import staff from './Staff.module.css';
import { useBesideSideMenu } from './side-menu';
import styles from './CreateDialog.module.css';

interface Props {
  // The button that opens it, like "Add product".
  label: string;
  // The dialog's heading, like "New product".
  title: string;
  // The id of the StaffForm inside, which the footer's button sends.
  form: string;
  submitLabel: string;
  busyLabel?: string;
  // Compact for a few fields; full for something with its own page of fields.
  size?: 'compact' | 'full';
  // A small line above the title: the area in compact, the path in full.
  eyebrow?: string;
  description?: ReactNode;
  // Shown beside the fields in a full dialog, like a checklist or a preview.
  aside?: ReactNode;
  // A menu down the side of a full dialog: each label and the CSS selector of its part.
  sections?: { label: string; target: string }[];
  // What is being added, for the question when closing with typed work: "Discard this new post?".
  noun?: string;
  // The question instead, where the dialog changes something that exists: "Discard your changes?".
  discardQuestion?: string;
  // Beside the title in a compact dialog.
  icon?: ReactNode;
  // On the button that opens it; a plus unless given.
  triggerIcon?: ReactNode;
  variant?: 'primary' | 'secondary';
  children: ReactNode;
}

const FIELDS = 'input:not([type=hidden]):not([disabled]), textarea, select';

// Every Add button on the dashboard opens one of these, so they all look and behave the same:
// the same header and buttons, Esc to close, and a question before typed work is thrown away.
export function CreateDialog({
  label,
  title,
  form,
  submitLabel,
  busyLabel = 'Creating…',
  size = 'compact',
  eyebrow,
  description,
  aside,
  sections = [],
  noun = 'item',
  discardQuestion,
  icon,
  triggerIcon = <PlusIcon />,
  variant = 'primary',
  children,
}: Props) {
  const [open, setOpen] = useState(false);
  const [asking, setAsking] = useState(false);
  const { dirty, saves } = useFormState(form);
  const savesWhenOpened = useRef(saves);
  const body = useRef<HTMLDivElement>(null);
  const beside = useBesideSideMenu(open);
  const [current, setCurrent] = useState(0);
  const targets = sections.map((section) => section.target).join('\n');

  // The menu shows the part of the form in view.
  useEffect(() => {
    const scroller = body.current;
    if (!open || !targets || !scroller) return;
    const parts = targets.split('\n');
    const follow = () => {
      const top = scroller.getBoundingClientRect().top + 120;
      let reached = 0;
      parts.forEach((target, index) => {
        const part = scroller.querySelector(target);
        if (part && part.getBoundingClientRect().top <= top) reached = index;
      });
      setCurrent(reached);
    };
    follow();
    scroller.addEventListener('scroll', follow, { passive: true });
    return () => scroller.removeEventListener('scroll', follow);
  }, [open, targets]);

  const goTo = (target: string) =>
    body.current?.querySelector(target)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  useEffect(() => {
    if (open && saves !== savesWhenOpened.current) {
      setOpen(false);
      setAsking(false);
    }
  }, [open, saves]);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() =>
      body.current?.querySelector<HTMLElement>(FIELDS)?.focus(),
    );
    return () => window.clearTimeout(timer);
  }, [open]);

  const show = () => {
    savesWhenOpened.current = saves;
    setOpen(true);
  };

  const close = () => {
    setFormState(form, { dirty: false, problems: { fields: {}, general: [] } });
    setAsking(false);
    setOpen(false);
  };

  const askToClose = () => (dirty ? setAsking(true) : close());

  const full = size === 'full';
  // Back to the list the dialog was opened from: the last part of the eyebrow, like Products.
  const backLabel = eyebrow?.split(' / ').pop() ?? 'Back';

  return (
    <>
      <Button
        className={variant === 'primary' ? styles.trigger : styles.triggerSecondary}
        onPress={show}
      >
        {triggerIcon}
        {label}
      </Button>
      <ModalOverlay
        isOpen={open}
        isDismissable={!full}
        onOpenChange={(next) => (next ? show() : askToClose())}
        className={full ? styles.fullOverlay : styles.overlay}
        style={beside}
      >
        <Modal className={full ? styles.fullModal : styles.modal}>
          <Dialog className={styles.dialog}>
            {full ? (
              <div ref={body} className={styles.fullBody}>
                <div className={styles.page}>
                  <header className={staff.pageHeader}>
                    <Button className={`${staff.back} ${styles.backButton}`} onPress={askToClose}>
                      <ChevronLeftIcon />
                      {backLabel}
                    </Button>
                    <div className={staff.headRow}>
                      <div className={staff.headText}>
                        <Heading slot="title" className={staff.pageTitle}>
                          {title}
                        </Heading>
                        {description && <p className={staff.pageLead}>{description}</p>}
                      </div>
                      <div className={staff.headActions}>
                        <Button className={styles.cancel} onPress={askToClose}>
                          Cancel
                        </Button>
                        <SaveButton form={form} label={submitLabel} busyLabel={busyLabel} />
                      </div>
                    </div>
                  </header>
                  <div
                    className={aside ? styles.withAside : styles.single}
                    data-sections={sections.length > 0 || undefined}
                  >
                    {sections.length > 0 && (
                      <nav className={styles.sections} aria-label="Parts of the form">
                        {sections.map((section, index) => (
                          <button
                            key={section.target}
                            type="button"
                            className={styles.section}
                            aria-current={index === current ? 'true' : undefined}
                            onClick={() => goTo(section.target)}
                          >
                            {section.label}
                          </button>
                        ))}
                      </nav>
                    )}
                    <div className={styles.main}>
                      {children}
                      <div className={staff.saveBar} data-dirty={dirty || undefined}>
                        <p className={staff.saveState} aria-live="polite">
                          <span className={staff.saveDot} aria-hidden="true" />
                          {dirty ? 'Unsaved changes' : 'Nothing saved yet'}
                        </p>
                        <div className={staff.saveActions}>
                          <Button className={styles.cancel} onPress={askToClose}>
                            Cancel
                          </Button>
                          <SaveButton form={form} label={submitLabel} busyLabel={busyLabel} />
                        </div>
                      </div>
                    </div>
                    {aside && <aside className={styles.aside}>{aside}</aside>}
                  </div>
                </div>
              </div>
            ) : (
              <>
                <header className={styles.header}>
                  {icon && <span className={styles.icon}>{icon}</span>}
                  <div className={styles.heading}>
                    {eyebrow && <span className={styles.eyebrow}>{eyebrow}</span>}
                    <Heading slot="title" className={styles.title}>
                      {title}
                    </Heading>
                    {description && <p className={styles.description}>{description}</p>}
                  </div>
                  <Button className={styles.close} aria-label="Close" onPress={askToClose}>
                    <CloseIcon />
                  </Button>
                </header>
                <div ref={body} className={styles.body}>
                  {children}
                </div>
                <footer className={styles.footer}>
                  <span className={styles.hint}>Esc to close</span>
                  <div className={styles.footerActions}>
                    <Button className={styles.cancel} onPress={askToClose}>
                      Cancel
                    </Button>
                    <SaveButton form={form} label={submitLabel} busyLabel={busyLabel} />
                  </div>
                </footer>
              </>
            )}

            {asking && (
              <div className={styles.askLayer}>
                <div
                  className={styles.ask}
                  role="alertdialog"
                  aria-labelledby={`${form}-discard`}
                  aria-describedby={`${form}-discard-text`}
                >
                  <h3 id={`${form}-discard`} className={styles.askTitle}>
                    {discardQuestion ?? `Discard this new ${noun}?`}
                  </h3>
                  <p id={`${form}-discard-text`} className={styles.description}>
                    What you&apos;ve typed isn&apos;t saved anywhere yet.
                  </p>
                  <div className={styles.footerActions}>
                    <Button className={styles.cancel} autoFocus onPress={() => setAsking(false)}>
                      Keep editing
                    </Button>
                    <Button className={styles.discard} onPress={close}>
                      Discard
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </Dialog>
        </Modal>
      </ModalOverlay>
    </>
  );
}
