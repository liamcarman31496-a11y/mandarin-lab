/* ========================================
   MANDARIN LAB — INSTRUCTIONAL STAGES
   ======================================== */

export function escapeHTML(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}


/* ========================================
   STAGE CONTENT RESOLUTION
   ======================================== */

export function getStageItems(session) {
    const stage = session.currentStage;

    if (!stage) {
        return [];
    }

    const records = [
        ...session.vocabulary,
        ...session.grammar,
        ...session.sentences
    ];

    return (stage.itemIds ?? []).map(id => {
        const record = records.find(
            item => item.id === id
        );

        if (!record) {
            throw new Error(
                `Missing instructional item: ${id}`
            );
        }

        return record;
    });
}


/* ========================================
   AUDIO CONTROL
   ======================================== */

export function audioButton(text) {
    return `
        <button
            class="audio-button"
            data-lesson-action="speak"
            data-speak="${escapeHTML(text)}"
            aria-label="Listen to pronunciation"
        >
            <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.8"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
            >
                <path d="M11 5 6 9H3v6h3l5 4V5Z"/>
                <path d="M15 9a4 4 0 0 1 0 6"/>
                <path d="M18 6a8 8 0 0 1 0 12"/>
            </svg>
        </button>
    `;
}


/* ========================================
   VOCABULARY INSTRUCTION
   ======================================== */

export function renderVocabularyStage(
    session,
    itemIndex
) {
    const items = getStageItems(session);
    const word = items[itemIndex];

    if (!word) {
        throw new Error(
            "Invalid vocabulary item index."
        );
    }

    return `
        <div class="page-heading">
            <span class="eyebrow">
                词汇 · Vocabulary
            </span>

            <h2>Meet your new words</h2>

            <p>
                Read each word, listen to its
                pronunciation and study its meaning.
            </p>
        </div>

        <div class="flashcard lesson-word-card">

            <span class="muted">
                ${itemIndex + 1} of ${items.length}
            </span>

            <div class="hanzi" lang="zh-Hans">
                ${escapeHTML(word.hanzi)}
            </div>

            <div class="pinyin">
                ${escapeHTML(word.pinyin)}
            </div>

            ${audioButton(word.hanzi)}

            <div class="translation">
                ${escapeHTML(
                    word.meanings.join("; ")
                )}
            </div>

            <span class="word-type">
                ${escapeHTML(word.partOfSpeech)}
            </span>

            ${word.usage ? `<p class="muted">${escapeHTML(word.usage)}</p>` : ""}
            ${(session.lesson.pronunciationTip
                ? session.sentences.filter(sentence => sentence.vocabularyIds.includes(word.id)).slice(0, 1)
                : word.examples ?? []).map(example => `
                <div class="example-sentence">

                    <div class="chinese"
                         lang="zh-Hans">
                        ${escapeHTML(example.hanzi)}
                    </div>

                    <div class="pinyin">
                        ${escapeHTML(example.pinyin)}
                    </div>

                    <div class="translation">
                        ${escapeHTML(
                            example.translation
                        )}
                    </div>

                    ${audioButton(example.hanzi)}

                </div>
            `).join("")}

        </div>

        <div class="lesson-item-navigation">

            <button
                class="button button-outline"
                data-lesson-action="previous-item"
                ${itemIndex === 0 ? "disabled" : ""}
            >
                Previous
            </button>

            <button
                class="button button-primary"
                data-lesson-action="${
                    itemIndex === items.length - 1
                        ? "complete-stage"
                        : "next-item"
                }"
            >
                ${itemIndex === items.length - 1
                    ? "Continue to grammar"
                    : "Next word"}
            </button>

        </div>
    `;
}


/* ========================================
   GRAMMAR INSTRUCTION
   ======================================== */

