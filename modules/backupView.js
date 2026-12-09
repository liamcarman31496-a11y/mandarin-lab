import { exportLearningData, parseBackupFile, replaceLearningData } from "./learningBackup.js";
import { escapeHTML } from "./lessonStages.js";

const escape = escapeHTML;
const storeNames = {
    study: "Days with measured study time",
    packs: "Content packs", vocabulary: "Vocabulary", lessons: "Lessons", grammar: "Grammar",
    sentences: "Sentences", progress: "Progress records", reviews: "Review records",
    attempts: "Learning attempts", settings: "Settings"
};

export function renderBackup() {
    return `<section class="page backup-page">
        <header class="page-heading"><h2>Learning data backup</h2>
            <p>Move your learning data to another device or keep a recovery copy. The JSON includes study history, responses, settings, and installed lesson content.</p>
            <button class="button button-outline" data-go="more">Back to More</button>
        </header>
        <article class="card"><h3>Export</h3>
            <p class="muted">Save the file in Files or another private location. Application source files are managed separately.</p>
            <button class="button button-primary" data-backup-action="export">Prepare backup</button>
            <div data-backup-downloads></div>
        </article>
        <article class="card"><h3>Restore or transfer</h3>
            <label>Choose a Mandarin Lab JSON backup
                <input type="file" data-backup-input accept=".json,application/json">
            </label>
            <div data-backup-preview></div>
        </article>
        <p role="status" data-backup-status></p>
    </section>`;
}

export function mountBackup(container, lockNavigation) {
    const page = container.querySelector(".backup-page");
    const previewHost = page.querySelector("[data-backup-preview]");
    const downloads = page.querySelector("[data-backup-downloads]");
    const input = page.querySelector("[data-backup-input]");
    const status = page.querySelector("[data-backup-status]");
    const exportButton = page.querySelector("[data-backup-action=export]");
    const urls = [];
    let candidate;
    let request = 0;
    let active = true;
    let busy = false;
    let shareFile;
    let restored = false;

    function downloadLink(payload, title, suffix = "") {
        const fileName = `mandarin-lab-${payload.exportedAt.slice(0, 10)}${suffix}.json`;
        const file = new File([JSON.stringify(payload, null, 2)], fileName, { type: "application/json" });
        const url = URL.createObjectURL(file);
        urls.push(url);
        shareFile = file;
        return `<div class="phonetics-actions">
            <a class="button button-outline" href="${url}" download="${fileName}">${title}</a>
            ${navigator.canShare?.({ files: [file] }) ? '<button class="button button-outline" data-backup-action="share">Share or save to Files</button>' : ""}
        </div>`;
    }

    function showPreview(preview) {
        previewHost.innerHTML = `<h4>Backup ready to inspect</h4>
            <p>Exported ${escape(new Date(preview.exportedAt).toLocaleString())}</p>
            <dl class="backup-counts">${Object.entries(preview.counts).map(([name, amount]) =>
                `<div><dt>${storeNames[name]}</dt><dd>${amount}</dd></div>`).join("")}</dl>
            <p>Content packs · ${preview.packs.length ? preview.packs.map(pack =>
                `${escape(pack.title)} v${pack.version}`).join(", ") : "None"}</p>
            ${preview.warnings.legacyReviewStates ? `<p>${preview.warnings.legacyReviewStates} legacy review states lack an FSRS card. They will be preserved and may require a separate scheduler migration.</p>` : ""}
            <p>Restoring replaces all learning data at this address. Exit other Mandarin Lab tabs or Home Screen windows and save a backup of this device first.</p>
            <label class="backup-confirm"><input type="checkbox" data-backup-confirm> Replace all learning data with this file</label>
            <button class="button button-primary" data-backup-action="restore" disabled>Restore backup</button>`;
    }

    input.addEventListener("change", async () => {
        const file = input.files[0];
        const revision = ++request;
        candidate = null;
        previewHost.replaceChildren();
        if (!file) return;
        status.textContent = "Checking the entire backup…";
        try {
            const checked = await parseBackupFile(file);
            if (!active || revision !== request) return;
            candidate = checked.backup;
            showPreview(checked.preview);
            status.textContent = "Backup validated. Review the contents before restoring.";
        } catch (error) {
            if (active && revision === request) status.textContent = error.message;
        }
    });

    previewHost.addEventListener("change", event => {
        if (event.target.matches("[data-backup-confirm]")) {
            previewHost.querySelector("[data-backup-action=restore]").disabled = !event.target.checked || busy;
        }
    });

    page.addEventListener("click", async event => {
        const control = event.target.closest("[data-backup-action]");
        if (!control || busy) return;
        const action = control.dataset.backupAction;
        if (action === "reload") return location.reload();
        if (action === "share") {
            try {
                await navigator.share({ files: [shareFile], title: "Mandarin Lab backup" });
            } catch (error) {
                if (active && error.name !== "AbortError") status.textContent = "Sharing failed. Use the download link.";
            }
        } else if (action === "export") {
            exportButton.disabled = true;
            status.textContent = "Preparing a backup…";
            try {
                const payload = await exportLearningData();
                if (!active) return;
                downloads.innerHTML = downloadLink(payload, "Download JSON backup");
                status.textContent = "Backup ready to save.";
            } catch (error) {
                if (active) status.textContent = error.message;
            } finally {
                exportButton.disabled = false;
            }
        } else if (action === "restore" && candidate && !restored &&
            previewHost.querySelector("[data-backup-confirm]")?.checked) {
            busy = true;
            lockNavigation(true);
            control.disabled = true;
            input.disabled = true;
            exportButton.disabled = true;
            status.textContent = "Restoring learning data…";
            try {
                const previous = await replaceLearningData(candidate);
                restored = true;
                previewHost.innerHTML = `<p>Learning data restored. Save the automatic backup of the previous data before leaving this page.</p>
                    <button class="button button-primary" data-backup-action="reload">Reload with restored data</button>`;
                previewHost.querySelector("button").focus();
                try {
                    downloads.innerHTML = downloadLink(previous, "Download pre-restore backup", "-pre-restore");
                    status.textContent = "Restore complete.";
                } catch {
                    status.textContent = "Restore complete. The browser could not prepare the pre-restore download.";
                }
            } catch (error) {
                status.textContent = restored ? "Learning data was restored."
                    : `Restore failed. Your previous data is intact. ${error.message}`;
                if (!restored) {
                    control.disabled = !previewHost.querySelector("[data-backup-confirm]").checked;
                    input.disabled = false;
                }
            } finally {
                exportButton.disabled = false;
                busy = false;
                lockNavigation(false);
            }
        }
    });

    return () => {
        active = false;
        // Let downloads already handed to the browser complete after navigation.
        setTimeout(() => urls.forEach(url => URL.revokeObjectURL(url)), 60_000);
    };
}
