import { useRef } from "react";
import type { GameTime } from "../types/campaign";

function shortestAngleStep(currentAngle: number, targetMod360: number): number {
  const currentMod = ((currentAngle % 360) + 360) % 360;
  let delta = ((targetMod360 - currentMod + 540) % 360) - 180;
  if (delta === -180) delta = 180;
  return currentAngle + delta;
}

/**
 * Tracks continuous cumulative angles for hour and minute hands so crossing
 * 12:00 / :00 animates smoothly forward instead of snapping backwards 360deg.
 */
export function useContinuousClockAngles(time: GameTime): {
  hourAngle: number;
  minuteAngle: number;
} {
  const targetMinute = time.minutes * 6;
  const targetHour = ((time.hours % 12) + time.minutes / 60) * 30;

  const ref = useRef<{
    initialized: boolean;
    hourAngle: number;
    minuteAngle: number;
  }>({
    initialized: false,
    hourAngle: targetHour,
    minuteAngle: targetMinute
  });

  if (!ref.current.initialized) {
    ref.current = {
      initialized: true,
      hourAngle: targetHour,
      minuteAngle: targetMinute
    };
  } else {
    ref.current.minuteAngle = shortestAngleStep(ref.current.minuteAngle, targetMinute);
    ref.current.hourAngle = shortestAngleStep(ref.current.hourAngle, targetHour);
  }

  return {
    hourAngle: ref.current.hourAngle,
    minuteAngle: ref.current.minuteAngle
  };
}
