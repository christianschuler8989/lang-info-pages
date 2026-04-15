// js/data.js
//
// All mutable data is exported as `let` so modules that import it always read
// the live, post-load value (ES modules share the same binding object).
//
// Language loading strategy
// ─────────────────────────
// 1. Fetch data/info/index.json  — auto-generated list of language IDs.
//    Produced by generate_index.py; never edit it by hand.
// 2. Fetch data/info/<id>.json   — one file per language, in parallel.
// 3. Build the `langs` object keyed by language ID.
//
// To add a new language:
//   a. Create data/info/<new-id>.json
//   b. Run: python3 generate_index.py
//   c. Reload the page — no JS changes needed.

export let NT, TORD, RT, refs, langs, projects;

export async function fetchJSON(path) {
    const res = await fetch(path);
    if (!res.ok) throw new Error(`Could not load <code>${path}</code> — HTTP ${res.status}`);
    return res.json();
}

// ── Language file normalisation ───────────────────────────────────────────
//
// A common mistake when splitting languages.json by hand is saving the file
// with an extra wrapper level, producing:
//   { "kurdish": { "id": "kurdish", "name": "Kurdish", ... } }
// instead of the expected:
//   { "id": "kurdish", "name": "Kurdish", ... }
//
// We detect this by checking whether the loaded object is a single-key object
// whose sole key matches the expected language ID, then unwrap it automatically.
// A console warning is shown so the file can be corrected.

function normaliseLanguageFile(id, raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
        throw new Error(
            `data/info/${id}.json did not parse to a JSON object. ` +
            `Check the file for syntax errors.`
        );
    }

    const keys = Object.keys(raw);

    // Detect the wrapper pattern: single-key object whose key is the language ID
    if (keys.length === 1 && keys[0] === id && typeof raw[id] === 'object') {
        console.warn(
            `[data.js] data/info/${id}.json appears to be wrapped in an extra ` +
            `"${id}" key. Unwrapping automatically. ` +
            `Consider fixing the file so it contains just the language object directly.`
        );
        return raw[id];
    }

    return raw;
}

// ── Required field validation ─────────────────────────────────────────────
//
// After normalisation, validate that the language object has the fields that
// buildMain() will try to access. Missing fields produce a clear console
// warning (not a hard throw) so a partially-populated entry still loads.

const REQUIRED_FIELDS = ['name', 'type', 'speakers', 'altNames', 'scripts',
                         'vocab', 'factoids', 'family'];

function validateLanguage(id, lang) {
    const missing = REQUIRED_FIELDS.filter(f => !(f in lang));
    if (missing.length > 0) {
        console.warn(
            `[data.js] data/info/${id}.json is missing field(s): ${missing.join(', ')}. ` +
            `Some sections of the page may not render correctly.`
        );
    }
}

// ── Main loader ───────────────────────────────────────────────────────────

export async function loadData() {
    // All config files + the language index are fetched in parallel
    const [NT_, TORD_, RT_, refs_, index, projects_] = await Promise.all([
        fetchJSON('data/name_types.json'),
        fetchJSON('data/name_type_order.json'),
        fetchJSON('data/reference_types.json'),
        fetchJSON('data/references.json'),
        fetchJSON('data/info/index.json'),
        fetchJSON('data/projects.json'),
    ]);

    NT       = NT_;
    TORD     = TORD_;
    RT       = RT_;
    refs     = refs_;
    projects = projects_;

    if (!Array.isArray(index) || index.length === 0) {
        throw new Error(
            `data/info/index.json must be a non-empty JSON array of language IDs. ` +
            `Run <code>python3 generate_index.py</code> to regenerate it.`
        );
    }

    // Fetch every language file listed in the index, in parallel
    const langFiles = await Promise.all(
        index.map(id => fetchJSON(`data/info/${id}.json`))
    );

    // Normalise, validate, and register each language
    langs = {};
    index.forEach((id, i) => {
        const normalised = normaliseLanguageFile(id, langFiles[i]);
        validateLanguage(id, normalised);
        langs[id] = normalised;
    });
}
