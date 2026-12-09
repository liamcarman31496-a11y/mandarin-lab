import { normalizeMandarinAnswer } from "./exercises.js";

export const GRAMMAR_IDS = Object.freeze({
    svo: "grammar-action-001", pronouns: "grammar-pronouns-001",
    desire: "grammar-desire-001", preference: "grammar-preference-001",
    preferenceNoun: "grammar-like-noun-001", identity: "grammar-identity-001",
    name: "grammar-name-001", negative: "grammar-negative-001", polar: "grammar-polar-001",
    what: "grammar-what-001", who: "grammar-who-001"
});

export const CONSTRUCTIONS = Object.freeze({
    svo: { grammarId: GRAMMAR_IDS.svo, pattern: "Subject + action verb + compatible object" },
    desire: { grammarId: GRAMMAR_IDS.desire, pattern: "Subject + 想 + action verb + object" },
    preference: { grammarId: GRAMMAR_IDS.preference, pattern: "Subject + 喜欢 + activity" },
    preferenceNoun: { grammarId: GRAMMAR_IDS.preferenceNoun, pattern: "Subject + 喜欢 + noun" },
    identity: { grammarId: GRAMMAR_IDS.identity, pattern: "Subject + 是 + identity noun" },
    name: { grammarId: GRAMMAR_IDS.name, pattern: "Subject + 叫 + name" },
    negative: { grammarId: GRAMMAR_IDS.negative, pattern: "Subject + 不 + predicate" },
    polar: { grammarId: GRAMMAR_IDS.polar, pattern: "Statement + 吗" },
    what: { grammarId: GRAMMAR_IDS.what, pattern: "Subject + verb + 什么" },
    who: { grammarId: GRAMMAR_IDS.who, pattern: "谁 + predicate, or Subject + 是 + 谁" }
});

const cap = text => text[0].toUpperCase() + text.slice(1);
const entryKey = entry => entry.sentenceRole.lemma ?? entry.id;
const allowedRoles = new Set(["subject", "action", "object", "identity", "name", "function"]);

export function validateSentenceLexicon(words) {
    const forms = new Set();
    for (const word of words.filter(word => word.sentenceRole)) {
        const { kind, gloss, thirdPerson, accepts, traits } = word.sentenceRole;
        if (!allowedRoles.has(kind) || !word.hanzi || !word.pinyin || forms.has(word.hanzi) ||
            (kind !== "function" && (typeof gloss !== "string" || !gloss.trim())) ||
            (kind === "action" && (typeof thirdPerson !== "string" || !thirdPerson || typeof word.sentenceRole.gerund !== "string" ||
                !word.sentenceRole.gerund || !Array.isArray(accepts) || !accepts.length)) ||
            (kind === "object" && (!Array.isArray(traits) || !traits.length))) {
            throw new Error(`Invalid sentence lexical entry: ${word.id}`);
        }
        forms.add(word.hanzi);
    }
    return true;
}

