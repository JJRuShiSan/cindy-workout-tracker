# CindyTracker — Product Brief

## Problem

During Cindy (20-minute AMRAP: 5 pull-ups, 10 push-ups, 15 air squats) athletes lose count. Whiteboard tallies and mental counting are error-prone when you're exhausted, and a miscount ruins the benchmark comparison.

## Goal

An accurate count with zero thought during the workout, and a reliable history to compare attempts.

## Users

- Solo athletes training at home or in a garage gym.
- Athletes who repeat Cindy every few weeks to measure progress.

## v1 scope

1. Start: choose Rx or Scaled, optional note.
2. Live screen: 20:00 countdown (warnings at 1:00 and 0:10), one giant button showing the next set, small undo.
3. Finish: when time is up (or the athlete ends early), enter partial reps for the set in progress.
4. Summary: score as rounds+reps, round splits, comparison with previous best for the same scaling.
5. Dashboard and history: PRs for Rx and Scaled, last attempt, every attempt.
6. Accounts with email confirmation and a one-time welcome email.

## Non-goals (v1)

- Other workouts (Mary, etc.).
- Coach or partner live view.
- Rep-by-rep counting.

## Success criteria

- Logging a set takes one tap, with feedback in under 100 ms (optimistic UI).
- Refreshing or locking the phone never changes the clock or the count.
- A score can't be invalid: out-of-order or oversized sets are rejected by the database.
