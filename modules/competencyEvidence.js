import { COMPETENCY_MODEL_VERSION, EVIDENCE_STAGES, getCompetency } from "./competencies.js";

const stages = new Set(Object.values(EVIDENCE_STAGES));
const scoredStages = new Set([...stages].filter(stage => stage !== EVIDENCE_STAGES.EXPOSURE));
const advanced = new Set([EVIDENCE_STAGES.TRANSFER, EVIDENCE_STAGES.RETENTION]);

// Authoring metadata for a specific observation, with no database migration.
export function competencyEvidence(competencyId, stage, method, context = {}) {
    const competency = getCompetency(competencyId);
    if (!competency || !stages.has(stage) ||
        (stage === EVIDENCE_STAGES.EXPOSURE ? method !== "instruction" : !competency.evidenceMethods.includes(method))) {
        throw new Error(`Unsupported competency evidence: ${competencyId} / ${stage} / ${method}`);
    }
    if (stage === EVIDENCE_STAGES.TRANSFER &&
        (typeof context.noveltyScope !== "string" || !context.noveltyScope.trim())) {
        throw new Error("Transfer evidence must describe what is novel.");
    }
    if (stage === EVIDENCE_STAGES.RETENTION &&
        (typeof context.priorAttemptId !== "string" || !context.priorAttemptId.trim() ||
            !Number.isFinite(context.minimumDelayMs) || context.minimumDelayMs <= 0)) {
        throw new Error("Retention evidence requires a prior attempt and a defined positive delay.");
    }
    return Object.freeze({
        version: COMPETENCY_MODEL_VERSION, competencyId, stage, method,
        ...(stage === EVIDENCE_STAGES.TRANSFER && { noveltyScope: context.noveltyScope }),
        ...(stage === EVIDENCE_STAGES.RETENTION && {
            priorAttemptId: context.priorAttemptId, minimumDelayMs: context.minimumDelayMs
        })
    });
}

function readEvidence(record) {
    const metadata = record?.metadata?.competency;
    if (metadata?.version !== COMPETENCY_MODEL_VERSION) return null;
    try {
        return competencyEvidence(metadata.competencyId, metadata.stage, metadata.method, metadata);
    } catch {
        return null;
    }
}

function validAssessment(record, stage) {
    if (!scoredStages.has(stage) || typeof record.correct !== "boolean" ||
        !Number.isInteger(record.attemptNumber) || record.attemptNumber < 1) return false;
    if (stage === EVIDENCE_STAGES.SUPPORTED) return ["partial", "full"].includes(record.assistance);
    return record.attemptNumber === 1 && record.assistance === "none";
}

export function summarizeCompetencyEvidence(records) {
    const summaries = new Map();
    const byId = new Map(records.filter(record => record?.id).map(record => [record.id, record]));
    const observedIds = new Set();
    for (const record of records) {
        const evidence = readEvidence(record);
        if (!evidence || (record.id && observedIds.has(record.id))) continue;
        const { competencyId, stage, method } = evidence;
        if (stage !== EVIDENCE_STAGES.EXPOSURE && !validAssessment(record, stage)) continue;
        if (advanced.has(stage) && (!record.itemId || !record.sessionId)) continue;
        if (stage === EVIDENCE_STAGES.RETENTION) {
            const prior = byId.get(evidence.priorAttemptId);
            const tag = readEvidence(prior);
            const delay = Date.parse(record.recordedAt) - Date.parse(prior?.recordedAt);
            if (tag?.competencyId !== competencyId || tag.method !== method || !prior.correct ||
                ![EVIDENCE_STAGES.INDEPENDENT, EVIDENCE_STAGES.TRANSFER].includes(tag.stage) ||
                !validAssessment(prior, tag.stage) || !prior.sessionId || prior.sessionId === record.sessionId ||
                prior.itemId !== record.itemId || !(delay >= evidence.minimumDelayMs)) continue;
        }
        if (record.id) observedIds.add(record.id);
        if (!summaries.has(competencyId)) summaries.set(competencyId, {});
        const summary = summaries.get(competencyId);
        summary[stage] ??= stage === EVIDENCE_STAGES.EXPOSURE
            ? { observations: 0 } : { observations: 0, correct: 0 };
        summary[stage].observations++;
        if (stage !== EVIDENCE_STAGES.EXPOSURE) summary[stage].correct += Number(record.correct);
    }
    return summaries;
}
