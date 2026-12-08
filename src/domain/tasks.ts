export const TASK_SIZES = ["small", "medium", "large"] as const;

export type TaskSize = (typeof TASK_SIZES)[number];

export type TaskProfile = {
  id: TaskSize;
  label: string;
  inputTokens: number;
  outputTokens: number;
};

export const TASKS: Record<TaskSize, TaskProfile> = {
  small: { id: "small", label: "Pequeña", inputTokens: 4000, outputTokens: 800 },
  medium: { id: "medium", label: "Feature media", inputTokens: 15000, outputTokens: 2500 },
  large: { id: "large", label: "Refactor grande", inputTokens: 40000, outputTokens: 8000 },
};

export const SUBAGENTS = [
  {
    id: "planner",
    label: "Planificador",
    detail: "Arquitectura, requisitos y plan.",
    inputShare: 0.2,
    outputShare: 0.15,
  },
  {
    id: "research",
    label: "Investigación",
    detail: "Repo, documentación y búsqueda.",
    inputShare: 0.35,
    outputShare: 0.2,
  },
  {
    id: "code",
    label: "Código",
    detail: "Implementación y refactors.",
    inputShare: 0.3,
    outputShare: 0.45,
  },
  {
    id: "debug",
    label: "Revisión",
    detail: "Tests, bugs y validación.",
    inputShare: 0.15,
    outputShare: 0.2,
  },
] as const;

export type SubagentId = (typeof SUBAGENTS)[number]["id"];

export function subagentTokens(task: TaskProfile, subagent: (typeof SUBAGENTS)[number]) {
  return {
    inputTokens: task.inputTokens * subagent.inputShare,
    outputTokens: task.outputTokens * subagent.outputShare,
  };
}
