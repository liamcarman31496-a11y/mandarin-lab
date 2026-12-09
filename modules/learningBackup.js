import { APP_VERSION } from "./appVersion.js";
import { DB_STORES, DB_VERSION, openDatabase } from "./database.js";
import { validatePack } from "./content.js";
import { SCHEDULER_VERSION } from "./scheduler.js";

import { validStudyRow } from "./studyTime.js";
import { validStudyDuration, validStudyGoals } from "./studyPace.js";
import { validAudioPreferences } from "./audioPreferences.js";

export const BACKUP_SCHEMA = 2;
const LEGACY_STORES = DB_STORES.filter(name => name !== "study");

function normalizeBackup(backup) {
    if (!plain(backup) || backup.schemaVersion !== 1 || backup.databaseVersion !== 2) return backup;
    expect(sameKeys(backup.stores, LEGACY_STORES) && sameKeys(backup.counts, LEGACY_STORES),
        "A legacy backup must include all nine original database stores.");
    return { ...backup, schemaVersion: BACKUP_SCHEMA, databaseVersion: DB_VERSION,
        stores: { ...backup.stores, study: [] }, counts: { ...backup.counts, study: 0 } };
}
export const MAX_BACKUP_BYTES = 64 * 1024 * 1024;
const FORMAT = "mandarin-lab-learning-backup";
const contentStores = ["vocabulary", "lessons", "grammar", "sentences"];
const skills = new Set(["recognition", "reading", "production", "listening", "speaking", "writing"]);
const plain = value => value !== null && typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype;
const nonempty = value => typeof value === "string" && value.trim() !== "";
const count = value => Number.isSafeInteger(value) && value >= 0;
const finite = value => typeof value === "number" && Number.isFinite(value);
const iso = value => typeof value === "string" &&
    /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{3})?Z$/.test(value) &&
    Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString().replace(".000Z", "Z") === value.replace(".000Z", "Z");
const nullableDate = value => value == null || iso(value);

function expect(condition, message) {
    if (!condition) throw new Error(message);
}

function sameKeys(record, keys) {
    return plain(record) && Object.keys(record).length === keys.length && keys.every(key => Object.hasOwn(record, key));
}

function checkJSON(value, path, depth = 0) {
    expect(depth <= 40, `Value nested too deeply at ${path}.`);
    if (value === null || typeof value === "string" || typeof value === "boolean" || finite(value)) return;
    if (Array.isArray(value)) {
        value.forEach((item, index) => checkJSON(item, `${path}[${index}]`, depth + 1));
        return;
    }
    expect(plain(value), `Unsupported stored value at ${path}.`);
    for (const [key, item] of Object.entries(value)) {
        expect(!["__proto__", "constructor", "prototype"].includes(key), `Unsafe key at ${path}.`);
        checkJSON(item, `${path}.${key}`, depth + 1);
    }
}

function snapshotJSON(value) {
    // Stored optional fields can be undefined. All application fields that
    // carry learning data use JSON values, including ISO timestamp strings.
    return JSON.parse(JSON.stringify(value, (_, item) => {
        if (item === undefined) return undefined;
        if (typeof item === "number") expect(finite(item), "A stored record contains a non-finite number.");
        if (typeof item === "object" && item !== null) {
            expect(Array.isArray(item) || plain(item), "A stored record contains a non-JSON value.");
        }
        expect(!["bigint", "function", "symbol"].includes(typeof item), "A stored record contains a non-JSON value.");
        return item;
    }));
}

export function makeLearningBackup(stores, exportedAt = new Date().toISOString()) {
    const data = snapshotJSON(stores);
    return {
        format: FORMAT, schemaVersion: BACKUP_SCHEMA, appVersion: APP_VERSION,
        databaseVersion: DB_VERSION, exportedAt,
        counts: Object.fromEntries(DB_STORES.map(name => [name, data[name].length])), stores: data
    };
}

function versionIsSupported(value) {
    if (typeof value !== "string" || !/^\d{1,6}\.\d{1,6}\.\d{1,6}$/.test(value)) return false;
    const actual = value.split(".").map(Number);
    const supported = APP_VERSION.split(".").map(Number);
    return actual[0] === supported[0] &&
        (actual[1] < supported[1] || (actual[1] === supported[1] && actual[2] <= supported[2]));
}

