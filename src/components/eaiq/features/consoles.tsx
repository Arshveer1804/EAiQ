import type { ComponentType } from "react";
import { CommandViewConsole } from "./CommandViewConsole";
import { CapacityPlannerConsole } from "./CapacityPlannerConsole";
import { PredictiveMaintenanceConsole } from "./PredictiveMaintenanceConsole";
import { KnowledgeGraphConsole } from "./KnowledgeGraphConsole";
import { CorrelationConsole } from "./CorrelationConsole";
import { SwitchoverConsole } from "./SwitchoverConsole";
import { IncidentCommandConsole } from "./IncidentCommandConsole";
import { CopilotConsole } from "./CopilotConsole";

import { TrustConsole } from "./TrustConsole";
import { HandoverConsole } from "./HandoverConsole";
import { SearchConsole } from "./SearchConsole";
import { AdvisoryConsole } from "./AdvisoryConsole";
import { RationalizationConsole } from "./RationalizationConsole";
import { ModernizationConsole } from "./ModernizationConsole";
import { ObservabilityConsole } from "./ObservabilityConsole";
import { ReforgeConsole } from "./ReforgeConsole";
/** Working console per feature, keyed by FeatureDetail.console. */
export const CONSOLES: Record<string, ComponentType> = {
  "command-view": CommandViewConsole,
  "capacity-planner": CapacityPlannerConsole,
  "predictive-maintenance": PredictiveMaintenanceConsole,
  "knowledge-graph": KnowledgeGraphConsole,
  "correlation": CorrelationConsole,
  "switchover": SwitchoverConsole,
  "incident-command": IncidentCommandConsole,
  "copilot": CopilotConsole,
  "trust": TrustConsole,
  "handover": HandoverConsole,
  "search": SearchConsole,
  "advisory": AdvisoryConsole,
  "rationalization": RationalizationConsole,
  "modernization": ModernizationConsole,
  "observability": ObservabilityConsole,
  "reforge": ReforgeConsole,
};
