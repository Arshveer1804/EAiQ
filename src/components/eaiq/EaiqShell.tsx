import { EaiqHeader } from "./EaiqHeader";
import { EaiqFooter } from "./EaiqLanding";

export function EaiqShell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <EaiqHeader />
      <main>{children}</main>
      <EaiqFooter />
    </>
  );
}
