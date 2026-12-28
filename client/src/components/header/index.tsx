import { Link, useLocation } from "react-router-dom";
import styled from "styled-components";

/** A file with an arrow flying into it: MARK48 in scripts/make-icons.js. */
const MARK_PATH =
  "M23.9 3H34A7 7 0 0 1 41 10V38A7 7 0 0 1 34 45H14A7 7 0 0 1 7 38V29.75H21.86L18.56 33.06A2.75 2.75 0 0 0 22.44 36.94L30.44 28.94A2.75 2.75 0 0 0 30.44 25.06L22.44 17.06A2.75 2.75 0 0 0 18.56 20.94L21.86 24.25H7V19.9A7 7 0 0 1 9.05 14.95L18.95 5.05A7 7 0 0 1 23.9 3Z";

const REPO = "https://github.com/n3d06/throw-files";

export const Header = () => {
  const { pathname } = useLocation();
  return (
    <Banner>
      <Logo to="/">
        <svg viewBox="4 0 40 48" aria-hidden="true">
          <path d={MARK_PATH} />
        </svg>
        ThrowFiles
      </Logo>
      <Slogan>Send files straight to another device</Slogan>
      <Tabs aria-label="Main navigation">
        <Link to="/" aria-current={pathname === "/" ? "page" : undefined}>
          Transfer
        </Link>
        {/* A full page load, so the unsaved-files warning still fires. */}
        <a
          href="/privacy-policy"
          aria-current={pathname === "/privacy-policy" ? "page" : undefined}
        >
          Privacy
        </a>
        <a href={`${REPO}/releases/latest`} target="_blank" rel="noopener noreferrer">
          Android app
        </a>
        <a href={REPO} target="_blank" rel="noopener noreferrer">
          Source
        </a>
      </Tabs>
    </Banner>
  );
};

const Banner = styled.header`
  position: relative;
  padding: 18px 20px 0;
  background: var(--banner);
  color: #fff;
`;

const Logo = styled(Link)`
  display: inline-flex;
  align-items: center;
  gap: 10px;
  font-family: var(--font-logo);
  font-weight: 900;
  font-size: 42px;
  line-height: 46px;
  letter-spacing: -1px;
  color: #fff;
  text-decoration: none;
  text-shadow: 0 2px 3px rgba(0, 30, 60, 0.45);
  /* The wet-floor reflection. Firefox goes without. */
  -webkit-box-reflect: below -9px linear-gradient(transparent 55%, rgba(0, 0, 0, 0.3));

  &:hover {
    color: #fff;
  }

  svg {
    height: 38px;
    fill: #c9ec7c;
    filter: drop-shadow(0 2px 2px rgba(0, 30, 60, 0.4));
  }

  @media (max-width: 640px) {
    font-size: 34px;
    line-height: 40px;

    svg {
      height: 31px;
    }
  }
`;

const Slogan = styled.p`
  position: absolute;
  top: 34px;
  right: 24px;
  font-size: 14px;
  text-shadow: 0 1px 2px rgba(0, 30, 60, 0.6);

  @media (max-width: 640px) {
    display: none;
  }
`;

const Tabs = styled.nav`
  display: flex;
  gap: 4px;
  margin-top: 30px;

  a {
    padding: 7px 16px;
    border-radius: 6px 6px 0 0;
    background: rgba(0, 35, 70, 0.55);
    color: #fff;
    font-weight: bold;
    text-decoration: none;
  }

  a:hover {
    background: rgba(0, 35, 70, 0.75);
  }

  a[aria-current] {
    background: var(--page);
    color: var(--heading);
  }

  @media (max-width: 640px) {
    margin: 26px -12px 0;

    a {
      padding: 11px 10px;
      font-size: 13px;
    }
  }
`;
