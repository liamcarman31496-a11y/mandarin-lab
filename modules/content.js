/* ========================================
   MANDARIN LAB — CONTENT MANAGEMENT
   ======================================== */

import {
    openDatabase,
    getRecord
} from "./database.js";

import { validateCurriculum } from "./curriculum.js";
import { validateStages } from "./instruction.js";
import { validateSentenceLexicon } from "./sentenceGrammar.js";

const SCHEMA_VERSION = 1;

const CONTENT_STORES = [
    "vocabulary",
    "grammar",
    "sentences",
    "lessons"
];


/* ========================================
   VALIDATION HELPERS
   ======================================== */

function requireString(value, field) {
    if (typeof value !== "string" || !value.trim()) {
        throw new Error(`Invalid or missing field: ${field}`);
    }
}

function requireArray(value, field) {
    if (!Array.isArray(value)) {
        throw new Error(`Expected an array: ${field}`);
    }
}

function requireStringArray(value, field) {
    requireArray(value, field);

    for (const item of value) {
        requireString(item, field);
    }
}

function validateIds(records, storeName) {
    const ids = new Set();

    for (const record of records) {
        if (!record || typeof record !== "object") {
            throw new Error(`Invalid record in ${storeName}`);
        }

        requireString(record.id, `${storeName}.id`);

        if (ids.has(record.id)) {
            throw new Error(`Duplicate ID: ${record.id}`);
        }

        ids.add(record.id);
    }

    return ids;
}

async function validateReferences(
    references,
    localIds,
    storeName,
    sourceId
) {
    requireStringArray(references, `${sourceId}.references`);

    for (const id of references) {
        if (localIds.has(id)) {
            continue;
        }

        const existing = await getRecord(storeName, id);

        if (!existing) {
            throw new Error(
                `${sourceId} references missing ${storeName}: ${id}`
            );
        }
    }
}


/* ========================================
   CONTENT PACK VALIDATION
   ======================================== */

export async function validatePack(pack) {
    if (!pack || typeof pack !== "object") {
        throw new Error("Invalid content pack.");
    }

    if (pack.schemaVersion !== SCHEMA_VERSION) {
        throw new Error(
            `Unsupported schema version: ${pack.schemaVersion}`
        );
    }

    requireString(pack.id, "pack.id");
    requireString(pack.title, "pack.title");
    requireString(pack.description, "pack.description");

    if (pack.language !== "zh-CN") {
        throw new Error("Unsupported content language.");
    }

    if (!Number.isInteger(pack.version) || pack.version < 1) {
        throw new Error("Invalid content pack version.");
    }

    const ids = {};

    for (const storeName of CONTENT_STORES) {
        requireArray(pack[storeName], storeName);

        ids[storeName] = validateIds(
            pack[storeName],
            storeName
        );
    }

    validateSentenceLexicon(pack.vocabulary);

    for (const word of pack.vocabulary) {
        requireString(word.hanzi, `${word.id}.hanzi`);
        requireString(word.pinyin, `${word.id}.pinyin`);
        requireString(word.partOfSpeech, `${word.id}.partOfSpeech`);
        requireStringArray(word.meanings, `${word.id}.meanings`);
        requireStringArray(word.tags, `${word.id}.tags`);
        requireArray(word.examples, `${word.id}.examples`);

        if (word.meanings.length === 0) {
            throw new Error(`Missing meanings: ${word.id}`);
        }

        for (const example of word.examples) {
            requireString(example.hanzi, `${word.id}.example.hanzi`);
            requireString(example.pinyin, `${word.id}.example.pinyin`);
            requireString(
                example.translation,
                `${word.id}.example.translation`
            );
        }
    }

    for (const grammar of pack.grammar) {
        requireString(grammar.title, `${grammar.id}.title`);
        requireString(grammar.pattern, `${grammar.id}.pattern`);
        requireString(grammar.explanation, `${grammar.id}.explanation`);

        await validateReferences(
            grammar.vocabularyIds,
            ids.vocabulary,
            "vocabulary",
            grammar.id
        );
    }

    for (const sentence of pack.sentences) {
        requireString(sentence.hanzi, `${sentence.id}.hanzi`);
        requireString(sentence.pinyin, `${sentence.id}.pinyin`);
        requireString(
            sentence.translation,
            `${sentence.id}.translation`
        );

        requireStringArray(
            sentence.tokens,
            `${sentence.id}.tokens`
        );

        if (sentence.acceptedAnswers !== undefined) {
            requireStringArray(sentence.acceptedAnswers, `${sentence.id}.acceptedAnswers`);
        }

        if (sentence.tokens.length === 0) {
            throw new Error(`Missing sentence tokens: ${sentence.id}`);
        }

        const normalized = sentence.hanzi.replace(
            /[。！？、，；：\s]/g,
            ""
        );

        if (sentence.tokens.join("") !== normalized) {
            throw new Error(
                `Sentence tokens do not match: ${sentence.id}`
            );
        }

        await validateReferences(
            sentence.vocabularyIds,
            ids.vocabulary,
            "vocabulary",
            sentence.id
        );

        await validateReferences(
            [sentence.grammarId],
            ids.grammar,
            "grammar",
            sentence.id
        );
    }

    for (const lesson of pack.lessons) {
        requireString(lesson.title, `${lesson.id}.title`);
        requireString(lesson.hanzi, `${lesson.id}.hanzi`);
        requireString(lesson.description, `${lesson.id}.description`);
        requireStringArray(lesson.objectives, `${lesson.id}.objectives`);

        if (!Number.isInteger(lesson.order) || lesson.order < 1) {
            throw new Error(`Invalid lesson order: ${lesson.id}`);
        }

        await validateReferences(
            lesson.vocabularyIds,
            ids.vocabulary,
            "vocabulary",
            lesson.id
        );

        await validateReferences(
            lesson.grammarIds,
            ids.grammar,
            "grammar",
            lesson.id
        );

        await validateReferences(
            lesson.sentenceIds,
            ids.sentences,
            "sentences",
            lesson.id
        );
    }

    // Resolve external prerequisite nodes only when referenced. Local packs can
    // be validated offline, including their entire lesson dependency graph.
    const lessonGraph = new Map(pack.lessons.map(lesson => [lesson.id, lesson]));
    for (const lesson of lessonGraph.values()) {
        const prerequisites = lesson.prerequisiteLessonIds ?? [];
        requireStringArray(prerequisites, `${lesson.id}.prerequisites`);
        if (new Set(prerequisites).size !== prerequisites.length) {
            throw new Error(`Duplicate prerequisite: ${lesson.id}`);
        }
        for (const id of prerequisites) {
            if (!lessonGraph.has(id)) {
                const external = await getRecord("lessons", id);
                if (!external) throw new Error(`${lesson.id} references missing prerequisite lesson: ${id}`);
                lessonGraph.set(id, external);
            }
        }
    }
    validateCurriculum([...lessonGraph.values()]);

    for (const lesson of pack.lessons) {
        if (lesson.stages === undefined) continue;
        validateStages(lesson.stages);
        const stageItems = {
            vocabulary: lesson.vocabularyIds, grammar: lesson.grammarIds,
            comprehension: lesson.sentenceIds, "guided-production": lesson.sentenceIds,
            "independent-production": lesson.sentenceIds
        };
        for (const stage of lesson.stages) {
            if (stage.itemIds === undefined) continue;
            requireStringArray(stage.itemIds, `${lesson.id}.${stage.id}.itemIds`);
            if (stage.itemIds.some(id => !stageItems[stage.type]?.includes(id))) {
                throw new Error(`Invalid stage item reference: ${lesson.id}.${stage.id}`);
            }
        }
    }
    return true;
}


