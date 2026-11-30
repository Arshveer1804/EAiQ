/** What the Digital Twin says the site looks like before the switch (index 0) and after each step. */
export interface SiteState {
  sourceLoad: number; // % load on the unit carrying Hall 2
  racksWithBackup: number; // of 38
  customersExposed: number;
  rupeesLakhPerDay: number;
}

export const STATES: Record<string, SiteState[]> = {
  ups2: [
    { sourceLoad: 62, racksWithBackup: 38, customersExposed: 0, rupeesLakhPerDay: 0 },
    { sourceLoad: 62, racksWithBackup: 38, customersExposed: 0, rupeesLakhPerDay: 0 },
    { sourceLoad: 91, racksWithBackup: 0, customersExposed: 0, rupeesLakhPerDay: 0 },
    { sourceLoad: 91, racksWithBackup: 0, customersExposed: 2, rupeesLakhPerDay: 38 },
    { sourceLoad: 91, racksWithBackup: 0, customersExposed: 2, rupeesLakhPerDay: 38 },
  ],
  feed: [
    { sourceLoad: 48, racksWithBackup: 38, customersExposed: 0, rupeesLakhPerDay: 0 },
    { sourceLoad: 48, racksWithBackup: 38, customersExposed: 0, rupeesLakhPerDay: 0 },
    { sourceLoad: 48, racksWithBackup: 38, customersExposed: 0, rupeesLakhPerDay: 0 },
    { sourceLoad: 81, racksWithBackup: 38, customersExposed: 0, rupeesLakhPerDay: 0 },
  ],
};

export const SOURCE_LABEL: Record<string, string> = { ups2: "UPS-1 load", feed: "Feed B (TX-2) load" };

export interface SwProps {
  pid: string;
  steps: string[];
  /** Step position the twin shows: 0 = before the switch, k = after step k. */
  pos: number;
  setPos: (n: number) => void;
  live: boolean; // true once the plan is approved and running
  fixed: Record<string, boolean>;
  setFixed: (f: Record<string, boolean>) => void;
  psuOpen: boolean;
}
