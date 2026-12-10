'use client';

import { useRouter } from 'next/navigation';
import { Component, startTransition, type ErrorInfo, type ReactNode } from 'react';
import styles from './SafeSection.module.css';

interface Props {
  children: ReactNode;
  // Where it is, for the log: "Related products".
  label: string;
  onError: (error: Error, label: string) => void;
  // Parts that are only extras, such as related products, just disappear when they fail.
  hideWhenFailed?: boolean;
  // A plainer version shown in its place when it fails, such as a menu heading as a plain link.
  fallback?: ReactNode;
}

interface BoundaryProps extends Props {
  retry: (reset: () => void) => void;
}

class Boundary extends Component<BoundaryProps, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    this.props.onError(
      Object.assign(error, { stack: `${error.stack ?? ''}\n${info.componentStack ?? ''}` }),
      this.props.label,
    );
  }

  override render() {
    if (!this.state.failed) return this.props.children;
    if (this.props.fallback !== undefined) return this.props.fallback;
    if (this.props.hideWhenFailed) return null;
    return (
      <div className={styles.failed} role="status">
        <p>
          <strong>This part didn&rsquo;t load.</strong> The rest of the page still works.
        </p>
        <button
          type="button"
          className={styles.retry}
          onClick={() => this.props.retry(() => this.setState({ failed: false }))}
        >
          Try again
        </button>
      </div>
    );
  }
}

// One part of a page that can fail on its own without taking the rest of the page with it.
export function SafeSection(props: Props) {
  const router = useRouter();
  const retry = (reset: () => void) =>
    startTransition(() => {
      router.refresh();
      reset();
    });
  return <Boundary {...props} retry={retry} />;
}