export function renderGrammarStage(
    session,
    itemIndex
) {
    const items = getStageItems(session);
    const grammar = items[itemIndex];

    if (!grammar) {
        throw new Error(
            "Invalid grammar item index."
        );
    }

    const examples = session.sentences.filter(
        sentence => sentence.grammarId === grammar.id
    );

    return `
        <div class="page-heading">
            <span class="eyebrow">
                语法 · Grammar
            </span>

            <h2>${escapeHTML(grammar.title)}</h2>

            <p class="muted">
                Pattern ${itemIndex + 1}
                of ${items.length}
            </p>
        </div>

        <div class="card grammar-instruction">

            <span class="eyebrow">
                Sentence structure
            </span>

            <div class="grammar-pattern">
                ${escapeHTML(grammar.pattern)}
            </div>

            <h3>How it works</h3>

            <p>
                ${escapeHTML(grammar.explanation)}
            </p>

        </div>

        <div class="card grammar-examples">

            <h3>Examples in context</h3>

            ${examples.map(example => `
                <div class="grammar-example">

                    <div class="chinese"
                         lang="zh-Hans">
                        ${escapeHTML(example.hanzi)}
                    </div>

                    <div class="pinyin">
                        ${escapeHTML(example.pinyin)}
                    </div>

                    <div class="translation">
                        ${escapeHTML(
                            example.translation
                        )}
                    </div>

                    ${audioButton(example.hanzi)}

                </div>
            `).join("")}

            ${!examples.length ? `
                <p class="muted">
                    No examples available.
                </p>
            ` : ""}

        </div>

        <div class="lesson-item-navigation">

            <button
                class="button button-outline"
                data-lesson-action="previous-item"
                ${itemIndex === 0 ? "disabled" : ""}
            >
                Previous
            </button>

            <button
                class="button button-primary"
                data-lesson-action="${
                    itemIndex === items.length - 1
                        ? "complete-stage"
                        : "next-item"
                }"
            >
                ${itemIndex === items.length - 1
                    ? "Continue to practice"
                    : "Next pattern"}
            </button>

        </div>
    `;
}


/* ========================================
   COMPREHENSION EXERCISES
   ======================================== */

export function renderComprehensionStage(
    session,
    itemIndex,
    exercise,
    result
) {
    const items = getStageItems(session);
    const correct = result?.correct === true;

    const grammar = session.grammar.find(
        item => item.id === exercise.grammarId
    );

    return `
        <div class="page-heading">
            <span class="eyebrow">
                理解 · Comprehension
            </span>

            <h2>What does this sentence mean?</h2>

            <p>
                Read the Mandarin sentence and
                select the correct meaning.
            </p>
        </div>

        <div class="card exercise-prompt">

            <span class="muted">
                Question ${itemIndex + 1}
                of ${items.length}
            </span>

            ${session.lesson.pronunciationTip ? `
                ${audioButton(exercise.prompt)}
                <details ${correct ? "open" : ""}>
                    <summary>Read the sentence</summary>
                    <p class="chinese exercise-sentence" lang="zh-Hans">${escapeHTML(exercise.prompt)}</p>
                </details>`
                : `<div class="chinese exercise-sentence" lang="zh-Hans">${escapeHTML(exercise.prompt)}</div>`}
            ${correct ? `<div class="pinyin">${escapeHTML(exercise.pinyin)}</div>
                ${session.lesson.pronunciationTip ? "" : audioButton(exercise.prompt)}` : ""}
        </div>

        <div class="exercise-choices">

            ${exercise.choices.map(choice => {
                const selected =
                    result?.selectedChoiceId === choice.id;

                const feedbackClass = selected
                    ? correct
                        ? "choice-correct"
                        : "choice-incorrect"
                    : "";

                return `
                    <button
                        class="exercise-choice
                               ${feedbackClass}"
                        data-lesson-action="answer-choice"
                        data-choice-id="${escapeHTML(choice.id)}"
                        ${correct ? "disabled" : ""}
                    >
                        <span>
                            ${escapeHTML(choice.text)}
                        </span>

                        ${selected ? `
                            <span aria-hidden="true">
                                ${correct ? "✓" : "✕"}
                            </span>
                        ` : ""}
                    </button>
                `;
            }).join("")}

        </div>

        <div aria-live="polite">
            ${result ? `
                <div class="exercise-feedback
                    ${correct
                        ? "feedback-correct"
                        : "feedback-incorrect"}">

                    <h3>
                        ${correct
                            ? "Correct! 答对了！"
                            : "Not quite. Try again."}
                    </h3>

                    <p>
                        ${correct
                            ? escapeHTML(
                                exercise.correctAnswer
                            )
                            : "Look carefully at the verb and its object."}
                    </p>

                    ${correct && grammar ? `
                        <p>
                            ${escapeHTML(
                                grammar.explanation
                            )}
                        </p>
                    ` : ""}

                </div>
            ` : ""}
        </div>

        <button
            class="button button-primary button-full"
            data-lesson-action="${
                itemIndex === items.length - 1
                    ? "complete-stage"
                    : "next-item"
            }"
            ${correct ? "" : "disabled"}
        >
            ${itemIndex === items.length - 1
                ? "Continue to sentence building"
                : "Next question"}
        </button>
    `;
}


