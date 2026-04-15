// js/app.js
import { loadData, langs }                                    from './data.js';
import { buildSb }                                            from './sidebar.js';
import { buildMain }                                          from './main.js';
import { showPanel, closePanel, showMapFeature, restorePanel,
         showDefaultPanel, showScriptFeature,
         showCharFeature }                                    from './panel.js';
import { initMap }                                            from './language_map.js';

const DEFAULT_LANGUAGE = 'kurdish';

// ── Global functions called from inline onclick handlers ──────────────────
//
// Script/char click handlers use a data-payload attribute carrying a
// URI-encoded JSON string (see encodePayload() in main.js).
// This avoids any quoting issues from apostrophes or special characters
// inside note fields when the payload is embedded in HTML attributes.

window.nav = function (id) {
    if (!langs[id]) return;
    window.cur = id;
    buildSb();
    buildMain();
    initMap(id, langs[id]);   // must run after buildMain() so #lang-map exists
    showDefaultPanel();
};

// Name pill — payload passed directly as a JS object from the onclick string
window.showPanel = function (n) {
    showPanel(n);
};

// Script header — decode URI payload then dispatch
window.handleScriptClick = function (el) {
    const sc = JSON.parse(decodeURIComponent(el.dataset.payload));
    showScriptFeature(sc);
};

// Character tile — decode URI payload then dispatch
window.handleCharClick = function (el) {
    const charObj    = JSON.parse(decodeURIComponent(el.dataset.payload));
    const scriptName = el.dataset.scriptName;
    showCharFeature(charObj, scriptName);
};

// Map hover / feature panel
window.showMapFeature = function (props) {
    showMapFeature(props);
};

// Map mouseout and ✕ in map-feature view
window.restorePanel = function () {
    restorePanel();
};

// ✕ in name / script / char views
window.closePanel = function () {
    closePanel();
};

// ── Initialisation ─────────────────────────────────────────────────────────

async function init() {
    try {
        await loadData();

        window.cur = langs[DEFAULT_LANGUAGE]
            ? DEFAULT_LANGUAGE
            : Object.keys(langs)[0];

        if (!langs[DEFAULT_LANGUAGE]) {
            console.warn(`Language "${DEFAULT_LANGUAGE}" not found. Falling back to first entry.`);
        }

        buildSb();
        buildMain();
        initMap(window.cur, langs[window.cur]);
        showDefaultPanel();

    } catch (err) {
        console.error(err);
        document.getElementById('sb').innerHTML = '';
        document.getElementById('main').innerHTML = `
            <div class="load-error">
                <strong>Data files could not be loaded.</strong><br>
                ${err.message}<br><br>
                <code>fetch()</code> requires a local web server — the <code>file://</code>
                protocol blocks cross-origin requests. Start one in the project root:<br><br>
                <code>python3 -m http.server 8000</code><br><br>
                then open <code>http://localhost:8000/language_info_demo.html</code>.
            </div>`;
    }
}

init();
