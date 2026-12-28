import type { ReactNode } from "react";
import styled from "styled-components";

/** A bordered box with a title bar: what the whole site is built from. */
export const Box = ({
  title,
  children,
  ...props
}: {
  title: ReactNode;
  children: ReactNode;
  id?: string;
}) => (
  <Frame {...props}>
    <h2>{title}</h2>
    <div>{children}</div>
  </Frame>
);

const Frame = styled.section`
  border: 1px solid var(--line);
  border-radius: 5px;
  background: var(--panel);
  overflow: hidden;

  & + & {
    margin-top: 14px;
  }

  > h2 {
    padding: 6px 12px;
    border-bottom: 1px solid var(--line);
    background: var(--title-bar);
    color: var(--heading);
    font-size: 13px;
    line-height: 20px;
    font-weight: bold;
  }

  > div {
    padding: 12px;
  }
`;