export function generateSentences(words) {
    validateSentenceLexicon(words);
    const get = kind => words.filter(word => word.sentenceRole?.kind === kind).sort((a, b) => a.id.localeCompare(b.id));
    const functions = new Map(get("function").map(word => [word.hanzi, word]));
    const subjects = get("subject");
    const verbs = get("action");
    const objects = get("object");
    const known = new Map();

    function emit(kind, entries, translation, grammar = [], base = null, question = false) {
        if (entries.some(entry => !entry)) return;
        const construction = CONSTRUCTIONS[kind];
        const suffix = question ? "？" : "。";
        const key = [kind, ...entries.map(entryKey)].join("/");
        const pinyin = cap(entries.map(entry => entry.pinyin).join(" ")) + (question ? "?" : ".");
        const vocabularyIds = [...new Set(entries.map(entry => entry.id))];
        const tokens = entries.map(entry => entry.hanzi);
        const variant = { hanzi: tokens.join("") + suffix, pinyin, vocabularyIds, tokens };
        if (known.has(key)) {
            known.get(key).alternatives.push(variant);
            return;
        }
        known.set(key, {
            id: `generated:${key}`, kind, pattern: construction.pattern, grammarId: construction.grammarId,
            grammarIds: [...new Set([...grammar, construction.grammarId])],
            ...variant, translation: cap(translation) + (question ? "?" : "."), base,
            alternatives: []
        });
    }
    const gloss = word => word.sentenceRole.gloss;
    const compatible = (verb, object) => object.sentenceRole.traits.some(tag => verb.sentenceRole.accepts.includes(tag));
    const func = text => functions.get(text);
    for (const subject of subjects) {
        const person = subject.sentenceRole.person;
        const third = person === "third";
        const isYou = gloss(subject) === "you";
        const s = gloss(subject);
        const auxiliary = third ? "does" : "do";
        const be = person === "first" ? "am" : third ? "is" : "are";
        const want = third ? "wants" : "want";
        const like = third ? "likes" : "like";
        for (const verb of verbs) {
            for (const object of objects.filter(item => compatible(verb, item))) {
                const usage = object.sentenceRole.actionGlosses?.[verb.hanzi] ?? verb.sentenceRole;
                const conjugated = third ? usage.thirdPerson : usage.gloss;
                const phrase = `${usage.gloss} ${gloss(object)}`;
                const sv = [subject, verb, object];
                const base = sv.map(word => word.hanzi).join("") + "。";
                emit("svo", sv, `${s} ${conjugated} ${gloss(object)}`);
                emit("desire", [subject, func("想"), verb, object], `${s} ${want} to ${phrase}`);
                emit("preference", [subject, func("喜欢"), verb, object],
                    `${s} ${like} ${usage.gerund} ${gloss(object)}`);
                emit("negative", [subject, func("不"), verb, object],
                    `${s} ${auxiliary} not ${phrase}`, [GRAMMAR_IDS.svo], base);
                if (person !== "first" && s !== "we") emit("polar", [...sv, func("吗")], `${auxiliary} ${s} ${phrase}`, [GRAMMAR_IDS.svo], base, true);
                if (person === "first") emit("who", [func("谁"), verb, object],
                    `who ${usage.thirdPerson} ${gloss(object)}`, [GRAMMAR_IDS.svo], null, true);
            }
            if (isYou) emit("what", [subject, verb, func("什么")], `what do you ${gloss(verb)}`, [GRAMMAR_IDS.svo], null, true);
        }
        for (const object of objects.filter(item => item.sentenceRole.traits.includes("likeable"))) {
            const entries = [subject, func("喜欢"), object];
            const base = func("喜欢") && entries.map(word => word.hanzi).join("") + "。";
            emit("preferenceNoun", entries, `${s} ${like} ${gloss(object)}`, [GRAMMAR_IDS.preference]);
            emit("negative", [subject, func("不"), func("喜欢"), object],
                `${s} ${auxiliary} not like ${gloss(object)}`, [GRAMMAR_IDS.preferenceNoun, GRAMMAR_IDS.preference], base);
            if (person !== "first" && s !== "we") emit("polar", [...entries, func("吗")], `${auxiliary} ${s} like ${gloss(object)}`,
                [GRAMMAR_IDS.preferenceNoun, GRAMMAR_IDS.preference], base, true);
        }
        if (["first", "second", "third"].includes(person)) {
            for (const identity of get("identity")) {
                const entries = [subject, func("是"), identity];
                const base = func("是") && entries.map(word => word.hanzi).join("") + "。";
                emit("identity", entries, `${s} ${be} ${gloss(identity)}`);
                emit("negative", [subject, func("不"), func("是"), identity],
                    `${s} ${be} not ${gloss(identity)}`, [GRAMMAR_IDS.identity], base);
                if (person !== "first") emit("polar", [...entries, func("吗")], `${be} ${s} ${gloss(identity)}`, [GRAMMAR_IDS.identity], base, true);
            }
            if (isYou) emit("who", [subject, func("是"), func("谁")], "who are you", [GRAMMAR_IDS.identity], null, true);
        }
        if (["first", "third"].includes(person)) {
            for (const name of get("name")) {
                emit("name", [subject, func("叫"), name],
                    `${person === "first" ? "my" : s === "he" ? "his" : "her"} name is ${gloss(name)}`);
            }
        }
    }
    return [...known.values()];
}

export function limitSentences(sentences, vocabularyIds, grammarIds, challenge = false) {
    const result = [];
    for (const sentence of sentences) {
        const variants = [sentence, ...sentence.alternatives];
        const eligible = variants.filter(variant => variant.vocabularyIds.every(id => vocabularyIds.has(id)));
        const grammarKnown = sentence.grammarIds.every(id => grammarIds.has(id));
        if (challenge ? grammarKnown && eligible.length : !grammarKnown || !eligible.length) continue;
        const selected = challenge ? sentence : eligible[0];
        const associated = variants.filter(variant => variant.hanzi !== selected.hanzi);
        result.push({ ...sentence, ...selected, alternatives: associated,
            unfamiliarVocabularyIds: selected.vocabularyIds.filter(id => !vocabularyIds.has(id)),
            unfamiliarGrammarIds: sentence.grammarIds.filter(id => !grammarIds.has(id)) });
    }
    return result;
}

export function sentenceAnswer(sentence, raw, recognized) {
    const normalized = normalizeMandarinAnswer(raw);
    if (!normalized) return "empty";
    if ([sentence, ...sentence.alternatives].some(item => normalizeMandarinAnswer(item.hanzi) === normalized)) return "correct";
    return recognized.has(normalized) ? "incorrect" : "unsupported";
}
