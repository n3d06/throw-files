import styled from "styled-components";

export const Footer = () => <Bar>© {new Date().getFullYear()} ThrowFiles</Bar>;

const Bar = styled.footer`
  padding: 10px 16px calc(10px + env(safe-area-inset-bottom));
  border-top: 1px solid var(--line);
  background: var(--stripe);
  color: var(--muted);
`;
