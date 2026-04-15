// js/main.js
import { NT, TORD, langs, projects } from './data.js';
import { pillHtml, relCard, statusBadge } from './utils.js';

// ── Script data normalisation ─────────────────────────────────────────────
//
// `chars` in a language file can be either:
//   string[]                  — legacy / not yet annotated
//   { char, refs, note? }[]   — rich format with per-character references
//
// normalizeScript() converts both shapes so the renderer never branches on type.

function normalizeScript(sc) {
    return {
        name:  sc.name,
        dir:   sc.dir  || 'ltr',
        note:  sc.note || null,
        refs:  sc.refs || [],
        chars: (sc.chars || []).map(c =>
            typeof c === 'string'
                ? { char: c, refs: [], note: null }
                : { char: c.char, refs: c.refs || [], note: c.note || null }
        ),
    };
}

// ── Safe payload encoding ─────────────────────────────────────────────────
//
// Payloads are stored in data-* attributes via encodeURIComponent so that
// single quotes inside string values (e.g. note text) never break the HTML
// attribute. Handlers in app.js decode with decodeURIComponent + JSON.parse.

function encodePayload(obj) {
    return encodeURIComponent(JSON.stringify(obj));
}

// ── Character tile renderer ───────────────────────────────────────────────

function charTileHtml(c, scriptName) {
    const hasRefs = c.refs.length > 0;
    const dot     = hasRefs
        ? `<span style="position:absolute;top:3px;right:3px;width:5px;height:5px;
                        border-radius:50%;background:#1D9E75;pointer-events:none"></span>`
        : '';
    const title   = `${c.char}${hasRefs
        ? ` — ${c.refs.length} ref${c.refs.length !== 1 ? 's' : ''}`
        : ' — no refs'}`;
    const payload = encodePayload({ char: c.char, refs: c.refs, note: c.note });

    return `<button class="ch"
                style="position:relative;cursor:pointer"
                title="${title}"
                data-char="${c.char}"
                data-script-name="${scriptName}"
                data-payload="${payload}"
                onclick="handleCharClick(this)">
                ${c.char}${dot}
            </button>`;
}

// ── Script header renderer ────────────────────────────────────────────────

function scriptBlockHtml(sc) {
    const refBadge = sc.refs.length > 0
        ? `<span class="prefs" style="margin-left:6px">${sc.refs.length}</span>` : '';
    const dirBadge = sc.dir === 'rtl'
        ? `<span class="badge" style="background:#f1efe8;color:#666;font-size:10px;margin-left:6px">RTL</span>`
        : '';
    const payload = encodePayload({ name: sc.name, dir: sc.dir, note: sc.note, refs: sc.refs });

    return `<div style="margin-bottom:18px">
        <button class="script-hdr"
                style="display:inline-flex;align-items:center;border:none;background:none;
                       font-size:13px;font-weight:500;cursor:pointer;padding:0;
                       font-family:inherit;color:inherit;margin-bottom:8px"
                data-script-name="${sc.name}"
                data-payload="${payload}"
                onclick="handleScriptClick(this)">
            ${sc.name}${dirBadge}${refBadge}
        </button>
        <div class="cgrid">
            ${sc.chars.map(c => charTileHtml(c, sc.name)).join('')}
        </div>
    </div>`;
}

// ── Main builder ──────────────────────────────────────────────────────────

