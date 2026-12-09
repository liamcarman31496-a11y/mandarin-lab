/* ========================================
   MANDARIN PHONETIC INVENTORY
   Standard Mandarin / Putonghua
   ======================================== */

export const PHONETICS_DATA_VERSION = 1;

export const INITIAL_GROUPS = [
    {
        id: "bilabial",
        title: "Bilabial",
        description: "Produced using both lips.",
        initials: ["b", "p", "m"]
    },
    {
        id: "labiodental",
        title: "Labiodental",
        description: "Lower lip approaches the upper teeth.",
        initials: ["f"]
    },
    {
        id: "alveolar",
        title: "Alveolar",
        description: "Tongue tip approaches the alveolar ridge.",
        initials: ["d", "t", "n", "l"]
    },
    {
        id: "velar",
        title: "Velar",
        description: "Back of the tongue approaches the soft palate.",
        initials: ["g", "k", "h"]
    },
    {
        id: "alveolopalatal",
        title: "Alveolopalatal",
        description: "Tongue blade approaches the hard palate.",
        initials: ["j", "q", "x"]
    },
    {
        id: "retroflex",
        title: "Retroflex",
        description: "Tongue tip is raised or retracted.",
        initials: ["zh", "ch", "sh", "r"]
    },
    {
        id: "dental-alveolar",
        title: "Dental / alveolar",
        description: "Tongue approaches the upper teeth or alveolar ridge.",
        initials: ["z", "c", "s"]
    }
];


