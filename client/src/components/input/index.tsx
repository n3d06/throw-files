import styled from "styled-components";
import { InputHTMLAttributes } from "react";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  "aria-label"?: string;
  "aria-describedby"?: string;
}

export const Input = (props: InputProps) => <StyledInput {...props} />;

/** Win32 edit box: 1px frame, blue when focused. */
const StyledInput = styled.input`
  width: 100%;
  box-sizing: border-box;
  background: var(--md-surface-container-high);
  border: none;
  box-shadow: inset 0 0 0 1px var(--md-outline);
  color: var(--md-on-surface);
  caret-color: var(--md-primary);
  border-radius: var(--md-shape-xs);
  font-size: 16px; /* below 16px iOS zooms in on focus */
  line-height: 24px;
  padding: 0 8px;
  outline: none;
  transition: box-shadow 0.15s var(--md-ease-standard);

  &::placeholder {
    color: var(--md-on-surface-variant);
  }

  &:hover:not(:focus) {
    box-shadow: inset 0 0 0 1px var(--md-on-surface);
  }

  &:focus,
  &:focus-visible {
    outline: none;
    box-shadow: inset 0 0 0 1px var(--btn-hot);
  }
`;
