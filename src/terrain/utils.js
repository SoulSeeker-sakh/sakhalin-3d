'use strict';

// =========================================================================
// [BLOCK:TERRAIN_UTILS]
// 4. РАБОТА С LOCALSTORAGE И ГЕОМЕТРИЧЕСКИЕ УТИЛИТЫ РЕЛЬЕФА
// =========================================================================
function isSafeHttpUrl(url) {
    return typeof url === 'string' && /^https?:\/\//i.test(url.trim());
}

function loadSavedUrls() {
    try {
        const saved = JSON.parse(localStorage.getItem('sakhalin2_custom_urls') || '{}');
        FACILITIES_DATA.forEach(fac => {
            if (isSafeHttpUrl(saved[fac.id])) {
                fac.url = saved[fac.id].trim();
            }
        });
        SAKHALIN1_FACILITIES_DATA.forEach(fac => {
            if (isSafeHttpUrl(saved[fac.id])) {
                fac.url = saved[fac.id].trim();
            }
        });
    } catch (e) {
        console.warn('Не удалось прочитать сохраненные ссылки:', e);
    }
}

function saveCustomUrl(id, url) {
    if (!isSafeHttpUrl(url)) return;
    try {
        const saved = JSON.parse(localStorage.getItem('sakhalin2_custom_urls') || '{}');
        saved[id] = url.trim();
        localStorage.setItem('sakhalin2_custom_urls', JSON.stringify(saved));
    } catch (e) {
        console.warn('Не удалось сохранить ссылку:', e);
    }
}

function isPointInPolygon(x, z, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const xi = poly[i][0], zi = poly[i][1];
        const xj = poly[j][0], zj = poly[j][1];
        const intersect = ((zi > z) !== (zj > z)) &&
            (x < (xj - xi) * (z - zi) / ((zj - zi) || 1e-9) + xi);
        if (intersect) inside = !inside;
    }
    return inside;
}

function distanceToShoreline(x, z, poly) {
    const zSpan = ISLAND_AABB.maxZ - ISLAND_AABB.minZ;
    const bk = Math.max(0, Math.min(COAST_BUCKET_COUNT - 1, Math.floor(((z - ISLAND_AABB.minZ) / zSpan) * COAST_BUCKET_COUNT)));
    const bucket = COAST_Z_BUCKETS[bk];

    function scanIndices(indices) {
        let minDistSq = Infinity;
        const len = indices ? indices.length : poly.length;
        for (let k = 0; k < len; k++) {
            const i = indices ? indices[k] : k;
            const ax = poly[i][0];
            const az = poly[i][1];
            const next = poly[(i + 1) % poly.length];
            const bx = next[0];
            const bz = next[1];
            const vx = bx - ax;
            const vz = bz - az;
            const wx = x - ax;
            const wz = z - az;
            const c1 = vx * wx + vz * wz;
            let distSq;
            if (c1 <= 0) {
                distSq = wx * wx + wz * wz;
            } else {
                const c2 = vx * vx + vz * vz;
                if (c2 <= c1) {
                    const dx = x - bx;
                    const dz = z - bz;
                    distSq = dx * dx + dz * dz;
                } else {
                    const b = c1 / c2;
                    const dx = x - (ax + b * vx);
                    const dz = z - (az + b * vz);
                    distSq = dx * dx + dz * dz;
                }
            }
            if (distSq < minDistSq) minDistSq = distSq;
        }
        return minDistSq;
    }

    let minDistSq = (bucket && bucket.length > 0) ? scanIndices(bucket) : Infinity;
    if (minDistSq > 16.0) {
        minDistSq = scanIndices(null);
    }
    return Math.sqrt(minDistSq);
}