function references(ids, target, label) {
    expect(Array.isArray(ids) && ids.every(id => target.has(id)), `Missing content reference in ${label}.`);
}

function validateProgress(row, ids, warnings) {
    const label = `Progress ${row.id}`;
    expect(nonempty(row.itemId) && nonempty(row.state), `${label} is invalid.`);
    if (row.itemType === "vocabulary") {
        expect(ids.vocabulary.has(row.itemId) && skills.has(row.skill) && count(row.reviewCount) &&
            ["new", "learning", "review", "relearning"].includes(row.state) &&
            nullableDate(row.nextReviewAt) && nullableDate(row.lastReviewedAt),
        `${label} has invalid vocabulary, review, or date fields.`);
        expect(row.reviewCount === 0 || iso(row.nextReviewAt), `${label} is missing its due date.`);
        const card = row.fsrsCard;
        if (card != null) {
            expect(plain(card) && row.scheduler === SCHEDULER_VERSION && iso(card.due) &&
                nullableDate(card.last_review) && Date.parse(card.due) === Date.parse(row.nextReviewAt) &&
                finite(card.stability) && card.stability >= 0 && finite(card.difficulty) && card.difficulty >= 0 &&
                [0, 1, 2, 3].includes(card.state) &&
                ["scheduled_days", "reps", "lapses"].every(field => count(card[field])) &&
                (card.learning_steps == null || count(card.learning_steps)), `${label} has an invalid FSRS card.`);
        } else if (row.reviewCount > 0) {
            warnings.legacyReviewStates++;
        }
    } else if (row.itemType === "lesson" || row.itemType === "phonetics-lesson") {
        expect(["not-started", "in-progress", "completed"].includes(row.state) &&
            ["startedAt", "completedAt", "updatedAt"].every(field => nullableDate(row[field])) &&
            (row.itemType !== "lesson" || ids.lessons.has(row.itemId)) &&
            (row.completedStages === undefined || (Array.isArray(row.completedStages) &&
                row.completedStages.every(nonempty) && new Set(row.completedStages).size === row.completedStages.length)),
        `${label} has invalid lesson fields.`);
    } else {
        throw new Error(`${label} has an unsupported progress type.`);
    }
}

