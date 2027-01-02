import { z } from "zod/v4";

// The findings the review left unfixed, which the workflow posts as inline
// comments on their file and line, and whether what is left needs a human
// before the rework run may touch it.
export const reviewSchema = z
  .strictObject({
    comments: z
      .array(
        z.strictObject({
          path: z
            .string()
            .min(1)
            .describe("The file, relative to the repository root."),
          line: z
            .number()
            .int()
            .positive()
            .describe(
              "A line in the file as it is now, inside a hunk of the diff against the base. A comment outside the hunks is dropped."
            ),
          body: z
            .string()
            .min(1)
            .describe(
              "The finding, in Markdown: the rule or spec line it breaks, and what to do instead."
            ),
        })
      )
      .describe("One entry per finding you left unfixed. Empty is fine."),
    needsHuman: z
      .boolean()
      .describe(
        'True when any finding you left needs a human first, by the list under "Who fixes what you leave". When in doubt, true.'
      ),
    questions: z
      .array(z.string().min(1))
      .describe(
        "With needsHuman: one entry per decision a person has to make, each answerable in one comment. Empty otherwise."
      ),
  })
  // Not in the JSON Schema the prompt prints, but checked on parse, and a
  // failed parse goes back to the agent as a retry.
  .refine((review) => !review.needsHuman || review.questions.length > 0, {
    message: "needsHuman is true, so questions needs at least one entry.",
  })
  .describe("The review's inline comments and its hand-off.");
