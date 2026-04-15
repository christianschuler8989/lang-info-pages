// js/panel.js
import { NT, RT, refs } from './data.js';

// ── Restore mechanism ─────────────────────────────────────────────────────
//
// _restoreCallback holds a zero-argument function that re-invokes whatever
// "permanent" panel view was last shown (name pill, script header, char tile).
// Map-hover views (showMapFeature) are ephemeral and do NOT update it, so
// restorePanel() always returns to the last permanent selection.

let _restoreCallback = () => showDefaultPanel();

// ── DOM selection helpers ─────────────────────────────────────────────────

function _clearAllSelections() {
    document.querySelectorAll('.npill.sel, .script-hdr.sel, .ch.sel')
             .forEach(el => el.classList.remove('sel'));
}

function _selectPill(n) {
    _clearAllSelections();
    document.querySelectorAll('.npill').forEach(el => {
        if (el.querySelector('.pname')?.textContent === n.name) el.classList.add('sel');
    });
}

function _selectScriptHdr(scriptName) {
    _clearAllSelections();
    document.querySelectorAll('.script-hdr').forEach(el => {
        if (el.dataset.scriptName === scriptName) el.classList.add('sel');
    });
}

function _selectChar(char, scriptName) {
    _clearAllSelections();
    document.querySelectorAll('.ch').forEach(el => {
        if (el.dataset.char === char && el.dataset.scriptName === scriptName)
            el.classList.add('sel');
    });
}

// ── Shared reference card builder ─────────────────────────────────────────

function _refCard(rid) {
    const r = refs[rid];
    if (!r) return `<div class="rcard" style="color:#aaa;font-size:12px">Unknown ref: ${rid}</div>`;
    const rtype = RT[r.type] || RT['web'];
    return `<div class="rcard">
        <div class="rcard-top">
            <span class="badge" style="font-size:10px;background:${rtype.bg};color:${rtype.tx}">
                ${rtype.label}
            </span>
            <span style="font-size:11px;color:#999">${r.y}</span>
        </div>
        <div style="font-size:13px;font-weight:500;margin-bottom:3px">${r.a}</div>
        <div style="font-size:12px;color:#666;line-height:1.4;margin-bottom:3px">${r.t}</div>
        ${r.url ? `<div style="font-size:11px;color:#1D9E75;word-break:break-all">${r.url}</div>` : ''}
    </div>`;
}

function _refsSection(refIds, emptyMsg) {
    return refIds.length
        ? `<div class="ref-count">${refIds.length} reference${refIds.length !== 1 ? 's' : ''}</div>
           ${refIds.map(_refCard).join('')}`
        : `<div class="ref-count">0 references</div>
           <p class="empty">${emptyMsg}</p>`;
}

// ── Panel rendering helpers ───────────────────────────────────────────────

function _setHead(nameHtml, badgesHtml, closeHandler = 'closePanel()') {
    document.getElementById('ihead').innerHTML = `
        <div class="ihead-top">
            <div class="ihead-name">${nameHtml}</div>
            <button class="iclose" onclick="${closeHandler}" title="Clear selection">✕</button>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:5px">${badgesHtml}</div>`;
}

function _setBody(html) {
    document.getElementById('ibody').innerHTML = html;
}

// ── Public API ────────────────────────────────────────────────────────────

/** Idle state — shown on page load and on language navigation. */
export function showDefaultPanel() {
    _restoreCallback = () => showDefaultPanel();
    _clearAllSelections();
    document.getElementById('ihead').innerHTML = `
        <div style="padding:4px 0 2px">
            <div style="font-size:15px;font-weight:500;color:#999">Details</div>
        </div>`;
    _setBody(`<p class="empty" style="margin-top:6px;line-height:1.6">
        Click a name pill, script header, character tile, or hover a map region
        to see details here.
    </p>`);
}

