import { useEffect, useRef, useState } from "react";
import { FileIcon } from "./file-icon";
import * as S from "./styles";

export interface FlightData {
  name: string;
  direction: "send" | "receive";
}

/** Long enough that small files don't flash it, or a batch blink between files. */
const DELAY_MS = 400;

/**
 * The paper that flew between two folders while Windows XP copied: here the
 * file being moved, between this device (left) and the other one (right).
 */
export const Flight = ({ file }: { file: FlightData | undefined }) => {
  const active = file !== undefined;
  const [shown, setShown] = useState(false);
  const lastRef = useRef(file);
  if (file) lastRef.current = file;

  useEffect(() => {
    const timer = setTimeout(() => setShown(active), DELAY_MS);
    return () => clearTimeout(timer);
  }, [active]);

  const flying = lastRef.current;
  if (!shown || !flying) return null;
  return (
    <S.Flight aria-hidden="true">
      <Computer />
      <S.FlightLane $back={flying.direction === "receive"}>
        <div>
          <span>
            <FileIcon name={flying.name} />
          </span>
        </div>
      </S.FlightLane>
      <Computer />
    </S.Flight>
  );
};

const Computer = () => (
  <svg width="48" height="44" viewBox="0 0 48 44">
    <path d="M19 33h10l2 6H17z" fill="#b4c1cc" />
    <rect x="11.5" y="38.5" width="25" height="4" rx="2" fill="#dfe7ee" stroke="#8a98a5" />
    <rect x="1.5" y="1.5" width="45" height="32" rx="3" fill="#eef3f7" stroke="#8a98a5" />
    <rect x="5" y="5" width="38" height="25" rx="1" fill="#2f7fc1" />
    <path d="M5 6a1 1 0 0 1 1-1h36a1 1 0 0 1 1 1v7Q24 14 5 22z" fill="#6db4e8" />
  </svg>
);
