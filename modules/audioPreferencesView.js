import { getMandarinVoices, speakMandarin, stopSpeaking } from "./audio.js";
import { AUDIO_DEFAULTS, chooseVoice, getAudioPreferences, saveAudioPreferences, voiceIdentity, voiceRegion } from "./audioPreferences.js";
import { escapeHTML } from "./lessonStages.js";

const samples = { single: "妈", pair: "明天", sentence: "我喜欢喝茶。" };
const key = voice => JSON.stringify(voiceIdentity(voice));

export function renderAudioPreferences() {
    return `<section class="page settings-page"><header class="page-heading"><h2>Audio preferences</h2>
        <p>Choose the Mandarin voice and pace used by the app.</p><button class="button button-outline" data-go="more">Back to More</button></header>
        <article class="card">
            <label>Mandarin voice <select data-audio-voice></select></label>
            <p class="muted" data-voice-info></p>
            <label>Speech rate <output data-rate-value></output><input data-audio-rate type="range" min="0.5" max="1.25" step="0.05"></label>
            <label>Pitch <output data-pitch-value></output><input data-audio-pitch type="range" min="0.75" max="1.25" step="0.05"></label>
            <p class="muted">Scored listening uses the selected voice with fixed normal and slow rates and default pitch. The device’s local-service label does not confirm offline playback.</p>
            <div class="phonetics-actions"><button class="button button-primary" data-audio-action="save">Save preferences</button>
                <button class="button button-outline" data-audio-action="reset">Reset to defaults</button></div>
            <h3>Preview</h3><div class="phonetics-actions">
                <button class="button button-outline" data-audio-sample="single">Syllable · mā</button>
                <button class="button button-outline" data-audio-sample="pair">Tone pair · míngtiān</button>
                <button class="button button-outline" data-audio-sample="sentence">Sentence · 我喜欢喝茶</button>
            </div><p role="status" data-audio-status></p>
        </article></section>`;
}

export function mountAudioPreferences(container) {
    const page = container.querySelector(".settings-page");
    const select = page.querySelector("[data-audio-voice]");
    const rate = page.querySelector("[data-audio-rate]");
    const pitch = page.querySelector("[data-audio-pitch]");
    const status = page.querySelector("[data-audio-status]");
    const speech = window.speechSynthesis;
    let draft = getAudioPreferences();
    let active = true;
    let busy = false;
    let revision = 0;

    function updateVoiceList() {
        const voices = [...new Map(getMandarinVoices().map(voice => [key(voice), voice])).values()];
        const preferredKey = draft.voice && key(draft.voice);
        select.innerHTML = '<option value="">Automatic</option>' + voices.map(voice =>
            `<option value="${escapeHTML(key(voice))}">${escapeHTML(voice.name)} · ${voiceRegion(voice.lang)} (${escapeHTML(voice.lang)})</option>`
        ).join("");
        if (preferredKey && !voices.some(voice => key(voice) === preferredKey)) {
            select.add(new Option(`${draft.voice.name} · unavailable on this device`, preferredKey));
        }
        select.value = preferredKey ?? "";
        const { voice, fallback } = chooseVoice(voices, draft.voice, navigator.onLine);
        page.querySelector("[data-voice-info]").textContent = voice
            ? `${fallback ? "Using fallback · " : ""}${voice.name} · ${voiceRegion(voice.lang)} · ${
                voice.localService === true ? "Device reports local service" :
                    voice.localService === false ? "Device reports non-local service" : "Local-service status unavailable"}`
            : speech ? "Waiting for a Mandarin voice from this device. Download or enable a voice in system settings if needed."
                : "Speech synthesis is unavailable in this browser.";
    }

    function updateControls() {
        updateVoiceList();
        rate.value = draft.rate;
        pitch.value = draft.pitch;
        page.querySelector("[data-rate-value]").value = draft.rate.toFixed(2);
        page.querySelector("[data-pitch-value]").value = draft.pitch.toFixed(2);
    }
    updateControls();
    speech?.addEventListener?.("voiceschanged", updateVoiceList);
    window.addEventListener("online", updateVoiceList);
    window.addEventListener("offline", updateVoiceList);
    page.addEventListener("input", event => {
        if (busy) return;
        if (event.target === select) draft = { ...draft, voice: select.value ? JSON.parse(select.value) : null };
        if (event.target === rate || event.target === pitch) draft = { ...draft, rate: Number(rate.value), pitch: Number(pitch.value) };
        updateControls();
    });
    page.addEventListener("click", async event => {
        const button = event.target.closest("[data-audio-action], [data-audio-sample]");
        if (!button || busy) return;
        const request = ++revision;
        if (button.dataset.audioSample) {
            status.textContent = "Playing preview…";
            try {
                const completed = await speakMandarin(samples[button.dataset.audioSample], { preferences: draft });
                if (active && request === revision) status.textContent = completed ? "Preview complete." : "Preview interrupted.";
            } catch (error) {
                if (active && request === revision) status.textContent = error.message;
            }
            return;
        }
        busy = true;
        const controls = [...page.querySelectorAll("input, select, [data-audio-action], [data-audio-sample]")];
        controls.forEach(control => { control.disabled = true; });
        try {
            draft = await saveAudioPreferences(button.dataset.audioAction === "reset" ? AUDIO_DEFAULTS : draft);
            if (active) {
                updateControls();
                status.textContent = "Audio preferences saved.";
            }
        } catch {
            if (active) status.textContent = "Could not save audio preferences. Try again.";
        } finally {
            busy = false;
            controls.forEach(control => { control.disabled = false; });
        }
    });
    return () => {
        active = false;
        speech?.removeEventListener?.("voiceschanged", updateVoiceList);
        window.removeEventListener("online", updateVoiceList);
        window.removeEventListener("offline", updateVoiceList);
        stopSpeaking();
    };
}
