import {
    getFinalGeometry
} from "./finalGeometry.js";


const COLORS = {
    lips: "#C98E7F",
    outline: "#A76E60",
    opening: "#583D36"
};


function renderLipShape(target) {
    const rounded = target.rounded;
    const openness = target.height;

    const outerWidth = rounded
        ? 29 + openness * 8
        : 49;

    const outerHeight = rounded
        ? 30 + openness * 5
        : 15 + openness * 19;

    const innerWidth = rounded
        ? 13 + openness * 8
        : 34 - openness * 5;

    const innerHeight = rounded
        ? 17 + openness * 5
        : 5 + openness * 20;

    return `
        <svg
            class="vowel-lip-shape"
            viewBox="0 0 120 90"
            xmlns="http://www.w3.org/2000/svg"
            role="img"
            aria-label="${target.ipa},
                ${rounded ? "rounded" : "unrounded"} lips"
        >
            <ellipse
                cx="60"
                cy="45"
                rx="${outerWidth}"
                ry="${outerHeight}"
                fill="${COLORS.lips}"
                stroke="${COLORS.outline}"
                stroke-width="1.5"
            />

            <ellipse
                cx="60"
                cy="45"
                rx="${innerWidth}"
                ry="${innerHeight}"
                fill="${COLORS.opening}"
            />
        </svg>
    `;
}


function renderLipTarget(target) {
    return `
        <div class="vowel-lip-target">

            <strong>[${target.ipa}]</strong>

            ${renderLipShape(target)}

            <span>
                ${target.rounded
                    ? "Rounded"
                    : "Unrounded"}
            </span>

        </div>
    `;
}


export function renderLipSequence(pinyin) {
    const geometry = getFinalGeometry(pinyin);

    if (!geometry) {
        return "";
    }

    return `
        <div class="vowel-lip-diagram">

            <span class="eyebrow">
                Lip configuration
            </span>

            <div class="vowel-lip-sequence">

                ${geometry.targets.map((target, index) => `
                    ${index > 0 ? `
                        <span
                            class="vowel-lip-arrow"
                            aria-hidden="true"
                        >
                            →
                        </span>
                    ` : ""}

                    ${renderLipTarget(target)}
                `).join("")}

            </div>

            <p class="articulation-disclaimer">
                Schematic lip configurations.
                Actual lip shape and opening vary
                between speakers.
            </p>

        </div>
    `;
}
