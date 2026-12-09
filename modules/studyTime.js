import { openDatabase } from "./database.js";

export const STUDY_IDLE_MS = 120_000;
export const STUDY_HEARTBEAT_MS = 10_000;

export function localStudyDate(timestamp) {
    const date = new Date(timestamp);
    return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
        .map((part, index) => String(part).padStart(index === 0 ? 4 : 2, "0")).join("-");
}

export function splitStudyInterval(start, end, activity) {
    const intervals = [];
    while (start < end) {
        const date = new Date(start);
        const midnight = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1).getTime();
        const stop = Math.min(end, midnight);
        intervals.push({ id: localStudyDate(start), start, end: stop, activity });
        start = stop;
    }
    return intervals;
}

export function mergeStudyInterval(row, interval) {
    const windows = row?.windows ?? [];
    const covered = windows.reduce((total, [start, end]) => total +
        Math.max(0, Math.min(end, interval.end) - Math.max(start, interval.start)), 0);
    const added = interval.end - interval.start - covered;
    if (!added) return row;
    const merged = [];
    for (const window of [...windows, [interval.start, interval.end]].sort((a, b) => a[0] - b[0])) {
        const previous = merged.at(-1);
        if (previous && previous[1] >= window[0]) previous[1] = Math.max(previous[1], window[1]);
        else merged.push([...window]);
    }
    const byActivity = { ...row?.byActivity };
    byActivity[interval.activity] = (byActivity[interval.activity] ?? 0) + added;
    return { id: interval.id, windows: merged, milliseconds: (row?.milliseconds ?? 0) + added, byActivity };
}

export const STUDY_ROUTES = Object.freeze({
    vocabulary: "Vocabulary", lessons: "Lessons", curriculum: "Curriculum",
    listening: "Listening", practice: "Sentences", phonetics: "Phonetics",
    initials: "Phonetics", finals: "Phonetics", syllables: "Phonetics",
    tones: "Phonetics", spelling: "Phonetics", contrasts: "Phonetics"
});

export function validStudyRow(row) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(row?.id) ||
        !Array.isArray(row.windows) || !row.windows.length ||
        !row.byActivity || Object.getPrototypeOf(row.byActivity) !== Object.prototype) return false;
    let last = 0;
    let total = 0;
    for (const window of row.windows) {
        if (!Array.isArray(window) || window.length !== 2) return false;
        const [start, end] = window;
        if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start <= last || end <= start ||
            end - start > 90_000_000) return false;
        last = end;
        total += end - start;
    }
    // The recorded day uses the device's local timezone at the time of study.
    const activities = new Set(Object.values(STUDY_ROUTES));
    const entries = Object.entries(row.byActivity);
    return total === row.milliseconds && entries.every(([name, ms]) =>
        activities.has(name) && Number.isSafeInteger(ms) && ms > 0) &&
        entries.reduce((sum, [, ms]) => sum + ms, 0) === total;
}

export async function persistStudyTime(intervals) {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction("study", "readwrite");
        const store = transaction.objectStore("study");
        transaction.oncomplete = resolve;
        transaction.onabort = () => reject(transaction.error);
        const days = groupByDay(intervals);
        for (const [id, items] of days) {
            const read = store.get(id);
            read.onsuccess = () => store.put(items.reduce(mergeStudyInterval, read.result));
        }
    });
}

function groupByDay(intervals) {
    const days = new Map();
    for (const interval of intervals) {
        if (!days.has(interval.id)) days.set(interval.id, []);
        days.get(interval.id).push(interval);
    }
    return days;
}

export function createStudyTracker({ now = Date.now, persist = persistStudyTime } = {}) {
    let activity;
    let cursor = now();
    let lastEngagement = -Infinity;
    let pending = [];
    let writes = Promise.resolve();
    function checkpoint() {
        const time = now();
        const gap = time - cursor;
        if (activity && gap > 0 && gap <= 3 * STUDY_HEARTBEAT_MS) {
            pending.push(...splitStudyInterval(cursor, Math.min(time, lastEngagement + STUDY_IDLE_MS), activity));
        }
        if (gap < 0 || gap > 3 * STUDY_HEARTBEAT_MS) lastEngagement = -Infinity;
        cursor = time;
        writes = writes.then(async () => {
            if (!pending.length) return;
            const batch = pending;
            pending = [];
            try {
                await persist(batch);
            } catch (error) {
                pending = [...batch, ...pending];
                console.warn("Study time checkpoint could not be saved.", error);
            }
        });
        return writes;
    }
    return {
        checkpoint,
        activate(next, engaged = true) {
            checkpoint();
            activity = next;
            lastEngagement = activity && engaged ? cursor : -Infinity;
        },
        engage() {
            if (!activity) return;
            checkpoint();
            lastEngagement = cursor;
        },
        pause() {
            checkpoint();
            lastEngagement = -Infinity;
        }
    };
}

export function installStudyTracking(tracker, host) {
    function engage(event) {
        if (event.isTrusted && !document.hidden) tracker.engage();
    }
    for (const type of ["pointerdown", "keydown", "wheel", "touchstart", "input"]) {
        host.addEventListener(type, engage, { passive: true });
    }
    document.addEventListener("visibilitychange", () => tracker.pause());
    window.addEventListener("pagehide", () => tracker.pause());
    window.setInterval(() => {
        if (!document.hidden) tracker.checkpoint();
    }, STUDY_HEARTBEAT_MS);
}
