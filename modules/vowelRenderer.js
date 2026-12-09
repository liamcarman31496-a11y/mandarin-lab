import {
    getFinalGeometry
} from "./finalGeometry.js";


const COLORS = {
    grid: "#DDE2D9",
    background: "#E8EFE9",
    outline: "#91A99A",
    label: "#65756B",
    target: "#245C49",
    endpoint: "#B85B48"
};


function getCoordinates(target) {
    const h = target.height;
    const b = target.backness;

    return {
        x: 90 + 80 * h + (230 - 80 * h) * b,
        y: 55 + 180 * h
    };
}


function renderQuadrilateral() {
    return `
        <path
            d="M90 55 H320 V235 H170 Z"
            fill="${COLORS.background}"
            stroke="${COLORS.outline}"
            stroke-width="1.5"
        />

        ${[1 / 3, 2 / 3].map(h => `
            <line
                x1="${90 + 80 * h}"
                y1="${55 + 180 * h}"
                x2="320"
                y2="${55 + 180 * h}"
                stroke="${COLORS.outline}"
                stroke-dasharray="4 4"
                opacity="0.65"
            />
        `).join("")}

        <line
            x1="205"
            y1="55"
            x2="245"
            y2="235"
            stroke="${COLORS.outline}"
            stroke-dasharray="4 4"
            opacity="0.65"
        />
    `;
}


function renderAxisLabels() {
    return `
        <g
            fill="${COLORS.label}"
            font-size="12"
        >
            <text x="90" y="28" text-anchor="middle">
                Front
            </text>

            <text x="205" y="28" text-anchor="middle">
                Central
            </text>

            <text x="320" y="28" text-anchor="middle">
                Back
            </text>

            <text x="8" y="59">Close</text>
            <text x="8" y="119">Close-mid</text>
            <text x="8" y="179">Open-mid</text>
            <text x="8" y="239">Open</text>
        </g>
    `;
}


function renderTrajectory(targets) {
    return targets.slice(1).map((target, index) => {
        const start = getCoordinates(targets[index]);
        const end = getCoordinates(target);

        const dx = end.x - start.x;
        const dy = end.y - start.y;
        const distance = Math.hypot(dx, dy);

        if (distance < 32) {
            return "";
        }

        const ux = dx / distance;
        const uy = dy / distance;

        return `
            <line
                x1="${start.x + ux * 14}"
                y1="${start.y + uy * 14}"
                x2="${end.x - ux * 18}"
                y2="${end.y - uy * 18}"
                stroke="${COLORS.target}"
                stroke-width="2.5"
                marker-end="url(#vowel-trajectory-arrow)"
            />
        `;
    }).join("");
}


function renderTargets(targets) {
    return targets.map((target, index) => {
        const { x, y } = getCoordinates(target);

        const last =
            targets.length > 1 &&
            index === targets.length - 1;

        const color = last
            ? COLORS.endpoint
            : COLORS.target;

        return `
            <circle
                cx="${x}"
                cy="${y}"
                r="20"
                fill="${color}"
                opacity="0.12"
            />

            <circle
                cx="${x}"
                cy="${y}"
                r="14"
                fill="${color}"
            />

            <text
                x="${x}"
                y="${y + 5}"
                fill="white"
                font-size="15"
                font-weight="500"
                text-anchor="middle"
            >
                ${target.ipa}
            </text>
        `;
    }).join("");
}


export function renderVowelQuadrilateral(pinyin) {
    const geometry = getFinalGeometry(pinyin);

    if (!geometry) {
        return "";
    }

    return `
        <svg
            class="vowel-quadrilateral"
            viewBox="0 0 350 265"
            xmlns="http://www.w3.org/2000/svg"
            role="img"
            aria-label="Vowel trajectory for ${pinyin}"
            font-family="system-ui, sans-serif"
        >
            <defs>
                <marker
                    id="vowel-trajectory-arrow"
                    markerWidth="6"
                    markerHeight="6"
                    refX="5"
                    refY="3"
                    orient="auto"
                >
                    <path
                        d="M0 0 L6 3 L0 6 Z"
                        fill="${COLORS.target}"
                    />
                </marker>
            </defs>

            ${renderQuadrilateral()}
            ${renderAxisLabels()}
            ${renderTrajectory(geometry.targets)}
            ${renderTargets(geometry.targets)}
        </svg>
    `;
}
