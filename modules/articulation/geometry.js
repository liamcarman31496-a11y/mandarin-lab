import {
    ANATOMICAL_LANDMARKS
} from "./anatomy.js";


export const ARTICULATION_GEOMETRY_VERSION = 2;


const NEUTRAL_TONGUE = `
    M 100 160
    C 108 148 120 148 132 150
    C 148 139 166 135 182 145
    C 201 155 208 174 212 192
    C 218 209 217 221 213 229
    C 194 212 178 207 160 206
    C 132 206 111 194 101 180
    C 95 172 95 165 100 160 Z
`;


export const ARTICULATION_GEOMETRY = {
    bilabial: {
        target: [65, 148],

        activeArticulator: "Both lips",
        passiveArticulator: "Opposing lip",

        tongue: NEUTRAL_TONGUE
    },

    labiodental: {
        target: [87, 145],

        activeArticulator: "Lower lip",
        passiveArticulator: "Upper incisors",

        tongue: NEUTRAL_TONGUE
    },

    alveolar: {
        target: ANATOMICAL_LANDMARKS.alveolarRidge,

        activeArticulator: "Tongue tip",
        passiveArticulator: "Alveolar ridge",

        tongue: `
            M 105 123
            C 111 122 117 132 130 140
            C 146 145 167 137 182 146
            C 201 157 209 176 212 192
            C 218 209 217 221 213 229
            C 194 212 178 207 160 206
            C 132 206 111 194 101 180
            C 92 165 97 143 105 123 Z
        `
    },

    velar: {
        target: ANATOMICAL_LANDMARKS.softPalate,

        activeArticulator: "Tongue dorsum",
        passiveArticulator: "Soft palate",

        tongue: `
            M 100 160
            C 114 153 133 158 150 146
            C 170 132 183 111 203 111
            C 216 111 224 122 224 141
            C 225 161 215 177 212 192
            C 218 209 217 221 213 229
            C 194 212 178 207 160 206
            C 132 206 111 194 101 180
            C 95 172 95 165 100 160 Z
        `
    },

    alveolopalatal: {
        target:
            ANATOMICAL_LANDMARKS.anteriorHardPalate,

        activeArticulator: "Tongue blade and front",
        passiveArticulator: "Anterior hard palate",

        tongue: `
            M 101 158
            C 114 154 117 133 129 115
            C 139 101 150 100 162 106
            C 181 116 199 141 208 172
            C 214 190 220 214 213 229
            C 194 212 178 207 160 206
            C 132 206 111 194 101 180
            C 95 172 95 165 101 158 Z
        `
    },

    retroflex: {
        target:
            ANATOMICAL_LANDMARKS.postalveolarRegion,

        activeArticulator: "Tongue tip",
        passiveArticulator: "Postalveolar region",

        tongue: `
            M 120 113
            C 128 111 132 123 138 135
            C 150 149 170 139 184 150
            C 202 161 210 177 212 192
            C 218 209 217 221 213 229
            C 194 212 178 207 160 206
            C 132 206 111 194 101 180
            C 93 168 99 157 112 149
            C 124 141 129 129 120 113 Z
        `
    },

    "dental-alveolar": {
        target: [99, 133],

        activeArticulator: "Tongue tip or blade",
        passiveArticulator: "Dental-alveolar region",

        tongue: `
            M 101 136
            C 110 131 119 139 132 145
            C 150 140 167 137 182 146
            C 201 157 209 176 212 192
            C 218 209 217 221 213 229
            C 194 212 178 207 160 206
            C 132 206 111 194 101 180
            C 93 165 94 149 101 136 Z
        `
    }
};


export function getArticulationGeometry(groupId) {
    return ARTICULATION_GEOMETRY[groupId] ?? null;
}
