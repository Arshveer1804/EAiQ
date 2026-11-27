import type { ComponentType } from "react";
import { D1Demo, D2Demo, D3Demo, D4Demo } from "./dc";
import { E1Demo, E2Demo, E3Demo, E4Demo } from "./ent";
import { S1Demo, S2Demo } from "./shared";

export const DEMOS: Record<string, ComponentType> = {
  D1: D1Demo, D2: D2Demo, D3: D3Demo, D4: D4Demo,
  E1: E1Demo, E2: E2Demo, E3: E3Demo, E4: E4Demo,
  S1: S1Demo, S2: S2Demo,
};
