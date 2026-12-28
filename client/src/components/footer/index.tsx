import styled from "styled-components";

export const Footer = () => (
  <Bar>
    {/* A full page load, so the unsaved-files warning still fires. */}
    <a href="/privacy-policy">Privacy</a>
    <a
      href="https://github.com/n3d06/throw-files/releases/latest"
      target="_blank"
      rel="noopener noreferrer"
    >
      Android app
    </a>
    <a
      href="https://github.com/n3d06/throw-files"
      target="_blank"
      rel="noopener noreferrer"
    >
      GitHub
    </a>
  </Bar>
);

const Bar = styled.footer`
  display: flex;
  justify-content: center;
  gap: 8px;
  padding: 16px 16px calc(16px + env(safe-area-inset-bottom));
  font-size: 13px;

  a {
    padding: 8px 12px;
    color: var(--muted);
    text-decoration: none;
  }

  a:hover {
    color: var(--text);
    text-decoration: underline;
  }
`;
