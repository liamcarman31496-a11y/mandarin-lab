import { getRecord, saveRecord } from "./database.js";
import { localStudyDate } from "./studyTime.js";

export const STUDY_GOALS = Object.freeze({
    daily: 30, weekly: 150, short: 10, days: Object.freeze([1, 2, 3, 4, 5])
});
const key = "study-goals";
export const validStudyDuration = minutes => Number.isInteger(minutes) && minutes >= 5 && minutes <= 180;

export function validStudyGoals(goals) {
    return Boolean(goals && validStudyDuration(goals.daily) && validStudyDuration(goals.short) &&
        Number.isInteger(goals.weekly) && goals.weekly >= 5 && goals.weekly <= 1260 &&
        Array.isArray(goals.days) && goals.days.length > 0 && new Set(goals.days).size === goals.days.length &&
        goals.days.every(day => Number.isInteger(day) && day >= 1 && day <= 7));
}

export async function loadStudyGoals() {
    const goals = await getRecord("settings", key);
    return validStudyGoals(goals) ? goals : STUDY_GOALS;
}

export async function saveStudyGoals(goals) {
    if (!validStudyGoals(goals)) throw new RangeError("Enter valid targets and choose at least one study day.");
    await saveRecord("settings", { ...goals, id: key });
}

const minutes = ms => ms / 60_000;
const shift = (date, days) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
const weekday = date => date.getDay() || 7;
const dateFromKey = key => new Date(...key.split("-").map((value, index) => Number(value) - Number(index === 1)));

export function studySchedule(goals) {
    return { weekdays: [...goals.days], dailyMinutes: goals.daily, weeklyMinutes: goals.weekly,
        shortSessionMinutes: goals.short };
}

export function calculateStudyPace(records, goals = STUDY_GOALS, now = new Date()) {
    const totals = new Map(records.map(row => [row.id, minutes(row.milliseconds)]));
    const today = localStudyDate(+now);
    const monday = shift(now, 1 - weekday(now));
    const days = Array.from({ length: 7 }, (_, index) => {
        const date = shift(monday, index);
        const id = localStudyDate(+date);
        return { id, planned: goals.days.includes(index + 1), minutes: totals.get(id) ?? 0 };
    });
    const dailyMinutes = totals.get(today) ?? 0;
    const weeklyMinutes = days.reduce((sum, day) => sum + day.minutes, 0);
    const remainingWeekly = Math.max(0, Math.ceil(goals.weekly - weeklyMinutes));
    const remainingDays = days.filter(day => day.planned && day.id >= today).length;
    const start = shift(now, 0);
    const fraction = (+now - +start) / (+shift(now, 1) - +start);
    const elapsedDays = days.filter(day => day.planned && day.id < today).length +
        (goals.days.includes(weekday(now)) ? fraction : 0);
    const expected = goals.weekly * elapsedDays / goals.days.length;
    const difference = weeklyMinutes - expected;
    const history = new Map();
    for (const [id, total] of totals) {
        const date = dateFromKey(id);
        const week = localStudyDate(+shift(date, 1 - weekday(date)));
        if (week < days[0].id) history.set(week, (history.get(week) ?? 0) + total);
    }
    return { days, dailyMinutes, weeklyMinutes, expected, remainingWeekly, remainingDays,
        remainingDaily: Math.max(0, Math.ceil(goals.daily - dailyMinutes)),
        suggestion: remainingDays ? Math.ceil(remainingWeekly / remainingDays) : null,
        status: !records.length ? "No tracking history yet" : weeklyMinutes >= goals.weekly ? "Weekly goal reached" :
            difference > 5 ? "Ahead of pace" : difference < -5 ? "Behind pace" : "On pace",
        history: [...history].sort(([a], [b]) => b.localeCompare(a)).slice(0, 12)
    };
}
