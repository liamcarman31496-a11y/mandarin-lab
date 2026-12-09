import { getRecord, saveRecord } from "./database.js";
import { validStudyDuration } from "./studyPace.js";

const legacyKey = "mandarin-lab:study-duration";
const key = "study-duration";

export function saveStudyDuration(minutes) {
    if (!validStudyDuration(minutes)) throw new RangeError("Invalid study duration.");
    return saveRecord("settings", { id: key, minutes });
}

export async function loadStudyDuration() {
    const record = await getRecord("settings", key);
    if (validStudyDuration(record?.minutes)) return record.minutes;
    let legacy;
    try {
        legacy = Number(localStorage.getItem(legacyKey));
    } catch {
        return 20;
    }
    if (!validStudyDuration(legacy)) return 20;
    await saveStudyDuration(legacy);
    try { localStorage.removeItem(legacyKey); } catch { /* IndexedDB now owns this preference. */ }
    return legacy;
}
