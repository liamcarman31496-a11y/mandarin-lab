import {
    ANATOMY,
    ANATOMY_COLORS,
    ANATOMICAL_LANDMARKS,
    VELUM_GEOMETRY
} from "./anatomy.js";

import {
    getArticulationGeometry
} from "./geometry.js";

import {
    getArticulationState
} from "./states.js";


const COLORS = ANATOMY_COLORS;


function renderAnatomy() {
    return `
        <path
            d="${ANATOMY.head}"
            fill="${COLORS.tissue}"
            stroke="${COLORS.tissueOutline}"
            stroke-width="1.5"
        />

        <path
            d="${ANATOMY.nasalCavity}"
            fill="${COLORS.nasalCavity}"
            stroke="${COLORS.tissueOutline}"
            stroke-width="1"
        />

        <path
            d="${ANATOMY.oralCavity}"
            fill="${COLORS.oralCavity}"
            stroke="${COLORS.tissueOutline}"
            stroke-width="1"
        />

        <path
            d="${ANATOMY.pharyngealWall}"
            fill="none"
            stroke="${COLORS.tissueOutline}"
            stroke-width="2"
        />

        <path
            d="${ANATOMY.alveolarRidge}"
            fill="none"
            stroke="${COLORS.alveolarRidge}"
            stroke-width="6"
            stroke-linecap="round"
        />

        <path
            d="${ANATOMY.hardPalate}"
            fill="none"
            stroke="${COLORS.hardPalate}"
            stroke-width="5"
            stroke-linecap="round"
        />

        <path
            d="${ANATOMY.upperIncisors}"
            fill="${COLORS.teeth}"
            stroke="${COLORS.teethOutline}"
            stroke-width="1"
        />

        <path
            d="${ANATOMY.lowerIncisors}"
            fill="${COLORS.teeth}"
            stroke="${COLORS.teethOutline}"
            stroke-width="1"
        />
    `;
}


function renderArticulators(geometry, state) {
    return `
        <path
            d="${VELUM_GEOMETRY[state.velum]}"
            fill="${COLORS.softPalate}"
            stroke="${COLORS.muscleOutline}"
            stroke-width="1.5"
        />

        <path
            d="${geometry.tongue}"
            fill="${COLORS.tongue}"
            stroke="${COLORS.muscleOutline}"
            stroke-width="1.5"
            stroke-linejoin="round"
        />
    `;
}


function renderHighlight(geometry) {
    const [x, y] = geometry.target;

    return `
        <circle
            cx="${x}"
            cy="${y}"
            r="12"
            fill="${COLORS.highlight}"
            opacity="0.18"
        />

        <circle
            cx="${x}"
            cy="${y}"
            r="3.5"
            fill="${COLORS.highlight}"
        />

        <path
            d="M ${x} ${y} L 315 48"
            fill="none"
            stroke="${COLORS.highlight}"
            stroke-width="1"
            stroke-dasharray="3 3"
        />

        <text
            x="350"
            y="39"
            text-anchor="end"
            font-size="10"
            fill="${COLORS.highlight}"
        >
            Articulation region
        </text>
    `;
}


function renderLandmark(label, point, x, y) {
    return `
        <path
            d="M ${point[0]} ${point[1]} L ${x} ${y - 4}"
            fill="none"
            stroke="${COLORS.label}"
            stroke-width="0.8"
        />

        <circle
            cx="${point[0]}"
            cy="${point[1]}"
            r="2"
            fill="${COLORS.label}"
        />

        <text
            x="${x}"
            y="${y}"
            font-size="10"
            fill="${COLORS.label}"
        >
            ${label}
        </text>
    `;
}


function renderAnatomicalLabels() {
    return `
        <g font-family="system-ui, sans-serif">

            ${renderLandmark(
                "Alveolar ridge",
                ANATOMICAL_LANDMARKS.alveolarRidge,
                5,
                66
            )}

            ${renderLandmark(
                "Hard palate",
                ANATOMICAL_LANDMARKS.hardPalate,
                135,
                50
            )}

            ${renderLandmark(
                "Soft palate",
                ANATOMICAL_LANDMARKS.softPalate,
                278,
                90
            )}

            ${renderLandmark(
                "Upper incisors",
                ANATOMICAL_LANDMARKS.upperIncisors,
                4,
                112
            )}

            ${renderLandmark(
                "Pharynx",
                ANATOMICAL_LANDMARKS.pharynx,
                278,
                205
            )}

            <text
                x="135"
                y="77"
                font-size="10"
                fill="${COLORS.label}"
            >
                Nasal cavity
            </text>

            <text
                x="145"
                y="184"
                font-size="11"
                fill="#795C50"
            >
                Tongue
            </text>

        </g>
    `;
}


