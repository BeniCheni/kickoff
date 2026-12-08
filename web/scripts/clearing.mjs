// Reproduce the clearing's two-app matrix. The general runner lives in evidence.mjs;
// this entry keeps the matrix receipt (144 cells since the fix pack added 1440 and 1920) and the same log lines.
import { runClearing } from './evidence.mjs'

await runClearing({ out: process.argv[2] ?? '/tmp/kickoff-clearing' })