export async function inspectLearningBackup(candidate) {
    const backup = normalizeBackup(candidate);
    expect(plain(backup) && backup.format === FORMAT && backup.schemaVersion === BACKUP_SCHEMA,
        "Unsupported Mandarin Lab backup format or version.");
    expect(versionIsSupported(backup.appVersion), "This backup needs a compatible or newer version of Mandarin Lab.");
    expect(backup.databaseVersion === DB_VERSION && iso(backup.exportedAt), "Invalid database version or export timestamp.");
    expect(sameKeys(backup.stores, DB_STORES) && sameKeys(backup.counts, DB_STORES),
        "Backup must include all ten database stores.");
    const ids = {};
    for (const store of DB_STORES) {
        const records = backup.stores[store];
        expect(Array.isArray(records) && backup.counts[store] === records.length, `Invalid record count for ${store}.`);
        ids[store] = new Set();
        for (const row of records) {
            expect(plain(row) && nonempty(row.id), `A ${store} record is missing its identifier.`);
            expect(!ids[store].has(row.id), `Duplicate identifier in ${store}: ${row.id}.`);
            ids[store].add(row.id);
            checkJSON(row, `${store}:${row.id}`);
        }
    }
    const stores = backup.stores;
    for (const pack of stores.packs) {
        expect(pack.schemaVersion === 1 && count(pack.version) && pack.version > 0 && nonempty(pack.title) &&
            pack.language === "zh-CN" && (pack.id !== "mandarin-001" || pack.version <= 2),
        `Unsupported installed content pack: ${pack.id}.`);
    }
    for (const store of contentStores) {
        for (const row of stores[store]) expect(ids.packs.has(row.packId), `Missing pack for ${store}:${row.id}.`);
    }
    // Prove every link exists inside this snapshot before reusing the authoring
    // validator. It must never satisfy a reference from the destination database.
    for (const row of stores.grammar) references(row.vocabularyIds, ids.vocabulary, row.id);
    for (const row of stores.sentences) {
        references(row.vocabularyIds, ids.vocabulary, row.id);
        references([row.grammarId], ids.grammar, row.id);
    }
    for (const row of stores.lessons) {
        references(row.vocabularyIds, ids.vocabulary, row.id);
        references(row.grammarIds, ids.grammar, row.id);
        references(row.sentenceIds, ids.sentences, row.id);
        references(row.prerequisiteLessonIds ?? [], ids.lessons, row.id);
    }
    await validatePack({
        ...Object.fromEntries(contentStores.map(name => [name, stores[name]])),
        id: "backup-validation", name: "Backup contents", title: "Backup contents",
        description: "Validation only", version: 1, schemaVersion: 1, language: "zh-CN"
    });

    const warnings = { legacyReviewStates: 0 };
    for (const row of stores.progress) validateProgress(row, ids, warnings);
    for (const row of stores.reviews) {
        expect(row.itemType === "vocabulary" && ids.vocabulary.has(row.itemId) && skills.has(row.skill) &&
            [1, 2, 3, 4].includes(row.rating) && iso(row.reviewedAt) && nullableDate(row.nextReviewAt) &&
            (row.previousReviewCount === undefined || count(row.previousReviewCount)),
        `Invalid review history record: ${row.id}.`);
    }
    for (const row of stores.attempts) {
        expect(row.schemaVersion === 1 && ["sessionId", "exerciseId", "exerciseType", "itemId", "domain", "skill"]
            .every(field => nonempty(row[field])) &&
            iso(row.recordedAt) && count(row.attemptNumber) && row.attemptNumber > 0 &&
            typeof row.correct === "boolean" && ["none", "partial", "full"].includes(row.assistance) &&
            (row.responseTimeMs == null || (finite(row.responseTimeMs) && row.responseTimeMs >= 0)) &&
            plain(row.metadata), `Invalid learning evidence record: ${row.id}.`);
    }
    const duration = stores.settings.find(row => row.id === "study-duration");
    expect(!duration || validStudyDuration(duration.minutes), "Invalid saved study duration.");
    const goals = stores.settings.find(row => row.id === "study-goals");
    const audio = stores.settings.find(row => row.id === "audio-preferences");
    expect(!goals || validStudyGoals(goals), "Invalid saved study goals.");
    expect(!audio || validAudioPreferences(audio), "Invalid saved audio preferences.");
    expect(stores.study.every(validStudyRow), "Invalid measured study time.");
    return { exportedAt: backup.exportedAt, counts: { ...backup.counts },
        packs: stores.packs.map(({ id, title, version }) => ({ id, title, version })), warnings };
}

export async function parseBackupFile(file) {
    expect(file && file.size > 0 && file.size <= MAX_BACKUP_BYTES, "Choose a JSON backup up to 64 MiB.");
    let backup;
    try {
        backup = JSON.parse(await file.text());
    } catch {
        throw new Error("The selected file could not be read as JSON.");
    }
    const preview = await inspectLearningBackup(backup);
    return { backup, preview };
}

function snapshotTransaction(db, replacement) {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(DB_STORES, replacement ? "readwrite" : "readonly");
        const captured = {};
        let remaining = DB_STORES.length;
        let result;
        let failure;
        transaction.oncomplete = () => resolve(result);
        transaction.onabort = () => reject(failure ?? transaction.error ?? new Error("The backup transaction was aborted."));
        for (const name of DB_STORES) {
            const request = transaction.objectStore(name).getAll();
            request.onsuccess = () => {
                captured[name] = request.result;
                if (--remaining) return;
                try {
                    result = makeLearningBackup(captured);
                    if (!replacement) return;
                    // Queue every clear and insertion while this transaction is
                    // active. A request failure rolls back every store.
                    for (const storeName of DB_STORES) {
                        const store = transaction.objectStore(storeName);
                        store.clear();
                        for (const row of replacement.stores[storeName]) store.add(row);
                    }
                } catch (error) {
                    failure = error;
                    transaction.abort();
                }
            };
        }
    });
}

export async function exportLearningData() {
    return snapshotTransaction(await openDatabase());
}

export async function replaceLearningData(candidate) {
    // Isolate the confirmed values from subsequent UI edits while validation runs.
    const backup = normalizeBackup(snapshotJSON(candidate));
    await inspectLearningBackup(backup);
    return snapshotTransaction(await openDatabase(), backup);
}