/* ========================================
   ATOMIC CONTENT IMPORT
   ======================================== */

export async function importPack(pack) {
    await validatePack(pack);

    const db = await openDatabase();

    return new Promise((resolve, reject) => {
        const transaction = db.transaction(
            ["packs", ...CONTENT_STORES],
            "readwrite"
        );

        const counts = {};
        let status;
        let failure;

        transaction.oncomplete = () => {
            resolve({
                status,
                id: pack.id,
                title: pack.title,
                counts
            });
        };

        transaction.onerror = () => {
            reject(transaction.error);
        };

        transaction.onabort = () => {
            reject(
                failure || transaction.error || new Error("Import aborted.")
            );
        };

        const packs = transaction.objectStore("packs");
        const lookup = packs.get(pack.id);
        lookup.onsuccess = () => {
            const existing = lookup.result;
            if (existing && existing.version >= pack.version) {
                status = "unchanged";
                return;
            }
            status = existing ? "updated" : "imported";
            try {
                for (const storeName of CONTENT_STORES) {
                    const store = transaction.objectStore(storeName);

                    for (const record of pack[storeName]) {
                        store.put({
                            ...record,
                            packId: pack.id
                        });
                    }

                    counts[storeName] = pack[storeName].length;
                }

                transaction.objectStore("packs").put({
                    id: pack.id,
                    schemaVersion: pack.schemaVersion,
                    version: pack.version,
                    title: pack.title,
                    description: pack.description,
                    language: pack.language,
                    level: pack.level,
                    counts,
                    importedAt: new Date().toISOString()
                });

            } catch (error) {
                failure = error;
                transaction.abort();
            }
        };

    });
}


/* ========================================
   CONTENT LOADING
   ======================================== */

export async function importPackFromURL(url) {
    const response = await fetch(url);

    if (!response.ok) {
        throw new Error(
            `Could not load content pack: ${response.status}`
        );
    }

    const pack = await response.json();

    return importPack(pack);
}

export async function importPackFromFile(file) {
    const text = await file.text();
    const pack = JSON.parse(text);

    return importPack(pack);
}
