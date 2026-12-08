import { z } from "zod/v4";

// How the rework run ended. The workflow posts the summary, and with
// needs-a-human the questions, then labels the PR for whoever goes next:
// the review again, or a person.
export const reworkSchema = z
  .strictObject({
    outcome: z
      .enum(["fixed", "needs-a-human"])
      .describe(
        "fixed: nothing the review left or a comment asked for is still open, so the review can read the PR again. needs-a-human: at least one item needs a decision you do not have."
      ),
    summary: z
      .string()
      .min(1)
      .describe(
        "Markdown for the pull request: each finding, worst first, fixed (its commit) or still open (and why)."
      ),
    questions: z
      .array(z.string().min(1))
      .describe(
        "With needs-a-human: one entry per decision a person has to make, each answerable in one comment. Empty with fixed."
      ),
  })
  // Checked on parse, as in review-schema.ts.
  .refine(
    (rework) => rework.outcome !== "needs-a-human" || rework.questions.length > 0,
    { message: "outcome is needs-a-human, so questions needs at least one entry." }
  )
  .describe("How the rework run ended.");