/** Name-pill selection — references for one name designation. */
export function showPanel(n) {
    _restoreCallback = () => showPanel(n);
    _selectPill(n);

    const t = NT[n.type];
    _setHead(
        n.name,
        `<span class="badge" style="background:${t.bg};color:${t.tx}">${t.label}</span>
         ${n.langs.map(lg =>
             `<span class="badge" style="background:#f1efe8;color:#444441">${lg}</span>`
         ).join('')}`
    );
    _setBody(_refsSection(n.refs, 'No references recorded for this name.'));
}

/** Script-header selection — references for one writing system as a whole. */
export function showScriptFeature(sc) {
    _restoreCallback = () => showScriptFeature(sc);
    _selectScriptHdr(sc.name);

    const dirBadge = sc.dir === 'rtl'
        ? '<span class="badge" style="background:#f1efe8;color:#444441">RTL</span>'
        : '<span class="badge" style="background:#f1efe8;color:#444441">LTR</span>';

    _setHead(
        sc.name,
        `${dirBadge}
         <span class="badge" style="background:#f1efe8;color:#888">writing system</span>`
    );

    const noteHtml = sc.note
        ? `<p style="font-size:13px;color:#555;line-height:1.6;margin-bottom:12px">${sc.note}</p>`
        : '';
    _setBody(noteHtml + _refsSection(
        sc.refs || [],
        'No script-level references recorded. References may be available at the individual character level.'
    ));
}

/** Character-tile selection — references and notes for one letter. */
export function showCharFeature(charObj, scriptName) {
    _restoreCallback = () => showCharFeature(charObj, scriptName);
    _selectChar(charObj.char, scriptName);

    _setHead(
        // Display the character large in the header
        `<span style="font-size:32px;font-weight:400;line-height:1">${charObj.char}</span>`,
        `<span class="badge" style="background:#f1efe8;color:#555">${scriptName}</span>
         <span class="badge" style="background:#f1efe8;color:#888">character</span>`
    );

    const noteHtml = charObj.note
        ? `<p style="font-size:13px;color:#555;line-height:1.6;margin-bottom:12px">${charObj.note}</p>`
        : '';
    _setBody(noteHtml + _refsSection(
        charObj.refs || [],
        'No character-level references recorded for this entry.'
    ));
}

/** Map-feature hover — ephemeral, does not update _restoreCallback. */
export function showMapFeature(props) {
    _clearAllSelections();

    const certaintyStyle = {
        attested:    { bg: '#eaf3de', tx: '#3B6D11' },
        approximate: { bg: '#faeeda', tx: '#633806' },
        estimated:   { bg: '#fcebeb', tx: '#791F1F' },
    };
    const cc = certaintyStyle[props.certainty] || { bg: '#f1efe8', tx: '#666' };
    const typeLabels = {
        centroid: 'Reference point', speaker_area: 'Speaker area',
        diaspora: 'Diaspora area',   historical:   'Historical area',
    };

    const sourceHtml = props.source && refs[props.source]
        ? `<div style="margin-top:10px">${_refCard(props.source)}</div>`
        : props.source
            ? `<p style="font-size:11px;color:#aaa;margin-top:8px">Source key: ${props.source}</p>`
            : '';

    _setHead(
        `<span style="font-size:15px">${props.label || 'Map feature'}</span>`,
        `<span class="badge" style="background:#f0ede8;color:#555">
            ${typeLabels[props.type] || props.type || 'area'}
         </span>
         ${props.certainty ? `
            <span class="badge" style="background:${cc.bg};color:${cc.tx}">
                ${props.certainty}
            </span>` : ''}`,
        'restorePanel()'
    );
    _setBody(`
        ${props.note
            ? `<p style="font-size:13px;color:#555;line-height:1.6;margin-bottom:2px">${props.note}</p>`
            : ''}
        ${sourceHtml}`);
}

/** Restore the last permanent selection (called on map mouseout). */
export function restorePanel() {
    _restoreCallback();
}

/** Clear the current permanent selection (the ✕ button on name/script/char views). */
export function closePanel() {
    showDefaultPanel();
}
