export const FINAL_AUDIO_DATA_VERSION = 1;


const EXAMPLES = {
    "a": [
        ["啊", "ā", "Ah"],
        ["八个", "bā ge", "Eight"]
    ],

    "o": [
        ["波", "bō", "Wave"],
        ["波浪", "bōlàng", "Waves"]
    ],

    "e": [
        ["歌", "gē", "Song"],
        ["哥哥", "gēge", "Older brother"]
    ],

    "ai": [
        ["开", "kāi", "Open"],
        ["开心", "kāixīn", "Happy"]
    ],

    "ei": [
        ["杯", "bēi", "Cup"],
        ["杯子", "bēizi", "Cup"]
    ],

    "ao": [
        ["高", "gāo", "Tall"],
        ["高兴", "gāoxìng", "Happy"]
    ],

    "ou": [
        ["抽", "chōu", "Draw out"],
        ["收音机", "shōuyīnjī", "Radio"]
    ],

    "an": [
        ["山", "shān", "Mountain"],
        ["山水", "shānshuǐ", "Landscape"]
    ],

    "en": [
        ["真", "zhēn", "Real"],
        ["真心", "zhēnxīn", "Sincerity"]
    ],

    "ang": [
        ["汤", "tāng", "Soup"],
        ["汤圆", "tāngyuán", "Glutinous rice balls"]
    ],

    "eng": [
        ["灯", "dēng", "Lamp"],
        ["灯光", "dēngguāng", "Lamplight"]
    ],

    "er": [
        ["儿", "ér", "Child"],
        ["儿童", "értóng", "Children"]
    ],

    "i": [
        ["衣", "yī", "Clothing"],
        ["衣服", "yīfu", "Clothing"]
    ],

    "ia": [
        ["家", "jiā", "Home"],
        ["家庭", "jiātíng", "Family"]
    ],

    "ie": [
        ["街", "jiē", "Street"],
        ["街道", "jiēdào", "Street"]
    ],

    "iao": [
        ["教", "jiāo", "Teach"],
        ["教书", "jiāoshū", "Teach"]
    ],

    "iou": [
        ["优", "yōu", "Excellent"],
        ["优秀", "yōuxiù", "Excellent"]
    ],

    "ian": [
        ["天", "tiān", "Sky"],
        ["天空", "tiānkōng", "Sky"]
    ],

    "in": [
        ["心", "xīn", "Heart"],
        ["心情", "xīnqíng", "Mood"]
    ],

    "iang": [
        ["香", "xiāng", "Fragrant"],
        ["香蕉", "xiāngjiāo", "Banana"]
    ],

    "ing": [
        ["星", "xīng", "Star"],
        ["星星", "xīngxing", "Stars"]
    ],

    "iong": [
        ["兄", "xiōng", "Older brother"],
        ["兄弟", "xiōngdì", "Brothers"]
    ],

    "u": [
        ["屋", "wū", "House"],
        ["屋子", "wūzi", "Room"]
    ],

    "ua": [
        ["花", "huā", "Flower"],
        ["花园", "huāyuán", "Garden"]
    ],

    "uo": [
        ["多", "duō", "Many"],
        ["多少", "duōshao", "How many"]
    ],

    "uai": [
        ["乖", "guāi", "Well-behaved"],
        ["乖巧", "guāiqiǎo", "Well-behaved"]
    ],

    "uei": [
        ["微", "wēi", "Slight"],
        ["微笑", "wēixiào", "Smile"]
    ],

    "uan": [
        ["关", "guān", "Close"],
        ["关心", "guānxīn", "Care about"]
    ],

    "uen": [
        ["温", "wēn", "Warm"],
        ["温度", "wēndù", "Temperature"]
    ],

    "uang": [
        ["光", "guāng", "Light"],
        ["光明", "guāngmíng", "Brightness"]
    ],

    "ueng": [
        ["翁", "wēng", "Elderly man"],
        ["老翁", "lǎowēng", "Old man"]
    ],

    "ong": [
        ["东", "dōng", "East"],
        ["东西", "dōngxi", "Thing"]
    ],

    "ü": [
        ["鱼", "yú", "Fish"],
        ["金鱼", "jīnyú", "Goldfish"]
    ],

    "üe": [
        ["靴", "xuē", "Boot"],
        ["靴子", "xuēzi", "Boots"]
    ],

    "üan": [
        ["圆", "yuán", "Round"],
        ["圆形", "yuánxíng", "Circular shape"]
    ],

    "ün": [
        ["云", "yún", "Cloud"],
        ["白云", "báiyún", "White clouds"]
    ],

    "ê": null
};


function createExample(entry) {
    const [hanzi, pinyin, meaning] = entry;

    return {
        hanzi,
        pinyin,
        meaning,
        audio: {
            type: "tts",
            text: hanzi,
            recording: null
        }
    };
}


export function getFinalAudio(pinyin) {
    const examples = EXAMPLES[pinyin];

    if (!examples) {
        return null;
    }

    return {
        final: pinyin,
        reference: createExample(examples[0]),
        vocabulary: createExample(examples[1])
    };
}