export const INITIALS = [
    {
        id: "initial-b",
        pinyin: "b",
        ipa: "p",
        group: "bilabial",
        manner: "stop",
        aspirated: false,
        instruction: "Close both lips and release without a strong puff of air.",
        englishCue: "Similar to the p in spin.",
        example: {
            hanzi: "八",
            pinyin: "bā",
            meaning: "eight"
        }
    },
    {
        id: "initial-p",
        pinyin: "p",
        ipa: "pʰ",
        group: "bilabial",
        manner: "stop",
        aspirated: true,
        instruction: "Close both lips and release with a strong puff of air.",
        englishCue: "Similar to the p in pin.",
        example: {
            hanzi: "趴",
            pinyin: "pā",
            meaning: "to lie prone"
        }
    },
    {
        id: "initial-m",
        pinyin: "m",
        ipa: "m",
        group: "bilabial",
        manner: "nasal",
        aspirated: null,
        instruction: "Close both lips and allow air to escape through the nose.",
        englishCue: "Similar to the m in mother.",
        example: {
            hanzi: "妈",
            pinyin: "mā",
            meaning: "mother"
        }
    },
    {
        id: "initial-f",
        pinyin: "f",
        ipa: "f",
        group: "labiodental",
        manner: "fricative",
        aspirated: null,
        instruction: "Bring the lower lip toward the upper teeth and pass air through the gap.",
        englishCue: "Similar to the f in father.",
        example: {
            hanzi: "发",
            pinyin: "fā",
            meaning: "to send"
        }
    },
    {
        id: "initial-d",
        pinyin: "d",
        ipa: "t",
        group: "alveolar",
        manner: "stop",
        aspirated: false,
        instruction: "Place the tongue tip near the alveolar ridge and release without a strong puff of air.",
        englishCue: "Similar to the t in stay.",
        example: {
            hanzi: "搭",
            pinyin: "dā",
            meaning: "to put up"
        }
    },
    {
        id: "initial-t",
        pinyin: "t",
        ipa: "tʰ",
        group: "alveolar",
        manner: "stop",
        aspirated: true,
        instruction: "Release the tongue from the alveolar region with a strong puff of air.",
        englishCue: "Similar to the t in top.",
        example: {
            hanzi: "他",
            pinyin: "tā",
            meaning: "he"
        }
    },
    {
        id: "initial-n",
        pinyin: "n",
        ipa: "n",
        group: "alveolar",
        manner: "nasal",
        aspirated: null,
        instruction: "Place the tongue tip near the alveolar ridge and direct air through the nose.",
        englishCue: "Similar to the n in no.",
        example: {
            hanzi: "拿",
            pinyin: "ná",
            meaning: "to take"
        }
    },
    {
        id: "initial-l",
        pinyin: "l",
        ipa: "l",
        group: "alveolar",
        manner: "lateral approximant",
        aspirated: null,
        instruction: "Place the tongue tip near the alveolar ridge while allowing air around its sides.",
        englishCue: "Similar to the l in leaf.",
        example: {
            hanzi: "拉",
            pinyin: "lā",
            meaning: "to pull"
        }
    },
    {
        id: "initial-g",
        pinyin: "g",
        ipa: "k",
        group: "velar",
        manner: "stop",
        aspirated: false,
        instruction: "Close the airway with the back of the tongue and release without a strong puff of air.",
        englishCue: "Similar to the k in sky.",
        example: {
            hanzi: "哥",
            pinyin: "gē",
            meaning: "older brother"
        }
    },
    {
        id: "initial-k",
        pinyin: "k",
        ipa: "kʰ",
        group: "velar",
        manner: "stop",
        aspirated: true,
        instruction: "Release the back of the tongue from the soft palate with a strong puff of air.",
        englishCue: "Similar to the k in key.",
        example: {
            hanzi: "科",
            pinyin: "kē",
            meaning: "branch of study"
        }
    },
    {
        id: "initial-h",
        pinyin: "h",
        ipa: "x",
        group: "velar",
        manner: "fricative",
        aspirated: null,
        instruction: "Bring the back of the tongue near the soft palate and produce friction.",
        englishCue: "Similar to ch in Scottish loch, though pronunciation varies.",
        example: {
            hanzi: "喝",
            pinyin: "hē",
            meaning: "to drink"
        }
    },
    {
        id: "initial-j",
        pinyin: "j",
        ipa: "tɕ",
        group: "alveolopalatal",
        manner: "affricate",
        aspirated: false,
        instruction: "Raise the tongue blade toward the hard palate, briefly stop the air, then release into friction without strong aspiration.",
        englishCue: "Somewhat like ch, but more forward and without a strong puff of air.",
        example: {
            hanzi: "鸡",
            pinyin: "jī",
            meaning: "chicken"
        }
    },
    {
        id: "initial-q",
        pinyin: "q",
        ipa: "tɕʰ",
        group: "alveolopalatal",
        manner: "affricate",
        aspirated: true,
        instruction: "Use the same tongue position as j, but release with strong aspiration.",
        englishCue: "Somewhat like an aspirated ch with the tongue farther forward.",
        example: {
            hanzi: "七",
            pinyin: "qī",
            meaning: "seven"
        }
    },
    {
        id: "initial-x",
        pinyin: "x",
        ipa: "ɕ",
        group: "alveolopalatal",
        manner: "fricative",
        aspirated: null,
        instruction: "Keep the tongue tip low and raise the tongue blade toward the hard palate, allowing continuous friction.",
        englishCue: "Somewhat like sh, but with a more forward, palatal tongue position.",
        example: {
            hanzi: "西",
            pinyin: "xī",
            meaning: "west"
        }
    },
    {
        id: "initial-zh",
        pinyin: "zh",
        ipa: "ʈʂ",
        group: "retroflex",
        manner: "affricate",
        aspirated: false,
        instruction: "Raise or retract the tongue tip, briefly stop the air and release into friction without strong aspiration.",
        englishCue: "Somewhat like ch with a retracted tongue and little aspiration.",
        example: {
            hanzi: "知",
            pinyin: "zhī",
            meaning: "to know"
        }
    },
    {
        id: "initial-ch",
        pinyin: "ch",
        ipa: "ʈʂʰ",
        group: "retroflex",
        manner: "affricate",
        aspirated: true,
        instruction: "Use the same tongue position as zh, but release with strong aspiration.",
        englishCue: "Somewhat like ch with a retracted tongue.",
        example: {
            hanzi: "吃",
            pinyin: "chī",
            meaning: "to eat"
        }
    },
    {
        id: "initial-sh",
        pinyin: "sh",
        ipa: "ʂ",
        group: "retroflex",
        manner: "fricative",
        aspirated: null,
        instruction: "Raise or retract the tongue tip and allow continuous friction.",
        englishCue: "Somewhat like sh with a more retracted tongue.",
        example: {
            hanzi: "诗",
            pinyin: "shī",
            meaning: "poem"
        }
    },
    {
        id: "initial-r",
        pinyin: "r",
        ipa: "ʐ ~ ɻ",
        group: "retroflex",
        manner: "fricative or approximant",
        aspirated: null,
        instruction: "Raise or retract the tongue tip and produce a voiced sound, with or without noticeable friction.",
        englishCue: "No exact English equivalent.",
        example: {
            hanzi: "日",
            pinyin: "rì",
            meaning: "day"
        }
    },
    {
        id: "initial-z",
        pinyin: "z",
        ipa: "ts",
        group: "dental-alveolar",
        manner: "affricate",
        aspirated: false,
        instruction: "Briefly stop the air near the upper teeth or alveolar ridge and release into s-like friction without strong aspiration.",
        englishCue: "Similar to the ts at the end of cats.",
        example: {
            hanzi: "资",
            pinyin: "zī",
            meaning: "resources"
        }
    },
    {
        id: "initial-c",
        pinyin: "c",
        ipa: "tsʰ",
        group: "dental-alveolar",
        manner: "affricate",
        aspirated: true,
        instruction: "Use the same tongue position as z, but release with strong aspiration.",
        englishCue: "An aspirated ts sound.",
        example: {
            hanzi: "词",
            pinyin: "cí",
            meaning: "word"
        }
    },
    {
        id: "initial-s",
        pinyin: "s",
        ipa: "s",
        group: "dental-alveolar",
        manner: "fricative",
        aspirated: null,
        instruction: "Allow air to pass continuously through a narrow gap near the upper teeth or alveolar ridge.",
        englishCue: "Similar to the s in see.",
        example: {
            hanzi: "丝",
            pinyin: "sī",
            meaning: "silk"
        }
    }
];


export const ASPIRATION_PAIRS = [
    ["b", "p"],
    ["d", "t"],
    ["g", "k"],
    ["j", "q"],
    ["zh", "ch"],
    ["z", "c"]
];


export const PLACE_CONTRASTS = [
    ["z", "zh", "j"],
    ["c", "ch", "q"],
    ["s", "sh", "x"]
];


export function getInitial(pinyin) {
    return INITIALS.find(
        initial => initial.pinyin === pinyin
    ) ?? null;
}


export function getInitialsByGroup(groupId) {
    return INITIALS.filter(
        initial => initial.group === groupId
    );
}
