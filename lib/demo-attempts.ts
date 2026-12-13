export type DemoAttempt = {
  id: string;
  guestSessionId: string;
  score: number;
  maxScore: number;
  p1SubjectCode: string;
  p2SubjectCode: string;
  detailsJson: unknown;
};

const runtime = globalThis as typeof globalThis & { qadamDemoAttempts?: Map<string, DemoAttempt> };
const attempts = runtime.qadamDemoAttempts ?? (runtime.qadamDemoAttempts = new Map());

export function findDemoAttempt(id: string) {
  return attempts.get(id) ?? null;
}

export function saveDemoAttempt(attempt: DemoAttempt) {
  attempts.set(attempt.id, attempt);
}
