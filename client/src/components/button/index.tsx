import styled, { css, keyframes } from "styled-components";
import { ButtonHTMLAttributes, ReactNode } from "react";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?:
    | "primary"
    | "secondary"
    | "danger"
    | "text"
    | "tertiary"
    | "success";
  size?: "small" | "middle" | "large";
  scale?: "sm" | "md";
  loading?: boolean;
  icon?: ReactNode;
  children?: ReactNode;
  $animate?: boolean;
}

const spin = keyframes`
  to { transform: rotate(360deg); }
`;

export const Button = ({
  variant = "secondary",
  size,
  scale,
  loading,
  icon,
  children,
  disabled,
  $animate,
  ...props
}: ButtonProps) => {
  const sz = scale === "sm" ? "small" : size || "middle";
  return (
    <Btn
      $variant={variant}
      $size={sz}
      $loading={!!loading}
      $animate={$animate}
      disabled={disabled || loading}
      aria-busy={!!loading}
      aria-live={loading ? "polite" : undefined}
      {...props}
    >
      {loading ? (
        <Spin aria-hidden="true" />
      ) : icon ? (
        <IconWrapper aria-hidden="true">{icon}</IconWrapper>
      ) : null}
      {children}
    </Btn>
  );
};

const Spin = styled.span`
  display: inline-block;
  width: 14px;
  height: 14px;
  border: 2px solid currentColor;
  border-top-color: transparent;
  border-radius: 50%;
  animation: ${spin} 0.6s linear infinite;
  flex-shrink: 0;
`;

const IconWrapper = styled.span`
  display: flex;
  align-items: center;
  flex-shrink: 0;
`;

type Size = "small" | "middle" | "large";
type Variant = ButtonProps["variant"];

// Win32 push buttons: flat grey face, 1px border, blue when hot.
const sizeStyles: Record<Size, ReturnType<typeof css>> = {
  small: css`
    padding: 0 12px;
    height: 26px;
  `,
  middle: css`
    padding: 0 16px;
    height: 32px;
  `,
  large: css`
    padding: 0 24px;
    height: 40px;
  `,
};

const variantStyles: Record<NonNullable<Variant>, ReturnType<typeof css>> = {
  /* The default button: a 2px blue frame. */
  primary: css`
    box-shadow: inset 0 0 0 2px var(--btn-hot);
  `,
  secondary: css``,
  danger: css`
    color: var(--md-error);
  `,
  success: css`
    color: var(--md-success);
  `,
  tertiary: css``,
  text: css`
    background: transparent;
    box-shadow: none;
  `,
};

const Btn = styled.button<{
  $variant: NonNullable<Variant>;
  $size: Size;
  $loading: boolean;
  $animate?: boolean;
}>`
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  cursor: default;
  white-space: nowrap;
  border: none;
  font-size: 14px;
  line-height: 20px;
  background: var(--btn-face);
  color: var(--md-on-surface);
  box-shadow: inset 0 0 0 1px var(--btn-border);

  ${(p) => sizeStyles[p.$size]}
  ${(p) => variantStyles[p.$variant]}

  /* 48px touch target even though the button is drawn smaller. */
  @media (pointer: coarse) {
    &::after {
      content: "";
      position: absolute;
      top: 50%;
      left: 50%;
      width: max(100%, 48px);
      height: max(100%, 48px);
      transform: translate(-50%, -50%);
    }
  }

  &:hover:not(:disabled) {
    background: var(--btn-hover);
    box-shadow: inset 0 0 0 1px var(--btn-hot);
  }

  &:active:not(:disabled) {
    background: var(--btn-press);
    box-shadow: inset 0 0 0 1px var(--btn-hot);
  }

  &:disabled {
    color: color-mix(in srgb, var(--md-on-surface) 40%, transparent);
    background: var(--md-surface-container);
    box-shadow: inset 0 0 0 1px var(--md-outline-variant);
  }

  ${(p) =>
    p.$loading &&
    css`
      cursor: wait;
    `}
`;
