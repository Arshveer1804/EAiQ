import { EaiqHeader } from "./EaiqHeader";
import { EaiqFooter } from "./EaiqLanding";
import { NextTabBand } from "./NextTab";

export function EaiqShell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <EaiqHeader />
      <main>{children}</main>
      <NextTabBand />
      <EaiqFooter />
    </>
  );
}
