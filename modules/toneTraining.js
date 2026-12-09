import { TONE_PAIRS, markedReading } from "./toneReferenceData.js";
import { STIMULI } from "./listeningData.js";

export const TONE_STAGES = {
    "tone-isolated": { label: "1 · Isolated tones", detail: "Identify one tone in a single syllable." },
    "tone-first": { label: "2 · First syllable", detail: "Hear the whole word. Answer for its beginning." },
    "tone-second": { label: "3 · Second syllable", detail: "Hear the whole word. Answer for its ending." },
    "tone-supported": { label: "4 · Supported tone pairs", detail: "One lexical tone is supplied. Identify the missing tone." },
    "tone-targeted": { label: "5 · Targeted contrast", detail: "Compare two patterns that share the same neighboring tone." },
    "tone-benchmark": { label: "6 · Independent tone pairs", detail: "Choose from all 15 scored patterns. No hints are offered." }
};

const extraWords = {
    11: [["公司", "gong1 si1", "company"], ["公交", "gong1 jiao1", "public transit"]],
    12: [["新闻", "xin1 wen2", "news"], ["今年", "jin1 nian2", "this year"]],
    13: [["机场", "ji1 chang3", "airport"], ["基础", "ji1 chu3", "foundation"]],
    14: [["机会", "ji1 hui4", "opportunity"], ["工作", "gong1 zuo4", "work"]],
    21: [["房间", "fang2 jian1", "room"], ["人生", "ren2 sheng1", "human life"]],
    22: [["皮鞋", "pi2 xie2", "leather shoes"], ["时常", "shi2 chang2", "often"]],
    23: [["苹果", "ping2 guo3", "apple"], ["糖果", "tang2 guo3", "candy"]],
    24: [["文化", "wen2 hua4", "culture"], ["游戏", "you2 xi4", "game"]],
    31: [["手机", "shou3 ji1", "mobile phone"], ["火车", "huo3 che1", "train"]],
    32: [["小孩", "xiao3 hai2", "child"], ["旅行", "lü3 xing2", "travel"]],
    34: [["考试", "kao3 shi4", "exam"], ["饮料", "yin3 liao4", "beverage"]],
    41: [["电梯", "dian4 ti1", "elevator"], ["汽车", "qi4 che1", "car"]],
    42: [["数学", "shu4 xue2", "mathematics"], ["大学", "da4 xue2", "university"]],
    43: [["电影", "dian4 ying3", "film"], ["菜谱", "cai4 pu3", "recipe"]],
    44: [["电视", "dian4 shi4", "television"], ["作业", "zuo4 ye4", "homework"]]
};

export const PAIR_KEYS = Object.keys(extraWords);
const digits = ["1", "2", "3", "4"];
const toneOptions = Object.fromEntries(digits.map(n => [n, `Tone ${n}`]));
const pairOptions = Object.fromEntries(PAIR_KEYS.map(key => [key, key.split("").join(" → ")]));

export const TONE_PAIR_WORDS = PAIR_KEYS.flatMap(key => {
    const entry = TONE_PAIRS[key];
    return [[entry.hanzi, entry.readings.join(" "), entry.meaning], ...extraWords[key]]
        .map(([hanzi, reading, meaning]) => ({ key, hanzi, readings: reading.split(" "), meaning }));
});

function makeTrial(word, stage, positions, options, supplied = null) {
    const expected = [...word.key].map(Number);
    const answer = positions.map(position => expected[position]).join("");
    return {
        id: `listening:${stage}:${positions.join("")}:${word.readings.join("-")}:${word.hanzi}`,
        category: stage,
        contrast: TONE_STAGES[stage].label,
        hanzi: word.hanzi,
        pinyin: markedReading(word.readings),
        meaning: word.meaning,
        question: positions.length === 2 ? "Which tone pattern did you hear?"
            : `What is the ${positions[0] === 0 ? "first" : "second"} syllable’s lexical tone?`,
        hint: "Listen for high level, rising, low, or falling pitch in the syllable you are identifying.",
        explanation: word.key[0] === "3"
            ? "Before this next tone, the first syllable often stays low without a final rise. Its lexical tone is still 3."
            : "Compare the pitch movement within each syllable. The neighboring tone and phrasing can shift its starting pitch.",
        answer,
        options,
        toneTask: { stage, expected, positions, supplied, context: "word" },
        sources: [{ id: "browser-default", kind: "tts", speakerId: "device-default", text: word.hanzi }]
    };
}

export function makeToneTraining(stage, shuffle, target) {
    if (stage === "tone-isolated") {
        return shuffle(STIMULI.filter(item => item.category === "tone")).map(item => ({
            ...item, category: stage, contrast: TONE_STAGES[stage].label,
            toneTask: { stage, expected: [Number(item.answer)], positions: [0], supplied: null, context: "isolated" }
        }));
    }

    const wordsByPair = new Map(PAIR_KEYS.map(key => [key, shuffle(TONE_PAIR_WORDS.filter(word => word.key === key))]));
    const take = key => wordsByPair.get(key).pop();
    if (stage === "tone-benchmark") return shuffle(PAIR_KEYS).map(key => makeTrial(take(key), stage, [0, 1], pairOptions));
    if (stage === "tone-targeted") {
        const position = target?.position === 1 ? 1 : 0;
        const tone = digits.includes(String(target?.tone)) ? String(target.tone) : "3";
        const preferred = [String(target?.confusedWith), tone === "3" ? "2" : "3", "4", "1", "2"];
        const neighbor = String(target?.neighbor);
        const contexts = digits.includes(neighbor) ? [neighbor] : shuffle(digits.filter(digit => tone !== "3" || digit !== "3")).slice(0, 3);
        const trials = [];
        for (const adjacent of contexts) {
            const key = digit => position === 0 ? digit + adjacent : adjacent + digit;
            const other = preferred.find(digit => digit !== tone && wordsByPair.has(key(digit)));
            if (!other || !wordsByPair.has(key(tone))) continue;
            const alternatives = [key(tone), key(other)];
            const options = Object.fromEntries(alternatives.map(value => [value, pairOptions[value]]));
            for (let i = 0; i < (contexts.length === 1 ? 3 : 2); i++) {
                for (const value of alternatives) {
                    // Both patterns are visible, so their shared tone is supplied.
                    const word = take(value);
                    const trial = makeTrial(word, stage, [0, 1], options, { position: 1 - position, tone: Number(adjacent) });
                    trial.toneTask.positions = [position];
                    trials.push(trial);
                }
            }
        }
        // A target such as 3 next to 3 has no scored stimulus.
        return trials.length ? shuffle(trials) : makeToneTraining(stage, shuffle);
    }

    const supported = stage === "tone-supported";
    const positions = supported ? [0, 1] : [stage === "tone-first" ? 0 : 1];
    const trials = [];
    for (const position of positions) {
        for (const digit of digits) {
            const keys = shuffle(PAIR_KEYS.filter(key => key[position] === digit));
            for (const key of keys.slice(0, supported ? 2 : 3)) {
                const supplied = supported ? { position: 1 - position, tone: Number(key[1 - position]) } : null;
                trials.push(makeTrial(take(key), stage, [position], toneOptions, supplied));
            }
        }
    }
    return shuffle(trials);
}
