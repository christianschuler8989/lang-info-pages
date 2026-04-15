// js/utils.js
//
// Shared rendering helpers used by main.js and any future modules.
// Pill selection highlighting (.sel class) is managed by panel.js via direct
// DOM manipulation — not here — so pillHtml always renders pills without .sel.
//
import { NT, langs } from './data.js';

export function pillHtml(n) {
    const t = NT[n.type];
    return `<button class="npill"
                style="border-color:${t.col}"
                onclick='showPanel(${JSON.stringify(n)})'>
                <span class="pname">${n.name}</span>
                <span class="plangs">${n.langs.join(' · ')}</span>
                ${n.refs.length ? `<span class="prefs">${n.refs.length}</span>` : ''}
            </button>`;
}

export function relCard(id, label) {
    const l = langs[id];
    if (!l) return '';
    return `<div class="rcard2" onclick="nav('${id}')">
        <div class="rcard2-lbl">${label}</div>
        <div style="font-size:13px;font-weight:500">${l.name}</div>
    </div>`;
}

export function statusBadge(s) {
    const map = {
        'vulnerable':            'background:#faeeda;color:#633806',
        'definitely endangered': 'background:#fcebeb;color:#791F1F',
        'endangered':            'background:#fcebeb;color:#791F1F',
        'safe':                  'background:#eaf3de;color:#3B6D11',
    };
    return s
        ? `<span class="badge" style="${map[s] || 'background:#f1efe8;color:#444441'}">${s}</span>`
        : '';
}
