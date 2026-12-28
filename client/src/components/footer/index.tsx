import styled from "styled-components";

export const Footer = () => <Bar>© {new Date().getFullYear()} ThrowFiles</Bar>;

const Bar = styled.footer`
  padding: 10px 20px calc(10px + env(safe-area-inset-bottom));
  border-top: 1px solid var(--line);
  background: var(--stripe);
  color: var(--muted);

  @media (max-width: 700px) {
    padding-left: 12px;
  }
`;
