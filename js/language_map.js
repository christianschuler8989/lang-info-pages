// js/language_map.js
//
// Owns the Leaflet map instance for the "Geographic distribution" section.
// Must be called as: initMap(langId, langData) AFTER buildMain() so that
// the #lang-map container div is present in the DOM.
//
// GeoJSON coordinate order : [longitude, latitude]  (RFC 7946 §3.1.1)
// Leaflet coordinate order  : [latitude, longitude]  (L.latLng, circleMarker…)
// All conversions are handled explicitly in this file.
//
// Panel integration:
//   mouseover a feature → window.showMapFeature(feature.properties)
//   mouseout  a feature → window.restorePanel()
// Both globals are defined in app.js.

// ── Base styles per feature TYPE ──────────────────────────────────────────

const TYPE_STYLES = {
    speaker_area: {
        color:       '#1D9E75',
        weight:      1.5,
        opacity:     0.85,
        fillColor:   '#1D9E75',
        fillOpacity: 0.15,
    },
    diaspora: {
        color:       '#7F77DD',
        weight:      1.5,
        opacity:     0.75,
        fillColor:   '#7F77DD',
        fillOpacity: 0.12,
        dashArray:   '8 5',
    },
    historical: {
        color:       '#888780',
        weight:      1.2,
        opacity:     0.6,
        fillColor:   '#888780',
        fillOpacity: 0.10,
        dashArray:   '3 7',
    },
};

// ── Certainty modifiers applied on top of the type base style ─────────────
//
// attested    → solid border, normal opacity  (no change to base)
// approximate → dashed border (if not already dashed by type)
// estimated   → longer dash gap + significantly reduced fill opacity

const CERTAINTY_OVERRIDES = {
    approximate: (base) => ({
        ...base,
        dashArray: base.dashArray ?? '7 5',
    }),
    estimated: (base) => ({
        ...base,
        dashArray:   '4 9',
        fillOpacity: Math.max(0.04, (base.fillOpacity ?? 0.15) * 0.35),
    }),
    // attested: no override needed
};

function styleForFeature(feature) {
    const type      = feature.properties?.type;
    const certainty = feature.properties?.certainty;
    const base      = { ...(TYPE_STYLES[type] ?? TYPE_STYLES.speaker_area) };
    const override  = CERTAINTY_OVERRIDES[certainty];
    return override ? override(base) : base;
}

// ── Centroid marker style ─────────────────────────────────────────────────

const CENTROID_STYLE = {
    radius:      7,
    fillColor:   '#1D9E75',
    color:       '#085041',
    weight:      1.5,
    opacity:     1,
    fillOpacity: 0.9,
};

// ── Legend ────────────────────────────────────────────────────────────────

const LEGEND_DEFS = [
    // type entries
    { key: 'centroid',     color: '#1D9E75', dash: null,  label: 'Reference point',           shape: 'dot'  },
    { key: 'speaker_area', color: '#1D9E75', dash: null,  label: 'Speaker area',              shape: 'rect' },
    { key: 'diaspora',     color: '#7F77DD', dash: '8 5', label: 'Diaspora / secondary area', shape: 'rect' },
    { key: 'historical',   color: '#888780', dash: '3 7', label: 'Historical area',            shape: 'rect' },
    // certainty entries (always shown when any polygon is present)
    { key: '_approx',      color: '#BA7517', dash: '7 5', label: 'Approximate boundary',       shape: 'line' },
    { key: '_estimated',   color: '#A32D2D', dash: '4 9', label: 'Estimated boundary',         shape: 'line' },
];

function buildLegend(presentTypes) {
    const entries = LEGEND_DEFS.filter(e => {
        if (e.key.startsWith('_')) {
            // Show certainty lines only if there's at least one polygon feature
            return presentTypes.has('speaker_area') || presentTypes.has('diaspora') || presentTypes.has('historical');
        }
        return presentTypes.has(e.key);
    });
    if (entries.length === 0) return '';

    const items = entries.map(e => {
        const dashAttr = e.dash ? `stroke-dasharray="${e.dash}"` : '';
        let symbol;
        if (e.shape === 'dot') {
            symbol = `<svg width="14" height="14" viewBox="0 0 14 14" style="flex-shrink:0">
                        <circle cx="7" cy="7" r="5" fill="${e.color}" stroke="#085041" stroke-width="1.2"/>
                      </svg>`;
        } else if (e.shape === 'line') {
            symbol = `<svg width="20" height="10" viewBox="0 0 20 10" style="flex-shrink:0">
                        <line x1="1" y1="5" x2="19" y2="5"
                          stroke="${e.color}" stroke-width="1.8" ${dashAttr}/>
                      </svg>`;
        } else {
            symbol = `<svg width="20" height="10" viewBox="0 0 20 10" style="flex-shrink:0">
                        <rect x="1" y="1" width="18" height="8" rx="2"
                          fill="${e.color}" fill-opacity="0.2"
                          stroke="${e.color}" stroke-width="1.5" ${dashAttr}/>
                      </svg>`;
        }
        return `<div style="display:flex;align-items:center;gap:5px;font-size:11px;color:#555">
                  ${symbol}<span>${e.label}</span>
                </div>`;
    }).join('');

    return `<div style="display:flex;flex-wrap:wrap;gap:8px 14px;margin-top:8px;
                        padding:6px 10px;background:#f8f8f6;
                        border-radius:6px;border:1px solid rgba(0,0,0,.06)">
              ${items}
            </div>`;
}

