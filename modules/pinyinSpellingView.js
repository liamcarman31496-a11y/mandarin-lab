import {
    getFinalSpellingRules
} from "./pinyinSpelling.js";


function renderSpellingRule(rule) {
    return `
        <div class="pinyin-spelling-rule">

            <span class="eyebrow">
                ${rule.title}
            </span>

            <div class="pinyin-spelling-transformation">

                <span>${rule.from}</span>

                <span
                    class="pinyin-spelling-arrow"
                    aria-hidden="true"
                >
                    →
                </span>

                <strong>${rule.to}</strong>

            </div>

            <p>${rule.explanation}</p>

        </div>
    `;
}


export function renderFinalSpelling(pinyin) {
    const rules = getFinalSpellingRules(pinyin);

    if (!rules.length) {
        return "";
    }

    return `
        <section class="pinyin-spelling-section">

            <h3>Pinyin spelling conventions</h3>

            ${rules.map(renderSpellingRule).join("")}

        </section>
    `;
}
