import styled, { css } from "styled-components";

/** The one field on the page: a round outline that lifts a little in use. */
export const field = css`
  width: 100%;
  border: 1px solid var(--line);
  border-radius: 26px;
  background: var(--bg);
  font-size: 16px; /* below 16px iOS zooms in on focus */
  line-height: 24px;
  transition:
    border-color 0.15s,
    box-shadow 0.15s;

  &::placeholder {
    color: var(--muted);
    opacity: 1;
  }

  &:hover {
    box-shadow: var(--shadow);
  }

  &:focus {
    outline: none;
    border-color: var(--accent);
    box-shadow: var(--shadow);
  }
`;

export const Input = styled.input`
  ${field}
  height: 52px;
  padding: 0 24px;
`;
