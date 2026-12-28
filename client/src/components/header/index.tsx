import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import styled from "styled-components";
import { Moon, Sun } from "lucide-react";
import {
  currentTheme,
  onSystemThemeChange,
  savedTheme,
  setTheme,
  type Theme,
} from "../../utils/theme";

/** Where the home page puts its connection status, top right. */
export const STATUS_SLOT_ID = "header-status";

export const Header = () => {
  const [theme, setThemeState] = useState<Theme>(currentTheme);

  // Until the user picks one, keep following the OS as it changes.
  useEffect(
    () =>
      onSystemThemeChange((system) => {
        if (!savedTheme()) setThemeState(system);
      }),
    [],
  );

  const toggleTheme = () => {
    const next: Theme = theme === "dark" ? "light" : "dark";
    setTheme(next);
    setThemeState(next);
  };

  const label = theme === "dark" ? "Switch to light theme" : "Switch to dark theme";

  return (
    <HeaderContainer>
      <LogoLink to="/">
        <Wordmark />
      </LogoLink>
      <StatusSlot id={STATUS_SLOT_ID} />
      <ThemeButton
        type="button"
        onClick={toggleTheme}
        title={label}
        aria-label={label}
      >
        {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
      </ThemeButton>
    </HeaderContainer>
  );
};

/** A file with an arrow flying into it: MARK48 in scripts/make-icons.js. */
const MARK_PATH =
  "M23.9 3H34A7 7 0 0 1 41 10V38A7 7 0 0 1 34 45H14A7 7 0 0 1 7 38V29.75H21.86L18.56 33.06A2.75 2.75 0 0 0 22.44 36.94L30.44 28.94A2.75 2.75 0 0 0 30.44 25.06L22.44 17.06A2.75 2.75 0 0 0 18.56 20.94L21.86 24.25H7V19.9A7 7 0 0 1 9.05 14.95L18.95 5.05A7 7 0 0 1 23.9 3Z";

/** The logo, sized by the font size around it. */
export const Wordmark = () => (
  <Mark>
    <svg viewBox="4 0 40 48" aria-hidden="true">
      <path d={MARK_PATH} />
    </svg>
    ThrowFiles
  </Mark>
);

const Mark = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 0.28em;
  font-weight: 500;
  letter-spacing: -0.03em;
  line-height: 1.2;
  color: var(--text);

  svg {
    height: 0.95em;
    fill: var(--accent);
  }
`;

const HeaderContainer = styled.header`
  display: flex;
  align-items: center;
  gap: 4px;
  height: 64px;
  flex-shrink: 0;
  padding: 0 12px 0 20px;
`;

const LogoLink = styled(Link)`
  font-size: 18px;
  text-decoration: none;

  /* The start page has the big one. */
  html[data-landing] & {
    display: none;
  }
`;

const StatusSlot = styled.div`
  display: flex;
  min-width: 0;
  margin-left: auto;
`;

const ThemeButton = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  border-radius: 50%;
  color: var(--muted);

  &:hover {
    background: var(--soft);
    color: var(--text);
  }
`;
