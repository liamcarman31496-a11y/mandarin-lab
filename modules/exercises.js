/* ========================================
   MANDARIN LAB — EXERCISE ENGINE
   ======================================== */

export const EXERCISE_TYPES = Object.freeze({
    COMPREHENSION: "comprehension",
    GUIDED_PRODUCTION: "guided-production",
    INDEPENDENT_PRODUCTION: "independent-production"
});


/* ========================================
   RANDOMIZATION
   ======================================== */

export function shuffle(items) {
    const result = [...items];

    for (let i = result.length - 1; i > 0; i--) {
        const j = Math.floor(
            Math.random() * (i + 1)
        );

        [result[i], result[j]] =
            [result[j], result[i]];
    }

    return result;
}


/* ========================================
   COMPREHENSION EXERCISES
   ======================================== */

export function createComprehensionExercise(
    sentence,
    sentencePool
) {
    const correctAnswer = sentence.translation;

    const distractors = [
        ...new Set(
            sentencePool
                .filter(item =>
                    item.id !== sentence.id &&
                    item.translation !== correctAnswer
                )
                .map(item => item.translation)
        )
    ];

    if (!distractors.length) {
        throw new Error(
            "Insufficient comprehension distractors."
        );
    }

    const choices = shuffle([
        correctAnswer,
        ...shuffle(distractors).slice(0, 3)
    ]).map((text, index) => ({
        id: `choice-${index}`,
        text
    }));

    const correctChoice = choices.find(
        choice => choice.text === correctAnswer
    );

    return {
        id: `comprehension:${sentence.id}`,

        type: EXERCISE_TYPES.COMPREHENSION,

        sentenceId: sentence.id,

        prompt: sentence.hanzi,
        pinyin: sentence.pinyin,

        choices,

        correctChoiceId: correctChoice.id,
        correctAnswer,

        grammarId: sentence.grammarId
    };
}


/* ========================================
   ANSWER EVALUATION
   ======================================== */

export function evaluateChoice(
    exercise,
    choiceId
) {
    const choice = exercise.choices.find(
        item => item.id === choiceId
    );

    if (!choice) {
        throw new Error(
            "Invalid answer choice."
        );
    }

    return {
        exerciseId: exercise.id,

        sentenceId: exercise.sentenceId,

        selectedChoiceId: choiceId,
        selectedAnswer: choice.text,

        correct:
            choiceId === exercise.correctChoiceId,

        answeredAt: new Date().toISOString()
    };
}


/* ========================================
   GUIDED PRODUCTION EXERCISES
   ======================================== */

export function createGuidedProductionExercise(
    sentence
) {
    if (
        !Array.isArray(sentence.tokens) ||
        !sentence.tokens.length
    ) {
        throw new Error(
            "Sentence has no valid tokens."
        );
    }

    const tiles = sentence.tokens.map(
        (text, index) => ({
            id: `tile-${index}`,
            text
        })
    );

    let wordBank = shuffle(tiles);

    const originalOrder = tiles
        .map(tile => tile.text)
        .join("");

    if (
        wordBank.length > 1 &&
        wordBank.map(tile => tile.text)
            .join("") === originalOrder
    ) {
        const differentIndex = wordBank.findIndex(
            tile => tile.text !== wordBank[0].text
        );

        if (differentIndex !== -1) {
            [
                wordBank[0],
                wordBank[differentIndex]
            ] = [
                wordBank[differentIndex],
                wordBank[0]
            ];
        }
    }

    return {
        id: `guided-production:${sentence.id}`,

        type: EXERCISE_TYPES.GUIDED_PRODUCTION,

        sentenceId: sentence.id,

        prompt: sentence.translation,

        wordBank,

        correctTokens: [...sentence.tokens],

        correctAnswer: sentence.hanzi,

        pinyin: sentence.pinyin,

        grammarId: sentence.grammarId
    };
}


/* ========================================
   GUIDED PRODUCTION EVALUATION
   ======================================== */

export function evaluateWordOrder(
    exercise,
    selectedTileIds
) {
    if (!Array.isArray(selectedTileIds)) {
        throw new Error(
            "Invalid tile selection."
        );
    }

    if (
        new Set(selectedTileIds).size !==
        selectedTileIds.length
    ) {
        throw new Error(
            "A tile cannot be used twice."
        );
    }

    const selectedTokens = selectedTileIds.map(id => {
        const tile = exercise.wordBank.find(
            item => item.id === id
        );

        if (!tile) {
            throw new Error(
                `Unknown word tile: ${id}`
            );
        }

        return tile.text;
    });

    const complete =
        selectedTokens.length ===
        exercise.correctTokens.length;

    const correct =
        complete &&
        selectedTokens.every((token, index) =>
            token === exercise.correctTokens[index]
        );

    return {
        exerciseId: exercise.id,

        sentenceId: exercise.sentenceId,

        selectedTileIds: [...selectedTileIds],

        selectedTokens,

        selectedAnswer: selectedTokens.join(""),

        complete,
        correct,

        answeredAt: new Date().toISOString()
    };
}


/* ========================================
   INDEPENDENT PRODUCTION
   ======================================== */

export function normalizeMandarinAnswer(text) {
    return String(text ?? "")
        .normalize("NFKC")
        .replace(/[\s\u3000]/gu, "")
        .replace(/[\p{P}]+$/gu, "")
        .trim();
}


export function createIndependentProductionExercise(
    sentence
) {
    const acceptedAnswers = [
        ...new Set([
            sentence.hanzi,
            ...(sentence.acceptedAnswers ?? [])
        ])
    ];

    return {
        id: `independent-production:${sentence.id}`,

        type: EXERCISE_TYPES.INDEPENDENT_PRODUCTION,

        sentenceId: sentence.id,

        prompt: sentence.translation,

        correctAnswer: sentence.hanzi,

        acceptedAnswers,

        pinyin: sentence.pinyin,

        grammarId: sentence.grammarId
    };
}


/* ========================================
   INDEPENDENT ANSWER EVALUATION
   ======================================== */

export function evaluateIndependentAnswer(
    exercise,
    answer
) {
    const normalizedAnswer =
        normalizeMandarinAnswer(answer);

    const matchedAnswer =
        exercise.acceptedAnswers.find(
            accepted =>
                normalizeMandarinAnswer(accepted) ===
                normalizedAnswer
        ) ?? null;

    return {
        exerciseId: exercise.id,

        sentenceId: exercise.sentenceId,

        submittedAnswer: answer,

        normalizedAnswer,

        matchedAnswer,

        complete: normalizedAnswer.length > 0,

        correct:
            normalizedAnswer.length > 0 &&
            matchedAnswer !== null,

        answeredAt: new Date().toISOString()
    };
}