function getSakhalinElevation(x, z) {
    if (
        x < ISLAND_AABB.minX || x > ISLAND_AABB.maxX ||
        z < ISLAND_AABB.minZ || z > ISLAND_AABB.maxZ
    ) {
        return -2.4;
    }

    const hg = (typeof window !== 'undefined') ? window.__sakhalinHeightGrid : null;
    if (hg && hg.heights) {
        const fx = ((x - hg.minX) / hg.width) * hg.segX;
        const fz = ((z - hg.minZ) / hg.depth) * hg.segZ;
        const c0 = Math.max(0, Math.min(hg.segX - 1, Math.floor(fx)));
        const r0 = Math.max(0, Math.min(hg.segZ - 1, Math.floor(fz)));
        const tx = Math.max(0, Math.min(1, fx - c0));
        const tz = Math.max(0, Math.min(1, fz - r0));
        const i00 = r0 * hg.cols + c0;
        const h00 = hg.heights[i00];
        const h10 = hg.heights[i00 + 1];
        const h01 = hg.heights[i00 + hg.cols];
        const h11 = hg.heights[i00 + hg.cols + 1];
        return (h00 * (1 - tx) + h10 * tx) * (1 - tz) + (h01 * (1 - tx) + h11 * tx) * tz;
    }

    const inside = isPointInPolygon(x, z, SAKHALIN_OUTLINE);
    const dist = distanceToShoreline(x, z, SAKHALIN_OUTLINE);

    if (!inside) {
        const shelfT = Math.min(1.0, dist / 5.2);
        const smoothShelf = shelfT * shelfT * (3.0 - 2.0 * shelfT);
        return -2.4 * smoothShelf;
    }

    const coastalBlend = Math.min(1.0, dist / 3.2);
    const smoothCoast = coastalBlend * coastalBlend * (3.0 - 2.0 * coastalBlend);

    const ridgeNoise =
        Math.sin(x * 0.42 + z * 0.20) * 0.30 +
        Math.cos(x * 0.78 - z * 0.42) * 0.22 +
        Math.sin(x * 1.38 + z * 0.85) * 0.12;

    const valleyFactor = Math.exp(-Math.pow((x - 0.8) / 3.8, 2));

    const eastRange = Math.exp(-Math.pow((x - 7.0) / 4.2, 2)) *
        Math.exp(-Math.pow((z + 8.0) / 36.0, 2)) * 2.35;

    const westRange = Math.exp(-Math.pow((x + 8.8) / 4.0, 2)) *
        Math.exp(-Math.pow((z - 22.0) / 50.0, 2)) * 1.85;

    const northHills = Math.exp(-Math.pow((z + 90.0) / 22.0, 2)) * 1.05;
    const southHills = Math.exp(-Math.pow((x - 3.2) / 5.5, 2)) *
        Math.exp(-Math.pow((z - 86.0) / 24.0, 2)) * 1.12;

    const baseHeight = smoothCoast * (1.26 - valleyFactor * 0.34);
    const mountainHeight = smoothCoast * (eastRange + westRange + northHills + southHills + Math.max(0, ridgeNoise) * 0.85);

    return baseHeight + mountainHeight;
}

function getSiteMaxElevation(x, z, radius = 1.35) {
    let maxH = getSakhalinElevation(x, z);
    const samples = 10;
    for (let i = 0; i < samples; i++) {
        const angle = (i / samples) * Math.PI * 2;
        const sx = x + Math.cos(angle) * radius;
        const sz = z + Math.sin(angle) * radius;
        const h = getSakhalinElevation(sx, sz);
        if (h > maxH) maxH = h;
    }
    return Math.max(0.32, maxH);
}