// ── No-data placeholder ───────────────────────────────────────────────────

function renderNoData() {
    const el = document.getElementById('lang-map');
    if (!el) return;
    el.style.cssText = [
        'display:flex', 'align-items:center', 'justify-content:center',
        'flex-direction:column', 'gap:10px', 'background:#f8f8f6',
        'border-radius:8px', 'border:1px solid rgba(0,0,0,.08)',
    ].join(';');
    el.innerHTML = `
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none"
             stroke="#ccc" stroke-width="1.5">
            <circle cx="12" cy="12" r="9"/>
            <path d="M3.6 9h16.8M3.6 15h16.8"/>
            <path d="M11.5 3a17 17 0 0 0 0 18M12.5 3a17 17 0 0 1 0 18"/>
        </svg>
        <span style="font-size:13px;color:#aaa;font-style:italic">
            No geographic data available yet.
        </span>`;
}

// ── Module-level state ────────────────────────────────────────────────────

let _map = null;

// ── Public API ────────────────────────────────────────────────────────────

/**
 * Initialise or replace the Leaflet map for a given language.
 * Must be called AFTER buildMain() has rendered #lang-map into the DOM.
 */
export async function initMap(langId, langData) {
    // Tear down the previous Leaflet instance.
    // buildMain() already replaced the DOM so the old container is detached;
    // remove() cleans up event listeners without touching the live DOM.
    if (_map) {
        _map.remove();
        _map = null;
    }

    if (!langData.geo) {
        renderNoData();
        return;
    }

    // Attempt to fetch the GeoJSON file
    let geojsonData = null;
    if (langData.geo.file) {
        try {
            const res = await fetch(langData.geo.file);
            if (res.ok) geojsonData = await res.json();
        } catch (_) {
            // Missing file or network error — fall through to centroid-only mode
        }
    }

    if (!geojsonData && !langData.geo.centroid) {
        renderNoData();
        return;
    }

    const container = document.getElementById('lang-map');
    if (!container) return;

    // Initialise the map
    _map = L.map(container, {
        scrollWheelZoom:    false,
        zoomControl:        true,
        attributionControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a> contributors',
        maxZoom: 18,
    }).addTo(_map);

    const presentTypes = new Set();

    if (geojsonData) {
        // ── Polygon / area layers ─────────────────────────────────────────
        const areaLayer = L.geoJSON(geojsonData, {
            filter:      f => f.geometry.type !== 'Point',
            style:       styleForFeature,
            onEachFeature: (feature, layer) => {
                const ftype = feature.properties?.type ?? 'speaker_area';
                presentTypes.add(ftype);

                layer.on('mouseover', function () {
                    // Highlight: temporarily raise fill opacity while hovered
                    const hovered = styleForFeature(feature);
                    this.setStyle({ fillOpacity: Math.min(0.55, (hovered.fillOpacity ?? 0.15) * 2.5) });
                    window.showMapFeature?.(feature.properties);
                });
                layer.on('mouseout', function () {
                    areaLayer.resetStyle(this);
                    window.restorePanel?.();
                });
            },
        });
        areaLayer.addTo(_map);

        // ── Point / centroid markers ──────────────────────────────────────
        L.geoJSON(geojsonData, {
            filter:        f => f.geometry.type === 'Point',
            pointToLayer:  (feature, latlng) => L.circleMarker(latlng, CENTROID_STYLE),
            onEachFeature: (feature, layer) => {
                presentTypes.add('centroid');
                layer.on('mouseover', function () {
                    window.showMapFeature?.(feature.properties);
                });
                layer.on('mouseout', function () {
                    window.restorePanel?.();
                });
            },
        }).addTo(_map);

        // Fit the view to all features
        const allBounds = L.geoJSON(geojsonData).getBounds();
        if (allBounds.isValid()) {
            _map.fitBounds(allBounds, { padding: [28, 28], maxZoom: 9 });
        } else {
            _fallbackView(langData);
        }

    } else {
        // Centroid-only fallback
        presentTypes.add('centroid');
        _fallbackView(langData);

        const [lng, lat] = langData.geo.centroid; // [lng, lat] → Leaflet wants [lat, lng]
        L.circleMarker([lat, lng], CENTROID_STYLE)
            .on('mouseover', function () {
                window.showMapFeature?.({
                    type:  'centroid',
                    label: langData.name,
                    note:  'Approximate reference coordinate (no speaker-area polygon available yet).',
                    certainty: 'approximate',
                });
            })
            .on('mouseout', function () {
                window.restorePanel?.();
            })
            .addTo(_map);
    }

    // Inject the legend below the map
    const legendEl = document.getElementById('lang-map-legend');
    if (legendEl) legendEl.innerHTML = buildLegend(presentTypes);
}

function _fallbackView(langData) {
    if (!_map || !langData.geo?.centroid) return;
    const [lng, lat] = langData.geo.centroid;
    _map.setView([lat, lng], 7);
}
