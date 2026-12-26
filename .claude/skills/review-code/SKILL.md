---
name: review-code
description: Reviews code of this project and reports each finding with severity (must, should, can), options, trade-offs and a recommendation, ordered by severity. Use when asked to review an increment, a feature, files or uncommitted changes.
argument-hint: '[files, feature or commits, default: uncommitted changes]'
---

# Review code

Review `$ARGUMENTS`. Without arguments, review the uncommitted changes, including new files.

Only report. Do not change, stage or commit anything until the user has decided what to fix.

## 1. Read

- Read the changed files completely, including their tests, and the code that calls them or is called by them.
- Read what `PLAN.md` says about the feature. Decisions made there or by the user are not findings.
- When code is ported, compare it with the desktop app in the Git tag `v2.27`. Look for behaviour that got lost by accident.

## 2. Look for problems

- **Lost or wrong content:** anything missing from an export without a warning is the worst kind of bug here.
- **Untrusted content:** posts are written by other people and can contain any HTML, links and addresses.
- **Unusual input:** empty, missing, very long, deeply nested, broken markup, special characters.
- **Browsers:** differences between Chrome, Edge and Firefox.
- **Simplicity (KISS):** we want few lines of simple code.
  - Code that could be shorter, simpler or left out, including options and special cases that nobody needs.
  - Own code for something that a well maintained, modern dependency already does.
- **Tests:** we want as few and as simple tests as possible.
  - Realistic bugs that no test would catch.
  - Tests that catch no realistic bug, repeat another test, or are more complicated than what they test.
- **Clarity:** misleading names or comments.

Leave out style that Oxfmt and Oxlint already check, and personal taste.

## 3. Verify

Try every suspicion before reporting it, for example with a small script in the scratchpad directory that runs the real code. Drop what turns out to be wrong. If something cannot be verified, say so in the finding.

On a real forum, only read, and only look at counts for posts of other people.

## 4. Report

Severity:

- **Must:** loses or falsifies content, is a security problem, or crashes or never ends in realistic use.
- **Should:** a real problem that is rare, has limited effects, or makes the result clearly worse.
- **Can:** a small improvement. Leaving it is fine too.

Do not raise a severity to make the review look more useful. Finding nothing is a valid result.

Use this format. Order findings by severity, most severe first, and number them across all severities. Leave out severities without findings.

```markdown
<One or two sentences: how many findings, how many are musts, and the overall impression.>

| # | Finding | Severity | Recommendation |
|---|---|---|---|
| 1 | <Problem in a few words> | **Must** | <Fix in a few words> |

## Must fix

### 1. <Problem in a few words>
<What goes wrong and when, with a concrete example of input and result. Link the file and line. Say how it was verified.>

- **A: <Option>.** <Its trade-offs: what it gains and what it costs.>
- **B: <Option>.** <Its trade-offs.>

**Recommendation: <Option>.** <Why, if it is not obvious.>

## Should fix

## Can fix

## Order
<Which findings to fix together, and in which order.>
```

- Give two or three real options for each finding. "Leave it" is an option if it is a sensible one.
- Write for someone who has not looked at the code today: plain words, short sentences, and an example instead of an abstract description.
- End with one question: whether to fix the recommended findings.
