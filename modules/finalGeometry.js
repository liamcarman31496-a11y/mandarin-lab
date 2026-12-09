import { getVowelTarget } from "./vowelData.js";


export const FINAL_GEOMETRY_VERSION = 1;


const FINAL_GEOMETRY = {
    // Open-mouth finals

    a:    { targets: ["centralA"] },
    o:    { targets: ["o"] },
    e:    { targets: ["gamma"] },

    ai:   { targets: ["a", "nearCloseI"] },
    ei:   { targets: ["e", "nearCloseI"] },
    ao:   { targets: ["backA", "nearCloseU"] },
    ou:   { targets: ["o", "nearCloseU"] },

    an:   { targets: ["a"], coda: "n" },
    en:   { targets: ["schwa"], coda: "n" },
    ang:  { targets: ["backA"], coda: "ng" },
    eng:  { targets: ["schwa"], coda: "ng" },

    er:   { targets: ["schwa"], rhotic: true },

    // i-series

    i:    { targets: ["i"] },
    ia:   { targets: ["i", "centralA"] },
    ie:   { targets: ["i", "epsilon"] },
    iao:  { targets: ["i", "backA", "nearCloseU"] },
    iou:  { targets: ["i", "o", "nearCloseU"] },

    ian:  { targets: ["i", "epsilon"], coda: "n" },
    in:   { targets: ["i"], coda: "n" },
    iang: { targets: ["i", "backA"], coda: "ng" },
    ing:  { targets: ["i"], coda: "ng" },

    // u-series

    u:    { targets: ["u"] },
    ua:   { targets: ["u", "centralA"] },
    uo:   { targets: ["u", "o"] },
    uai:  { targets: ["u", "a", "nearCloseI"] },
    uei:  { targets: ["u", "e", "nearCloseI"] },

    uan:  { targets: ["u", "a"], coda: "n" },
    uen:  { targets: ["u", "schwa"], coda: "n" },
    uang: { targets: ["u", "backA"], coda: "ng" },
    ueng: { targets: ["u", "schwa"], coda: "ng" },
    ong:  { targets: ["nearCloseU"], coda: "ng" },

    // ü-series

    "ü":   { targets: ["y"] },
    "üe":  { targets: ["y", "epsilon"] },
    "üan": { targets: ["y", "epsilon"], coda: "n" },
    "ün":  { targets: ["y"], coda: "n" },

    // Additional finals

    iong: { targets: ["y", "nearCloseU"], coda: "ng" },
    "ê":  { targets: ["epsilon"] }
};


export const NASAL_CODAS = {
    n: {
        ipa: "n",
        place: "Alveolar",
        articulator: "Tongue tip or blade",
        target: "Alveolar ridge",
        velum: "lowered",
        instruction:
            "Bring the tongue tip or blade to the alveolar ridge while allowing air to pass through the nose."
    },

    ng: {
        ipa: "ŋ",
        place: "Velar",
        articulator: "Tongue dorsum",
        target: "Soft palate",
        velum: "lowered",
        instruction:
            "Raise the back of the tongue toward the soft palate while allowing air to pass through the nose."
    }
};


export function getFinalGeometry(pinyin) {
    const geometry = FINAL_GEOMETRY[pinyin];

    if (!geometry) {
        return null;
    }

    return {
        pinyin,
        targets: geometry.targets.map(id => ({
            id,
            ...getVowelTarget(id)
        })),
        coda: geometry.coda
            ? NASAL_CODAS[geometry.coda]
            : null,
        rhotic: geometry.rhotic ?? false
    };
}
