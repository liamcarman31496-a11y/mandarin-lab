import { getRecord, saveRecord } from "./database.js";

export const AUDIO_DEFAULTS = Object.freeze({ voice: null, rate: 0.75, pitch: 1 });
const key = "audio-preferences";
let current = AUDIO_DEFAULTS;

export function validAudioPreferences(value) {
    return value && Number.isFinite(value.rate) && value.rate >= 0.5 && value.rate <= 1.25 &&
        Number.isFinite(value.pitch) && value.pitch >= 0.75 && value.pitch <= 1.25 &&
        (value.voice === null || (value.voice && ["uri", "name", "lang"].every(field =>
            typeof value.voice[field] === "string") && value.voice.name && voiceRegion(value.voice.lang)));
}

export function voiceRegion(language = "") {
    if (typeof language !== "string") return null;
    const tag = language.replaceAll("_", "-").toLowerCase();
    if (/^(?:zh|cmn)(?:-hans)?-(cn|sg)$/.test(tag) || /^(?:zh|cmn)-hans$/.test(tag)) {
        return tag.endsWith("-sg") ? "Mandarin · Singapore" : "Mainland Mandarin";
    }
    if (/^(?:zh|cmn)(?:-hant)?-tw$/.test(tag)) return "Taiwanese Mandarin";
    if (/^(?:zh|cmn)(?:-hant)?$/.test(tag) || /^cmn-/.test(tag)) return "Mandarin · region unspecified";
    return null;
}

export function voiceIdentity(voice) {
    return { uri: voice.voiceURI ?? voice.uri ?? "", name: voice.name, lang: voice.lang };
}

export function chooseVoice(voices, preferred, online = true, overrideName = null) {
    const available = voices.filter(voice => voiceRegion(voice.lang) && (online || voice.localService === true));
    const match = overrideName ? available.find(voice => voice.name === overrideName)
        : preferred && (available.find(voice => preferred.uri && voice.voiceURI === preferred.uri &&
            voice.lang.toLowerCase() === preferred.lang.toLowerCase()) ??
            available.find(voice => voice.name === preferred.name && voice.lang.toLowerCase() === preferred.lang.toLowerCase()));
    const local = available.filter(voice => voiceRegion(voice.lang) === "Mainland Mandarin");
    const automatic = local.length ? local : available;
    return {
        voice: match || automatic.find(voice => voice.name.includes("Google")) ||
            automatic.find(voice => voice.name === "Tingting") ||
            automatic.find(voice => voice.localService === true) || automatic[0] || null,
        fallback: Boolean(!match && (overrideName || preferred))
    };
}

export const getAudioPreferences = () => current;

export async function loadAudioPreferences() {
    const record = await getRecord("settings", key);
    if (validAudioPreferences(record)) current = { voice: record.voice, rate: record.rate, pitch: record.pitch };
    else current = AUDIO_DEFAULTS;
    return current;
}

export async function saveAudioPreferences(next) {
    if (!validAudioPreferences(next)) throw new Error("Invalid audio preferences.");
    const record = { id: key, voice: next.voice, rate: next.rate, pitch: next.pitch };
    await saveRecord("settings", record);
    current = { voice: record.voice, rate: record.rate, pitch: record.pitch };
    return current;
}