export function buildMain() {
    const l = langs[window.cur];
    if (!l) return;

    // ── Defensive field defaults ──────────────────────────────────────────
    // Every array field that buildMain accesses is defaulted to [] here.
    // This means a language file with missing fields renders gracefully
    // (showing empty sections) rather than crashing with a TypeError.
    const speakers        = l.speakers        || [];
    const altNames        = l.altNames        || [];
    const family          = l.family          || [];
    const dialects        = l.dialects        || [];
    const siblings        = l.siblings        || [];
    const scripts         = l.scripts         || [];
    const vocab           = l.vocab           || [];
    const factoids        = l.factoids        || [];
    const relatedProjects = l.relatedProjects || [];
    const features        = l.features        || {};

    const maxSpeakers   = speakers.length > 0 ? Math.max(...speakers.map(s => s.count)) : 1;
    const totalSpeakers = speakers.reduce((sum, s) => sum + s.count, 0);

    // Breadcrumb
    const crumbs = [...family, l.name].map((seg, i, arr) =>
        i < arr.length - 1
            ? `<span>${seg}</span><span style="color:#ccc;margin:0 3px">›</span>`
            : `<span>${seg}</span>`
    ).join('');

    // Related varieties
    const rels = [];
    if (l.macroLanguage && langs[l.macroLanguage]) rels.push(relCard(l.macroLanguage, 'Parent variety'));
    dialects.forEach(d => { if (langs[d]) rels.push(relCard(d, 'Dialect')); });
    siblings.forEach(s => { if (langs[s]) rels.push(relCard(s, 'Sibling variety')); });

    const relatedHtml = rels.length ? `
        <div class="sec">
            <div class="sec-t">Related varieties</div>
            <div class="rel-grid">${rels.join('')}</div>
        </div>` : '';

    // Names & Designations
    const usedTypes = TORD.filter(t => altNames.some(n => n.type === t));
    const namesHtml = `
        <div class="sec" style="margin-bottom:0">
            <div class="sec-t">Names &amp; designations</div>
            ${usedTypes.length > 0 ? `
            <div class="name-legend">
                ${usedTypes.map(t => `
                    <div class="nleg">
                        <span class="nleg-dot" style="background:${NT[t].col}"></span>${NT[t].label}
                    </div>`).join('')}
            </div>
            ${usedTypes.map(t => `
                <div class="ngroup">
                    <div class="ngroup-lbl" style="border-left-color:${NT[t].col};color:${NT[t].col}">
                        ${NT[t].label}
                    </div>
                    <div class="npills">
                        ${altNames.filter(n => n.type === t).map(n => pillHtml(n)).join('')}
                    </div>
                </div>`).join('')}
            ` : '<p class="empty">No name data recorded yet.</p>'}
        </div>`;

    // Map placeholder — populated by language_map.js after buildMain() returns
    const mapHtml = `
        <div class="sec" style="margin-bottom:0">
            <div class="sec-t">Geographic distribution</div>
            <div id="lang-map" style="height:280px;border-radius:8px;border:1px solid rgba(0,0,0,.1);overflow:hidden;background:#f0ede8"></div>
            <div id="lang-map-legend"></div>
        </div>`;

    // Two-column top grid (names | map)
    const topGridHtml = `
        <div class="top-grid" style="display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-bottom:24px;align-items:start">
            <div>${namesHtml}</div>
            <div>${mapHtml}</div>
        </div>`;

    // Writing Systems
    const normalizedScripts = scripts.map(normalizeScript);
    const scriptsHtml = normalizedScripts.length ? `
        <div class="sec">
            <div class="sec-t">Writing systems</div>
            <div style="font-size:11px;color:#aaa;margin-bottom:12px;line-height:1.5">
                Script names and character tiles are clickable.
                A <span style="display:inline-block;width:6px;height:6px;border-radius:50%;
                               background:#1D9E75;vertical-align:middle;margin:0 2px"></span>
                dot indicates an entry with recorded source references.
            </div>
            ${normalizedScripts.map(sc => scriptBlockHtml(sc)).join('')}
        </div>` : '';

    // Typological Features
    const featuresHtml = Object.keys(features).length ? `
        <div class="sec">
            <div class="sec-t">Typological features</div>
            <div class="fgrid">
                ${Object.entries(features).map(([k, v]) => `
                    <div class="fitem">
                        <div class="flbl">${k}</div>
                        <div style="font-size:13px;font-weight:500">${v}</div>
                    </div>`).join('')}
            </div>
        </div>` : '';

    // Word List
    const vocabHtml = vocab.length ? `
        <div class="sec">
            <div class="sec-t">Word list</div>
            <table class="vtbl">
                <thead><tr><th>Gloss</th><th>Form</th><th>IPA</th></tr></thead>
                <tbody>
                    ${vocab.map(v => `
                        <tr>
                            <td>${v.gloss}</td>
                            <td style="font-weight:500">${v.form}</td>
                            <td style="font-family:monospace;color:#666">[${v.ipa}]</td>
                        </tr>`).join('')}
                </tbody>
            </table>
        </div>` : '';

    // Factoids
    const factoidsHtml = factoids.length ? `
        <div class="sec">
            <div class="sec-t">Notes &amp; factoids</div>
            ${factoids.map(f => `
                <div class="fact">
                    ${f.text}
                    ${f.src ? `<div class="fact-src">— ${f.src}</div>` : ''}
                </div>`).join('')}
        </div>` : '';

    // Research Projects
    const projectsHtml = `
        <div class="sec">
            <div class="sec-t">Research projects</div>
            ${relatedProjects.length
                ? relatedProjects.map(pid => {
                    const p = projects[pid];
                    if (!p) return `<p class="empty">Unknown project: ${pid}</p>`;
                    return `
                        <div class="pcard">
                            <div>
                                <div style="font-size:13px;font-weight:500">${p.name}</div>
                                <div style="font-size:12px;color:#666">${p.role}</div>
                            </div>
                            <span class="badge" style="background:#e6f1fb;color:#0C447C;cursor:pointer">→</span>
                        </div>`;
                }).join('')
                : '<p class="empty">No linked projects.</p>'}
        </div>`;

    // Speaker Distribution
    const speakersHtml = speakers.length ? `
        <div class="sec">
            <div class="sec-t">Speaker distribution</div>
            ${speakers.map(s => `
                <div class="sprow">
                    <span style="min-width:160px;color:#666;font-size:13px">${s.region}</span>
                    <div class="spbg">
                        <div class="spbar" style="width:${Math.round(s.count / maxSpeakers * 100)}%"></div>
                    </div>
                    <span style="min-width:60px;text-align:right;font-size:13px">
                        ${s.count >= 1_000_000
                            ? (s.count / 1_000_000).toFixed(1) + 'M'
                            : (s.count / 1_000).toFixed(0) + 'K'}
                    </span>
                </div>`).join('')}
        </div>` : '';

    // Final Assembly
    document.getElementById('main').innerHTML = `
        <div style="margin-bottom:20px">
            <div style="font-size:24px;font-weight:500">${l.name || '(unnamed)'}</div>
            <div style="display:flex;flex-wrap:wrap;gap:7px;margin-top:9px">
                ${l.type
                    ? `<span class="badge" style="background:#f1efe8;color:#555">${l.type}</span>`
                    : ''}
                ${l.iso
                    ? `<span class="badge" style="background:#e6f1fb;color:#0C447C">ISO ${l.iso}</span>`
                    : '<span class="badge" style="background:#f1efe8;color:#888">no ISO code</span>'}
                ${l.glottocode
                    ? `<span class="badge" style="background:#eeedfe;color:#3C3289">Glottolog ${l.glottocode}</span>`
                    : ''}
                ${statusBadge(l.status)}
                ${totalSpeakers > 0 ? `
                    <span class="badge" style="background:#f1efe8;color:#555">
                        ${(totalSpeakers / 1_000_000).toFixed(1)}M speakers (est.)
                    </span>` : ''}
            </div>
        </div>

        ${topGridHtml}

        <div class="sec">
            <div class="sec-t">Language family</div>
            <div class="crumb">${crumbs}</div>
        </div>

        ${relatedHtml}
        ${speakersHtml}
        ${scriptsHtml}
        ${featuresHtml}
        ${vocabHtml}
        ${factoidsHtml}
        ${projectsHtml}`;
}
