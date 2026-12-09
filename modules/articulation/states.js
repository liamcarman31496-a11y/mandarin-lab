export const ARTICULATION_STATE_VERSION = 1;


const MANNER_STATES = {
    stop: {
        constriction: "complete",
        airflow: "oral",
        release: "abrupt",
        phases: ["closure", "release"]
    },

    affricate: {
        constriction: "complete-to-narrow",
        airflow: "oral",
        release: "fricated",
        phases: ["closure", "frication"]
    },

    fricative: {
        constriction: "narrow",
        airflow: "oral",
        release: "continuous",
        phases: ["frication"]
    },

    nasal: {
        constriction: "complete",
        airflow: "nasal",
        release: "continuous",
        phases: ["nasal airflow"]
    },

    "lateral approximant": {
        constriction: "central closure",
        airflow: "lateral",
        release: "continuous",
        phases: ["lateral airflow"]
    },

    "fricative or approximant": {
        constriction: "variable",
        airflow: "oral",
        release: "continuous",
        phases: ["sustained articulation"]
    }
};


const TYPICALLY_VOICED = new Set([
    "m",
    "n",
    "l",
    "r"
]);


export function getArticulationState(initial) {
    const manner = MANNER_STATES[initial.manner];

    if (!manner) {
        throw new Error(
            `Unknown articulation manner: ${initial.manner}`
        );
    }

    return {
        ...manner,

        phases: [...manner.phases],

        pinyin: initial.pinyin,

        group: initial.group,

        voiced: TYPICALLY_VOICED.has(initial.pinyin),

        aspirated: initial.aspirated,

        velum: manner.airflow === "nasal"
            ? "lowered"
            : "raised"
    };
}
