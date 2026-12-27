import styled from "styled-components";
import { Github, Smartphone } from "lucide-react";

/** Height of the status bar; what floats at the bottom sits above it. */
export const STATUS_BAR = "calc(28px + env(safe-area-inset-bottom))";

export const Footer = () => (
  <Bar>
    <span>© {new Date().getFullYear()} ThrowFiles</span>
    {/* A full page load, so the unsaved-files warning still fires. */}
    <a href="/privacy-policy">Privacy</a>
    <a
      href="https://github.com/n3d06/throw-files/releases/latest"
      target="_blank"
      rel="noopener noreferrer"
    >
      <Smartphone size={14} aria-hidden="true" />
      Android app
    </a>
    <a
      href="https://github.com/n3d06/throw-files"
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Source on GitHub"
    >
      <Github size={14} />
    </a>
  </Bar>
);

/** A status bar along the bottom of the window. */
const Bar = styled.footer`
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 800;
  display: flex;
  height: ${STATUS_BAR};
  padding: 0 4px env(safe-area-inset-bottom);
  background: var(--md-surface);
  border-top: 1px solid var(--md-outline-variant);
  color: var(--md-on-surface-variant);
  font-size: 12px;
  line-height: 16px;
  white-space: nowrap;

  > * {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 0 8px;
  }

  > :first-child {
    flex: 1;
    min-width: 0;
    overflow: hidden;
  }

  > a {
    color: inherit;
    text-decoration: none;
  }

  /* The favicon's grey: 3:1 or more on both themes. */
  > a svg {
    color: #808080;
  }

  > a:hover {
    background: var(--tool-hover);
    color: var(--md-on-surface);
  }

  > a:hover svg {
    color: inherit;
  }
`;
