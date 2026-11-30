import { Fragment, type ReactNode } from "react";

/** Keeps the small "i" in EAiQ when the text sits inside an uppercase label. */
export function keepBrand(node: ReactNode): ReactNode {
  if (typeof node !== "string" || !node.includes("EAiQ")) return node;
  return node.split("EAiQ").map((part, i) => (
    <Fragment key={i}>
      {i > 0 && (
        <>
          EA<span className="normal-case">i</span>Q
        </>
      )}
      {part}
    </Fragment>
  ));
}
