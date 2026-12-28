import styled, { css } from "styled-components";

/** Square and sunken, as text boxes were. */
export const field = css`
  width: 100%;
  border: 1px solid var(--field-border);
  border-radius: 3px;
  background: var(--field);
  box-shadow: inset 0 1px 3px rgba(0, 0, 0, 0.18);
  font-size: 16px; /* below 16px iOS zooms in on focus */

  &::placeholder {
    color: var(--muted);
    opacity: 1;
  }

  &:focus {
    outline: none;
    border-color: var(--link);
    box-shadow:
      inset 0 1px 3px rgba(0, 0, 0, 0.18),
      0 0 5px var(--link);
  }
`;

export const Input = styled.input`
  ${field}
  height: 38px;

  @media (pointer: coarse) {
    height: 44px; /* as tall as the buttons beside it */
  }

  padding: 0 10px;
`;
