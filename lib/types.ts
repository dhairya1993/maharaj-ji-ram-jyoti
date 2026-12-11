export type JaapState = {
  totalJaap: number;
  totalMala: number;
  totalJyoti: number;
  currentMalaCount: number;
  dailyCounts: Record<string, number>;
  lastUpdated: string | null;
};