/* ========================================
   GUIDED PRODUCTION
   ======================================== */

export function renderGuidedProductionStage(
    session,
    itemIndex,
    exercise,
    selectedTileIds,
    result
) {
    const items = getStageItems(session);
    const correct = result?.correct === true;

    const grammar = session.grammar.find(
        item => item.id === exercise.grammarId
    );

    const selectedTiles = selectedTileIds.map(id =>
        exercise.wordBank.find(tile => tile.id === id)
    );

    const complete =
        selectedTiles.length ===
        exercise.correctTokens.length;

    return `
        <div class="page-heading">
            <span class="eyebrow">
                造句 · Guided production
            </span>

            <h2>Build the sentence</h2>

            <p>
                Arrange the Mandarin words to express
                the English meaning.
            </p>
        </div>

        <div class="card exercise-prompt">

            <span class="muted">
                Question ${itemIndex + 1}
                of ${items.length}
            </span>

            <span class="eyebrow">
                Translate into Mandarin
            </span>

            <h3>
                ${escapeHTML(exercise.prompt)}
            </h3>

        </div>

        <div class="production-workspace">

            <div class="section-heading">
                <h3>Your sentence</h3>

                <span class="muted">
                    ${selectedTiles.length} /
                    ${exercise.wordBank.length}
                </span>
            </div>

            <div class="sentence-area">

                ${selectedTiles.length
                    ? selectedTiles.map(tile => `
                        <button
                            class="word-tile"
                            data-lesson-action="remove-tile"
                            data-tile-id="${escapeHTML(tile.id)}"
                            ${correct ? "disabled" : ""}
                        >
                            ${escapeHTML(tile.text)}
                        </button>
                    `).join("")
                    : `
                        <span class="sentence-placeholder">
                            Tap words below to build
                            your sentence.
                        </span>
                    `}

            </div>

            <p class="muted production-hint">
                Tap a selected word to remove it.
            </p>

        </div>

        <div class="production-workspace">

            <div class="section-heading">
                <h3>Word bank</h3>
            </div>

            <div class="word-bank">

                ${exercise.wordBank.map(tile => {
                    const used =
                        selectedTileIds.includes(tile.id);

                    return `
                        <button
                            class="word-tile
                                ${used ? "word-tile-used" : ""}"
                            data-lesson-action="select-tile"
                            data-tile-id="${escapeHTML(tile.id)}"
                            ${used || correct ? "disabled" : ""}
                        >
                            ${escapeHTML(tile.text)}
                        </button>
                    `;
                }).join("")}

            </div>

        </div>

        <div aria-live="polite">

            ${result ? `
                <div class="exercise-feedback
                    ${correct
                        ? "feedback-correct"
                        : "feedback-incorrect"}">

                    <h3>
                        ${correct
                            ? "Correct! 答对了！"
                            : "Not quite. Try rearranging the words."}
                    </h3>

                    ${correct ? `
                        <div class="chinese production-answer"
                             lang="zh-Hans">
                            ${escapeHTML(
                                exercise.correctAnswer
                            )}
                        </div>

                        <div class="pinyin">
                            ${escapeHTML(exercise.pinyin)}
                        </div>

                        ${audioButton(exercise.correctAnswer)}

                        <p>
                            ${escapeHTML(exercise.prompt)}
                        </p>
                    ` : `
                        <p>
                            ${grammar
                                ? escapeHTML(grammar.pattern)
                                : "Check the order of your words."}
                        </p>
                    `}

                </div>
            ` : ""}

        </div>

        ${correct ? `
            <button
                class="button button-primary button-full"
                data-lesson-action="${
                    itemIndex === items.length - 1
                        ? "complete-stage"
                        : "next-item"
                }"
            >
                ${itemIndex === items.length - 1
                    ? "Continue to independent production"
                    : "Next question"}
            </button>
        ` : `
            <div class="lesson-item-navigation">

                <button
                    class="button button-outline"
                    data-lesson-action="reset-tiles"
                    ${selectedTiles.length ? "" : "disabled"}
                >
                    Reset
                </button>

                <button
                    class="button button-primary"
                    data-lesson-action="check-word-order"
                    ${complete ? "" : "disabled"}
                >
                    Check answer
                </button>

            </div>
        `}
    `;
}