// Плавная пунктирная линия с мягкими краями штрихов и затуханием к обоим концам (замена грубому LineDashedMaterial)
function createSmoothDashedLine(points, opts) {
    const o = opts || {};
    const color = new THREE.Color(o.color !== undefined ? o.color : 0x7dd3fc);
    const dashSize = o.dashSize !== undefined ? o.dashSize : 1.5;
    const gapSize = o.gapSize !== undefined ? o.gapSize : 1.3;
    const opacity = o.opacity !== undefined ? o.opacity : 0.40;
    const fadeFrac = o.fadeFrac !== undefined ? o.fadeFrac : 0.16;

    const count = points.length;
    const positions = new Float32Array(count * 3);
    const dists = new Float32Array(count);
    const progresses = new Float32Array(count);

    let totalDist = 0;
    for (let i = 0; i < count; i++) {
        const p = points[i];
        positions[i * 3] = p.x;
        positions[i * 3 + 1] = p.y;
        positions[i * 3 + 2] = p.z;
        if (i > 0) {
            totalDist += p.distanceTo(points[i - 1]);
        }
        dists[i] = totalDist;
    }
    const invTotal = totalDist > 1e-5 ? (1.0 / totalDist) : 1.0;
    for (let i = 0; i < count; i++) {
        progresses[i] = dists[i] * invTotal;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aDist', new THREE.BufferAttribute(dists, 1));
    geo.setAttribute('aProgress', new THREE.BufferAttribute(progresses, 1));

    const uniforms = {
        uColor: { value: color },
        uOpacity: { value: opacity },
        uDashSize: { value: dashSize },
        uGapSize: { value: gapSize },
        uFadeFrac: { value: fadeFrac }
    };

    const mat = new THREE.ShaderMaterial({
        uniforms,
        transparent: true,
        depthWrite: false,
        vertexShader: `
            attribute float aDist;
            attribute float aProgress;
            varying float vDist;
            varying float vProgress;
            void main() {
                vDist = aDist;
                vProgress = aProgress;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
        `,
        fragmentShader: `
            uniform vec3 uColor;
            uniform float uOpacity;
            uniform float uDashSize;
            uniform float uGapSize;
            uniform float uFadeFrac;
            varying float vDist;
            varying float vProgress;
            void main() {
                float cycle = max(0.05, uDashSize + uGapSize);
                float phase = mod(vDist, cycle);
                float edge = min(uDashSize, uGapSize) * 0.24;
                float dashMask = smoothstep(0.0, edge, phase) * (1.0 - smoothstep(uDashSize - edge, uDashSize, phase));
                float endFade = smoothstep(0.0, uFadeFrac, vProgress) * smoothstep(1.0, 1.0 - uFadeFrac, vProgress);
                float alpha = uOpacity * dashMask * endFade;
                if (alpha < 0.008) discard;
                gl_FragColor = vec4(uColor, alpha);
            }
        `
    });

    // Совместимость с внешним кроссфейдом (applyMainlandFadeAlpha читает/пишет mat.opacity)
    Object.defineProperty(mat, 'opacity', {
        configurable: true,
        get: () => uniforms.uOpacity.value,
        set: (v) => { uniforms.uOpacity.value = v; }
    });

    const line = new THREE.Line(geo, mat);
    line.renderOrder = 2;
    return line;
}

// Предвычисленные коэффициенты сэмплирования высот рельефа
const _TERRAIN_SAMPLE_BIAS = [
    746,13,1451,1110,337,529,540,1539,8975,733,3942,1569,586,1111,4056,2944,1914,32405,
    5186,6850,11017,6123,3011,5478,1984,5698,6260,4014,8057,5785,2437,4754,20,5950,2727,10570,
    5454,6360,10180,3446,5604,3721,9232,7946,59,31929,11054,3101,7730,10050,1872,6799,9137,7260,
    8566,7471,9891,9956,5800,6609,2550,7393,2328,1783,4302,11408,1518,449,6136,4354,31504,9393,
    3625,7358,2251,6060,8346,9431,3211,2161,11581,6001,9751,5765,594,7282,5644,493,193,3117,
    6211,2456,5718,8315,2469,8286,3814,6077,2185,7990,3133,30977,4962,2572,6263,8173,6111,11517,
    4447,9345,2422,7595,11322,7575,2792,7618,2865,10982,11331,3033,5115,9234,6304,2112,2199,813,
    12034,40,5472,4881,5409,4803,2577,6006,215,2904,8768,4080,10672,4123,1120,6238,30280,11861,
    2667,3573,2326,5784,5189,5588,3951,861,11051,10390,3,10690,11320,4722,7492,4034,5680,1565,
    8113,10809,7828,2293,6660,5447,11633,1243,4992,8880,1680,7019,2779,2933,3062,3713,11352,6395,
    776,10984,993,10140,7339,10008,9543,11485,9875,2205,11452,3586,8059,4657,1196,7315,904,1779,
    1935,4796,11876,12109,9420,5146,10051,3443,29192,5203,5712,10946,3369,11604,233,9239,2679,5257,
    2607,977,1742,3501,4610,5386,2488,3594,490,3787,2758,1276,2242,5169,3541,4829,3938,2032,
    3546,11931,206,1168,7356,3777,12868,6531,14292,6220,13891,5426,8093,6742,12511,3025,54,845,
    3579,7438,4874,1117,14605,1403,12553,13629,7173,1693,7248,4914,15298,5039,13386,5286,87,12983,
    13225,3962,4783,12683,6463,4621,5520,13613,12786,1225,426,1110,7206,4209,14873,230,8029,5759,
    3243,4751,1984,6812,14884,5458,12985,6351,2074,454,4471,1427,122,5799,7556,13644,5921,8096,
    85,3257,13494,3009,4888,13905,7632,3220,3882,849,5633,3871,13612,4049,3392,1949,3540,16134,
    3683,13082,13175,15951,2539,911,1655,13217,12762,1337,6900,3458,2233,5732,14221,8144,12520,4055,
    2345
];
