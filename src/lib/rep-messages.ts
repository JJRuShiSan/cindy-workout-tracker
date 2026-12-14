import type { ApiErrorCode } from "@/types/api";
import type { NoRepReason, RepHint } from "@/lib/pose/rep-counter";

/** What to do next, from the camera. Shown on the camera card (practice and live). */
export const HINT_TEXT: Partial<Record<RepHint, string>> = {
  cant_see_you: "Can't see you · step back into view",
  get_in_position: "Get into a plank · hands down, arms in view",
  straighten_arms: "Straighten your arms to start",
  go_down: "Go down · chest to the floor",
  push_up: "Push back up",
  get_on_bar: "Hang from the bar · hands and head in view",
  hang_straight: "Hang with straight arms to start",
  pull_up: "Pull · chin over the bar",
  lower_down: "Lower to straight arms",
  stand_side_on: "Stand up, side-on to the camera",
  stand_tall_to_start: "Stand tall to start",
  squat_down: "Squat · hips below knees",
  stand_up: "Stand all the way up",
};

/** Why the camera didn't count a rep. */
export const NO_REP_TEXT: Record<NoRepReason, string> = {
  go_lower: "No rep · go lower",
  keep_body_straight: "No rep · keep your body straight",
  chin_over_bar: "No rep · chin over the bar",
  full_hang: "No rep · straighten your arms at the bottom",
  stand_tall: "No rep · stand all the way up",
  lost_you: "No rep · stay in view",
};

/** A rep or an undo the server refused (screen-spec §0.6). */
export function refusedRepText(code: ApiErrorCode | undefined): string {
  switch (code) {
    case "rep_out_of_order":
      return "That rep didn't fit the round order, so it wasn't saved.";
    case "time_cap_exceeded":
      return "Time was up, so that rep wasn't counted.";
    case "workout_not_live":
      return "This workout isn't running.";
    case "rep_change_not_allowed":
      return "That rep can't be removed.";
    default:
      return "Something went wrong. Try again.";
  }
}
