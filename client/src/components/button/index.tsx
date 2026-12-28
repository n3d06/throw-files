import styled, { css } from "styled-components";

/** Glossy lime for the one thing to press next, plain grey for the rest. */
export const Button = styled.button.attrs({ type: "button" })<{
  variant?: "primary" | "secondary";
  $big?: boolean;
}>`
  padding: ${(p) => (p.$big ? "12px 32px" : "6px 16px")};
  border: 1px solid var(--field-border);
  border-radius: 5px;
  background: var(--button);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.45),
    0 1px 2px rgba(0, 0, 0, 0.2);
  color: var(--button-text);
  font-size: ${(p) => (p.$big ? "18px" : "13px")};
  font-weight: bold;
  line-height: 20px;
  white-space: nowrap;
  cursor: pointer;

  &:hover:not(:disabled) {
    background: var(--button-hover);
  }

  ${(p) =>
    p.variant === "primary" &&
    css`
      border-color: var(--go-border);
      background: var(--go);
      color: var(--go-text);
      text-shadow: 0 1px 0 rgba(255, 255, 255, 0.6);

      &:hover:not(:disabled) {
        background: var(--go-hover);
      }
    `}

  &:active:not(:disabled) {
    box-shadow: inset 0 2px 4px rgba(0, 0, 0, 0.3);
    transform: translateY(1px);
  }

  &:disabled {
    cursor: default;
    opacity: 0.5;
  }

  @media (pointer: coarse) {
    min-height: 44px;
  }
`;

/** A button that is an underlined blue link. */
export const LinkButton = styled.button.attrs({ type: "button" })`
  /* The margin takes the padding back, so the text lines up with its column. */
  padding: 4px;
  margin: 0 -4px;
  border: none;
  background: none;
  color: var(--link);
  text-decoration: underline;
  cursor: pointer;

  &:hover:not(:disabled) {
    color: var(--error);
  }

  &:disabled {
    color: var(--muted);
    text-decoration: none;
    cursor: default;
  }

  @media (pointer: coarse) {
    min-height: 44px;
    padding: 4px 8px;
    margin: 0 -8px;
  }
`;
