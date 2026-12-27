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
          <path className="cookie" d={COOKIE_PATH} />
          {/* Material "send", the same mark as the Android app. */}
          <path className="arrow" d="M2.01 21 23 12 2.01 3 2 10l15 2-15 2z" transform="translate(13.5 12.5)" />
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

/**
 * Material 3 Expressive "Cookie 9-sided", as in the Android app: a circle
 * whose radius rises and falls nine times, with one scallop pointing up.
 */
const COOKIE_PATH = (() => {
  const points = Array.from({ length: 144 }, (_, i) => {
    const t = (i / 144) * 2 * Math.PI;
    const r = 21.6 + 2.4 * Math.cos(9 * t);
    const a = t - Math.PI / 2;
    return `${(24 + r * Math.cos(a)).toFixed(2)} ${(24 + r * Math.sin(a)).toFixed(2)}`;
  });
  return `M${points.join("L")}Z`;
})();

const LogoMark = styled.svg`
  width: 24px;
  height: 24px;
  flex-shrink: 0;

  /* The favicon: one grey that reads on both themes. */
  .cookie {
    fill: #808080;
    transform-origin: 24px 24px;
    transition: transform 0.5s var(--md-ease-emphasized-decelerate);
  }

  .arrow {
    fill: #ffffff;
  }

  /* The scallops turn under a still arrow. */
  a:hover > & .cookie {
    transform: rotate(40deg);
  }

  @media (prefers-reduced-motion: reduce) {
    .cookie {
      transition: none;
    }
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
