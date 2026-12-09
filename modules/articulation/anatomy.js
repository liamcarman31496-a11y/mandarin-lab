export const ANATOMY_VERSION = 2;


export const ANATOMY = {
    viewBox: "0 0 360 300",

    head: `
        M 65 136
        Q 49 133 63 121
        L 76 99
        Q 57 100 61 90
        L 83 58
        Q 107 17 170 20
        Q 267 13 284 105
        Q 294 170 258 224
        L 258 285
        L 201 285
        L 198 228
        Q 113 242 79 199
        L 64 167
        Q 50 159 65 149 Z
    `,

    nasalCavity: `
        M 76 95
        Q 120 54 177 65
        Q 224 66 245 109
        L 224 119
        Q 205 93 174 91
        Q 120 82 88 106 Z
    `,

    oralCavity: `
        M 65 143
        L 91 135
        Q 97 134 101 123
        Q 105 116 112 119
        Q 128 96 152 93
        Q 189 90 210 106
        Q 225 113 233 132
        L 247 120
        L 247 270
        L 216 270
        L 211 205
        Q 176 187 131 187
        L 88 173
        L 65 155 Z
    `,

    alveolarRidge: `
        M 91 135
        Q 97 134 101 123
        Q 105 116 112 119
    `,

    hardPalate: `
        M 112 119
        Q 128 96 152 93
        Q 189 90 210 106
    `,

    upperIncisors: `
        M 83 124
        L 95 123
        L 96 143
        L 86 146 Z
    `,

    lowerIncisors: `
        M 84 170
        L 96 173
        L 98 153
        L 87 152 Z
    `,

    pharyngealWall: `
        M 247 120
        Q 251 175 247 215
        L 247 270
    `
};


export const VELUM_GEOMETRY = {
    raised: `
        M 210 106
        Q 228 105 243 116
        Q 248 122 243 129
        Q 238 134 234 126
        Q 224 116 210 116 Z
    `,

    lowered: `
        M 210 106
        Q 225 113 233 132
        Q 237 144 230 148
        Q 225 149 223 139
        Q 219 125 210 116 Z
    `
};


export const ANATOMICAL_LANDMARKS = {
    upperLip: [65, 140],
    lowerLip: [65, 155],

    upperIncisors: [90, 135],
    lowerIncisors: [91, 162],

    alveolarRidge: [105, 120],
    postalveolarRegion: [120, 109],

    anteriorHardPalate: [140, 97],
    hardPalate: [170, 93],

    softPalate: [222, 114],

    pharynx: [238, 185]
};


export const ANATOMY_COLORS = {
    tissue: "#EFDDCC",
    tissueOutline: "#A68D7B",

    nasalCavity: "#D9E8DF",
    oralCavity: "#FFFDF8",

    alveolarRidge: "#B78B70",
    hardPalate: "#96796A",

    softPalate: "#CB9485",
    tongue: "#C98E7F",
    muscleOutline: "#A76E60",

    teeth: "#FFFFFF",
    teethOutline: "#A69A8C",

    highlight: "#245C49",
    label: "#65756B"
};