function renderVocalTract(
    geometry,
    state,
    showLabels = false
) {
    return `
        <svg
            class="vocal-tract"
            viewBox="${ANATOMY.viewBox}"
            xmlns="http://www.w3.org/2000/svg"
            role="img"
            aria-label="${state.pinyin} articulation schematic"
            font-family="system-ui, sans-serif"
        >
            ${renderAnatomy()}

            ${renderArticulators(geometry, state)}

            ${showLabels
                ? renderAnatomicalLabels()
                : renderHighlight(geometry)}
        </svg>
    `;
}


export function renderArticulation(initial) {
    const geometry =
        getArticulationGeometry(initial.group);

    if (!geometry) {
        return "";
    }

    const state = getArticulationState(initial);

    const properties = [
        ["Constriction", state.constriction],

        ["Airflow pathway", state.airflow],

        ["Release", state.release],

        ["Voicing", state.voiced
            ? "Typically voiced"
            : "Voiceless"],

        ["Aspiration", state.aspirated === null
            ? "Not applicable"
            : state.aspirated
                ? "Aspirated"
                : "Unaspirated"],

        ["Soft palate", state.velum]
    ];

    return `
        <div class="articulation-diagram">

            ${renderVocalTract(geometry, state)}

            <div class="articulation-labels">

                <div class="articulation-label">
                    <span class="eyebrow">
                        Active articulator
                    </span>

                    <strong>
                        ${geometry.activeArticulator}
                    </strong>
                </div>

                <div class="articulation-label">
                    <span class="eyebrow">
                        Passive articulator
                    </span>

                    <strong>
                        ${geometry.passiveArticulator}
                    </strong>
                </div>

            </div>

            <details class="articulation-anatomy-details">

                <summary>
                    Show anatomical landmarks
                </summary>

                ${renderVocalTract(
                    geometry,
                    state,
                    true
                )}

            </details>

            <div class="articulation-properties">

                ${properties.map(([label, value]) => `
                    <div class="articulation-property">
                        <span>${label}</span>
                        <strong>${value}</strong>
                    </div>
                `).join("")}

            </div>

            <div class="articulation-sequence">

                <span class="eyebrow">
                    Articulation sequence
                </span>

                <div class="articulation-phases">

                    ${state.phases.map((phase, index) => `
                        ${index > 0 ? `
                            <span class="phase-arrow">
                                →
                            </span>
                        ` : ""}

                        <span class="articulation-phase">
                            ${phase}
                        </span>
                    `).join("")}

                </div>

            </div>

            <p class="articulation-disclaimer">
                Educational schematic of approximate
                articulator positions. Not a measured
                anatomical reconstruction.
            </p>

        </div>
    `;
}


export function renderCompactArticulation(initial) {
    const geometry =
        getArticulationGeometry(initial.group);

    if (!geometry) {
        return "";
    }

    const state = getArticulationState(initial);
    const [x, y] = geometry.target;

    return `
        <svg
            class="compact-vocal-tract"
            viewBox="70 80 190 160"
            xmlns="http://www.w3.org/2000/svg"
            role="img"
            aria-label="${initial.pinyin} articulation region"
        >
            ${renderAnatomy()}

            ${renderArticulators(geometry, state)}

            <circle
                cx="${x}"
                cy="${y}"
                r="11"
                fill="${COLORS.highlight}"
                opacity="0.18"
            />

            <circle
                cx="${x}"
                cy="${y}"
                r="3.5"
                fill="${COLORS.highlight}"
            />
        </svg>
    `;
}


export function renderNasalClosure(coda) {
    const groups = {
        n: "alveolar",
        "ŋ": "velar"
    };

    const group = groups[coda];

    if (!group) {
        return "";
    }

    const geometry =
        getArticulationGeometry(group);

    if (!geometry) {
        return "";
    }

    const state = {
        velum: "lowered"
    };

    const [x, y] = geometry.target;

    return `
        <svg
            class="compact-vocal-tract nasal-vocal-tract"
            viewBox="45 45 230 205"
            xmlns="http://www.w3.org/2000/svg"
            role="img"
            aria-label="${coda} nasal closure schematic"
        >
            ${renderAnatomy()}

            ${renderArticulators(geometry, state)}

            <circle
                cx="${x}"
                cy="${y}"
                r="11"
                fill="${COLORS.highlight}"
                opacity="0.18"
            />

            <circle
                cx="${x}"
                cy="${y}"
                r="3.5"
                fill="${COLORS.highlight}"
            />
        </svg>
    `;
}
