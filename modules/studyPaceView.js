import { getCompetency } from "./competencies.js";
import { escapeHTML } from "./lessonStages.js";
import { calculateStudyPace, saveStudyGoals } from "./studyPace.js";

const dayNames = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const rounded = value => value > 0 && value < 1 ? "<1" : String(Math.floor(value));
function measure(minutes) {
    return escapeHTML(rounded(minutes));
}

export function renderCompactPace({ goals, time }) {
    const pace = calculateStudyPace(time, goals);
    return `<article class="card pace-card"><div class="pace-heading"><h3>Study pace</h3>
        <button class="button button-outline" data-go="study-pace">View details</button></div>
        <p>${measure(pace.dailyMinutes)} / ${goals.daily} min today ·
        ${measure(pace.weeklyMinutes)} / ${goals.weekly} min this week</p>
        <progress aria-label="Weekly study time" max="${goals.weekly}" value="${pace.weeklyMinutes}"></progress>
        <p class="muted">${pace.status}</p></article>`;
}

export function renderStudyPace({ goals, time, completed, lessonCount, phoneticsCompleted, phoneticsCount,
    reviewsToday, dueToday, overdue, competencies }) {
    const pace = calculateStudyPace(time, goals);
    const highest = Math.max(1, ...pace.days.map(day => day.minutes));
    return `<section class="page settings-page"><header class="page-heading"><h2>Study pace</h2>
        <button class="button button-outline" data-go="today">Back to Today</button></header>
        <article class="card pace-card"><h3>Active study time</h3>
            <p>${pace.status} · ${Math.round(pace.expected)} min expected by now</p>
            <p>Today: ${measure(pace.dailyMinutes)} / ${goals.daily} min
                · ${pace.remainingDaily} min remaining</p>
            <p>This week: ${measure(pace.weeklyMinutes)} / ${goals.weekly} min
                · ${pace.remainingWeekly} min remaining</p>
            <p class="muted">${!time.length ? "Active study time starts with this update. Earlier learning activity remains in your progress." :
                !pace.remainingWeekly ? "You met this week’s time goal." :
                pace.remainingDays ? `About ${pace.suggestion} min per remaining planned day (including today if planned).` :
                    "No planned days remain this week. An extra session is optional."}</p>
            <ul class="pace-chart" aria-label="Study time this week">${pace.days.map((day, index) =>
                `<li aria-label="${dayNames[index]}, ${measure(day.minutes)} minutes${day.planned ? ", planned" : ""}">
                    <span class="pace-track" aria-hidden="true"><span style="height:${day.minutes / highest * 100}%"></span></span>
                    <span>${dayNames[index]}</span><span>${measure(day.minutes)}</span></li>`).join("")}</ul>
            <p class="muted">Foreground learning activity counts for up to two minutes after an interaction.</p>
        </article>
        <article class="card"><h3>Study goals</h3><form data-study-goals class="pace-goals">
            ${[["daily", "Daily minutes", 180], ["weekly", "Weekly minutes", 1260], ["short", "Short-session minutes", 180]]
                .map(([name, label, maximum]) => `<label>${label}
                    <input name="${name}" required type="number" min="5" max="${maximum}" value="${goals[name]}"></label>`).join("")}
            <fieldset><legend>Preferred study days</legend><div class="phonetics-actions">${dayNames.map((day, index) =>
                `<label><input type="checkbox" name="days" value="${index + 1}" ${goals.days.includes(index + 1) ? "checked" : ""}>
                    ${day}</label>`).join("")}</div></fieldset>
            <button class="button button-primary">Save goals</button>
            <p role="status" data-goal-status></p></form>
        </article>
        <article class="card"><h3>Recognition review workload</h3>
            <p>${reviewsToday} cards reviewed today · ${dueToday} due today · ${overdue} overdue from earlier days</p>
            <button class="button button-outline" data-go="vocabulary">Vocabulary</button></article>
        <article class="card"><h3>Curriculum progression</h3>
            <p>${completed} of ${lessonCount} content-pack lessons and ${phoneticsCompleted} of ${phoneticsCount} phonetics lessons completed.</p>
            <button class="button button-outline" data-go="curriculum">Study path</button></article>
        <article class="card"><h3>Competency evidence</h3>
            ${competencies.size ? `<ul>${[...competencies].map(([id, stages]) => `<li><strong>${escapeHTML(getCompetency(id).title)}</strong>
                <ul>${Object.entries(stages).map(([stage, result]) => `<li>${escapeHTML(stage.replaceAll("-", " "))}:
                    ${result.correct === undefined ? `${result.observations} observations` : `${result.correct} of ${result.observations} correct`}</li>`).join("")}</ul></li>`).join("")}</ul>`
                : "<p>There is insufficient competency evidence to summarize.</p>"}</article>
        <article class="card"><h3>Weekly history</h3>
            ${pace.history.length ? `<ul>${pace.history.map(([week, total]) =>
                `<li>Week of ${escapeHTML(week)} · ${measure(total)} min</li>`).join("")}</ul>` :
                "<p>Previous weeks will appear once they contain measured study time.</p>"}</article></section>`;
}

export function mountStudyPace(container, onSave) {
    const form = container.querySelector("[data-study-goals]");
    const status = form.querySelector("[data-goal-status]");
    form.addEventListener("submit", async event => {
        event.preventDefault();
        const data = new FormData(form);
        const button = form.querySelector("button");
        button.disabled = true;
        try {
            await saveStudyGoals({ daily: Number(data.get("daily")), weekly: Number(data.get("weekly")),
                short: Number(data.get("short")), days: data.getAll("days").map(Number) });
            if (form.isConnected) await onSave();
        } catch (error) {
            if (form.isConnected) status.textContent = error instanceof RangeError
                ? error.message : "Goals could not be saved. Try again.";
        } finally {
            button.disabled = false;
        }
    });
}
