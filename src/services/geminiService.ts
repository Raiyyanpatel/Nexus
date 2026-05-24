import { ImpactSeverity, ImpactType } from "../types";

export interface ImpactSuggestion {
  title: string;
  description: string;
  type: ImpactType;
  severity: ImpactSeverity;
}

const mockSuggestions: ImpactSuggestion[] = [
  {
    title: "Cache invalidation gaps",
    description: "New API fields may not invalidate existing caches.",
    type: "Risk",
    severity: "Medium"
  },
  {
    title: "Data model alignment",
    description: "Schema changes could break downstream dashboards.",
    type: "Tech Debt",
    severity: "High"
  }
];

export async function suggestImpacts(prompt: string): Promise<ImpactSuggestion[]> {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY;

  if (!apiKey) {
    return mockSuggestions;
  }

  console.warn("Gemini API key detected, but network calls are disabled in demo mode.");
  console.info("Prompt received:", prompt);
  return mockSuggestions;
}
