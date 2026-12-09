import { speakMandarin, stopSpeaking } from "./audio.js";

export function createListeningPlayer({
    speak = speakMandarin, stopSpeech = stopSpeaking, makeAudio = url => new Audio(url)
} = {}) {
    let cancelRecording = null;
    let generation = 0;

    function stop() {
        generation++;
        stopSpeech();
        cancelRecording?.();
    }

    async function play(source, speed = "normal", onConfiguration) {
        stop();
        const request = generation;
        try {
            if (source.kind === "tts") {
                const completed = await speak(source.text, { voiceName: source.voiceName, rate: speed === "slow" ? 0.55 : 0.75, pitch: 1, onConfiguration });
                if (completed === false) return false;
            } else if (source.kind === "recorded") {
                const audio = makeAudio(source.url);
                audio.playbackRate = speed === "slow" ? 0.75 : 1;
                await new Promise((resolve, reject) => {
                    function finish(error) {
                        audio.onended = null;
                        audio.onerror = null;
                        cancelRecording = null;
                        if (error) reject(error);
                        else resolve();
                    }
                    cancelRecording = () => {
                        audio.pause();
                        finish();
                    };
                    audio.onended = () => finish();
                    audio.onerror = () => finish(new Error("Recording could not be played."));
                    Promise.resolve().then(() => {
                        if (request === generation) return audio.play();
                    }).catch(error => {
                        if (request === generation) finish(error);
                    });
                });
            } else {
                throw new Error("Unknown audio source.");
            }
            return request === generation;
        } catch (error) {
            if (request === generation) throw error;
            return false;
        }
    }

    return { play, stop };
}
