/* ========================================
   MANDARIN LAB — LOCAL DATABASE
   ======================================== */

const DB_NAME = "MandarinLab";
export const DB_VERSION = 3;
export const DB_STORES = Object.freeze([
    "packs", "vocabulary", "lessons", "grammar", "sentences",
    "progress", "reviews", "attempts", "settings", "study"
]);

let databasePromise = null;


/* ========================================
   DATABASE INITIALIZATION
   ======================================== */

export function openDatabase() {
    if (databasePromise) {
        return databasePromise;
    }

    databasePromise = new Promise((resolve, reject) => {
        const request = indexedDB.open(
            DB_NAME,
            DB_VERSION
        );

        request.onupgradeneeded = event => {
            const db = event.target.result;

            for (const name of DB_STORES) {
                if (!db.objectStoreNames.contains(name)) {
                    db.createObjectStore(name, {
                        keyPath: "id"
                    });
                }
            }
        };

        request.onsuccess = () => {
            const db = request.result;

            db.onversionchange = () => {
                db.close();
                databasePromise = null;
            };

            resolve(db);
        };

        request.onblocked = () => {
            console.warn(
                "Database upgrade blocked. Close other Mandarin Lab tabs."
            );
        };

        request.onerror = () => {
            reject(request.error);
        };
    }).catch(error => {
        databasePromise = null;
        throw error;
    });

    return databasePromise;
}


/* ========================================
   DATABASE OPERATIONS
   ======================================== */

export async function getRecord(storeName, id) {
    const db = await openDatabase();

    return new Promise((resolve, reject) => {
        const transaction = db.transaction(
            storeName,
            "readonly"
        );

        const request = transaction
            .objectStore(storeName)
            .get(id);

        request.onsuccess = () => {
            resolve(request.result);
        };

        request.onerror = () => {
            reject(request.error);
        };
    });
}


export async function getAllRecords(storeName) {
    const db = await openDatabase();

    return new Promise((resolve, reject) => {
        const transaction = db.transaction(
            storeName,
            "readonly"
        );

        const request = transaction
            .objectStore(storeName)
            .getAll();

        request.onsuccess = () => {
            resolve(request.result);
        };

        request.onerror = () => {
            reject(request.error);
        };
    });
}


export async function saveRecord(storeName, record) {
    return saveRecords(storeName, [record]);
}


export async function saveRecords(storeName, records) {
    const db = await openDatabase();

    return new Promise((resolve, reject) => {
        const transaction = db.transaction(
            storeName,
            "readwrite"
        );

        const store = transaction.objectStore(storeName);

        transaction.oncomplete = () => {
            resolve(records.length);
        };

        transaction.onerror = () => {
            reject(transaction.error);
        };

        transaction.onabort = () => {
            reject(transaction.error);
        };

        try {
            for (const record of records) {
                store.put(record);
            }
        } catch (error) {
            transaction.abort();
            reject(error);
        }
    });
}


export async function deleteRecord(storeName, id) {
    const db = await openDatabase();

    return new Promise((resolve, reject) => {
        const transaction = db.transaction(
            storeName,
            "readwrite"
        );

        transaction.objectStore(storeName).delete(id);

        transaction.oncomplete = () => {
            resolve();
        };

        transaction.onerror = () => {
            reject(transaction.error);
        };

        transaction.onabort = () => {
            reject(transaction.error);
        };
    });
}
