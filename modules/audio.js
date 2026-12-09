/* ========================================
   MANDARIN LAB — AUDIO ENGINE
   ======================================== */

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
            /^zh(?:-|_|$)/i.test(voice.lang)
        );
}


export function getPreferredVoice(voiceName = null) {
    const voices = getMandarinVoices().filter(
        voice => /^(zh-CN|zh-Hans(?:-CN)?)$/i.test(voice.lang)
    );

    const available = voices.filter(
        voice => navigator.onLine || voice.localService
    );

    return (
        available.find(voice =>
            voice.name === voiceName
        ) ||
        available.find(voice =>
            voice.name.includes("Google")
        ) ||
        available.find(voice =>
            voice.name === "Tingting"
        ) ||
        available.find(voice =>
            voice.localService
        ) ||
        available[0] ||
        null
    );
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

    const voice = getPreferredVoice(options.voiceName);

    if (!voice) {
        return Promise.reject(
            new Error("No mainland Mandarin voice available.")
        );
    }

    stopSpeaking();

    return new Promise((resolve, reject) => {
        const utterance = new SpeechSynthesisUtterance(text);

        utterance.lang = "zh-CN";
        utterance.voice = voice;
        utterance.rate = options.rate ?? 0.75;
        utterance.pitch = 1;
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
            window.speechSynthesis.speak(utterance);
        } catch (error) {
            finish(false, error);
        }
    });
}
