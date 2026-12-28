import styled, { css } from "styled-components";

/** Primary is the one thing to press next; there is only one on screen. */
export const Button = styled.button.attrs({ type: "button" })<{
  variant?: "primary" | "secondary";
}>`
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 40px;
  padding: 0 20px;
  border-radius: 20px;
  font-weight: 500;
  white-space: nowrap;

  /* 48px touch target around the smaller button. */
  &::after {
    content: "";
    position: absolute;
    inset: -4px 0;
  }

  ${(p) =>
    p.variant === "primary"
      ? css`
          background: var(--accent);
          color: var(--on-accent);

          &:hover:not(:disabled) {
            background: var(--accent-hover);
          }
        `
      : css`
          background: var(--soft);

          &:hover:not(:disabled) {
            background: var(--soft-hover);
          }
        `}

  &:disabled {
    background: var(--soft);
    color: var(--muted);
    opacity: 0.7;
  }
`;
