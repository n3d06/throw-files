import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import styled, { keyframes } from "styled-components";
import { Github, Moon, Sun } from "lucide-react";
import {
  currentTheme,
  onSystemThemeChange,
  savedTheme,
  setTheme,
  type Theme,
} from "../../utils/theme";

const slideDown = keyframes`
  from { transform: translateY(-100%); opacity: 0; }
  to { transform: translateY(0); opacity: 1; }
`;

const spinIn = keyframes`
  from { opacity: 0; transform: rotate(-90deg) scale(0.6); }
  to { opacity: 1; transform: rotate(0) scale(1); }
`;

export const Header = () => {
  const [theme, setThemeState] = useState<Theme>(currentTheme);
  const [scrolled, setScrolled] = useState(false);

  // MD3 top app bar: flat at the top of the page, raised once content scrolls
  // underneath it.
  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 0);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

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
    <HeaderContainer $scrolled={scrolled}>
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
      <NavActions aria-label="Main navigation">
        <NavButton
          type="button"
          onClick={toggleTheme}
          title={label}
          aria-label={label}
        >
          <ThemeIcon key={theme} aria-hidden="true">
            {theme === "dark" ? <Sun size={20} /> : <Moon size={20} />}
          </ThemeIcon>
        </NavButton>
        <NavAnchor
          href="https://github.com/n3d06/throw-files"
          target="_blank"
          rel="noopener noreferrer"
          title="View source on GitHub"
          aria-label="View source on GitHub"
        >
          <Github size={20} />
        </NavAnchor>
      </NavActions>
    </HeaderContainer>
  );
};

/** MD3 small top app bar: 64dp, surface colour, Title large. */
const HeaderContainer = styled.header<{ $scrolled: boolean }>`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 8px 0 16px;
  height: 64px;
  background: ${(p) =>
    p.$scrolled ? "var(--md-surface-container)" : "var(--md-surface)"};
  box-shadow: ${(p) => (p.$scrolled ? "var(--md-elevation-2)" : "none")};
  transition:
    background-color 0.25s var(--md-ease-standard),
    box-shadow 0.25s var(--md-ease-standard);
  animation: ${slideDown} 0.4s var(--md-ease-emphasized-decelerate) both;
`;

const LogoLink = styled(Link)`
  display: flex;
  align-items: center;
  gap: 12px;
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
  width: 40px;
  height: 40px;
  flex-shrink: 0;

  .cookie {
    fill: var(--md-primary);
    transform-origin: 24px 24px;
    transition: transform 0.5s var(--md-ease-emphasized-decelerate);
  }

  .arrow {
    fill: var(--md-on-primary);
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

/** Title large: 22/28. "Throw" in the brand colour, as in the Android app. */
const LogoText = styled.span`
  font-size: 22px;
  font-weight: 400;
  line-height: 28px;
  letter-spacing: 0;
  color: var(--md-on-surface);

  span {
    color: var(--md-primary);
  }
`;

const NavActions = styled.nav`
  display: flex;
  align-items: center;
  gap: 4px;
`;

/** Standard icon button: 40dp, round state layer. */
const navItemStyles = `
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: var(--md-shape-full);
  color: var(--md-on-surface-variant);
  background: transparent;
  cursor: pointer;
  border: none;
  transition: background 0.15s var(--md-ease-standard);

  /* 48dp touch target around the 40dp button. */
  &::before {
    content: "";
    position: absolute;
    inset: -4px;
  }

  &:hover {
    background: color-mix(in srgb, var(--md-on-surface-variant) 8%, transparent);
  }

  &:active {
    background: color-mix(in srgb, var(--md-on-surface-variant) 10%, transparent);
  }
`;

const NavAnchor = styled.a`
  ${navItemStyles}
`;

const NavButton = styled.button`
  ${navItemStyles}
`;

const ThemeIcon = styled.span`
  display: flex;
  animation: ${spinIn} 0.4s var(--md-ease-emphasized-decelerate) both;
`;
