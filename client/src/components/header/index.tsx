import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import styled, { keyframes } from "styled-components";
import { Moon, Sun } from "lucide-react";
import {
  currentTheme,
  onSystemThemeChange,
  savedTheme,
  setTheme,
  type Theme,
} from "../../utils/theme";

const spinIn = keyframes`
  from { opacity: 0; transform: rotate(-90deg) scale(0.6); }
  to { opacity: 1; transform: rotate(0) scale(1); }
`;

/** Where the home page puts its connection status, next to the logo. */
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
        <LogoMark viewBox="0 0 48 48" aria-hidden="true">
          <path d={MARK_PATH} />
        </LogoMark>
        <LogoText>
          <span>Throw</span>Files
        </LogoText>
      </LogoLink>
      <StatusSlot id={STATUS_SLOT_ID} />
      <NavActions aria-label="Main navigation">
        <NavButton
          type="button"
          onClick={toggleTheme}
          title={label}
          aria-label={label}
        >
          <ThemeIcon key={theme} aria-hidden="true">
            {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
          </ThemeIcon>
        </NavButton>
      </NavActions>
    </HeaderContainer>
  );
};

/** The title bar. */
const HeaderContainer = styled.header`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 8px 0 12px;
  height: 48px;
  background: var(--md-surface);
  box-shadow: var(--md-elevation-2);
`;

const LogoLink = styled(Link)`
  display: flex;
  align-items: center;
  gap: 8px;
  text-decoration: none;
  border-radius: var(--md-shape-full);
  padding-right: 8px;
`;

/** A file with an arrow flying into it: MARK48 in scripts/make-icons.js. */
const MARK_PATH =
  "M23.9 3H34A7 7 0 0 1 41 10V38A7 7 0 0 1 34 45H14A7 7 0 0 1 7 38V29.75H21.86L18.56 33.06A2.75 2.75 0 0 0 22.44 36.94L30.44 28.94A2.75 2.75 0 0 0 30.44 25.06L22.44 17.06A2.75 2.75 0 0 0 18.56 20.94L21.86 24.25H7V19.9A7 7 0 0 1 9.05 14.95L18.95 5.05A7 7 0 0 1 23.9 3Z";

const LogoMark = styled.svg`
  width: 24px;
  height: 24px;
  flex-shrink: 0;
  /* The favicon's grey, which reads on both themes. */
  fill: #808080;
  transition: transform 0.3s var(--md-ease-emphasized-decelerate);

  a:hover > & {
    transform: translateX(2px);
  }
`;

/** "Throw" in the quieter text colour, to go with the grey mark. */
const LogoText = styled.span`
  font-size: 15px;
  line-height: 20px;
  color: var(--md-on-surface);

  span {
    color: var(--md-on-surface-variant);
  }
`;

const StatusSlot = styled.div`
  flex: 1;
  display: flex;
  min-width: 0;
  padding: 0 8px 0 4px;
`;

const NavActions = styled.nav`
  display: flex;
  align-items: center;
  gap: 4px;
`;

/** A toolbar button. */
const NavButton = styled.button`
  position: relative;

  /* 48px touch target around the smaller button. */
  &::after {
    content: "";
    position: absolute;
    inset: -8px;
  }

  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border: none;
  border-radius: 5px;
  background: transparent;
  color: var(--md-on-surface);

  &:hover {
    background: var(--tool-hover);
  }
`;

const ThemeIcon = styled.span`
  display: flex;
  animation: ${spinIn} 0.4s var(--md-ease-emphasized-decelerate) both;
`;
