export type Frequency = "hourly" | "daily" | "weekly" | "custom";
export type CustomUnit = "minutes" | "hours" | "days";
export type ScheduleState = { frequency: Frequency; time: string; weekday: string; every: string; unit: CustomUnit };

export const weekdays = [
  ["MON", "Monday"], ["TUE", "Tuesday"], ["WED", "Wednesday"], ["THU", "Thursday"], ["FRI", "Friday"], ["SAT", "Saturday"], ["SUN", "Sunday"],
] as const;

export const defaultSchedule: ScheduleState = { frequency: "daily", time: "09:00", weekday: "MON", every: "2", unit: "hours" };

const pad = (value: string | number) => String(value).padStart(2, "0");

export function scheduleCron({ frequency, time, weekday, every, unit }: ScheduleState) {
  const [hours = "09", minutes = "00"] = time.split(":");
  const interval = Math.max(1, Math.min(unit === "minutes" ? 59 : unit === "hours" ? 23 : 30, Number.parseInt(every, 10) || 1));
  if (frequency === "hourly") return `0 ${minutes} * * * *`;
  if (frequency === "daily") return `0 ${minutes} ${hours} * * *`;
  if (frequency === "weekly") return `0 ${minutes} ${hours} * * ${weekday}`;
  if (unit === "minutes") return `0 */${interval} * * * *`;
  if (unit === "hours") return `0 ${minutes} */${interval} * * *`;
  return `0 ${minutes} ${hours} */${interval} * *`;
}

export function scheduleSummary({ frequency, time, weekday, every, unit }: ScheduleState) {
  const [, minutes = "00"] = time.split(":");
  if (frequency === "hourly") return `Every hour at :${minutes} UTC`;
  if (frequency === "daily") return `Every day at ${time} UTC`;
  if (frequency === "weekly") return `Every ${weekdays.find(day => day[0] === weekday)?.[1] ?? "Monday"} at ${time} UTC`;
  return `Every ${Math.max(1, Number.parseInt(every, 10) || 1)} ${unit} UTC`;
}

const isNumber = (value: string) => /^\d{1,2}$/.test(value);
const step = (value: string) => /^\*\/(\d{1,2})$/.exec(value)?.[1];

/** Reverses scheduleCron for the shapes it produces; returns null for any other cron expression. */
export function parseSchedule(cron: string): ScheduleState | null {
  let fields = cron.trim().split(/\s+/);
  if (fields.length === 5) fields = ["0", ...fields];
  if (fields.length !== 6 || fields[0] !== "0") return null;
  const [, minute, hour, day, month, weekday] = fields;
  if (month !== "*") return null;
  const minuteStep = step(minute);
  if (minuteStep && hour === "*" && day === "*" && weekday === "*") return { ...defaultSchedule, frequency: "custom", every: minuteStep, unit: "minutes" };
  if (!isNumber(minute)) return null;
  const hourStep = step(hour);
  if (hourStep && day === "*" && weekday === "*") return { ...defaultSchedule, frequency: "custom", time: `00:${pad(minute)}`, every: hourStep, unit: "hours" };
  if (hour === "*" && day === "*" && weekday === "*") return { ...defaultSchedule, frequency: "hourly", time: `00:${pad(minute)}` };
  if (!isNumber(hour)) return null;
  const time = `${pad(hour)}:${pad(minute)}`;
  const dayStep = step(day);
  if (dayStep && weekday === "*") return { ...defaultSchedule, frequency: "custom", time, every: dayStep, unit: "days" };
  if (day !== "*") return null;
  if (weekday === "*") return { ...defaultSchedule, frequency: "daily", time };
  const upper = weekday.toUpperCase();
  if (weekdays.some(([value]) => value === upper)) return { ...defaultSchedule, frequency: "weekly", time, weekday: upper };
  return null;
}
