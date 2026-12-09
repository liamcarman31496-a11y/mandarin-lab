/* ========================================
   MANDARIN LAB — INSTRUCTIONAL MODEL
   ======================================== */

export const STAGE_TYPES = Object.freeze({
    INTRODUCTION: "introduction",
    PRIOR_KNOWLEDGE: "prior-knowledge",
    VOCABULARY: "vocabulary",
    GRAMMAR: "grammar",
    COMPREHENSION: "comprehension",
    GUIDED_RETRIEVAL: "guided-retrieval",
    GUIDED_PRODUCTION: "guided-production",
    INDEPENDENT_PRODUCTION: "independent-production",
    TRANSFER: "transfer",
    ASSESSMENT: "assessment"
});


export const STAGE_LABELS = Object.freeze({
    [STAGE_TYPES.INTRODUCTION]:
        "Introduction",

    [STAGE_TYPES.PRIOR_KNOWLEDGE]:
        "Prior knowledge",

    [STAGE_TYPES.VOCABULARY]:
        "Vocabulary",

    [STAGE_TYPES.GRAMMAR]:
        "Grammar",

    [STAGE_TYPES.COMPREHENSION]:
        "Comprehension",

    [STAGE_TYPES.GUIDED_RETRIEVAL]:
        "Guided retrieval",

    [STAGE_TYPES.GUIDED_PRODUCTION]:
        "Guided production",

    [STAGE_TYPES.INDEPENDENT_PRODUCTION]:
        "Independent production",

    [STAGE_TYPES.TRANSFER]:
        "Transfer",

    [STAGE_TYPES.ASSESSMENT]:
        "Assessment"
});


export const ASSISTANCE_LEVELS = Object.freeze({
    FULL: "full",
    PARTIAL: "partial",
    NONE: "none"
});


export const EVIDENCE_TYPES = Object.freeze({
    EXPOSURE: "exposure",
    RECOGNITION: "recognition",
    SUPPORTED_RETRIEVAL: "supported-retrieval",
    INDEPENDENT_RETRIEVAL: "independent-retrieval",
    TRANSFER: "transfer",
    DELAYED_RETENTION: "delayed-retention"
});


export function validateStages(stages) {
    if (!Array.isArray(stages) || !stages.length) {
        throw new Error(
            "A lesson must contain instructional stages."
        );
    }

    const ids = new Set();
    const validTypes = Object.values(STAGE_TYPES);

    for (const stage of stages) {
        if (
            typeof stage.id !== "string" ||
            !stage.id.trim()
        ) {
            throw new Error("Invalid stage identifier.");
        }

        if (ids.has(stage.id)) {
            throw new Error(
                `Duplicate stage ID: ${stage.id}`
            );
        }

        if (!validTypes.includes(stage.type)) {
            throw new Error(
                `Unknown stage type: ${stage.type}`
            );
        }

        ids.add(stage.id);
    }

    return true;
}


/* ========================================
   INSTRUCTIONAL PLAN GENERATION
   ======================================== */

export function buildInstructionalPlan(content) {
    const {
        lesson,
        vocabulary,
        grammar,
        sentences
    } = content;

    if (lesson.stages !== undefined) {
        validateStages(lesson.stages);

        return lesson.stages;
    }

    const stages = [
        {
            id: "introduction",
            type: STAGE_TYPES.INTRODUCTION,
            required: true
        }
    ];

    if (vocabulary.length) {
        stages.push({
            id: "vocabulary",
            type: STAGE_TYPES.VOCABULARY,
            required: true,
            itemIds: vocabulary.map(word => word.id)
        });
    }

    if (grammar.length) {
        stages.push({
            id: "grammar",
            type: STAGE_TYPES.GRAMMAR,
            required: true,
            itemIds: grammar.map(item => item.id)
        });
    }

    if (sentences.length) {
        stages.push(
            {
                id: "comprehension",
                type: STAGE_TYPES.COMPREHENSION,
                required: true,
                itemIds: sentences.map(item => item.id)
            },
            {
                id: "guided-production",
                type: STAGE_TYPES.GUIDED_PRODUCTION,
                required: true,
                itemIds: sentences.map(item => item.id)
            },
            {
                id: "independent-production",
                type: STAGE_TYPES.INDEPENDENT_PRODUCTION,
                required: true,
                itemIds: sentences.map(item => item.id)
            }
        );
    }

    validateStages(stages);

    return stages;
}
