/** @jsxRuntime automatic */
import { Path, Rect, Svg } from "@react-pdf/renderer";
import { C } from "./marke";

/** Brückenbogen unter gespannter Schnur. Dieselbe Zeichnung wie in src/bausteine/Logo.jsx und public/favicon.svg. */
export function Logo({ groesse = 28 }: { groesse?: number }) {
  return (
    <Svg width={groesse} height={groesse} viewBox="0 0 36 36">
      <Rect width="36" height="36" rx="8" fill={C.blau} />
      <Path d="M7 28.5V26a11 11 0 0 1 22 0v2.5" stroke="#FFFFFF" strokeWidth={4} fill="none" />
      <Path d="M4.5 10.5H31.5" stroke={C.lohe} strokeWidth={2.4} fill="none" />
    </Svg>
  );
}