/* ========================================
   INDEPENDENT PRODUCTION
   ======================================== */

export function renderIndependentProductionStage(
    session,
    itemIndex,
    exercise,
    answer,
    result,
    hintLevel = 0
) {
    const items = getStageItems(session);
    const correct = result?.correct === true;

    const grammar = session.grammar.find(
        item => item.id === exercise.grammarId
    );

    return `
        <div class="page-heading">
            <span class="eyebrow">
                表达 · Independent production
            </span>

            <h2>Express it in Mandarin</h2>

            <p>
                Recall the vocabulary and grammar
                without a word bank.
            </p>
        </div>

        <div class="card exercise-prompt">

            <span class="muted">
                Question ${itemIndex + 1}
                of ${items.length}
            </span>

            <span class="eyebrow">
                Translate into Mandarin
            </span>

            <h3>
                ${escapeHTML(exercise.prompt)}
            </h3>

        </div>

        <div class="card independent-response">

            <label for="production-input">
                Your Mandarin sentence
            </label>

            <textarea
                id="production-input"
                class="production-input"
                lang="zh-Hans"
                rows="2"
                placeholder="在这里输入中文"
                autocomplete="off"
                autocorrect="off"
                autocapitalize="off"
                spellcheck="false"
                ${correct ? "readonly" : ""}
            >${escapeHTML(answer)}</textarea>

            <p class="muted">
                Use your Chinese keyboard.
                Ending punctuation is optional.
            </p>

        </div>

        ${!correct ? `
            <div class="production-assistance">

                ${hintLevel === 0 ? `
                    <button
                        class="button button-outline"
                        data-lesson-action="show-hint"
                    >
                        Show grammar hint
                    </button>
                ` : ""}

                ${hintLevel >= 1 ? `
                    <div class="card production-hint-card">

                        <span class="eyebrow">
                            Grammar hint
                        </span>

                        <p>
                            ${escapeHTML(
                                grammar?.pattern ??
                                "Recall the sentence structure."
                            )}
                        </p>

                    </div>
                ` : ""}

                ${hintLevel === 1 ? `
                    <button
                        class="button button-outline"
                        data-lesson-action="show-answer"
                    >
                        Show model answer
                    </button>
                ` : ""}

                ${hintLevel >= 2 ? `
                    <div class="card production-hint-card">

                        <span class="eyebrow">
                            Model answer
                        </span>

                        <div class="chinese production-answer">
                            ${escapeHTML(
                                exercise.correctAnswer
                            )}
                        </div>

                        <div class="pinyin">
                            ${escapeHTML(exercise.pinyin)}
                        </div>

                        ${audioButton(
                            exercise.correctAnswer
                        )}

                    </div>
                ` : ""}

            </div>
        ` : ""}

        <div aria-live="polite">

            ${result ? `
                <div class="exercise-feedback
                    ${correct
                        ? "feedback-correct"
                        : "feedback-incorrect"}">

                    <h3>
                        ${correct
                            ? hintLevel > 0
                                ? "Correct with assistance"
                                : "Correct! 答对了！"
                            : "Not quite. Try again."}
                    </h3>

                    ${correct ? `
                        <div class="chinese production-answer">
                            ${escapeHTML(
                                exercise.correctAnswer
                            )}
                        </div>

                        <div class="pinyin">
                            ${escapeHTML(exercise.pinyin)}
                        </div>

                        ${audioButton(
                            exercise.correctAnswer
                        )}

                        <p>
                            ${escapeHTML(exercise.prompt)}
                        </p>
                    ` : `
                        <p>
                            Check your vocabulary,
                            characters and word order.
                        </p>
                    `}

                </div>
            ` : ""}

        </div>

        <button
            class="button button-primary button-full"
            data-lesson-action="${
                correct
                    ? itemIndex === items.length - 1
                        ? "complete-stage"
                        : "next-item"
                    : "check-independent-answer"
            }"
        >
            ${correct
                ? itemIndex === items.length - 1
                    ? "Finish lesson"
                    : "Next question"
                : "Check answer"}
        </button>
    `;
}
