import { getRecord, saveRecord } from "./database.js";

const legacyKey = "mandarin-lab:study-duration";
const key = "study-duration";
const durations = new Set([10, 20, 30]);

export function saveStudyDuration(minutes) {
    if (!durations.has(minutes)) throw new RangeError("Invalid study duration.");
    return saveRecord("settings", { id: key, minutes });
}

export async function loadStudyDuration() {
    const record = await getRecord("settings", key);
    if (durations.has(record?.minutes)) return record.minutes;
    let legacy;
    try {
        legacy = Number(localStorage.getItem(legacyKey));
    } catch {
        return 20;
    }
    if (!durations.has(legacy)) return 20;
    await saveStudyDuration(legacy);
    try { localStorage.removeItem(legacyKey); } catch { /* IndexedDB now owns this preference. */ }
    return legacy;
}
