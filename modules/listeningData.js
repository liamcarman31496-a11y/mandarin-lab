import { ASPIRATION_CONTRASTS } from "./contrastData.js";
import { NASAL_CONTRASTS } from "./nasalContrastData.js";
import { parsePinyin } from "./pinyinNormalization.js";
import { TONE_PAIRS, TONE_REFERENCE, markedReading } from "./toneReferenceData.js";

export const LISTENING_CATEGORIES = {
    tone: "Individual tones",
    pair: "Tone pairs",
    aspiration: "Aspiration",
    place: "Sibilant place",
    nasal: "Nasal finals"
};

const lessons = {
    tone: {
        question: "Which tone did you hear?",
        hint: "Listen for high level, rising, low, or falling pitch.",
        explanation: "Tone 3 is identified by low pitch. The final rise can vary with phrasing."
    },
    pair: {
        question: "Which tone pattern did you hear?",
        hint: "Listen to each syllable separately. A low first syllable may be tone 3.",
        explanation: "These items have distinct lexical tone-pair labels. Before a non-third tone, tone 3 can stay low."
    },
    aspiration: {
        question: "Was the initial aspirated?",
        hint: "Listen for the burst of air after the consonant releases.",
        explanation: "Aspirated initials have a stronger burst of air and typically a longer delay before voicing begins."
    },
    place: {
        question: "Where is the initial articulated?",
        hint: "Listen to the initial hiss. The following vowels also provide clues.",
        explanation: "s uses the front of the tongue near the teeth and alveolar ridge. sh uses the tongue tip or blade farther back. x uses the tongue blade and body near the hard palate. These syllables can also differ in their vowels."
    },
    nasal: {
        question: "How did the syllable end?",
        hint: "Listen for the final nasal and any change in vowel quality.",
        explanation: "For -n, the tongue tip closes near the alveolar ridge. For -ng, the back of the tongue closes against the soft palate."
    }
};

const toneLabels = Object.fromEntries(TONE_REFERENCE.slice(0, 4).map(entry =>
    [String(entry.number), `Tone ${entry.number} · ${entry.label}`]
));
const aspirationLabels = { unaspirated: "Unaspirated", aspirated: "Aspirated" };
const placeLabels = { s: "Dental-alveolar · s", sh: "Retroflex · sh", x: "Alveolopalatal · x" };
const nasalLabels = { n: "Front nasal · -n", ng: "Back nasal · -ng" };

function stimulus(category, contrast, hanzi, readings, meaning, answer, options) {
    return {
        id: `listening:${category}:${readings.join("-")}:${hanzi}`,
        category, contrast, hanzi, readings, meaning, answer, options,
        pinyin: markedReading(readings),
        ...lessons[category],
        sources: [{ id: "browser-default", kind: "tts", speakerId: "device-default", text: hanzi }]
    };
}

function single(category, contrast, example, answer, options) {
    const parsed = parsePinyin(example.pinyin);
    return stimulus(category, contrast, example.hanzi, [parsed.numbered], example.meaning, answer, options);
}

const tones = [
    [["妈", "ma1", "mother"], ["麻", "ma2", "hemp"], ["马", "ma3", "horse"], ["骂", "ma4", "scold"]],
    [["肤", "fu1", "skin"], ["符", "fu2", "symbol"], ["斧", "fu3", "axe"], ["富", "fu4", "wealthy"]]
];
// Use two complete, vowel-matched series for balanced tone identification.
const toneStimuli = tones.flatMap(series => series.map(([hanzi, pinyin, meaning]) =>
    stimulus("tone", "Lexical tones", hanzi, [pinyin], meaning, pinyin.at(-1), toneLabels)
));

// 3+3 often sounds like 2+3. Leave it in the reference and omit it from scored identification.
const pairEntries = Object.entries(TONE_PAIRS).filter(([key]) => !key.includes("5") && key !== "33");
const pairLabels = Object.fromEntries(pairEntries.map(([key]) => [key, `${key[0]} → ${key[1]}`]));
const pairStimuli = pairEntries.map(([key, entry]) =>
    stimulus("pair", "Lexical tone pairs", entry.hanzi, entry.readings, entry.meaning, key, pairLabels)
);

const aspirationStimuli = ASPIRATION_CONTRASTS.flatMap(contrast =>
    contrast.examples.slice(contrast.initials[0] === "z" ? 1 : 0).flatMap(group =>
        group.map((example, index) => single("aspiration", contrast.initials.join(" / "), example,
            index === 0 ? "unaspirated" : "aspirated", aspirationLabels))
    )
);

const placeStimuli = [
    ["三", "san1", "three", "s"], ["山", "shan1", "mountain", "sh"], ["先", "xian1", "first", "x"],
    ["松", "song1", "pine", "s"], ["双", "shuang1", "pair", "sh"], ["香", "xiang1", "fragrant", "x"]
].map(([hanzi, pinyin, meaning, answer]) =>
    stimulus("place", "s / sh / x", hanzi, [pinyin], meaning, answer, placeLabels)
);

const nasalStimuli = NASAL_CONTRASTS.filter(contrast =>
    ["nasal-an-ang", "nasal-en-eng", "nasal-in-ing"].includes(contrast.id)
).flatMap(contrast => contrast.examples.flatMap(group =>
    group.map((example, index) => single("nasal", contrast.finals.join(" / "), example,
        index === 0 ? "n" : "ng", nasalLabels))
));

export const STIMULI = [...toneStimuli, ...pairStimuli, ...aspirationStimuli, ...placeStimuli, ...nasalStimuli];
