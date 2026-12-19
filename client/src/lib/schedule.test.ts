import { describe, expect, it } from "vitest";
import { defaultSchedule, parseSchedule, scheduleCron, scheduleSummary, type ScheduleState } from "./schedule";

const cases: ScheduleState[] = [
  { ...defaultSchedule, frequency: "hourly", time: "00:15" },
  { ...defaultSchedule, frequency: "daily", time: "07:30" },
  { ...defaultSchedule, frequency: "weekly", time: "18:05", weekday: "FRI" },
  { ...defaultSchedule, frequency: "custom", every: "10", unit: "minutes" },
  { ...defaultSchedule, frequency: "custom", time: "00:20", every: "3", unit: "hours" },
  { ...defaultSchedule, frequency: "custom", time: "06:00", every: "2", unit: "days" },
];

describe("schedule helpers", () => {
  it.each(cases)("round-trips $frequency/$unit schedules through cron", state => {
    const cron = scheduleCron(state);
    expect(scheduleCron(parseSchedule(cron)!)).toBe(cron);
  });

  it("accepts five-field expressions", () => {
    expect(parseSchedule("30 9 * * MON")).toMatchObject({ frequency: "weekly", time: "09:30", weekday: "MON" });
  });

  it("returns null for expressions the picker cannot represent", () => {
    expect(parseSchedule("0 0 9 1 1 *")).toBeNull();
    expect(parseSchedule("0 0,30 9 * * *")).toBeNull();
    expect(parseSchedule("garbage")).toBeNull();
  });

  it("clamps custom intervals and summarizes schedules", () => {
    expect(scheduleCron({ ...defaultSchedule, frequency: "custom", every: "500", unit: "minutes" })).toBe("0 */59 * * * *");
    expect(scheduleSummary({ ...defaultSchedule, frequency: "weekly", weekday: "WED", time: "10:00" })).toBe("Every Wednesday at 10:00 UTC");
  });
});
