import { recordAttempt } from "./evidence.js";
import { EVIDENCE_STAGES } from "./competencies.js";
import { competencyEvidence } from "./competencyEvidence.js";
import { normalizeMandarinAnswer } from "./exercises.js";
import { generateSentences, limitSentences, sentenceAnswer } from "./sentenceGrammar.js";

export const SENTENCE_PRACTICE_TYPE = "generated-sentence";
export const SENTENCE_REVIEW_DELAY = 86_400_000;
export const PRACTICE_MODES = {
    mix: "Mixed practice",
    translate: "English → Mandarin",
    comprehend: "Mandarin → English",
    order: "Put words in order",
    missing: "Recall the missing word",
    negative: "Make it negative",
    question: "Turn it into a question",
    independent: "Independent sentence production"
};

export function encounteredContent(lessons, records) {
    const progress = new Map(records.filter(row => row.itemType === "lesson").map(row => [row.itemId, row]));
    const vocabulary = new Set(records.filter(row => row.itemType === "vocabulary" && row.reviewCount > 0).map(row => row.itemId));
    const grammar = new Set();
    for (const lesson of lessons) {
        const entry = progress.get(lesson.id);
        if (entry?.state === "completed" || entry?.completedStages?.includes("vocabulary")) {
            lesson.vocabularyIds.forEach(id => vocabulary.add(id));
        }
        if (entry?.state === "completed" || entry?.completedStages?.includes("grammar")) {
            lesson.grammarIds.forEach(id => grammar.add(id));
        }
    }
    return { vocabulary, grammar };
}

function shuffle(values, random) {
    const copy = [...values];
    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
}

function taskModes(sentence) {
    const modes = ["translate", "comprehend", "order", "missing", "independent"];
    if (sentence.kind === "negative" && sentence.base) modes.push("negative");
    if (sentence.kind === "polar" && sentence.base) modes.push("question");
    return modes;
}

function scoreMethod(mode) {
    return mode === "missing" ? ["vocabulary.retrieval", "word-recall"]
        : mode === "comprehend" ? ["reading.comprehension", "passage-comprehension"]
        : ["negative", "question"].includes(mode) ? ["grammar.production", "construction-production"]
        : ["sentences.construction", "sentence-response"];
}

function makeCard(sentence, mode, all, random) {
    const blank = sentence.tokens.length - 1 - (sentence.kind === "polar" ? 1 : 0);
    const word = sentence.tokens[blank];
    const lastId = sentence.vocabularyIds.find(id => id === all.tokenIds.get(word));
    const itemId = mode === "missing" ? `${sentence.id}:word:${lastId}` : sentence.id;
    const tokens = mode === "order" ? shuffle(sentence.tokens.map((text, index) => ({ text, index })), random) : [];
    if (tokens.length > 1 && tokens.every((token, index) => token.index === index)) tokens.push(tokens.shift());
    const choices = mode === "comprehend" ? shuffle([sentence.translation, ...shuffle(
        [...new Set(all.pool.filter(item => item.translation !== sentence.translation)
            .sort((a, b) => Number(b.kind === sentence.kind) - Number(a.kind === sentence.kind))
            .slice(0, 14).map(item => item.translation))], random).slice(0, 3)
    ], random) : [];
    const prompt = mode === "missing" ? sentence.tokens.map((token, index) => index === blank ? "＿" : token).join("")
        : mode === "negative" || mode === "question" ? sentence.base
        : mode === "comprehend" ? sentence.hanzi : sentence.translation;
    return { id: `${SENTENCE_PRACTICE_TYPE}:${mode}:${itemId}`, itemId, sentence, mode, prompt,
        blankWord: word, wordId: lastId,
        answer: mode === "comprehend" ? sentence.translation : mode === "missing" ? word : sentence.hanzi,
        tokens, choices, competency: scoreMethod(mode) };
}

function previousFor(cards, attempts, now) {
    const used = new Set(attempts.map(attempt => attempt.metadata?.competency?.priorAttemptId).filter(Boolean));
    const exerciseIds = new Set(cards.map(card => card.id));
    return attempts.findLast(row => row.exerciseType === SENTENCE_PRACTICE_TYPE && !used.has(row.id) &&
        row.correct && row.attemptNumber === 1 && row.assistance === "none" &&
        [EVIDENCE_STAGES.TRANSFER, EVIDENCE_STAGES.INDEPENDENT].includes(row.metadata?.competency?.stage) &&
        now - Date.parse(row.recordedAt) >= SENTENCE_REVIEW_DELAY &&
        exerciseIds.has(row.exerciseId));
}

