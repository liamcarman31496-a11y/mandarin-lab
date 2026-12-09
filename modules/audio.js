/* ========================================
   MANDARIN LAB — AUDIO ENGINE
   ======================================== */

import { chooseVoice, getAudioPreferences, voiceIdentity, voiceRegion } from "./audioPreferences.js";

export function audioSupported() {
    return (
        "speechSynthesis" in window &&
        "SpeechSynthesisUtterance" in window
    );
}


export function getMandarinVoices() {
    if (!audioSupported()) {
        return [];
    }

    return window.speechSynthesis
        .getVoices()
        .filter(voice =>
            voiceRegion(voice.lang)
        );
}


export function getPreferredVoice(voiceName = null) {
    return chooseVoice(getMandarinVoices(), getAudioPreferences().voice, navigator.onLine, voiceName).voice;
}


let settleActiveSpeech;

export function stopSpeaking() {
    settleActiveSpeech?.(false);
    if (audioSupported()) {
        window.speechSynthesis.cancel();
    }
}


export function speakMandarin(text, options = {}) {
    if (!audioSupported()) {
        return Promise.reject(
            new Error("Speech synthesis is unavailable.")
        );
    }

    if (typeof text !== "string" || !text.trim()) {
        return Promise.reject(
            new Error("No text provided for playback.")
        );
    }

    const preference = options.preferences ?? getAudioPreferences();
    const { voice, fallback } = chooseVoice(getMandarinVoices(), preference.voice, navigator.onLine, options.voiceName);
    const configuration = voice && {
        ...voiceIdentity(voice), localService: typeof voice.localService === "boolean" ? voice.localService : null,
        rate: options.rate ?? preference.rate, pitch: options.pitch ?? preference.pitch, fallback
    };

    if (!voice) {
        return Promise.reject(
            new Error("No Mandarin voice is available. Try again after your device loads its voices.")
        );
    }

    stopSpeaking();

    return new Promise((resolve, reject) => {
        const utterance = new SpeechSynthesisUtterance(text);

        utterance.lang = voice.lang;
        utterance.voice = voice;
        utterance.rate = configuration.rate;
        utterance.pitch = configuration.pitch;
        utterance.volume = options.volume ?? 1;

        let settled = false;
        function finish(completed, error) {
            if (settled) return;
            settled = true;
            if (settleActiveSpeech === finish) settleActiveSpeech = null;
            if (error) reject(error);
            else resolve(completed);
        }

        settleActiveSpeech = finish;
        utterance.onend = () => finish(true);
        utterance.onerror = event => {
            if (["interrupted", "canceled"].includes(event.error)) finish(false);
            else finish(false, new Error(event.error));
        };
        try {
            options.onConfiguration?.(configuration);
            window.speechSynthesis.speak(utterance);
        } catch (error) {
            finish(false, error);
        }
    });
}
