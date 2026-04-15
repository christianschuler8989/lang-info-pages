// js/sidebar.js
import { langs } from './data.js';

function buildSidebarOrder(langMap) {
    const visited = new Set();
    const result  = [];

    function visit(id, depth) {
        if (visited.has(id) || !langMap[id]) return;
        visited.add(id);
        result.push({ id, depth });
        (langMap[id].dialects || []).forEach(child => visit(child, depth + 1));
    }

    // Roots: entries whose macroLanguage is absent or not present in the map
    Object.keys(langMap)
        .filter(id => !langMap[id].macroLanguage || !langMap[langMap[id].macroLanguage])
        .forEach(id => visit(id, 0));

    // Safety net: any entry not reachable from a root (orphaned dialects etc.)
    Object.keys(langMap).forEach(id => visit(id, 0));

    return result;
}

export function buildSb() {
    const INDENT_PX = [16, 26, 40, 54];
    const order = buildSidebarOrder(langs);

    document.getElementById('sb').innerHTML = order.map(({ id, depth }) => {
        const l      = langs[id];
        const color  = l.type === 'macro'    ? '#1D9E75'
                     : l.type === 'language' ? '#7F77DD'
                     :                         '#D4537E';
        const padding = INDENT_PX[Math.min(depth, INDENT_PX.length - 1)] + 'px';

        return `<button class="lb${id === window.cur ? ' active' : ''}"
                    style="padding-left:${padding}"
                    onclick="nav('${id}')">
                    <span class="dot" style="background:${color}"></span>${l.name}
                </button>`;
    }).join('');
}
