# Session Mode + Immediate Feedback

## Modes

| Mode | Timing | `durationSeconds` |
|---|---|---|
| `study` | Untimed, timer hidden | `null` |
| `exam` | Timed (countdown, auto-submit at 0) | `number` |
| `exam` (untimed config) | Untimed | `null` |

## Behavior Matrix

| Mode | IF | Answer flow | Commit (`submittedAt`) | Feedback | FSRS buttons |
|---|---:|---|---|---|---|
| `study` | `true` | Answer at own pace | Explicit **Check** per question | Immediate after check | No |
| `study` | `false` | Answer at own pace | On session submit (if unsubmitted) | On session submit/end | No |
| `exam` | `true` | Timed | Single-select choice / true-false: auto-commit on selection. Multi-select / short / numeric: explicit **Check** | Immediate after commit | No |
| `exam` | `false` | Timed, standard exam | On session submit (if unsubmitted) | On session submit/end | No |

## Commit Semantics

- `Attempt.submittedAt` = per-question commit/submit timestamp.
- Once an attempt is committed, it is locked (no further edits).
- In `exam + IF`, auto-committed choices lock immediately on selection.
- In `study + IF`, commit is explicit via **Check** (no mastery/friction buttons).

## Session Submit

On manual submit or timer auto-submit:

1. Finalize all attempts where `submittedAt == null` (answered or not) with the same submit timestamp.
2. Do **not** rewrite attempts already submitted.
3. Run session-level submit (`session.submittedAt`), then any post-submit actions.

## Evidence

Attempts are evidence for later recomputation. Do not store non-recomputable derived values (e.g. `timeSpentMs`) or derivable status. Attempt snapshots include `sessionMode` and `immediateFeedback` for mode-aware interpretation.
