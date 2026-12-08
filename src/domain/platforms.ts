import type { Surface } from "./schema";

export const PLATFORMS: { id: Surface; label: string }[] = [
  { id: "copilot", label: "Copilot" },
  { id: "cursor", label: "Cursor" },
  { id: "codex", label: "Codex" },
  { id: "antigravity", label: "Antigravity" },
  { id: "gemini", label: "Gemini" },
  { id: "claude", label: "Claude Code" },
  { id: "gpt", label: "GPT" },
  { id: "opencode-free", label: "OpenCode Free" },
  { id: "opencode-go", label: "OpenCode Go" },
  { id: "opencode-zen", label: "OpenCode Zen" },
];

export function platformLabel(surface: Surface): string {
  const found = PLATFORMS.find((item) => item.id === surface);
  if (found === undefined) {
    throw new Error(`Plataforma desconocida: ${surface}`);
  }
  return found.label;
}
