import { TONES } from "./pinyinTones.js";
import { parsePinyin } from "./pinyinNormalization.js";

export const TONE_REFERENCE = TONES.map((tone, index) => ({
    ...tone,
    label: ["High level", "Rising", "Low / dipping", "Falling", "Neutral"][index],
    cue: [
        "Keep your pitch relatively high and steady.",
        "Lift your pitch from the middle toward the top of your range.",
        "Listen for low pitch. A final rise is clearer in careful isolation or at some phrase endings.",
        "Start high and drop quickly.",
        "Listen for a short, light syllable. Its pitch depends on the preceding tone and the phrasing."
    ][index],
    examples: [
        [["妈", "ma1", "mother"], ["天空", "tian1 kong1", "sky"]],
        [["麻", "ma2", "hemp"], ["皮球", "pi2 qiu2", "ball"]],
        [["马", "ma3", "horse"], ["老虎", "lao3 hu3", "tiger"]],
        [["骂", "ma4", "scold"], ["大象", "da4 xiang4", "elephant"]],
        [["妈妈", "ma1 ma5", "mom"], ["我们", "wo3 men5", "we"]]
    ][index]
}));

function phrase(hanzi, pinyin, meaning) {
    return { hanzi, readings: pinyin.split(" "), meaning };
}

export function markedReading(readings) {
    return readings.map(reading => parsePinyin(reading)?.marked ?? reading).join(" ");
}

const pairRows = [
    [
        ["天空", "tian1 kong1", "sky"], ["中国", "zhong1 guo2", "China"],
        ["铅笔", "qian1 bi3", "pencil"], ["音乐", "yin1 yue4", "music"],
        ["妈妈", "ma1 ma5", "mom"]
    ],
    [
        ["明天", "ming2 tian1", "tomorrow"], ["皮球", "pi2 qiu2", "ball"],
        ["牛奶", "niu2 nai3", "milk"], ["学校", "xue2 xiao4", "school"],
        ["爷爷", "ye2 ye5", "grandfather"]
    ],
    [
        ["老师", "lao3 shi1", "teacher"], ["早晨", "zao3 chen2", "morning"],
        ["老虎", "lao3 hu3", "tiger"], ["早饭", "zao3 fan4", "breakfast"],
        ["我们", "wo3 men5", "we"]
    ],
    [
        ["面包", "mian4 bao1", "bread"], ["地图", "di4 tu2", "map"],
        ["电脑", "dian4 nao3", "computer"], ["大象", "da4 xiang4", "elephant"],
        ["弟弟", "di4 di5", "younger brother"]
    ]
];

export const TONE_PAIRS = Object.fromEntries(pairRows.flatMap((row, first) =>
    row.map((entry, second) => [`${first + 1}${second + 1}`, phrase(...entry)])
));

const contours = {
    1: [5, 5], 2: [3, 3, 5], 3: [2, 1, 4], 4: [5, 1],
    low: [2, 1, 1]
};
const neutralPitch = { 1: 2, 2: 3, 3: 4, 4: 1 };

export function pitchSegments(pattern) {
    return pattern.map((tone, index) => {
        if (tone !== 5) return { points: contours[tone], duration: 1 };
        const pitch = neutralPitch[pattern[index - 1] === "low" ? 3 : pattern[index - 1]];
        return { points: [pitch, pitch], duration: 0.55 };
    });
}

export function pairPattern(first, second) {
    if (first === 3) return second === 3 ? [2, 3] : ["low", second];
    return [first, second];
}

export const SANDHI_DEMOS = [
    {
        id: "third", title: "Third tone", explanation:
            "Within a close group, the first of two third tones usually rises. Before tones 1, 2 and 4, and in common weak-syllable contexts, a nonfinal third tone is typically low without a strong final rise.",
        cases: [
            { ...phrase("老虎", "lao3 hu3", "tiger"), surface: "láo hǔ", pattern: [2, 3], label: "Before tone 3" },
            { ...phrase("老师", "lao3 shi1", "teacher"), surface: "lǎo shī · first syllable low", pattern: ["low", 1], label: "Before tone 1" }
        ]
    },
    {
        id: "grouping", title: "Phrase grouping", explanation:
            "Three third tones can pattern differently depending on word structure, phrasing, and speech rate. These are possible groupings. Browser voices choose their own phrasing.",
        cases: [
            { ...phrase("展览馆", "zhan3 lan3 guan3", "exhibition hall"), surface: "zhán lán guǎn", pattern: [2, 2, 3], label: "Exhibit + hall" },
            { ...phrase("纸老虎", "zhi3 lao3 hu3", "paper tiger"), surface: "zhǐ láo hǔ · first syllable low", pattern: ["low", 2, 3], label: "Paper + tiger" }
        ]
    },
    {
        id: "yi", title: "一 · yī", explanation:
            "As a standalone number and in ordinals, 一 keeps tone 1. In common counting phrases it takes tone 4 before tones 1–3 and tone 2 before tone 4. In verb reduplication it can be neutral.",
        cases: [
            { ...phrase("第一", "di4 yi1", "first"), surface: "dì yī", pattern: [4, 1], label: "Ordinal" },
            { ...phrase("一天", "yi1 tian1", "one day"), surface: "yì tiān", pattern: [4, 1], label: "Before tone 1" },
            { ...phrase("一样", "yi1 yang4", "the same"), surface: "yí yàng", pattern: [2, 4], label: "Before tone 4" },
            { ...phrase("看一看", "kan4 yi1 kan4", "take a look"), surface: "kàn yi kàn", pattern: [4, 5, 4], label: "Between repeated verbs" }
        ]
    },
    {
        id: "bu", title: "不 · bù", explanation:
            "不 usually keeps tone 4 before tones 1–3 and rises before tone 4. In an A-not-A question it can be weak and neutral.",
        cases: [
            { ...phrase("不多", "bu4 duo1", "few"), surface: "bù duō", pattern: [4, 1], label: "Before tone 1" },
            { ...phrase("不要", "bu4 yao4", "do not want"), surface: "bú yào", pattern: [2, 4], label: "Before tone 4" },
            { ...phrase("是不是", "shi4 bu4 shi4", "is it?"), surface: "shì bu shì", pattern: [4, 5, 4], label: "A-not-A question" }
        ]
    }
];
