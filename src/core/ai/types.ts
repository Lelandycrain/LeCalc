export type AiProtocol = 'openai' | 'anthropic' | 'gemini';

export interface AiSettings {
  provider: string;
  protocol: AiProtocol;
  baseUrl: string;
  model: string;
  apiKey: string;
}

export interface AiProviderPreset {
  id: string;
  label: string;
  protocol: AiProtocol;
  baseUrl: string;
  /** Model pre-filled when this preset is selected; the user can still edit it. */
  defaultModel?: string;
  /** Example model IDs; the input stays free-form because providers rename models often. */
  models?: string[];
}

export interface AiStep {
  title: string;
  detail: string;
  latex?: string;
}

export interface AiSolution {
  title?: string;
  approach: string;
  steps: AiStep[];
  answer: string;
  answerLatex?: string;
  caveats: string[];
}

export interface AiInput {
  text?: string;
  imageDataUrl?: string;
}

export interface AiResult {
  raw: string;
  solution: AiSolution | null;
}
