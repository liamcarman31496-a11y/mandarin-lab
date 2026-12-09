// IDs are persisted in evidence metadata. Keep them stable when wording changes.
export const COMPETENCY_MODEL_VERSION = 1;

export const EVIDENCE_STAGES = Object.freeze({
    EXPOSURE: "exposure",
    SUPPORTED: "supported-performance",
    INDEPENDENT: "independent-retrieval",
    TRANSFER: "transfer",
    RETENTION: "delayed-retention"
});

const competency = (id, title, objective, prerequisiteIds, evidenceMethods) => Object.freeze({
    id, title, objective, prerequisiteIds: Object.freeze(prerequisiteIds),
    evidenceMethods: Object.freeze(evidenceMethods)
});

export const COMPETENCIES = Object.freeze([
    competency("phonetics.perception", "Phonetic perception",
        "Discriminate Mandarin contrasts in words and connected speech across speakers.", [], ["audio-identification"]),
    competency("phonetics.knowledge", "Pronunciation knowledge",
        "Explain and apply relationships among Pinyin, articulation, lexical tone and surface realization.", [],
        ["pronunciation-concept", "pinyin-analysis"]),
    competency("speaking.production", "Spoken production",
        "Produce intelligible Mandarin contrasts and phrasing in relevant contexts.", ["phonetics.perception"],
        ["assessed-spoken-response"]),
    competency("vocabulary.recognition", "Vocabulary recognition",
        "Retrieve the meaning of a spoken or written word in context.", [],
        ["spoken-word-meaning", "written-word-meaning"]),
    competency("vocabulary.retrieval", "Vocabulary retrieval",
        "Retrieve an appropriate Mandarin word from a meaning or communicative prompt.", ["vocabulary.recognition"],
        ["word-recall"]),
    competency("listening.comprehension", "Listening comprehension",
        "Extract information or meaning from a Mandarin utterance.", ["vocabulary.recognition"],
        ["utterance-comprehension"]),
    competency("reading.comprehension", "Reading comprehension",
        "Interpret the meaning and intent of a Mandarin passage.", ["characters.recognition", "vocabulary.recognition"],
        ["passage-comprehension"]),
    competency("grammar.comprehension", "Grammar comprehension",
        "Interpret the meaning and function of a construction in context.", ["vocabulary.recognition"],
        ["construction-interpretation"]),
    competency("grammar.production", "Grammatical production",
        "Produce the target construction in a context that licenses it.", ["grammar.comprehension"],
        ["construction-production"]),
    competency("sentences.construction", "Sentence construction",
        "Combine vocabulary and constructions into appropriate complete sentences.",
        ["vocabulary.retrieval", "grammar.production"], ["sentence-response"]),
    competency("communication.competence", "Communicative competence",
        "Accomplish a concrete communicative goal and respond appropriately to an interlocutor.",
        ["listening.comprehension", "sentences.construction"], ["assessed-interaction"]),
    competency("characters.recognition", "Character recognition",
        "Recognize characters and distinguish similar forms in context.", [], ["character-identification"]),
    competency("characters.writing", "Character writing",
        "Reproduce a legible character from a prompt without copying.", ["characters.recognition"],
        ["assessed-handwriting"])
]);

const catalog = new Map(COMPETENCIES.map(entry => [entry.id, entry]));

export function getCompetency(id) {
    return catalog.get(id) ?? null;
}

export function validateCompetencies(entries = COMPETENCIES) {
    const byId = new Map();
    for (const entry of entries) {
        if (!entry || !/^[a-z]+\.[a-z]+$/.test(entry.id) || byId.has(entry.id) ||
            !entry.title?.trim() || !entry.objective?.trim() || !Array.isArray(entry.prerequisiteIds) ||
            new Set(entry.prerequisiteIds).size !== entry.prerequisiteIds.length ||
            !Array.isArray(entry.evidenceMethods) || !entry.evidenceMethods.length ||
            entry.evidenceMethods.some(method => typeof method !== "string" || !method.trim()) ||
            new Set(entry.evidenceMethods).size !== entry.evidenceMethods.length) {
            throw new Error(`Invalid competency: ${entry?.id}`);
        }
        byId.set(entry.id, entry);
    }
    const visiting = new Set();
    const completed = new Set();
    function visit(id) {
        if (!byId.has(id)) throw new Error(`Unknown prerequisite competency: ${id}`);
        if (visiting.has(id)) throw new Error(`Circular competency prerequisite: ${id}`);
        if (completed.has(id)) return;
        visiting.add(id);
        for (const prerequisite of byId.get(id).prerequisiteIds) visit(prerequisite);
        visiting.delete(id);
        completed.add(id);
    }
    for (const id of byId.keys()) visit(id);
    return [...completed];
}
