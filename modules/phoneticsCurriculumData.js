const knowledge = "phonetics.knowledge";
const perception = "phonetics.perception";

function lesson(id, title, prerequisiteIds, objective, explanation, reference, quiz, practice, examples = []) {
    const listening = practice ? { id: `${id}.listen`, kind: "listening", ...practice } : null;
    return {
        id, title, prerequisiteIds, objective, explanation, reference, examples,
        competencyIds: listening ? [knowledge, perception] : [knowledge],
        stages: [
            { id: `${id}.instruction`, kind: "instruction", competencyId: knowledge },
            ...(listening ? [{ id: `${id}.practice`, kind: id === "phon.cumulative" ? "review" : "practice", competencyId: perception, activity: listening }] : []),
            { id: `${id}.retrieval`, kind: "assessment", competencyId: knowledge,
                activity: { id: `${id}.quiz`, kind: "choice", question: quiz[0], answers: quiz[1], correct: quiz[2], feedback: quiz[3] } }
        ]
    };
}

export const PHONETICS_LESSONS = [
    lesson("phon.syllables", "Build a Mandarin syllable", [], "Identify the initial, final and tone of a syllable.",
        "The initial is the opening consonant when one is present. The final contains the vowel and any glide or ending. Tone belongs to the syllable. Compare mā with ā: both have final a, and ā has no consonantal initial.",
        "syllables", ["Which part of mā changes when it becomes mǎ?", ["The initial", "The final", "The tone"], 2, "The initial m and final a stay the same. The lexical tone changes."],
        null, [["妈", "mā"], ["马", "mǎ"]]),
    lesson("phon.pitch", "Hear pitch height and direction", ["phon.syllables"], "Separate relative pitch register from movement within a syllable.",
        "Register means where the pitch sits in a speaker’s range. Direction means how it moves during that syllable. Tone 1 usually sits high and stays level. Tone 2 rises within its syllable. A low voice can still use Tone 1, and a high voice can still use Tone 3.",
        "tones", ["Two speakers hold steady pitches at different absolute heights. What can the difference alone establish?", ["Both contours rise", "Their absolute pitches differ", "The higher voice must use Tone 1"], 1, "Compare each pitch with its speaker’s range and listen for motion within the syllable."],
        { category: "tone-isolated" }, [["妈", "mā"], ["麻", "má"]]),
    lesson("phon.isolated", "Recognize the isolated tones", ["phon.pitch"], "Distinguish level, rising, low and falling categories in single syllables.",
        "Listen for high level (1), a rise (2), a low target (3), and a fall from a high start (4). In careful isolation Tone 3 can rise after its low point. Its low register is a better cue across contexts than waiting for that final rise.",
        "tones", ["A careful isolated syllable drops to a very low pitch and then rises. Which lexical tone is the best fit?", ["Tone 2", "Tone 3", "Tone 4"], 1, "The deep low target distinguishes Tone 3 from the usual rising contour of Tone 2."],
        { category: "tone-isolated" }, [["妈", "mā"], ["麻", "má"], ["马", "mǎ"], ["骂", "mà"]]),
    lesson("phon.initials", "Initials and aspiration", ["phon.syllables"], "Distinguish an aspirated release from an unaspirated release.",
        "Listen for the release and the delay before voicing. Mandarin p usually has a stronger burst and a longer delay than b. The Pinyin pair is primarily an aspiration contrast.",
        "initials", ["Which comparison isolates aspiration most closely?", ["bā / pā", "bā / bǎ", "bā / bān"], 0, "bā and pā share the same final and tone and differ in the opening consonant."],
        { category: "aspiration" }, [["八", "bā"], ["趴", "pā"]]),
    lesson("phon.vowels", "Basic vowel finals", ["phon.syllables"], "Identify which part of a simple syllable represents its vowel.",
        "Compare a, i and u along tongue height, tongue position and lip rounding. In simple contexts a is open, i is high/front and u is high/back with rounded lips. The spelling i has special realizations after sibilants, so compare ordinary examples first.",
        "finals", ["Which comparison changes the final while keeping the initial and tone?", ["mā / mǎ", "mā / mī", "mā / bā"], 1, "m and Tone 1 stay the same, while a changes to i."],
        null, [["妈", "mā"], ["咪", "mī"]]),
    lesson("phon.glides", "Compound finals and vowel motion", ["phon.vowels"], "Recognize a vowel glide within a single syllable.",
        "In ai and ao the tongue moves during a single final. This movement is a change in vowel quality. Tone describes pitch, which can change independently.",
        "finals", ["How many syllables does hǎo contain?", ["One", "Two"], 0, "ao is a single final with movement. The tone mark covers the syllable hǎo."],
        null, [["好", "hǎo"], ["开", "kāi"]]),
    lesson("phon.sibilants", "Three places of articulation", ["phon.initials"], "Distinguish dental-alveolar, retroflex and alveolopalatal sibilants.",
        "In s the tongue approaches the front teeth and alveolar ridge. In sh the constriction is farther back. In x the tongue blade and body approach the hard palate. The following vowels are also useful listening cues.",
        "initials", ["Which initial is alveolopalatal?", ["s", "sh", "x"], 2, "x has a palatal constriction. Compare the place in the reference view."],
        { category: "place" }, [["三", "sān"], ["山", "shān"], ["先", "xiān"]]),
    lesson("phon.nasals", "Nasal endings", ["phon.vowels"], "Distinguish front and back nasal closures.",
        "In -n the tongue tip closes near the alveolar ridge. In -ng the tongue back closes at the soft palate. Listen for the final closure together with the preceding vowel quality.",
        "finals", ["Where is the closure at the end of bāng?", ["Near the alveolar ridge", "At the soft palate", "At the lips"], 1, "-ng is a velar nasal with a closure at the soft palate."],
        { category: "nasal" }, [["班", "bān"], ["帮", "bāng"]]),
    lesson("phon.spelling", "Read Pinyin spelling conventions", ["phon.glides"], "Recognize familiar finals under standard spelling changes.",
        "Pinyin writes ü without dots after j, q, x and y. In a syllable such as ju, the vowel remains front and rounded. The chart also distinguishes expanded finals from spellings such as iu for iou after an initial.",
        "syllables", ["Which vowel does the u in ju represent?", ["Back u", "Front rounded ü", "Unrounded i"], 1, "The dots are omitted after j. The spelling does not change the vowel to back u."],
        null, [["居", "jū"], ["留", "liú"]]),
    lesson("phon.context", "Hear a tone inside a word", ["phon.isolated"], "Track first- and second-syllable tones independently while hearing the whole word.",
        "Listen to the two syllables as a sequence. In lǎoshī, the first tone often stays low with little or no final rise. Listen again for the high, level second syllable. The lexical reading of lǎo remains Tone 3.",
        "tones", ["Which cue best supports Tone 3 on the first syllable of lǎoshī?", ["A high level shelf", "A low register", "A fall from the top of the range"], 1, "The low target usually remains even when there is no clear final rise."],
        { category: "tone-first", followUp: "tone-second" }, [["老师", "lǎoshī"], ["早饭", "zǎofàn"]]),
    lesson("phon.transitions", "Separate the transition from the tone", ["phon.context"], "Locate the syllable boundary before identifying each contour, especially second-position Tone 1.",
        "Pitch can rise across the boundary into a high Tone 1. Listen after the new syllable starts. A high shelf within that syllable supports Tone 1. A rise that continues inside it supports Tone 2. Compare tiān in míngtiān with guó in Zhōngguó.",
        "tones", ["Pitch rises into syllable two, then stays high inside it. Which is the better analysis of syllable two?", ["Tone 1", "Tone 2"], 0, "The movement into the syllable precedes a level contour. Tone 2 rises within the syllable."],
        { category: "tone-targeted", target: { position: 1, tone: 1, neighbor: 2, confusedWith: 2 }, followUp: "tone-supported" },
        [["明天", "míngtiān"], ["中国", "Zhōngguó"]]),
    lesson("phon.third-tone", "Low third tone and third-tone sandhi", ["phon.context"], "Distinguish a low target from a high falling contour and explain 3+3 sandhi.",
        "Third tone often stays low before a non-third tone. Tone 4 has a fall from higher in the speaker’s range. Within a close 3+3 group the first syllable often rises, as in lǎohǔ. That can overlap with a lexical 2+3 pattern, so 3+3 stays outside scored identification.",
        "tones", ["In a close lǎohǔ sequence, what often happens to the first syllable?", ["It rises on the surface", "It becomes lexically Tone 2", "It is always neutral"], 0, "The surface rise is a contextual change. The underlying lexical tones stay 3+3."],
        { category: "tone-targeted", target: { position: 0, tone: 3, neighbor: 1, confusedWith: 4 } },
        [["老虎", "lǎohǔ"], ["早饭", "zǎofàn"]]),
    lesson("phon.neutral", "Neutral tone and light syllables", ["phon.context"], "Recognize the weak syllable and explain how its pitch depends on context.",
        "A neutral syllable is usually shorter and less prominent. Its pitch depends on the preceding tone and phrasing. Compare the second syllable of māma with the second syllable of wǒmen.",
        "tones", ["Is a neutral syllable defined by a single fixed pitch?", ["Yes, always mid", "Yes, always low", "No, the preceding context matters"], 2, "The reduced syllable can occur at different pitches. Short duration and low prominence are useful cues."],
        null, [["妈妈", "māma"], ["我们", "wǒmen"]]),
    lesson("phon.yi-bu", "Tone changes in 一 and 不", ["phon.third-tone"], "Predict common surface changes of 一 and 不.",
        "In common counting phrases 一 falls before Tones 1–3 and rises before Tone 4. In an ordinal such as dìyī, it keeps Tone 1. 不 usually keeps Tone 4 before Tones 1–3 and rises before Tone 4. Listen to bú yào as a worked example.",
        "tones", ["Use the same rule on a different phrase. How does 不 sound in 不去 (bù + qù)?", ["bù qù", "bú qù", "bǔ qù"], 1, "去 has Tone 4, so 不 takes a rising surface tone before it."],
        null, [["一天", "yì tiān"], ["第一", "dìyī"], ["不要", "bú yào"]]),
    lesson("phon.cumulative", "Cumulative phonetic review", ["phon.transitions", "phon.third-tone", "phon.nasals", "phon.sibilants", "phon.spelling", "phon.neutral", "phon.yi-bu"],
        "Select useful cues for contrasts across syllables and words.",
        "Listen for one cue at a time: the initial release, vowel movement, nasal closure, or the pitch inside each syllable. Then combine those cues. Mixed practice interleaves contrasts, and the independent benchmark checks tone pairs without a supplied tone.",
        "listening", ["If two words share an initial and tone but end in -n and -ng, which cue is most relevant?", ["The height of the first pitch", "The position of nasal closure", "The amount of initial aspiration"], 1, "Focus on the final closure and vowel quality, since the other cues are shared."],
        { category: "mixed", followUp: "tone-benchmark" })
];

export const CURRICULUM_TRACKS = [
    { id: "track.phonetics", title: "Phonetics", units: [
        { id: "unit.syllables", title: "Syllables and pitch", lessonIds: PHONETICS_LESSONS.slice(0, 3).map(item => item.id) },
        { id: "unit.segments", title: "Initials, finals and spelling", lessonIds: PHONETICS_LESSONS.slice(3, 9).map(item => item.id) },
        { id: "unit.connected-tones", title: "Tones in context", lessonIds: PHONETICS_LESSONS.slice(9).map(item => item.id) }
    ] },
    { id: "track.vocabulary", title: "Vocabulary", destination: "vocabulary",
        units: [{ id: "unit.vocabulary-review", title: "Scheduled vocabulary retrieval", lessonIds: [] }] },
    { id: "track.grammar", title: "Grammar", destination: "lessons",
        units: [{ id: "unit.imported-lessons", title: "Construction and sentence retrieval in installed packs", lessonIds: [] }] },
    { id: "track.communication", title: "Communication", destination: "lessons",
        units: [{ id: "unit.pack-contexts", title: "Communicative contexts in installed packs", lessonIds: [] }] }
];