export function buildSentencePractice({ words, lessons, progress, authored = [], attempts = [] },
    { mode = "mix", challenge = false, delayed = false, random = Math.random, now = Date.now(), size = 6 } = {}) {
    if (!Object.hasOwn(PRACTICE_MODES, mode)) throw new RangeError("Unknown sentence practice mode.");
    const all = generateSentences(words);
    const encountered = encounteredContent(lessons, progress);
    const ordinary = limitSentences(all, encountered.vocabulary, encountered.grammar);
    const pool = limitSentences(all, encountered.vocabulary, encountered.grammar, challenge);
    const unfamiliarCount = sentence => sentence.unfamiliarVocabularyIds.length + sentence.unfamiliarGrammarIds.length;
    const authoredForms = new Set(authored.flatMap(row => [row.hanzi, ...(row.acceptedAnswers ?? [])]).map(normalizeMandarinAnswer));
    const seen = new Set(attempts.map(row => row.metadata?.combinationId).filter(Boolean));
    const productionHistory = attempts.filter(row => row.metadata?.construction && row.attemptNumber === 1 &&
        row.assistance === "none" && now - Date.parse(row.recordedAt) >= 0 &&
        now - Date.parse(row.recordedAt) <= 14 * SENTENCE_REVIEW_DELAY);
    const weakest = new Map();
    for (const record of productionHistory) {
        const key = record.metadata.construction;
        const group = weakest.get(key) ?? { total: 0, correct: 0 };
        group.total++;
        group.correct += Number(record.correct);
        weakest.set(key, group);
    }
    const weakness = item => {
        const result = weakest.get(item.kind);
        return result?.total >= 4 ? 1 - result.correct / result.total : 0;
    };
    const tokenIds = new Map(words.map(word => [word.hanzi, word.id]));
    const options = { pool: ordinary.length > 1 ? ordinary : pool, tokenIds };
    const shuffled = shuffle(pool, random);
    const encounteredAuthored = sentence => [sentence, ...sentence.alternatives].some(item => authoredForms.has(normalizeMandarinAnswer(item.hanzi)));
    const variety = shuffled.sort((a, b) => unfamiliarCount(a) - unfamiliarCount(b) ||
        Number(seen.has(a.id)) - Number(seen.has(b.id)) ||
        Number(encounteredAuthored(a)) - Number(encounteredAuthored(b)) || weakness(b) - weakness(a));
    const cards = [];
    if (delayed && !challenge) {
        const historyCards = ordinary.flatMap(sentence => {
            const modes = mode === "mix" ? taskModes(sentence) : [mode];
            return modes.filter(type => taskModes(sentence).includes(type) && ["translate", "independent", "missing", "negative", "question"].includes(type))
                .map(type => makeCard(sentence, type, options, random));
        });
        const prior = previousFor(historyCards, attempts, now);
        if (prior) cards.push({ ...historyCards.find(card => card.id === prior.exerciseId), prior });
    }
    const used = new Set(cards.map(card => card.sentence.id));
    const kinds = new Set();
    const preferred = mode === "mix"
        ? shuffle(["translate", "comprehend", "order", "missing", "negative", "question", "independent"], random) : [mode];
    while (cards.length < size) {
        const proposed = preferred[cards.length % preferred.length];
        const type = proposed === "comprehend" && options.pool.length < 2 && mode === "mix" ? "translate" : proposed;
        if (type === "comprehend" && options.pool.length < 2) break;
        const candidates = variety.filter(sentence => !used.has(sentence.id) && taskModes(sentence).includes(type));
        const sentence = candidates.find(item => !kinds.has(item.kind)) ?? candidates[0] ??
            (mode === "mix" ? variety.find(item => !used.has(item.id)) : null);
        if (!sentence) break;
        used.add(sentence.id);
        kinds.add(sentence.kind);
        cards.push(makeCard(sentence, taskModes(sentence).includes(type) ? type : "translate", options, random));
    }
    for (const card of cards) {
        card.authored = encounteredAuthored(card.sentence);
        card.novel = !card.authored && !seen.has(card.sentence.id);
    }
    const recognized = new Set(all.flatMap(sentence => [sentence, ...sentence.alternatives])
        .concat(authored.flatMap(row => [row, ...(row.acceptedAnswers ?? []).map(hanzi => ({ hanzi }))]))
        .map(item => normalizeMandarinAnswer(item.hanzi)));
    return { cards, recognized, tokenIds, available: ordinary.length };
}

