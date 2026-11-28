import type { ComponentType } from "react";
import { CommandViewConsole } from "./CommandViewConsole";
import { CapacityPlannerConsole } from "./CapacityPlannerConsole";
import { PredictiveMaintenanceConsole } from "./PredictiveMaintenanceConsole";
import { KnowledgeGraphConsole } from "./KnowledgeGraphConsole";

/** Working console per feature, keyed by FeatureDetail.console. */
export const CONSOLES: Record<string, ComponentType> = {
  "command-view": CommandViewConsole,
  "capacity-planner": CapacityPlannerConsole,
  "predictive-maintenance": PredictiveMaintenanceConsole,
  "knowledge-graph": KnowledgeGraphConsole,
};
