import { APP_VERSION } from "./appVersion.js";
import { stopSpeaking } from "./audio.js";

let registration;
let offlineState;
let workerState = "preparing";
let statusRequest = 0;
const subscribers = new Set();

function notify() {
    const worker = navigator.serviceWorker;
    const status = {
        version: APP_VERSION,
        connected: navigator.onLine,
        state: registration?.waiting ? "waiting" : workerState,
        ready: Boolean(worker?.controller && offlineState?.ready),
        privateExamples: offlineState?.privateExamples
    };
    for (const callback of subscribers) callback(status);
}

function monitor(worker) {
    if (!worker) return;
    const refresh = () => {
        if (worker.state === "redundant") workerState = "failed";
        else if (worker.state === "installing") workerState = "preparing";
        else if (worker.state === "activated") workerState = "active";
        queryStatus();
    };
    worker.addEventListener("statechange", refresh);
    refresh();
}

function queryStatus() {
    const revision = ++statusRequest;
    const controller = navigator.serviceWorker?.controller;
    notify();
    if (!controller) return;
    const channel = new MessageChannel();
    const timeout = setTimeout(() => channel.port1.close(), 3000);
    channel.port1.onmessage = event => {
        clearTimeout(timeout);
        channel.port1.close();
        if (revision !== statusRequest) return;
        offlineState = event.data;
        if (workerState !== "failed") workerState = "active";
        notify();
    };
    controller.postMessage("offline-status", [channel.port2]);
}

export async function checkForAppUpdate() {
    if (!registration) return false;
    try {
        await registration.update();
        queryStatus();
        return true;
    } catch {
        return false;
    }
}

export function subscribePwa(callback) {
    subscribers.add(callback);
    notify();
    return () => subscribers.delete(callback);
}

export function initializeMobileShell() {
    const display = matchMedia("(display-mode: standalone)");
    const standalone = () => document.documentElement.classList.toggle("is-standalone", display.matches || navigator.standalone === true);
    standalone();
    display.addEventListener?.("change", standalone);

    const viewport = window.visualViewport;
    function adjustViewport() {
        const field = document.activeElement;
        const editing = field?.matches('textarea, input:not([type]), input[type="text"], input[type="search"], [contenteditable="true"]');
        document.documentElement.classList.toggle("keyboard-open", Boolean(editing && viewport &&
            viewport.scale === 1 && window.innerHeight - viewport.height > 120));
    }
    document.addEventListener("focusin", adjustViewport);
    document.addEventListener("focusout", () => requestAnimationFrame(adjustViewport));
    viewport?.addEventListener("resize", adjustViewport);
    document.addEventListener("visibilitychange", () => {
        if (document.hidden) stopSpeaking();
        else {
            adjustViewport();
            queryStatus();
        }
    });
    window.addEventListener("online", queryStatus);
    window.addEventListener("offline", queryStatus);
    if (!window.isSecureContext || !navigator.serviceWorker) {
        workerState = "unavailable";
        notify();
        return;
    }
    navigator.serviceWorker.addEventListener("controllerchange", queryStatus);
    navigator.serviceWorker.register("./sw.js", { scope: "./", updateViaCache: "none" })
        .then(result => {
            registration = result;
            result.addEventListener("updatefound", () => monitor(result.installing));
            monitor(result.installing ?? result.waiting ?? result.active);
        })
        .catch(() => {
            workerState = "unavailable";
            queryStatus();
        });
}
