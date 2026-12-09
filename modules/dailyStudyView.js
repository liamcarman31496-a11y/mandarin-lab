import { escapeHTML } from "./lessonStages.js";
import { makeDailyPlan, STUDY_DURATIONS } from "./curriculumPlan.js";

import { saveStudyDuration } from "./studySettings.js";

export function renderDailyStudy() {
    return '<article class="card" data-daily-study><h3>Recommended study plan</h3><div data-daily-items></div></article>';
}

export function mountDailyStudy(container, inputs) {
    const panel = container.querySelector("[data-daily-study]");
    const host = panel.querySelector("[data-daily-items]");
    let duration = inputs.studyDuration ?? 20;
    const choices = [...new Set([...STUDY_DURATIONS, duration, ...(inputs.goals ? [inputs.goals.short, inputs.goals.daily] : [])])].sort((a, b) => a - b);
    let preferenceError = "";
    let change = 0;
    function render() {
        const plan = makeDailyPlan({ ...inputs, duration });
        host.innerHTML = `<p class="muted">Choose a time budget. Each activity is optional.</p>
            <div class="phonetics-actions" aria-label="Study time">
                ${choices.map(minutes => `<button class="button button-outline" data-study-duration="${minutes}"
                    aria-pressed="${duration === minutes}">${minutes === inputs.goals?.short ? "Short · " : ""}${minutes} min</button>`).join("")}
            </div>
            <p class="muted" role="status" data-duration-status>${plan.minutes} minutes suggested ${preferenceError}</p>
            <ol class="daily-plan-list">${plan.tasks.map(task => `<li>
                <div><strong>${escapeHTML(task.title)}</strong><p class="muted">${escapeHTML(task.reason)}</p></div>
                <button class="button button-outline" data-go="${task.go}"
                    ${task.lesson ? `data-lesson="${escapeHTML(task.lesson)}"` : ""}
                    ${task.mode ? `data-mode="${task.mode}"` : ""}
                    ${task.review ? 'data-review="true"' : ""}
                    ${task.target ? `data-target-position="${task.target.position}" data-target-tone="${task.target.tone}"
                        data-target-neighbor="${task.target.neighbor ?? ""}" data-target-other="${task.target.confusedWith}"` : ""}
                    aria-label="Start ${escapeHTML(task.title)}">${task.minutes} min · Start</button>
            </li>`).join("")}</ol>
            <button class="button button-outline" data-go="curriculum">Browse the study path</button>`;
    }
    render();
    panel.addEventListener("click", event => {
        const choice = event.target.closest("[data-study-duration]");
        if (!choice) return;
        duration = Number(choice.dataset.studyDuration);
        const request = ++change;
        preferenceError = "";
        saveStudyDuration(duration).catch(() => {
            if (request !== change || !panel.isConnected) return;
            preferenceError = "· Time preference could not be saved.";
            render();
        });
        render();
        panel.querySelector(`[data-study-duration="${duration}"]`).focus();
    });
}
