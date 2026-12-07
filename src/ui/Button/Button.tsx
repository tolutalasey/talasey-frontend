'use client';

import { useFormStatus } from 'react-dom';
import { Button as AriaButton, type ButtonProps as AriaButtonProps } from 'react-aria-components';
import styles from './Button.module.css';

export type ButtonVariant =
  'primary' | 'secondary' | 'quiet' | 'danger' | 'onDark' | 'outlineOnDark';

export type ButtonSize = 'regular' | 'compact';

export const buttonClass: Record<ButtonVariant, string> = {
  primary: 'button',
  secondary: 'button-secondary',
  quiet: 'button-quiet',
  danger: 'button-danger',
  onDark: 'button-on-dark',
  outlineOnDark: 'button-outline-on-dark',
};

export interface ButtonProps extends Omit<AriaButtonProps, 'className' | 'style'> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  block?: boolean;
  className?: string;
}

// A submit button knows when its form is being sent: it shows it is working and can't be
// pressed again. With several buttons, only the one pressed shows the spinner.
function useSending(type: ButtonProps['type'], name?: string, value?: string) {
  const { pending, data } = useFormStatus();
  if (type !== 'submit' || !pending) return { sending: false, waiting: false };
  const pressed = !name || data?.get(name) === value;
  return { sending: pressed, waiting: !pressed };
}

export function Button({
  variant = 'primary',
  size = 'regular',
  block = false,
  className,
  isPending,
  isDisabled,
  ...props
}: ButtonProps) {
  const { sending, waiting } = useSending(
    props.type,
    props.name,
    props.value as string | undefined,
  );
  return (
    <AriaButton
      {...props}
      isPending={isPending || sending}
      isDisabled={isDisabled || waiting}
      className={[
        styles.button,
        buttonClass[variant],
        size === 'compact' && 'button-compact',
        block && 'button-block',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    />
  );
}
