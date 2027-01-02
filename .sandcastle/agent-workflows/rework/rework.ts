import * as path from "node:path";
import * as sandcastle from "@ai-hero/sandcastle";
import { noSandbox } from "@ai-hero/sandcastle/sandboxes/no-sandbox";
import { claudeAgent, required, writeJson } from "../shared/common";
import { extractionPrompt } from "../shared/extraction-prompt";
import { runWithExtraction } from "../shared/run-with-extraction";
import { reworkSchema } from "./rework-schema";

// The agent fixes and commits what the review left, and says whether it got
// through all of it or stopped at a decision for a human. The workflow pushes
// the commits, posts the outcome and puts on the label that comes next.
const result = await runWithExtraction({
  name: "rework",
  agent: claudeAgent(),
  sandbox: noSandbox(),
  logging: { type: "stdout" },
  promptFile: path.join(import.meta.dirname, "prompt.md"),
  promptArgs: {
    PR_NUMBER: required("PR_NUMBER"),
    BRANCH: required("BRANCH"),
    BASE_REF: required("BASE_REF"),
  },
  output: sandcastle.Output.object({ tag: "rework", schema: reworkSchema }),
  extractionPrompt: extractionPrompt("rework", reworkSchema),
});

writeJson("rework-outcome.json", result.output);