export function evaluateSentenceCard(card, raw, practice) {
    if (card.mode === "comprehend") return !raw ? "empty" : raw === card.answer ? "correct"
        : card.choices.includes(raw) ? "incorrect" : "unsupported";
    if (card.mode === "missing") {
        const text = normalizeMandarinAnswer(raw);
        return !text ? "empty" : text === card.answer ? "correct"
            : practice.tokenIds.has(text) ? "incorrect" : "unsupported";
    }
    return sentenceAnswer(card.sentence, raw, practice.recognized);
}

export function createSentenceSession(practice, { persist = recordAttempt, id = crypto.randomUUID() } = {}) {
    let index = 0;
    let hint = 0;
    let previous = null;
    let pending = false;
    let unsaved;
    let started = performance.now();
    let unrecognized = 0;
    const results = [];
    const session = {
        results,
        get size() { return practice.cards.length; },
        get index() { return index; },
        get card() { return practice.cards[index]; },
        get hint() { return hint; },
        get saving() { return pending; },
        get error() { return Boolean(unsaved); },
        get latest() { return previous; },
        showHint() { if (!pending && !unsaved) hint = Math.min(hint + 1, 4); },
        async submit(answer) {
            if (pending || unsaved || !this.card || previous?.correct || previous?.attemptNumber >= 2) return null;
            const card = this.card;
            const outcome = evaluateSentenceCard(card, answer, practice);
            if (outcome === "unsupported") unrecognized++;
            if (outcome === "unsupported" || outcome === "empty") return outcome;
            const attemptNumber = previous || unrecognized ? 2 : 1;
            const fixedSupport = ["order", "comprehend"].includes(card.mode) ||
                card.sentence.unfamiliarGrammarIds.length > 0 || card.sentence.unfamiliarVocabularyIds.length > 0;
            const assistance = hint === 4 || previous ? "full" : hint || fixedSupport || unrecognized ? "partial" : "none";
            const stage = assistance !== "none" ? EVIDENCE_STAGES.SUPPORTED
                : card.prior ? EVIDENCE_STAGES.RETENTION
                    : card.novel && ["sentences.construction", "grammar.production"].includes(card.competency[0]) ? EVIDENCE_STAGES.TRANSFER : EVIDENCE_STAGES.INDEPENDENT;
            const competency = competencyEvidence(card.competency[0], stage, card.competency[1],
                stage === EVIDENCE_STAGES.RETENTION
                    ? { priorAttemptId: card.prior.id, minimumDelayMs: SENTENCE_REVIEW_DELAY }
                    : { noveltyScope: ["negative", "question"].includes(card.mode)
                        ? "Apply the new construction to a generated affirmative base."
                        : "Produce a combination absent from authored examples and recorded practice." });
            unsaved = {
                id: `sentence-practice:${id}:${index}:${attemptNumber}`,
                sessionId: id, exerciseId: card.id, exerciseType: SENTENCE_PRACTICE_TYPE,
                itemId: card.itemId, domain: card.mode === "missing" ? "vocabulary" : "grammar",
                skill: card.competency[1], attemptNumber, correct: outcome === "correct", assistance,
                responseTimeMs: Math.round(performance.now() - started), submittedAnswer: answer,
                expectedAnswer: card.answer, metadata: { competency, hintLevel: hint, unrecognizedBeforeAnswer: unrecognized,
                    combinationId: card.sentence.id, construction: card.sentence.kind,
                    grammarId: card.sentence.grammarId, mode: card.mode, wordId: card.mode === "missing" ? card.wordId : undefined,
                    novelCombination: card.novel, authoredExample: card.authored,
                    challenge: fixedSupport && card.sentence.unfamiliarVocabularyIds.length + card.sentence.unfamiliarGrammarIds.length > 0 }
            };
            await this.retry();
            return outcome;
        },
        async retry() {
            if (pending || !unsaved) return false;
            pending = true;
            try {
                await persist(unsaved);
                previous = unsaved;
                results.push(previous);
                unsaved = null;
                return true;
            } catch {
                return false;
            } finally {
                pending = false;
            }
        },
        next() {
            if (pending || unsaved || !this.card) return false;
            index++;
            hint = 0;
            previous = null;
            unrecognized = 0;
            started = performance.now();
            return true;
        }
    };
    return session;
}
