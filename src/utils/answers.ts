export const MAX_ANSWER_LENGTH = 80

export interface SanitizedAnswer {
  rawAnswer: string
  normalizedAnswer: string
}

export type AnswerValidationResult =
  | { ok: true; value: SanitizedAnswer }
  | { ok: false; error: string }

export function validateAnswerInput(input: string): AnswerValidationResult {
  const rawAnswer = input.trim()

  if (rawAnswer.length === 0) {
    return { ok: false, error: 'Write an answer before locking in.' }
  }

  if (rawAnswer.length > MAX_ANSWER_LENGTH) {
    return {
      ok: false,
      error: `Keep your answer to ${MAX_ANSWER_LENGTH} characters or fewer.`,
    }
  }

  return {
    ok: true,
    value: {
      rawAnswer,
      normalizedAnswer: rawAnswer.toLowerCase(),
    },
  }
}

export function sanitizeAnswer(input: string): SanitizedAnswer | null {
  const result = validateAnswerInput(input)
  return result.ok ? result.value : null
}
