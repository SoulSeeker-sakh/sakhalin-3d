'use strict';

const _s1BdDaySummer = new THREE.Color(0x354a43);
const _s1BdDayWinter = new THREE.Color(0x7c94aa);
const _s1BdNightSummer = new THREE.Color(0x1c332c);
const _s1BdNightWinter = new THREE.Color(0x2f4354);
const _s1BdTmpDay = new THREE.Color();
const _s1BdTmpNight = new THREE.Color();

function updateFarEastBackdropColor() {
    if (!s1BackdropMat) return;
    const rawW = (typeof winterMix !== 'undefined') ? winterMix : (isWinterMode ? 1.0 : 0.0);
    const wMix = rawW * rawW * (3.0 - 2.0 * rawW);
    _s1BdTmpDay.copy(_s1BdDaySummer).lerp(_s1BdDayWinter, wMix);
    _s1BdTmpNight.copy(_s1BdNightSummer).lerp(_s1BdNightWinter, wMix);
    s1BackdropMat.color.copy(_s1BdTmpDay).lerp(_s1BdTmpNight, nightMix);
    s1BackdropMat.emissive.setHex(isWinterMode ? 0x1b3347 : 0x16332a);
    s1BackdropMat.emissiveIntensity = nightMix * (isWinterMode ? 0.38 : 0.44);

    if (s1BackdropBorderMat) {
        s1BackdropBorderMat.color.setHex(isWinterMode ? (nightMix > 0.5 ? 0x94a3b8 : 0x475569) : 0x94a3b8);
        s1BackdropBorderMat.opacity = isWinterMode ? 0.80 : (0.65 - nightMix * 0.2);
    }
}

// Мягкое Chaikin-сглаживание замкнутого полигона [lon, lat] — убирает острые углы, сохраняя положение контура
function smoothPolygonLonLat(pts, iterations = 2) {
    let cur = pts;
    for (let it = 0; it < iterations; it++) {
        const next = [];
        const n = cur.length;
        for (let i = 0; i < n; i++) {
            const p0 = cur[i];
            const p1 = cur[(i + 1) % n];
            next.push([p0[0] * 0.75 + p1[0] * 0.25, p0[1] * 0.75 + p1[1] * 0.25]);
            next.push([p0[0] * 0.25 + p1[0] * 0.75, p0[1] * 0.25 + p1[1] * 0.75]);
        }
        cur = next;
    }
    return cur;
}

function buildFarEastBackdrop() {
    s1BackdropGroup = new THREE.Group();
    sakhalin1Group.add(s1BackdropGroup);

    const BACKDROP_POLYGON_LONLAT = [
        // Побережье Охотского моря (Магаданская область: плавный бесшовный стык по касательной к берегу Охотска)
        [143.75, 59.46], [144.35, 59.55], [145.20, 59.45], [146.10, 59.32], [148.20, 59.62], [150.80, 59.56],
        [152.65, 59.15], [154.60, 59.95], [158.80, 61.50], [164.00, 64.50],
        // Северная кромка глубоко за линией облаков
        [156.00, 68.50], [146.00, 69.00], [136.00, 69.20], [126.00, 69.00],
        [116.00, 68.00], [105.00, 66.00], [101.00, 63.00],
        // Западная кромка глубоко за линией облаков
        [101.00, 58.20], [101.00, 54.00], [102.00, 50.00], [112.00, 49.70],
        // Строгий край по южной границе РФ (Забайкалье -> верхний Амур)
        [116.40, 49.85], [118.20, 49.55], [119.80, 50.10], [120.75, 51.65],
        [121.55, 53.30], [123.30, 53.55], [124.20, 53.35],
        // Внутренний нахлёст глубже под высокую континентальную часть ДВ (убирает синюю полосу шельфа на стыке!)
        [125.10, 54.40], [126.10, 55.45], [127.80, 56.10], [130.20, 56.75],
        [133.00, 57.50], [136.20, 58.50], [139.30, 59.35], [142.20, 59.85], [143.45, 59.75]
    ];

    const smoothBackdrop = smoothPolygonLonLat(BACKDROP_POLYGON_LONLAT, 2);
    const backdropXZ = [];
    const shape = new THREE.Shape();
    smoothBackdrop.forEach(([lon, lat], idx) => {
        const [x, z] = lonLatToXZ(lon, lat);
        backdropXZ.push([x, z]);
        if (idx === 0) shape.moveTo(x, -z);
        else shape.lineTo(x, -z);
    });
    shape.closePath();
    if (typeof window.registerCoastalShelfShapes === 'function' && backdropXZ.length >= 3) {
        window.registerCoastalShelfShapes('fareast', [backdropXZ], null);
    }
    window.s1ExtraLandPolys = window.s1ExtraLandPolys || [];
    window.s1ExtraLandPolys.push({ poly: backdropXZ, baseY: 0.31 });

    const extrudeGeo = new THREE.ExtrudeGeometry(shape, {
        depth: 0.24,
        bevelEnabled: true,
        bevelThickness: 0.05,
        bevelSize: 0.16,
        bevelSegments: 2,
        curveSegments: 2
    });
    extrudeGeo.rotateX(-Math.PI / 2);

    s1BackdropMat = new THREE.MeshStandardMaterial({
        color: 0x3a4656,
        roughness: 0.90,
        metalness: 0.02,
        flatShading: false
    });

    const backdropMesh = new THREE.Mesh(extrudeGeo, s1BackdropMat);
    backdropMesh.position.y = 0.02;
    backdropMesh.receiveShadow = true;
    s1BackdropGroup.add(backdropMesh);

    const ridgeSpecs = [
        { lon: 148.5, lat: 61.2, rx: 14, ry: 1.5, rz: 9, rot: 0.25 },
        { lon: 152.2, lat: 61.4, rx: 11, ry: 1.35, rz: 8, rot: -0.3 },
        { lon: 143.5, lat: 61.8, rx: 15, ry: 1.4, rz: 10, rot: 0.15 },
        { lon: 136.5, lat: 61.5, rx: 16, ry: 1.25, rz: 11, rot: -0.2 },
        { lon: 129.8, lat: 59.6, rx: 15, ry: 1.15, rz: 9, rot: 0.4 },
        { lon: 124.2, lat: 58.4, rx: 14, ry: 1.1, rz: 9, rot: -0.15 },
        { lon: 119.2, lat: 55.2, rx: 13, ry: 1.3, rz: 10, rot: 0.35 },
        { lon: 118.6, lat: 52.2, rx: 11, ry: 1.15, rz: 8, rot: -0.25 }
    ];

    const ridgeGeo = new THREE.ConeGeometry(1, 1, 7);
    ridgeSpecs.forEach(r => {
        const [rx, rz] = lonLatToXZ(r.lon, r.lat);
        const ridge = new THREE.Mesh(ridgeGeo, s1BackdropMat);
        ridge.scale.set(r.rx, r.ry, r.rz);
        ridge.rotation.y = r.rot;
        ridge.position.set(rx, 0.38 + r.ry * 0.42, rz);
        ridge.receiveShadow = true;
        s1BackdropGroup.add(ridge);
    });

    // Убраны висящая белая нитка innerLine у Охотска и угловатая дублирующая southLine в Забайкалье —
    // сглаженный стык материка и рек выглядит чисто и без двойных полос
    s1BackdropBorderMat = null;

    updateFarEastBackdropColor();
}

const _s1CloudDaySummer = new THREE.Color(0xdbe8f6);
const _s1CloudDayWinter = new THREE.Color(0x4c6a86);
const _s1CloudNight = new THREE.Color(0x1b2d47);
const _s1CloudFloorDaySummer = new THREE.Color(0xc5d8ec);
const _s1CloudFloorDayWinter = new THREE.Color(0x3a546e);
const _s1CloudFloorNight = new THREE.Color(0x132036);
const _s1CloudTmp = new THREE.Color();
const _s1HorizonUniforms = {
    uHorizonColor: { value: new THREE.Color(0x05182e) },
    uCloudCenter: { value: new THREE.Vector2(0, 0) },
    uCloudOuterR: { value: new THREE.Vector2(1680, 1820) }
};

function attachCloudHorizonFade(mat, fadeStart, fadeEnd) {
    mat.onBeforeCompile = function (shader) {
        shader.uniforms.uHorizonColor = _s1HorizonUniforms.uHorizonColor;
        shader.uniforms.uCloudCenter = _s1HorizonUniforms.uCloudCenter;
        shader.uniforms.uCloudOuterR = _s1HorizonUniforms.uCloudOuterR;

        shader.vertexShader = shader.vertexShader
            .replace(
                '#include <common>',
                '#include <common>\nvarying vec2 vCloudWorldXZ;'
            )
            .replace(
                '#include <begin_vertex>',
                `#include <begin_vertex>
                vec4 cFadeWPos = vec4(transformed, 1.0);
                #ifdef USE_INSTANCING
                    cFadeWPos = instanceMatrix * cFadeWPos;
                #endif
                cFadeWPos = modelMatrix * cFadeWPos;
                vCloudWorldXZ = cFadeWPos.xz;`
            );

        shader.fragmentShader = shader.fragmentShader
            .replace(
                '#include <common>',
                `#include <common>
                uniform vec3 uHorizonColor;
                uniform vec2 uCloudCenter;
                uniform vec2 uCloudOuterR;
                varying vec2 vCloudWorldXZ;`
            )
            .replace(
                '#include <fog_fragment>',
                `#include <fog_fragment>
                vec2 cRel = (vCloudWorldXZ - uCloudCenter) / max(uCloudOuterR, vec2(1.0));
                float cHorFade = smoothstep(${fadeStart.toFixed(2)}, ${fadeEnd.toFixed(2)}, length(cRel));
                gl_FragColor.rgb = mix(gl_FragColor.rgb, uHorizonColor, cHorFade);`
            );
    };
    mat.customProgramCacheKey = function () {
        return 'cloud_horizon_fade_' + fadeStart + '_' + fadeEnd;
    };
}

function updateSakhalin1CloudsColor() {
    const wMix = isWinterMode ? 1.0 : 0.0;
    if (scene && scene.background && scene.background.isColor) {
        _s1HorizonUniforms.uHorizonColor.value.copy(scene.background);
    }
    if (s1CloudMat) {
        _s1CloudTmp.copy(_s1CloudDaySummer).lerp(_s1CloudDayWinter, wMix);
        s1CloudMat.color.copy(_s1CloudTmp).lerp(_s1CloudNight, nightMix);
        s1CloudMat.emissive.setHex(0x0d1b30);
        s1CloudMat.emissiveIntensity = nightMix * 0.32;
    }
    if (s1CloudFloorMat) {
        _s1CloudTmp.copy(_s1CloudFloorDaySummer).lerp(_s1CloudFloorDayWinter, wMix);
        s1CloudFloorMat.color.copy(_s1CloudTmp).lerp(_s1CloudFloorNight, nightMix);
        s1CloudFloorMat.emissive.setHex(0x091324);
        s1CloudFloorMat.emissiveIntensity = nightMix * 0.25;
    }
}

function buildFarEastTaiga() {
    const maxTrees = 1850;
    const treeGeo = new THREE.ConeGeometry(0.46, 1.28, 10);
    treeGeo.translate(0, 0.64, 0);
    const treeMat = new THREE.MeshStandardMaterial({
        color: isWinterMode ? _winterTaigaTint.clone() : _summerTaigaTint.clone(),
        roughness: 0.84,
        metalness: 0.02,
        flatShading: false
    });

    s1TaigaMesh = new THREE.InstancedMesh(treeGeo, treeMat, maxTrees);
    s1TaigaMesh.castShadow = false;
    s1TaigaMesh.receiveShadow = true;

    const avoidZones = [];
    SAKHALIN1_FACILITIES_DATA.forEach(f => {
        if (f.category === 'onshore' && f.geoLonLat) {
            const [fx, fz] = lonLatToXZ(f.geoLonLat[0], f.geoLonLat[1]);
            avoidZones.push([fx, fz, 5.2]);
        }
    });
    // Расширенная зона вокруг оз. Ханка, чтобы ни одна ёлка не попадала в воду или на береговую кромку
    FAR_EAST_CITIES_DATA.forEach(c => {
        if (c.isRegion || c.isTransit || c.isNeighbor) return;
        const [cx, cz] = lonLatToXZ(c.geoLonLat[0], c.geoLonLat[1]);
        const rad = c.name === 'оз. Ханка' ? 11.5 : 3.8;
        avoidZones.push([cx, cz, rad]);
    });

    let seed = 61907;
    function nextRand() {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
    }

    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    let placed = 0;
    let attempts = 0;

    while (placed < maxTrees && attempts < 22000) {
        attempts++;
        const tx = farEastAABB.minX + nextRand() * (farEastAABB.maxX - farEastAABB.minX);
        const tz = farEastAABB.minZ + nextRand() * (farEastAABB.maxZ - farEastAABB.minZ);

        if (!isPointInPolygon(tx, tz, farEastOutline)) continue;
        if (distToFarEastShore(tx, tz) < 1.55) continue;

        const elev = getFarEastElevation(tx, tz);
        if (elev < 0.36 || elev > 2.55) continue;

        let blocked = false;
        for (let a = 0; a < avoidZones.length; a++) {
            const dx = tx - avoidZones[a][0];
            const dz = tz - avoidZones[a][1];
            if (dx * dx + dz * dz < avoidZones[a][2] * avoidZones[a][2]) {
                blocked = true;
                break;
            }
        }
        if (blocked) continue;

        // Исключаем попадание ёлок в русла Амура, Уссури, Зеи и Буреи
        if (window.farEastRiverPolylines) {
            const rivers = window.farEastRiverPolylines;
            for (let r = 0; r < rivers.length && !blocked; r++) {
                const pts = rivers[r].pts;
                const padSq = rivers[r].pad * rivers[r].pad;
                for (let k = 0; k < pts.length; k += 2) {
                    const dx = tx - pts[k].x;
                    const dz = tz - pts[k].z;
                    if (dx * dx + dz * dz < padSq) {
                        blocked = true;
                        break;
                    }
                }
            }
        }
        if (blocked) continue;

        // Исключаем попадание ёлок вплотную к трубопроводам (СХВ, Сахалин-1 к Де-Кастри и др.)
        if (window.s1PipelineExclusionPts) {
            const pPts = window.s1PipelineExclusionPts;
            const pipePadSq = 2.25 * 2.25;
            for (let p = 0; p < pPts.length; p++) {
                const dx = tx - pPts[p][0];
                const dz = tz - pPts[p][1];
                if (dx * dx + dz * dz < pipePadSq) {
                    blocked = true;
                    break;
                }
            }
        }
        if (blocked) continue;

        const sc = 0.78 + nextRand() * 0.72;
        dummy.position.set(tx, elev - 0.06, tz);
        dummy.rotation.y = nextRand() * Math.PI * 2;
        dummy.scale.set(sc, sc * (0.88 + nextRand() * 0.36), sc);
        dummy.updateMatrix();
        s1TaigaMesh.setMatrixAt(placed, dummy.matrix);

        const tone = 0.76 + nextRand() * 0.34;
        col.setRGB(0.09 * tone, 0.29 * tone, 0.16 * tone);
        s1TaigaMesh.setColorAt(placed, col);
        placed++;
    }

    s1TaigaMesh.count = placed;
    s1TaigaMesh.instanceMatrix.needsUpdate = true;
    if (s1TaigaMesh.instanceColor) s1TaigaMesh.instanceColor.needsUpdate = true;
    sakhalin1Group.add(s1TaigaMesh);
    s1TaigaPoints = createTaigaPointsFromInstanced(s1TaigaMesh, 1.55);
    sakhalin1Group.add(s1TaigaPoints);
    updateTaigaPointsTint();
}

let s1SeaIceDayMesh = null;
let s1SeaIceDayFloes = [];

function isS1FloeClearOfLand(fx, fz, radius, extraPad) {
    const pad = (extraPad !== undefined) ? extraPad : 0.95;
    const centerLimit = pad < 0.45 ? -0.14 : -0.35;
    const ringLimit = pad < 0.45 ? -0.06 : -0.22;
    if (getAnyLandElevation(fx, fz) > centerLimit) return false;
    const checkR = radius + pad;
    for (let k = 0; k < 8; k++) {
        const a = k * (Math.PI * 0.25);
        if (getAnyLandElevation(fx + Math.cos(a) * checkR, fz + Math.sin(a) * checkR) > ringLimit) {
            return false;
        }
    }
    return true;
}

function buildSakhalin1SeaIce() {
    // =========================================================================
    // СЛОЙ A (ЗИМА + НОЧЬ): единый природный стиль со льдом S2 и Татарского пролива
    // Восточно-Сахалинский пояс рисуется единым seaIceMesh во всех 4 проектах (без дубля и подмены);
    // здесь строим материковые/дальние зоны: Шантары, Охотск, Сов. Гавань, Япония, бухты Владивостока
    // =========================================================================
    const floeCount = 340;
    const iceGeo = (typeof createBeveledFloeGeometry === 'function')
        ? createBeveledFloeGeometry(6, 0.98, 1.08, 0.155, 0.050, 0.24, 4177)
        : new THREE.CylinderGeometry(0.98, 1.08, 0.155, 6);
    const iceMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.44,
        metalness: 0.03,
        flatShading: false,
        transparent: true,
        opacity: 0.0,
        depthWrite: true,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -2
    });

    s1SeaIceMesh = new THREE.InstancedMesh(iceGeo, iceMat, floeCount);
    s1SeaIceMesh.visible = false;
    s1SeaIceFloes = [];

    let seed = 42913;
    function nextRand() {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
    }

    const icePalette = [
        new THREE.Color(0xeef6fe),
        new THREE.Color(0xe6f2fd),
        new THREE.Color(0xdfeefb),
        new THREE.Color(0xebf5fe)
    ];

    // Эллипсы Шантарских островов (чтобы лёд плотно окружал острова, не залезая на их сушу)
    const shantarIslandsXZ = [
        { lon: 137.55, lat: 54.92, rx: 3.1, rz: 2.4 }, // Большой Шантар
        { lon: 137.15, lat: 54.68, rx: 1.5, rz: 1.1 }, // Феклистова
        { lon: 137.88, lat: 54.52, rx: 1.1, rz: 0.85 } // Малый Шантар
    ].map(isl => {
        const [ix, iz] = lonLatToXZ(isl.lon, isl.lat);
        return { x: ix, z: iz, rx: isl.rx, rz: isl.rz };
    });

    function isClearOfShantarIslands(fx, fz, rad) {
        for (let i = 0; i < shantarIslandsXZ.length; i++) {
            const isl = shantarIslandsXZ[i];
            const ex = (fx - isl.x) / (isl.rx + rad + 0.35);
            const ez = (fz - isl.z) / (isl.rz + rad + 0.35);
            if (ex * ex + ez * ez < 1.0) return false;
        }
        return true;
    }

    // Точный полигон Хоккайдо (для плотной прибрежной полосы льдин у северного берега Японии без наезда на сушу)
    const hokkaidoPolyRaw = smoothPolygonLonLat([
        [141.94, 45.52], [142.95, 44.62], [144.20, 44.04], [145.32, 44.34],
        [145.04, 43.94], [145.78, 43.38], [144.38, 42.98], [143.25, 41.93],
        [142.20, 42.45], [141.35, 42.65], [140.92, 42.32], [141.15, 41.80],
        [140.73, 41.76], [140.12, 41.42], [139.85, 42.10], [140.40, 43.30],
        [141.35, 43.35], [141.65, 44.45]
    ], 1);
    const hokkaidoPolyXZ = hokkaidoPolyRaw.map(([lo, la]) => lonLatToXZ(lo, la));

    // Полигоны южных Курил (Кунашир и Итуруп) для аккуратной подсыпки дрейфующего льда вдоль гряды без наезда на острова
    const kunashirPolyXZ = [
        [145.42, 43.72], [145.78, 43.82], [146.52, 44.46],
        [146.22, 44.52], [145.55, 44.05]
    ].map(([lo, la]) => lonLatToXZ(lo, la));
    const iturupPolyXZ = [
        [146.92, 44.45], [147.62, 44.78], [148.88, 45.42], [148.72, 45.56],
        [147.82, 45.22], [147.18, 44.82]
    ].map(([lo, la]) => lonLatToXZ(lo, la));

    function distToPolyRingXZ(px, pz, poly) {
        let bestSq = Infinity;
        const n = poly.length;
        for (let i = 0; i < n; i++) {
            const a = poly[i];
            const b = poly[(i + 1) % n];
            const abx = b[0] - a[0];
            const abz = b[1] - a[1];
            const lenSq = abx * abx + abz * abz;
            let t = 0;
            if (lenSq > 1e-8) {
                t = ((px - a[0]) * abx + (pz - a[1]) * abz) / lenSq;
                if (t < 0) t = 0;
                else if (t > 1) t = 1;
            }
            const dx = px - (a[0] + abx * t);
            const dz = pz - (a[1] + abz * t);
            const dSq = dx * dx + dz * dz;
            if (dSq < bestSq) bestSq = dSq;
        }
        return Math.sqrt(bestSq);
    }

    function getHokkaidoNorthCoastLat(lon) {
        if (lon <= 142.95) {
            const t = (lon - 141.94) / (142.95 - 141.94);
            return 45.52 + (44.62 - 45.52) * t;
        }
        if (lon <= 144.20) {
            const t = (lon - 142.95) / (144.20 - 142.95);
            return 44.62 + (44.04 - 44.62) * t;
        }
        const t = Math.min(1, (lon - 144.20) / (145.32 - 144.20));
        return 44.04 + (44.34 - 44.04) * t;
    }

    // Ночные зоны дальних акваторий S1/СХВ (выверено по спутнику NASA):
    // 1) shantarSea — внешняя кромка дрейфующего льда вокруг припай-корки Шантарских островов
    // 2) northOkhotsk — прибрежный пояс Аян-Охотск (ужат в открытом океане за Охой, где на спутнике чистая вода)
    // 3) tatarSouth — аккуратная редкая цепочка от низа Татарского пролива вниз вдоль берега ДВ (без фанатизма)
    // 4) hokkaidoRyu — выразительный прибрежный лёд (рюхё) плотно вдоль северного/северо-восточного берега Японии
    // 5) southKurils — немного дрейфующих льдин вдоль охотской стороны южных Курил (Кунашир и Итуруп)
    // 6) vladBays — прибрежные бухты залива Петра Великого
    const zones = [
        { lonMin: 135.40, lonMax: 139.85, latMin: 54.05, latMax: 56.85, quota: 58,  mode: 'shantarSea',   sizeScale: 1.24, shorePad: 0.48, minGapMult: 1.15, minGapAdd: 0.42 },
        { lonMin: 137.80, lonMax: 147.80, latMin: 54.15, latMax: 59.35, quota: 62,  mode: 'northOkhotsk', sizeScale: 1.44, shorePad: 0.65, minGapMult: 1.26, minGapAdd: 0.78 },
        { lonMin: 138.20, lonMax: 141.95, latMin: 46.50, latMax: 50.65, quota: 22,  mode: 'tatarSouth',   sizeScale: 0.82, shorePad: 0.58, minGapMult: 1.28, minGapAdd: 0.75 },
        { lonMin: 142.20, lonMax: 145.35, latMin: 44.02, latMax: 45.55, quota: 34,  mode: 'hokkaidoRyu',  sizeScale: 0.90, shorePad: 0.22, minGapMult: 1.06, minGapAdd: 0.22 },
        { lonMin: 145.25, lonMax: 148.75, latMin: 44.05, latMax: 45.85, quota: 14,  mode: 'southKurils',  sizeScale: 0.80, shorePad: 0.25, minGapMult: 1.18, minGapAdd: 0.42 },
        { lonMin: 131.35, lonMax: 133.15, latMin: 42.65, latMax: 43.42, quota: 24,  mode: 'vladBays',     sizeScale: 0.58, shorePad: 0.45, minGapMult: 1.16, minGapAdd: 0.42 }
    ];

    let placed = 0;
    zones.forEach(z => {
        let zonePlaced = 0;
        let attempts = 0;
        while (zonePlaced < z.quota && placed < floeCount && attempts < 11000) {
            attempts++;
            let lat;
            let lon;
            let localSize = 1.0;

            if (z.mode === 'shantarSea') {
                // Внешняя кромка дрейфующего льда снаружи от припай-корки Шантар и вдоль берега к Аяну
                lon = z.lonMin + Math.pow(nextRand(), 1.15) * (z.lonMax - z.lonMin);
                lat = z.latMin + Math.pow(nextRand(), 0.92) * (z.latMax - z.latMin);
                localSize = 0.66 + 0.48 * nextRand();
            } else if (z.mode === 'northOkhotsk') {
                // Компактный северный пояс (Аян -> Охотск -> север Сахалина), БЕЗ лишнего льда далеко за Охой в океане
                lat = z.latMin + Math.pow(nextRand(), 0.76) * (z.latMax - z.latMin);
                const wave = Math.sin(lat * 1.15) * 0.85 + Math.cos(lat * 2.25) * 0.40;
                const isOuterTail = nextRand() < 0.16;
                const span = (isOuterTail ? 7.8 : 5.6) + wave;
                lon = z.lonMin + Math.pow(nextRand(), isOuterTail ? 1.18 : 1.72) * span;

                // Плавный вероятностный спад у Охотска (никакой линейной стенки)
                const softNorthEdge = 58.15 - Math.max(0, lon - 143.0) * 0.24 + Math.sin(lon * 0.85) * 0.42;
                if (lat > softNorthEdge) {
                    const overN = (lat - softNorthEdge) / 1.25;
                    if (overN >= 1.0 || nextRand() < Math.pow(overN, 1.15)) continue;
                }
                // Сильно ужимаем открытый океан восточнее Охи (на спутнике NASA там чистая вода)
                const softEastEdge = 143.2 + Math.max(0, (lat - 56.5) * 0.9) + Math.sin(lat * 1.2) * 0.75;
                if (lon > softEastEdge) {
                    const overE = (lon - softEastEdge) / 3.2;
                    if (overE >= 1.0 || nextRand() < Math.pow(overE, 1.10)) continue;
                }

                // Не накладываемся на ядро припая в Амурском лимане и Шантарскую прибрежную корку
                if (lat < 54.35 && lon > 139.65 && lon < 142.45) continue;
                if (lat < 54.90 && lon > 139.85 && lon < 142.35 && nextRand() < 0.62) continue;
                if (lat < 54.40 && lon > 142.65) continue;

                const westDense = Math.max(0, 1.0 - (lon - z.lonMin) / Math.max(1, span));
                localSize = (isOuterTail ? 0.50 : 0.66) + 0.44 * westDense;
            } else if (z.mode === 'tatarSouth') {
                // Плавный редкий шлейф от низа Татарского пролива вниз вдоль берега ДВ (через Сов. Гавань до ~46.5°N)
                lat = z.latMin + Math.pow(nextRand(), 0.46) * (z.latMax - z.latMin);
                const latNorm = (lat - z.latMin) / Math.max(0.1, z.latMax - z.latMin);
                // Чем южнее по ДВ, тем реже и мельче (без фанатизма!)
                if (lat < 48.6 && nextRand() < 0.48) continue;
                // Привязываем долготу к линии материкового берега (от ~140.6 у 50.5°N до ~138.6 у 46.5°N)
                const coastApproxLon = 138.45 + latNorm * 2.15;
                const widthDeg = 0.45 + latNorm * 0.85;
                lon = coastApproxLon + Math.pow(nextRand(), 1.45) * widthDeg;
                localSize = 0.46 + 0.52 * latNorm;
            } else if (z.mode === 'hokkaidoRyu') {
                // Более выразительный прибрежный лёд (рюхё) плотно вдоль северного/северо-восточного берега Японии
                lon = 142.28 + nextRand() * (145.32 - 142.28);
                const coastLat = getHokkaidoNorthCoastLat(lon);
                // Узкая плотная полоса от берега (0.09° .. 0.65° на север), чуть шире к Сиретоко (восток)
                const eastBoost = Math.max(0, (lon - 143.5) / 1.8) * 0.22;
                const latOffset = 0.09 + Math.pow(nextRand(), 1.80) * (0.48 + eastBoost);
                lat = coastLat + latOffset;
                const shoreProx = Math.max(0, 1.0 - latOffset / (0.62 + eastBoost));
                localSize = 0.56 + 0.48 * shoreProx;
            } else if (z.mode === 'southKurils') {
                // Немного дрейфующих льдин вдоль охотской (северо-западной) стороны южных Курил (Кунашир и Итуруп)
                lon = 145.35 + Math.pow(nextRand(), 1.25) * (148.60 - 145.35);
                const ridgeLat = 43.92 + (lon - 145.35) * 0.46;
                const latOffset = 0.14 + Math.pow(nextRand(), 1.65) * 0.62;
                lat = ridgeLat + latOffset;
                localSize = 0.54 + 0.42 * nextRand();
            } else {
                lat = z.latMin + nextRand() * (z.latMax - z.latMin);
                lon = z.lonMin + nextRand() * (z.lonMax - z.lonMin);
            }

            const [fx, fz] = lonLatToXZ(lon, lat);
            const landH = getAnyLandElevation(fx, fz);
            if (landH > (z.shorePad < 0.45 ? -0.14 : -0.35)) continue;
            // Для shantarSea держимся снаружи от прибрежной припай-корки (корку строит tatarIce)
            if (z.mode === 'shantarSea' && landH > -0.98) continue;
            // Для спуска вдоль ДВ (южнее 49.5°N) держимся тонкой цепочкой ближе к материковому берегу
            if (z.mode === 'tatarSouth' && lat < 49.55 && landH < -1.45) continue;
            if (z.mode === 'vladBays' && landH < -1.15) continue;

            const sx = (0.78 + nextRand() * 0.92) * z.sizeScale * localSize;
            const sz = (0.78 + nextRand() * 0.92) * z.sizeScale * localSize;
            const approxRad = Math.max(sx, sz) * 1.06;

            if (!isS1FloeClearOfLand(fx, fz, approxRad, z.shorePad)) continue;
            if ((z.mode === 'shantarSea' || z.mode === 'northOkhotsk') && !isClearOfShantarIslands(fx, fz, approxRad)) continue;

            // Для Японии проверяем точное прилегание без залезания на сушу Хоккайдо и Кунашира
            if (z.mode === 'hokkaidoRyu') {
                if (isPointInPolygon(fx, fz, hokkaidoPolyXZ) || isPointInPolygon(fx, fz, kunashirPolyXZ)) continue;
                const dHok = distToPolyRingXZ(fx, fz, hokkaidoPolyXZ);
                if (dHok < approxRad * 0.85 + 0.25 || dHok > approxRad + 7.2) continue;
                if (distToPolyRingXZ(fx, fz, kunashirPolyXZ) < approxRad + 0.35) continue;
            }
            // Для южных Курил проверяем, чтобы льдины лежали рядом с Кунаширом/Итурупом без наезда на острова
            if (z.mode === 'southKurils') {
                if (isPointInPolygon(fx, fz, hokkaidoPolyXZ) || isPointInPolygon(fx, fz, kunashirPolyXZ) || isPointInPolygon(fx, fz, iturupPolyXZ)) continue;
                const dKun = distToPolyRingXZ(fx, fz, kunashirPolyXZ);
                const dItu = distToPolyRingXZ(fx, fz, iturupPolyXZ);
                const minK = Math.min(dKun, dItu);
                if (minK < approxRad * 0.85 + 0.35 || minK > approxRad + 8.5) continue;
            }

            // Не перекрываемся с единым Восточно-Сахалинским поясом (seaIceFloes)
            let overlaps = false;
            if (typeof seaIceFloes !== 'undefined' && seaIceFloes.length > 0 && (z.mode === 'northOkhotsk' || z.mode === 'hokkaidoRyu')) {
                for (let k = 0; k < seaIceFloes.length; k++) {
                    const o = seaIceFloes[k];
                    const minD = (approxRad + o.rad) * 1.18 + 0.55;
                    const dx = fx - o.x;
                    const dz = fz - o.z;
                    if (dx * dx + dz * dz < minD * minD) {
                        overlaps = true;
                        break;
                    }
                }
            }
            if (overlaps) continue;

            for (let k = 0; k < s1SeaIceFloes.length; k++) {
                const o = s1SeaIceFloes[k];
                const minD = (approxRad + o.rad) * z.minGapMult + z.minGapAdd;
                const dx = fx - o.x;
                const dz = fz - o.z;
                if (dx * dx + dz * dz < minD * minD) {
                    overlaps = true;
                    break;
                }
            }
            if (overlaps) continue;

            const yLayer = 0.088 + (placed % 4) * 0.003;
            // Часть льдин в открытом море и на кромке пролива плавно переплывает/дрейфует,
            // а прибрежные (Шантары, Япония, бухты) мягко подёргиваются на месте
            const isDrifter = (z.mode === 'northOkhotsk' && nextRand() < 0.55) ||
                              (z.mode === 'tatarSouth' && nextRand() < 0.65) ||
                              (z.mode === 'shantarSea' && lon > 138.6 && nextRand() < 0.30);

            const floe = {
                x: fx,
                z: fz,
                yBase: yLayer,
                rad: approxRad,
                rotY: nextRand() * Math.PI * 2,
                rotSpeed: 0,
                scaleX: sx,
                scaleZ: sz,
                phase: nextRand() * Math.PI * 2,
                zoneMode: z.mode,
                shorePad: z.shorePad,
                isDrifter: isDrifter,
                driftAmpX: isDrifter ? (0.48 + nextRand() * 0.62) : (0.12 + nextRand() * 0.10),
                driftAmpZ: isDrifter ? (0.52 + nextRand() * 0.72) : (0.12 + nextRand() * 0.10),
                driftFreq: isDrifter ? (0.11 + nextRand() * 0.09) : (0.30 + nextRand() * 0.16),
                yawAmp: isDrifter ? (0.06 + nextRand() * 0.08) : 0.018
            };
            s1SeaIceFloes.push(floe);

            _iceDummy.position.set(floe.x, floe.yBase, floe.z);
            _iceDummy.rotation.set(0, floe.rotY, 0);
            _iceDummy.scale.set(floe.scaleX, 1, floe.scaleZ);
            _iceDummy.updateMatrix();
            s1SeaIceMesh.setMatrixAt(placed, _iceDummy.matrix);
            s1SeaIceMesh.setColorAt(placed, icePalette[placed % icePalette.length]);
            placed++;
            zonePlaced++;
        }
    });

    s1SeaIceMesh.count = placed;
    s1SeaIceMesh.instanceMatrix.needsUpdate = true;
    if (s1SeaIceMesh.instanceColor) s1SeaIceMesh.instanceColor.needsUpdate = true;
    sakhalin1Group.add(s1SeaIceMesh);

    // =========================================================================
    // СЛОЙ B (ЗИМА + ДЕНЬ): чистый дневной лёд (Шантары, Аян, Николаевск-на-Амуре; мало в океане)
    // =========================================================================
    const dayFloeCount = 320;
    const dayIceMat = iceMat.clone();
    dayIceMat.color.setHex(0x5aa3d6);
    dayIceMat.roughness = 0.62;
    dayIceMat.opacity = isWinterMode ? 1.0 : 0.0;
    s1SeaIceDayMesh = new THREE.InstancedMesh(iceGeo, dayIceMat, dayFloeCount);
    s1SeaIceDayMesh.visible = isWinterMode;
    s1SeaIceDayFloes = [];

    let daySeed = 88421;
    function nextDayRand() {
        daySeed = (daySeed * 1664525 + 1013904223) >>> 0;
        return daySeed / 4294967296;
    }

    const dayZones = [
        { lonMin: 135.20, lonMax: 144.80, latMin: 53.20, latMax: 58.10, quota: 98,  mode: 'northOkhotsk', sizeScale: 1.58 },
        { lonMin: 139.85, lonMax: 142.85, latMin: 52.85, latMax: 54.95, quota: 44,  mode: 'sakhalinBay',  sizeScale: 1.15 },
        { lonMin: 142.85, lonMax: 147.80, latMin: 45.80, latMax: 53.40, quota: 70,  mode: 'eastOkhotsk',  sizeScale: 1.34 },
        { lonMin: 143.75, lonMax: 147.10, latMin: 44.30, latMax: 45.75, quota: 18,  mode: 'hokkaidoRyu',  sizeScale: 1.18 },
        { lonMin: 131.35, lonMax: 133.15, latMin: 42.65, latMax: 43.42, quota: 11,  mode: 'vladBays',     sizeScale: 0.62 }
    ];

    let dayPlaced = 0;
    dayZones.forEach(z => {
        let zonePlaced = 0;
        let attempts = 0;
        while (zonePlaced < z.quota && dayPlaced < dayFloeCount && attempts < 9500) {
            attempts++;
            let lat;
            let lon;
            let localSize = 1.0;

            if (z.mode === 'northOkhotsk') {
                lat = z.latMin + Math.pow(nextDayRand(), 1.35) * (z.latMax - z.latMin);
                const wave = Math.sin(lat * 1.15) * 0.70 + Math.cos(lat * 2.4) * 0.30;
                const isOuterTail = nextDayRand() < 0.06;
                const span = (isOuterTail ? 9.2 : 6.6) + wave;
                lon = z.lonMin + Math.pow(nextDayRand(), isOuterTail ? 1.35 : 2.05) * span;
                const northCoastCap = lon <= 143.2 ? 58.10 : (58.10 - (lon - 143.2) * 0.35);
                if (lat > northCoastCap) continue;
                if ((lat > 57.05 || (lat > 56.45 && lon > 140.8)) && nextDayRand() < 0.78) continue;
                const westDense = Math.max(0, 1.0 - (lon - z.lonMin) / Math.max(1, span));
                localSize = (isOuterTail ? 0.45 : 0.62) + 0.48 * westDense;
            } else if (z.mode === 'sakhalinBay') {
                lat = z.latMin + nextDayRand() * (z.latMax - z.latMin);
                lon = z.lonMin + nextDayRand() * (z.lonMax - z.lonMin);
                localSize = 0.62 + 0.52 * nextDayRand();
            } else if (z.mode === 'eastOkhotsk') {
                lat = z.latMin + Math.pow(nextDayRand(), 0.74) * (z.latMax - z.latMin);
                const latNorm = (lat - z.latMin) / (z.latMax - z.latMin);
                let coastBaseLon = 143.15;
                if (lat < 47.25) coastBaseLon = 143.48;
                else if (lat < 48.25) coastBaseLon = 143.18;
                else if (lat < 50.0) coastBaseLon = 142.85;
                const wave = Math.sin(lat * 1.25) * 0.65 + Math.cos(lat * 2.65) * 0.30;
                const isOuterTail = nextDayRand() < 0.08;
                const baseWidth = (1.5 + 2.2 * latNorm) + wave + (isOuterTail ? 1.4 : 0.0);
                lon = coastBaseLon + Math.pow(nextDayRand(), isOuterTail ? 1.25 : 1.85) * Math.max(1.0, baseWidth);
                const kurilRidgeLat = 43.95 + (lon - 145.4) * 0.44;
                if (lon > 145.3 && lat < kurilRidgeLat + 0.55) continue;
                const shoreProx = Math.max(0, 1.0 - (lon - coastBaseLon) / Math.max(1.2, baseWidth));
                localSize = (isOuterTail ? 0.44 : 0.56) + 0.52 * (0.55 * shoreProx + 0.45 * latNorm) * (0.82 + nextDayRand() * 0.36);
            } else if (z.mode === 'hokkaidoRyu') {
                lat = z.latMin + Math.pow(nextDayRand(), 0.78) * (z.latMax - z.latMin);
                lon = z.lonMin + Math.pow(nextDayRand(), 1.25) * (z.lonMax - z.lonMin);
                const hokkaidoCoastLat = 45.45 - (lon - 141.8) * 0.42;
                if (lon < 145.6 && lat < hokkaidoCoastLat + 0.35) continue;
                const kurilLineLat = 43.95 + (lon - 145.4) * 0.44;
                if (lon >= 145.2 && lat < kurilLineLat + 0.48) continue;
                localSize = 0.65 + 0.45 * nextDayRand();
            } else {
                lat = z.latMin + nextDayRand() * (z.latMax - z.latMin);
                lon = z.lonMin + nextDayRand() * (z.lonMax - z.lonMin);
            }

            const [fx, fz] = lonLatToXZ(lon, lat);
            const landH = getAnyLandElevation(fx, fz);
            if (landH > -0.35) continue;
            if (z.mode === 'vladBays' && landH < -1.15) continue;

            const sx = (0.76 + nextDayRand() * 0.98) * z.sizeScale * localSize;
            const sz = (0.76 + nextDayRand() * 0.98) * z.sizeScale * localSize;
            const approxRad = Math.max(sx, sz) * 1.15;
            if (!isS1FloeClearOfLand(fx, fz, approxRad)) continue;

            let overlaps = false;
            for (let k = 0; k < s1SeaIceDayFloes.length; k++) {
                const o = s1SeaIceDayFloes[k];
                const minD = (approxRad + o.rad) * 1.18 + 0.62;
                const dx = fx - o.x;
                const dz = fz - o.z;
                if (dx * dx + dz * dz < minD * minD) {
                    overlaps = true;
                    break;
                }
            }
            if (overlaps) continue;

            const yLayer = 0.092 + (dayPlaced % 4) * 0.003;
            const floe = {
                x: fx,
                z: fz,
                yBase: yLayer,
                rad: approxRad,
                rotY: nextDayRand() * Math.PI * 2,
                rotSpeed: 0,
                scaleX: sx,
                scaleZ: sz,
                phase: nextDayRand() * Math.PI * 2,
                zoneMode: z.mode
            };
            s1SeaIceDayFloes.push(floe);

            _iceDummy.position.set(floe.x, floe.yBase, floe.z);
            _iceDummy.rotation.set(0, floe.rotY, 0);
            _iceDummy.scale.set(floe.scaleX, 1, floe.scaleZ);
            _iceDummy.updateMatrix();
            s1SeaIceDayMesh.setMatrixAt(dayPlaced, _iceDummy.matrix);
            s1SeaIceDayMesh.setColorAt(dayPlaced, icePalette[dayPlaced % icePalette.length]);
            dayPlaced++;
            zonePlaced++;
        }
    });

    s1SeaIceDayMesh.count = dayPlaced;
    s1SeaIceDayMesh.instanceMatrix.needsUpdate = true;
    if (s1SeaIceDayMesh.instanceColor) s1SeaIceDayMesh.instanceColor.needsUpdate = true;
    sakhalin1Group.add(s1SeaIceDayMesh);
}

function updateSakhalin1SeaIce(dt, elapsed) {
    const wMix = (typeof winterMix !== 'undefined') ? winterMix : (isWinterMode ? 1.0 : 0.0);
    if (!s1SeaIceMesh && !s1SeaIceDayMesh) return;

    const mlRaw = (typeof mainlandFade !== 'undefined') ? mainlandFade.alpha : (isFarEastProject() ? 1 : 0);
    const mlVisual = mlRaw * mlRaw * (3.0 - 2.0 * mlRaw);
    const rawS1 = (typeof projectCrossfade !== 'undefined') ? projectCrossfade.s1Alpha : (isFarEastProject() ? 1 : 0);
    const iceBase = wMix * wMix * (3.0 - 2.0 * wMix) * mlVisual * rawS1;
    const nightEase = nightMix * nightMix * (3.0 - 2.0 * nightMix);
    const dayEase = 1.0 - nightEase;

    if (s1SeaIceMesh && s1SeaIceMesh.material) {
        const nOp = iceBase * nightEase;
        s1SeaIceMesh.visible = nOp > 0.015;
        s1SeaIceMesh.material.opacity = nOp;
        s1SeaIceMesh.material.depthWrite = nOp > 0.92;
    }
    if (s1SeaIceDayMesh && s1SeaIceDayMesh.material) {
        const dOp = iceBase * dayEase;
        s1SeaIceDayMesh.visible = dOp > 0.015;
        s1SeaIceDayMesh.material.opacity = dOp;
        s1SeaIceDayMesh.material.depthWrite = dOp > 0.92;
    }
    if (wMix <= 0.01) return;

    const iceMix = (typeof tatarIce !== 'undefined') ? tatarIce.fastIceMix : 0.0;
    const ships = [];
    if (typeof tatarIce !== 'undefined' && tatarIce.tankerObj && tatarIce.tankerObj.visible) {
        ships.push({ x: tatarIce.tankerObj.position.x, z: tatarIce.tankerObj.position.z, r: 5.2 });
    }
    if (typeof farEastAlive !== 'undefined' && farEastAlive.ferryGroup && farEastAlive.ferryGroup.visible) {
        ships.push({ x: farEastAlive.ferryGroup.position.x, z: farEastAlive.ferryGroup.position.z, r: 4.5 });
    }
    const fastZone = (typeof tatarIce !== 'undefined' && tatarIce.boundsXZ) ? tatarIce.boundsXZ : null;

    // 1) Анимация ночного слоя (часть льдин мягко подёргивается на месте, часть плавно дрейфует без заезда на берег)
    if (s1SeaIceMesh && s1SeaIceMesh.visible) {
        for (let i = 0; i < s1SeaIceFloes.length; i++) {
            const floe = s1SeaIceFloes[i];
            if (floe.pushX === undefined) { floe.pushX = 0; floe.pushZ = 0; }

            const ampX = floe.driftAmpX !== undefined ? floe.driftAmpX : 0.24;
            const ampZ = floe.driftAmpZ !== undefined ? floe.driftAmpZ : 0.24;
            const freq = floe.driftFreq !== undefined ? floe.driftFreq : 0.32;
            const offX = Math.sin(elapsed * freq + floe.phase) * ampX;
            const offZ = Math.cos(elapsed * (freq * 0.86) + floe.phase * 1.2) * ampZ;
            let driftX = floe.x + offX;
            let driftZ = floe.z + offZ;
            if (floe.isDrifter && !isS1FloeClearOfLand(driftX, driftZ, floe.rad * 0.82, floe.shorePad || 0.5)) {
                driftX = floe.x + offX * 0.22;
                driftZ = floe.z + offZ * 0.22;
            }
            let curX = driftX + floe.pushX;
            let curZ = driftZ + floe.pushZ;

            let pushed = false;
            for (let s = 0; s < ships.length; s++) {
                const sh = ships[s];
                const dx = curX - sh.x;
                const dz = curZ - sh.z;
                const distSq = dx * dx + dz * dz;
                if (distSq < sh.r * sh.r) {
                    const dist = Math.sqrt(distSq) || 0.05;
                    const nx = dx / dist;
                    const nz = dz / dist;
                    const targetPush = (sh.r - dist) * 1.15;
                    const cpx = floe.pushX + nx * targetPush * Math.min(1, dt * 8.0);
                    const cpz = floe.pushZ + nz * targetPush * Math.min(1, dt * 8.0);
                    if (isS1FloeClearOfLand(driftX + cpx, driftZ + cpz, floe.rad * 0.85, floe.shorePad || 0.5)) {
                        floe.pushX = cpx;
                        floe.pushZ = cpz;
                    }
                    pushed = true;
                }
            }
            if (!pushed) {
                const relax = Math.min(1, dt * 0.55);
                floe.pushX += (0 - floe.pushX) * relax;
                floe.pushZ += (0 - floe.pushZ) * relax;
            }

            // Прячем только те редкие льдины, которые попали в само сплошное ядро припая (не трогаем плавные северную и южную кромки!)
            let zoneScale = 1.0;
            if (iceMix > 0.02 && fastZone && floe.zoneMode !== 'tatarSouth') {
                const corePadZ = (fastZone.maxZ - fastZone.minZ) * 0.22;
                const inCore = floe.x >= fastZone.minX + 1.5 && floe.x <= fastZone.maxX - 1.5 &&
                               floe.z >= fastZone.minZ + corePadZ && floe.z <= fastZone.maxZ - corePadZ;
                if (inCore) {
                    zoneScale = Math.max(0.001, 1.0 - iceMix * 0.98);
                }
            }

            const yawOsc = floe.yawAmp ? Math.sin(elapsed * (freq * 0.72) + floe.phase) * floe.yawAmp : 0;
            _iceDummy.position.set(
                driftX + floe.pushX,
                (floe.yBase || 0.088) + Math.sin(elapsed * 1.25 + floe.phase) * 0.010,
                driftZ + floe.pushZ
            );
            _iceDummy.rotation.set(0, floe.rotY + yawOsc, 0);
            _iceDummy.scale.set(floe.scaleX * zoneScale, zoneScale, floe.scaleZ * zoneScale);
            _iceDummy.updateMatrix();
            s1SeaIceMesh.setMatrixAt(i, _iceDummy.matrix);
        }
        s1SeaIceMesh.instanceMatrix.needsUpdate = true;
    }

    // 2) Анимация дневного слоя (плавное покачивание + разведение без вращения и без заезда на берег)
    if (s1SeaIceDayMesh && s1SeaIceDayMesh.visible) {
        const nDay = s1SeaIceDayFloes.length;
        for (let i = 0; i < nDay; i++) {
            const floe = s1SeaIceDayFloes[i];
            if (floe.pushX === undefined) { floe.pushX = 0; floe.pushZ = 0; }

            const driftX = floe.x + Math.sin(elapsed * 0.35 + floe.phase) * 0.26;
            const driftZ = floe.z + Math.cos(elapsed * 0.30 + floe.phase) * 0.26;
            let curX = driftX + floe.pushX;
            let curZ = driftZ + floe.pushZ;

            let pushed = false;
            for (let s = 0; s < ships.length; s++) {
                const sh = ships[s];
                const dx = curX - sh.x;
                const dz = curZ - sh.z;
                const distSq = dx * dx + dz * dz;
                if (distSq < sh.r * sh.r) {
                    const dist = Math.sqrt(distSq) || 0.05;
                    const nx = dx / dist;
                    const nz = dz / dist;
                    const targetPush = (sh.r - dist) * 1.15;
                    const cpx = floe.pushX + nx * targetPush * Math.min(1, dt * 8.0);
                    const cpz = floe.pushZ + nz * targetPush * Math.min(1, dt * 8.0);
                    if (isS1FloeClearOfLand(driftX + cpx, driftZ + cpz, floe.rad * 0.85)) {
                        floe.pushX = cpx;
                        floe.pushZ = cpz;
                    }
                    pushed = true;
                }
            }
            if (!pushed) {
                const relax = Math.min(1, dt * 0.50);
                floe.pushX += (0 - floe.pushX) * relax;
                floe.pushZ += (0 - floe.pushZ) * relax;
            }
            floe._driftX = driftX;
            floe._driftZ = driftZ;
            floe._curX = driftX + floe.pushX;
            floe._curZ = driftZ + floe.pushZ;
        }

        for (let i = 0; i < nDay; i++) {
            const a = s1SeaIceDayFloes[i];
            for (let j = i + 1; j < nDay; j++) {
                const b = s1SeaIceDayFloes[j];
                const dx = a._curX - b._curX;
                if (dx > 14 || dx < -14) continue;
                const dz = a._curZ - b._curZ;
                if (dz > 14 || dz < -14) continue;
                const minDist = (a.rad + b.rad) * 1.12;
                const distSq = dx * dx + dz * dz;
                if (distSq < minDist * minDist) {
                    const dist = Math.sqrt(distSq) || 0.01;
                    const overlap = (minDist - dist) * 0.52;
                    const nx = dx / dist;
                    const nz = dz / dist;
                    const wA = b.rad / (a.rad + b.rad);
                    const wB = a.rad / (a.rad + b.rad);
                    a.pushX += nx * overlap * wA;
                    a.pushZ += nz * overlap * wA;
                    b.pushX -= nx * overlap * wB;
                    b.pushZ -= nz * overlap * wB;
                    a._curX = a._driftX + a.pushX;
                    a._curZ = a._driftZ + a.pushZ;
                    b._curX = b._driftX + b.pushX;
                    b._curZ = b._driftZ + b.pushZ;
                }
            }
        }

        for (let i = 0; i < nDay; i++) {
            const floe = s1SeaIceDayFloes[i];
            _iceDummy.position.set(
                floe._curX,
                (floe.yBase || 0.092) + Math.sin(elapsed * 1.3 + floe.phase) * 0.009,
                floe._curZ
            );
            _iceDummy.rotation.set(0, floe.rotY, 0);
            _iceDummy.scale.set(floe.scaleX, 1, floe.scaleZ);
            _iceDummy.updateMatrix();
            s1SeaIceDayMesh.setMatrixAt(i, _iceDummy.matrix);
        }
        s1SeaIceDayMesh.instanceMatrix.needsUpdate = true;
    }
}

const worldClouds = {
    built: false,
    group: null,
    floorMesh: null,
    floorGeo: null,
    floorMeta: null,
    capItems: [],
    // Текущие анимируемые параметры апертуры облаков
    curCx: 2,
    curCz: 8,
    curRx: 0,
    curRz: 0,
    curClosed: 1.0,
    // Параметры плавного перехода
    animating: false,
    animProgress: 1,
    animDuration: 1.4,
    startCx: 2, startCz: 8, startRx: 0, startRz: 0, startClosed: 1.0,
    endCx: 2,   endCz: 8,   endRx: 0,   endRz: 0,   endClosed: 1.0,
    onComplete: null,
    floorDirty: true
};

const WORLD_CLOUD_PRESETS = {
    sakhalin2: { cx: -12,  cz: -10, rx: 228, rz: 274, closed: 0.0 },
    sakhalin1: { cx: -120, cz: 5,   rx: 334, rz: 362, closed: 0.0 }
};

function getWorldCloudPreset(presetName) {
    const mobile = isMobileViewport();
    const w = viewportWidth || window.innerWidth || 1280;
    const h = viewportHeight || window.innerHeight || 720;
    const aspect = Math.max(0.45, Math.min(2.4, w / Math.max(1, h)));

    if (presetName === 'sakhalin1' || presetName === 'sakhalin3' || presetName === 'shv') {
        if (mobile) {
            return { cx: -116, cz: 8, rx: 338, rz: 372, closed: 0.0 };
        }
        const wideExtra = Math.max(0, (aspect - 1.55) * 42);
        return { cx: -124, cz: 5, rx: Math.round(372 + wideExtra), rz: 372, closed: 0.0 };
    }

    // Пресет для «Сахалин-2»: на ПК делаем горизонтальный радиус заметно шире,
    // чтобы облака не попадали в края широкоформатного монитора до сдвига камеры
    if (mobile) {
        return { cx: -6, cz: 4, rx: 232, rz: 282, closed: 0.0 };
    }
    const wideExtraS2 = Math.max(0, (aspect - 1.55) * 58);
    return { cx: -20, cz: 4, rx: Math.round(325 + wideExtraS2), rz: 286, closed: 0.0 };
}

function buildWorldLowPolyClouds() {
    if (worldClouds.built) return;
    worldClouds.built = true;

    worldClouds.group = new THREE.Group();
    // Добавляем прямо в scene, чтобы 3D-облака жили и в «Сахалин-2», и в «Сахалин-1»!
    scene.add(worldClouds.group);

    // Аналитический Beveled Dodecahedron (12 плоских граней + 3-сегментные скруглённые фаски и углы)
    const _bc = {"v":[-0.485,0.6211,0.5691,0,0.4358,0.8688,0.485,0.6211,0.5691,0.2997,0.9208,0.0841,-0.2997,0.9208,0.0841,-0.2997,-0.9208,0.0841,0.2997,-0.9208,0.0841,0.485,-0.6211,0.5691,0,-0.4358,0.8688,-0.485,-0.6211,0.5691,0.485,0.6211,-0.5691,0,0.4358,-0.8688,-0.485,0.6211,-0.5691,-0.2997,0.9208,-0.0841,0.2997,0.9208,-0.0841,0.2997,-0.9208,-0.0841,-0.2997,-0.9208,-0.0841,-0.485,-0.6211,-0.5691,0,-0.4358,-0.8688,0.485,-0.6211,-0.5691,0.9208,0.0841,0.2997,0.9208,0.0841,-0.2997,0.6211,0.5691,-0.485,0.4358,0.8688,0,0.6211,0.5691,0.485,-0.9208,0.0841,-0.2997,-0.9208,0.0841,0.2997,-0.6211,0.5691,0.485,-0.4358,0.8688,0,-0.6211,0.5691,-0.485,0.6211,-0.5691,0.485,0.4358,-0.8688,0,0.6211,-0.5691,-0.485,0.9208,-0.0841,-0.2997,0.9208,-0.0841,0.2997,-0.6211,-0.5691,-0.485,-0.4358,-0.8688,0,-0.6211,-0.5691,0.485,-0.9208,-0.0841,0.2997,-0.9208,-0.0841,-0.2997,0.0841,-0.2997,0.9208,0.5691,-0.485,0.6211,0.8688,0,0.4358,0.5691,0.485,0.6211,0.0841,0.2997,0.9208,-0.5691,-0.485,0.6211,-0.0841,-0.2997,0.9208,-0.0841,0.2997,0.9208,-0.5691,0.485,0.6211,-0.8688,0,0.4358,0.5691,-0.485,-0.6211,0.0841,-0.2997,-0.9208,0.0841,0.2997,-0.9208,0.5691,0.485,-0.6211,0.8688,0,-0.4358,-0.0841,-0.2997,-0.9208,-0.5691,-0.485,-0.6211,-0.8688,0,-0.4358,-0.5691,0.485,-0.6211,-0.0841,0.2997,-0.9208,-0.0339,0.4021,0.9029,-0.5189,0.5874,0.6031,-0.0633,0.3546,0.921,-0.5483,0.5399,0.6213,0.5189,0.5874,0.6031,0.0339,0.4021,0.9029,0.5483,0.5399,0.6213,0.0633,0.3546,0.921,0.3546,0.921,0.0633,0.5399,0.6213,0.5483,0.4021,0.9029,0.0339,0.5874,0.6031,0.5189,-0.2997,0.942,0.0294,0.2997,0.942,0.0294,-0.2997,0.942,-0.0294,0.2997,0.942,-0.0294,-0.5399,0.6213,0.5483,-0.3546,0.921,0.0633,-0.5874,0.6031,0.5189,-0.4021,0.9029,0.0339,0.2997,-0.942,0.0294,-0.2997,-0.942,0.0294,0.2997,-0.942,-0.0294,-0.2997,-0.942,-0.0294,0.5399,-0.6213,0.5483,0.3546,-0.921,0.0633,0.5874,-0.6031,0.5189,0.4021,-0.9029,0.0339,0.0339,-0.4021,0.9029,0.5189,-0.5874,0.6031,0.0633,-0.3546,0.921,0.5483,-0.5399,0.6213,-0.5189,-0.5874,0.6031,-0.0339,-0.4021,0.9029,-0.5483,-0.5399,0.6213,-0.0633,-0.3546,0.921,-0.3546,-0.921,0.0633,-0.5399,-0.6213,0.5483,-0.4021,-0.9029,0.0339,-0.5874,-0.6031,0.5189,0.0339,0.4021,-0.9029,0.5189,0.5874,-0.6031,0.0633,0.3546,-0.921,0.5483,0.5399,-0.6213,-0.5189,0.5874,-0.6031,-0.0339,0.4021,-0.9029,-0.5483,0.5399,-0.6213,-0.0633,0.3546,-0.921,-0.3546,0.921,-0.0633,-0.5399,0.6213,-0.5483,-0.4021,0.9029,-0.0339,-0.5874,0.6031,-0.5189,0.5399,0.6213,-0.5483,0.3546,0.921,-0.0633,0.5874,0.6031,-0.5189,0.4021,0.9029,-0.0339,-0.5399,-0.6213,-0.5483,-0.3546,-0.921,-0.0633,-0.5874,-0.6031,-0.5189,-0.4021,-0.9029,-0.0339,-0.0339,-0.4021,-0.9029,-0.5189,-0.5874,-0.6031,-0.0633,-0.3546,-0.921,-0.5483,-0.5399,-0.6213,0.5189,-0.5874,-0.6031,0.0339,-0.4021,-0.9029,0.5483,-0.5399,-0.6213,0.0633,-0.3546,-0.921,0.3546,-0.921,-0.0633,0.5399,-0.6213,-0.5483,0.4021,-0.9029,-0.0339,0.5874,-0.6031,-0.5189,0.942,0.0294,-0.2997,0.942,0.0294,0.2997,0.942,-0.0294,-0.2997,0.942,-0.0294,0.2997,0.6213,0.5483,-0.5399,0.921,0.0633,-0.3546,0.6031,0.5189,-0.5874,0.9029,0.0339,-0.4021,0.921,0.0633,0.3546,0.6213,0.5483,0.5399,0.9029,0.0339,0.4021,0.6031,0.5189,0.5874,-0.942,0.0294,0.2997,-0.942,0.0294,-0.2997,-0.942,-0.0294,0.2997,-0.942,-0.0294,-0.2997,-0.6213,0.5483,0.5399,-0.921,0.0633,0.3546,-0.6031,0.5189,0.5874,-0.9029,0.0339,0.4021,-0.921,0.0633,-0.3546,-0.6213,0.5483,-0.5399,-0.9029,0.0339,-0.4021,-0.6031,0.5189,-0.5874,0.921,-0.0633,-0.3546,0.6213,-0.5483,-0.5399,0.9029,-0.0339,-0.4021,0.6031,-0.5189,-0.5874,0.6213,-0.5483,0.5399,0.921,-0.0633,0.3546,0.6031,-0.5189,0.5874,0.9029,-0.0339,0.4021,-0.921,-0.0633,0.3546,-0.6213,-0.5483,0.5399,-0.9029,-0.0339,0.4021,-0.6031,-0.5189,0.5874,-0.6213,-0.5483,-0.5399,-0.921,-0.0633,-0.3546,-0.6031,-0.5189,-0.5874,-0.9029,-0.0339,-0.4021,0.0294,-0.2997,0.942,0.0294,0.2997,0.942,-0.0294,-0.2997,0.942,-0.0294,0.2997,0.942,0.0294,0.2997,-0.942,0.0294,-0.2997,-0.942,-0.0294,0.2997,-0.942,-0.0294,-0.2997,-0.942,-0.5774,-0.5774,-0.5774,-0.5774,-0.5774,0.5774,-0.5774,0.5774,-0.5774,-0.5774,0.5774,0.5774,0.5774,-0.5774,-0.5774,0.5774,-0.5774,0.5774,0.5774,0.5774,-0.5774,0.5774,0.5774,0.5774,0,-0.3568,-0.9342,0,-0.3568,0.9342,0,0.3568,-0.9342,0,0.3568,0.9342,-0.3568,-0.9342,0,-0.3568,0.9342,0,0.3568,-0.9342,0,0.3568,0.9342,0,-0.9342,0,-0.3568,0.9342,0,-0.3568,-0.9342,0,0.3568,0.9342,0,0.3568],"n":[0,0.851,0.526,0,0.851,0.526,0,0.851,0.526,0,0.851,0.526,0,0.851,0.526,0,-0.851,0.526,0,-0.851,0.526,0,-0.851,0.526,0,-0.851,0.526,0,-0.851,0.526,0,0.851,-0.526,0,0.851,-0.526,0,0.851,-0.526,0,0.851,-0.526,0,0.851,-0.526,0,-0.851,-0.526,0,-0.851,-0.526,0,-0.851,-0.526,0,-0.851,-0.526,0,-0.851,-0.526,0.851,0.526,0,0.851,0.526,0,0.851,0.526,0,0.851,0.526,0,0.851,0.526,0,-0.851,0.526,0,-0.851,0.526,0,-0.851,0.526,0,-0.851,0.526,0,-0.851,0.526,0,0.851,-0.526,0,0.851,-0.526,0,0.851,-0.526,0,0.851,-0.526,0,0.851,-0.526,0,-0.851,-0.526,0,-0.851,-0.526,0,-0.851,-0.526,0,-0.851,-0.526,0,-0.851,-0.526,0,0.526,0,0.851,0.526,0,0.851,0.526,0,0.851,0.526,0,0.851,0.526,0,0.851,-0.526,0,0.851,-0.526,0,0.851,-0.526,0,0.851,-0.526,0,0.851,-0.526,0,0.851,0.526,0,-0.851,0.526,0,-0.851,0.526,0,-0.851,0.526,0,-0.851,0.526,0,-0.851,-0.526,0,-0.851,-0.526,0,-0.851,-0.526,0,-0.851,-0.526,0,-0.851,-0.526,0,-0.851,-0.212,0.64,0.739,-0.212,0.64,0.739,-0.396,0.343,0.852,-0.396,0.343,0.852,0.212,0.64,0.739,0.212,0.64,0.739,0.396,0.343,0.852,0.396,0.343,0.852,0.343,0.852,0.396,0.343,0.852,0.396,0.64,0.739,0.212,0.64,0.739,0.212,0,0.983,0.183,0,0.983,0.183,0,0.983,-0.183,0,0.983,-0.183,-0.343,0.852,0.396,-0.343,0.852,0.396,-0.64,0.739,0.212,-0.64,0.739,0.212,0,-0.983,0.183,0,-0.983,0.183,0,-0.983,-0.183,0,-0.983,-0.183,0.343,-0.852,0.396,0.343,-0.852,0.396,0.64,-0.739,0.212,0.64,-0.739,0.212,0.212,-0.64,0.739,0.212,-0.64,0.739,0.396,-0.343,0.852,0.396,-0.343,0.852,-0.212,-0.64,0.739,-0.212,-0.64,0.739,-0.396,-0.343,0.852,-0.396,-0.343,0.852,-0.343,-0.852,0.396,-0.343,-0.852,0.396,-0.64,-0.739,0.212,-0.64,-0.739,0.212,0.212,0.64,-0.739,0.212,0.64,-0.739,0.396,0.343,-0.852,0.396,0.343,-0.852,-0.212,0.64,-0.739,-0.212,0.64,-0.739,-0.396,0.343,-0.852,-0.396,0.343,-0.852,-0.343,0.852,-0.396,-0.343,0.852,-0.396,-0.64,0.739,-0.212,-0.64,0.739,-0.212,0.343,0.852,-0.396,0.343,0.852,-0.396,0.64,0.739,-0.212,0.64,0.739,-0.212,-0.343,-0.852,-0.396,-0.343,-0.852,-0.396,-0.64,-0.739,-0.212,-0.64,-0.739,-0.212,-0.212,-0.64,-0.739,-0.212,-0.64,-0.739,-0.396,-0.343,-0.852,-0.396,-0.343,-0.852,0.212,-0.64,-0.739,0.212,-0.64,-0.739,0.396,-0.343,-0.852,0.396,-0.343,-0.852,0.343,-0.852,-0.396,0.343,-0.852,-0.396,0.64,-0.739,-0.212,0.64,-0.739,-0.212,0.983,0.183,0,0.983,0.183,0,0.983,-0.183,0,0.983,-0.183,0,0.852,0.396,-0.343,0.852,0.396,-0.343,0.739,0.212,-0.64,0.739,0.212,-0.64,0.852,0.396,0.343,0.852,0.396,0.343,0.739,0.212,0.64,0.739,0.212,0.64,-0.983,0.183,0,-0.983,0.183,0,-0.983,-0.183,0,-0.983,-0.183,0,-0.852,0.396,0.343,-0.852,0.396,0.343,-0.739,0.212,0.64,-0.739,0.212,0.64,-0.852,0.396,-0.343,-0.852,0.396,-0.343,-0.739,0.212,-0.64,-0.739,0.212,-0.64,0.852,-0.396,-0.343,0.852,-0.396,-0.343,0.739,-0.212,-0.64,0.739,-0.212,-0.64,0.852,-0.396,0.343,0.852,-0.396,0.343,0.739,-0.212,0.64,0.739,-0.212,0.64,-0.852,-0.396,0.343,-0.852,-0.396,0.343,-0.739,-0.212,0.64,-0.739,-0.212,0.64,-0.852,-0.396,-0.343,-0.852,-0.396,-0.343,-0.739,-0.212,-0.64,-0.739,-0.212,-0.64,0.183,0,0.983,0.183,0,0.983,-0.183,0,0.983,-0.183,0,0.983,0.183,0,-0.983,0.183,0,-0.983,-0.183,0,-0.983,-0.183,0,-0.983,-0.577,-0.577,-0.577,-0.577,-0.577,0.577,-0.577,0.577,-0.577,-0.577,0.577,0.577,0.577,-0.577,-0.577,0.577,-0.577,0.577,0.577,0.577,-0.577,0.577,0.577,0.577,0,-0.357,-0.934,0,-0.357,0.934,0,0.357,-0.934,0,0.357,0.934,-0.357,-0.934,0,-0.357,0.934,0,0.357,-0.934,0,0.357,0.934,0,-0.934,0,-0.357,0.934,0,-0.357,-0.934,0,0.357,0.934,0,0.357],"i":[0,1,2,0,2,3,0,3,4,5,6,7,5,7,8,5,8,9,10,11,12,10,12,13,10,13,14,15,16,17,15,17,18,15,18,19,20,21,22,20,22,23,20,23,24,25,26,27,25,27,28,25,28,29,30,31,32,30,32,33,30,33,34,35,36,37,35,37,38,35,38,39,40,41,42,40,42,43,40,43,44,45,46,47,45,47,48,45,48,49,50,51,52,50,52,53,50,53,54,55,56,57,55,57,58,55,58,59,0,60,1,0,61,60,61,62,60,61,63,62,63,47,62,63,48,47,1,64,2,1,65,64,65,66,64,65,67,66,67,43,66,67,44,43,2,68,3,2,69,68,69,70,68,69,71,70,71,23,70,71,24,23,3,72,4,3,73,72,73,74,72,73,75,74,75,13,74,75,14,13,4,76,0,4,77,76,77,78,76,77,79,78,79,27,78,79,28,27,5,80,6,5,81,80,81,82,80,81,83,82,83,15,82,83,16,15,6,84,7,6,85,84,85,86,84,85,87,86,87,30,86,87,31,30,7,88,8,7,89,88,89,90,88,89,91,90,91,40,90,91,41,40,8,92,9,8,93,92,93,94,92,93,95,94,95,45,94,95,46,45,9,96,5,9,97,96,97,98,96,97,99,98,99,36,98,99,37,36,10,100,11,10,101,100,101,102,100,101,103,102,103,52,102,103,53,52,11,104,12,11,105,104,105,106,104,105,107,106,107,58,106,107,59,58,12,108,13,12,109,108,109,110,108,109,111,110,111,28,110,111,29,28,14,112,10,14,113,112,113,114,112,113,115,114,115,22,114,115,23,22,16,116,17,16,117,116,117,118,116,117,119,118,119,35,118,119,36,35,17,120,18,17,121,120,121,122,120,121,123,122,123,55,122,123,56,55,18,124,19,18,125,124,125,126,124,125,127,126,127,50,126,127,51,50,19,128,15,19,129,128,129,130,128,129,131,130,131,31,130,131,32,31,20,132,21,20,133,132,133,134,132,133,135,134,135,33,134,135,34,33,21,136,22,21,137,136,137,138,136,137,139,138,139,53,138,139,54,53,24,140,20,24,141,140,141,142,140,141,143,142,143,42,142,143,43,42,25,144,26,25,145,144,145,146,144,145,147,146,147,38,146,147,39,38,26,148,27,26,149,148,149,150,148,149,151,150,151,48,150,151,49,48,29,152,25,29,153,152,153,154,152,153,155,154,155,57,154,155,58,57,32,156,33,32,157,156,157,158,156,157,159,158,159,54,158,159,50,54,34,160,30,34,161,160,161,162,160,161,163,162,163,41,162,163,42,41,37,164,38,37,165,164,165,166,164,165,167,166,167,49,166,167,45,49,39,168,35,39,169,168,169,170,168,169,171,170,171,56,170,171,57,56,44,172,40,44,173,172,173,174,172,173,175,174,175,46,174,175,47,46,51,176,52,51,177,176,177,178,176,177,179,178,179,59,178,179,55,59,56,123,170,123,180,170,170,180,168,180,118,168,168,118,35,123,121,180,121,116,180,180,116,118,121,17,116,45,167,94,167,181,94,94,181,92,181,97,92,92,97,9,167,165,181,165,99,181,181,99,97,165,37,99,12,104,109,104,182,109,109,182,111,182,153,111,111,153,29,104,106,182,106,155,182,182,155,153,106,58,155,27,148,78,148,183,78,78,183,76,183,61,76,76,61,0,148,150,183,150,63,183,183,63,61,150,48,63,50,159,126,159,184,126,126,184,124,184,129,124,124,129,19,159,157,184,157,131,184,184,131,129,157,32,131,41,91,162,91,185,162,162,185,160,185,86,160,160,86,30,91,89,185,89,84,185,185,84,86,89,7,84,22,136,114,136,186,114,114,186,112,186,101,112,112,101,10,136,138,186,138,103,186,186,103,101,138,53,103,2,64,69,64,187,69,69,187,71,187,141,71,71,141,24,64,66,187,66,143,187,187,143,141,66,43,143,51,127,177,127,188,177,177,188,179,188,122,179,179,122,55,127,125,188,125,120,188,188,120,122,125,18,120,46,95,174,95,189,174,174,189,172,189,90,172,172,90,40,95,93,189,93,88,189,189,88,90,93,8,88,11,100,105,100,190,105,105,190,107,190,178,107,107,178,59,100,102,190,102,176,190,190,176,178,102,52,176,1,60,65,60,191,65,65,191,67,191,173,67,67,173,44,60,62,191,62,175,191,191,175,173,62,47,175,5,96,81,96,192,81,81,192,83,192,117,83,83,117,16,96,98,192,98,119,192,192,119,117,98,36,119,13,108,74,108,193,74,74,193,72,193,77,72,72,77,4,108,110,193,110,79,193,193,79,77,110,28,79,31,87,130,87,194,130,130,194,128,194,82,128,128,82,15,87,85,194,85,80,194,194,80,82,85,6,80,23,115,70,115,195,70,70,195,68,195,73,68,68,73,3,115,113,195,113,75,195,195,75,73,113,14,75,57,171,154,171,196,154,154,196,152,196,145,152,152,145,25,171,169,196,169,147,196,196,147,145,169,39,147,21,132,137,132,197,137,137,197,139,197,158,139,139,158,54,132,134,197,134,156,197,197,156,158,134,33,156,26,144,149,144,198,149,149,198,151,198,166,151,151,166,49,144,146,198,146,164,198,198,164,166,146,38,164,42,163,142,163,199,142,142,199,140,199,133,140,140,133,20,163,161,199,161,135,199,199,135,133,161,34,135]};
    const cloudGeo = new THREE.BufferGeometry();
    cloudGeo.setAttribute('position', new THREE.Float32BufferAttribute(_bc.v, 3));
    cloudGeo.setAttribute('normal', new THREE.Float32BufferAttribute(_bc.n, 3));
    cloudGeo.setIndex(_bc.i);
    s1CloudMat = new THREE.MeshStandardMaterial({
        color: 0xdbe8f6,
        roughness: 0.94,
        metalness: 0.0,
        flatShading: false,
        transparent: false
    });
    attachCloudHorizonFade(s1CloudMat, 0.42, 0.88);

    _s1CloudDummy = new THREE.Object3D();
    s1CloudItems = [];
    worldClouds.capItems = [];

    let seed = 73319;
    function rand() {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
    }

    // 1. Динамическая 3D-пелена облаков (морфится от сплошного полотна до кольца S2 и широкого кольца S1)
    const segTheta = 72;
    const segPhi = 14;
    const floorGeo = new THREE.RingGeometry(1, 2, segTheta, segPhi);
    floorGeo.rotateX(-Math.PI / 2);

    const fPos = floorGeo.attributes.position;
    const vCount = fPos.count;
    const floorMeta = {
        cosA: new Float32Array(vCount),
        sinA: new Float32Array(vCount),
        ringT: new Float32Array(vCount),
        waveA: new Float32Array(vCount),
        waveB: new Float32Array(vCount)
    };

    for (let i = 0; i < vCount; i++) {
        const vx = fPos.getX(i);
        const vz = fPos.getZ(i);
        const rRaw = Math.hypot(vx, vz) || 1;
        const ca = vx / rRaw;
        const sa = vz / rRaw;
        const t = Math.max(0, Math.min(1, rRaw - 1.0));
        floorMeta.cosA[i] = ca;
        floorMeta.sinA[i] = sa;
        floorMeta.ringT[i] = t;
        floorMeta.waveA[i] = Math.sin(ca * 5.2 + sa * 4.7 + t * 11.0) * 3.4;
        floorMeta.waveB[i] = Math.cos(ca * 3.8 - sa * 6.1 + t * 8.5) * 2.6;
    }
    worldClouds.floorGeo = floorGeo;
    worldClouds.floorMeta = floorMeta;

    s1CloudFloorMat = new THREE.MeshStandardMaterial({
        color: 0xc5d8ec,
        roughness: 0.96,
        metalness: 0.0,
        flatShading: false
    });
    attachCloudHorizonFade(s1CloudFloorMat, 0.40, 0.86);
    worldClouds.floorMesh = new THREE.Mesh(floorGeo, s1CloudFloorMat);
    worldClouds.group.add(worldClouds.floorMesh);

    // 2. Семь концентрических 3D-колец гранёных облаков (5 основных + 2 дальних пояса бугорков у горизонта)
    const ringDefs = [
        { count: 62, addRx: 0,   addRz: 0,   yMin: 2.8,  yMax: 6.4,  scaleMin: 24,  scaleMax: 35,  puffs: 1, s2Scale: 0.74, syMul: 1.0 },
        { count: 58, addRx: 54,  addRz: 58,  yMin: 5.5,  yMax: 10.5, scaleMin: 32,  scaleMax: 47,  puffs: 1, s2Scale: 0.85, syMul: 1.0 },
        { count: 50, addRx: 138, addRz: 146, yMin: 8.0,  yMax: 15.0, scaleMin: 46,  scaleMax: 70,  puffs: 1, s2Scale: 0.94, syMul: 1.0 },
        { count: 44, addRx: 270, addRz: 286, yMin: 10.0, yMax: 21.5, scaleMin: 68,  scaleMax: 102, puffs: 1, s2Scale: 1.0,  syMul: 1.0 },
        { count: 38, addRx: 450, addRz: 475, yMin: 12.5, yMax: 26.5, scaleMin: 96,  scaleMax: 142, puffs: 1, s2Scale: 1.0,  syMul: 0.92 },
        { count: 34, addRx: 660, addRz: 700, yMin: 10.5, yMax: 22.0, scaleMin: 124, scaleMax: 178, puffs: 1, s2Scale: 1.0,  syMul: 0.72 },
        { count: 28, addRx: 920, addRz: 980, yMin: 8.0,  yMax: 17.5, scaleMin: 152, scaleMax: 218, puffs: 1, s2Scale: 1.0,  syMul: 0.56 }
    ];

    ringDefs.forEach(ring => {
        for (let i = 0; i < ring.count; i++) {
            const angle = (i / ring.count) * Math.PI * 2 + (rand() - 0.5) * 0.12;
            const jitterR = 0.95 + rand() * 0.12;
            const baseY = ring.yMin + rand() * (ring.yMax - ring.yMin);
            const mainScale = ring.scaleMin + rand() * (ring.scaleMax - ring.scaleMin);
            const cosA = Math.cos(angle);
            const sinA = Math.sin(angle);

            const puffs = ring.puffs === 1 ? 1 : (2 + Math.floor(rand() * 2));
            for (let p = 0; p < puffs; p++) {
                const pAng = rand() * Math.PI * 2;
                const pDist = p === 0 ? 0 : mainScale * (0.42 + rand() * 0.38);
                const pScale = p === 0 ? mainScale : mainScale * (0.64 + rand() * 0.30);

                s1CloudItems.push({
                    isCap: false,
                    cosA,
                    sinA,
                    jitterR,
                    addRx: ring.addRx,
                    addRz: ring.addRz,
                    offX: Math.cos(pAng) * pDist,
                    offZ: Math.sin(pAng) * pDist,
                    baseY: baseY + (p === 0 ? 0 : (rand() - 0.45) * 3.0),
                    sx: pScale * (1.08 + rand() * 0.42),
                    sy: pScale * (0.24 + rand() * 0.12) * (ring.syMul || 1.0),
                    sz: pScale * (0.98 + rand() * 0.40),
                    s2Scale: ring.s2Scale,
                    rotY: rand() * Math.PI * 2,
                    phase: rand() * Math.PI * 2,
                    driftSpeed: 0.16 + rand() * 0.20
                });
            }
        }
    });

    // 3. Центральная «крышка» из 32 объёмных 3D-облаков:
    //    при закрытии (curClosed -> 1) они смыкаются и полностью накрывают остров без просветов,
    //    а при раскрытии уходят в стороны и тают в 0, оставляя остров идеально чистым
    for (let i = 0; i < 32; i++) {
        const angle = (i / 32) * Math.PI * 2 + (rand() - 0.5) * 0.35;
        const rad = i < 5 ? rand() * 22 : (22 + rand() * 88);
        const sc = 26 + rand() * 24;
        s1CloudItems.push({
            isCap: true,
            cosA: Math.cos(angle),
            sinA: Math.sin(angle),
            capRad: rad,
            baseY: 13.5 + rand() * 9.5,
            sx: sc * (1.1 + rand() * 0.45),
            sy: sc * (0.26 + rand() * 0.14),
            sz: sc * (1.0 + rand() * 0.42),
            rotY: rand() * Math.PI * 2,
            phase: rand() * Math.PI * 2,
            driftSpeed: 0.20 + rand() * 0.22
        });
    }

    // 4. Живые краевые облачка-«дрейферы» (20 шт.): мягко выплывают из кромки кольца над морем,
    //    не залезая на остров/проекты, проплывают вдоль края и плавно уходят обратно в облачную стену
    for (let i = 0; i < 20; i++) {
        const sc = 8.5 + rand() * 7.5;
        s1CloudItems.push({
            isDrifter: true,
            baseAngle: (i / 20) * Math.PI * 2 + (rand() - 0.5) * 0.3,
            angDir: rand() > 0.5 ? 1 : -1,
            angSpeed: 0.014 + rand() * 0.018,
            inwardDepth: 0.07 + rand() * 0.07, // выходят внутрь максимум на 7-14% от кромки (строго над морем)
            lifePeriod: 16 + rand() * 14,
            lifeOffset: rand(),
            seedHash: 1.73 + i * 2.39996, // золотой угол для нового случайного места в каждом цикле
            baseY: 2.0 + rand() * 4.8,
            sx: sc * (1.12 + rand() * 0.42),
            sy: sc * (0.24 + rand() * 0.11),
            sz: sc * (0.95 + rand() * 0.38),
            rotY: rand() * Math.PI * 2,
            rotSpeed: (rand() - 0.5) * 0.06,
            phase: rand() * Math.PI * 2,
            driftSpeed: 0.22 + rand() * 0.20
        });
    }

    s1CloudMesh = new THREE.InstancedMesh(cloudGeo, s1CloudMat, s1CloudItems.length);
    s1CloudMesh.castShadow = false;
    s1CloudMesh.receiveShadow = false;
    s1CloudMesh.frustumCulled = false;
    worldClouds.group.add(s1CloudMesh);

    updateSakhalin1CloudsColor();
    snapWorldCloudsClosed(2, 8);
}

// Оставляем имя buildSakhalin1Clouds для совместимости с ensureSakhalin1Built()
function buildSakhalin1Clouds() {
    buildWorldLowPolyClouds();
}

function updateWorldCloudFloorGeometry() {
    if (!worldClouds.floorGeo || !worldClouds.floorMeta) return;
    const pos = worldClouds.floorGeo.attributes.position;
    const meta = worldClouds.floorMeta;
    const rx0 = worldClouds.curRx;
    const rz0 = worldClouds.curRz;
    const closed = worldClouds.curClosed;

    // Внутренний край пелены при раскрытии прижат к воде (y = 0.35),
    // а при закрытии поднимается на y = 12.2, полностью укрывая горы и платформы
    const innerY = 0.35 + closed * 11.85;
    const outerBaseY = 5.0 + closed * 8.2;

    for (let i = 0; i < pos.count; i++) {
        const t = meta.ringT[i];
        const tPow = Math.pow(t, 1.55);
        const rX = rx0 + (1680 - rx0) * tPow;
        const rZ = rz0 + (1820 - rz0) * tPow;
        const waveEdgeDamp = 1.0 - Math.max(0, Math.min(1, (t - 0.68) / 0.32));
        const wave = (meta.waveA[i] + meta.waveB[i]) * waveEdgeDamp;

        let vy;
        if (t < 0.02) {
            vy = innerY + wave * closed * 0.45;
        } else if (t < 0.22) {
            const k = (t - 0.02) / 0.20;
            const sm = k * k * (3 - 2 * k);
            vy = innerY + (outerBaseY + wave - innerY) * sm;
        } else {
            vy = outerBaseY + wave;
        }

        pos.setXYZ(i, meta.cosA[i] * rX, vy, meta.sinA[i] * rZ);
    }
    pos.needsUpdate = true;
    worldClouds.floorGeo.computeVertexNormals();
    if (worldClouds.floorMesh) {
        worldClouds.floorMesh.position.set(worldClouds.curCx, 0, worldClouds.curCz);
    }
    worldClouds.floorDirty = false;
}

function snapWorldCloudsClosed(cx, cz) {
    if (!worldClouds.built) buildWorldLowPolyClouds();
    worldClouds.animating = false;
    worldClouds.onComplete = null;
    worldClouds.curCx = cx;
    worldClouds.curCz = cz;
    worldClouds.curRx = 0;
    worldClouds.curRz = 0;
    worldClouds.curClosed = 1.0;
    worldClouds.endCx = cx;
    worldClouds.endCz = cz;
    worldClouds.endRx = 0;
    worldClouds.endRz = 0;
    worldClouds.endClosed = 1.0;
    worldClouds.floorDirty = true;
    updateWorldClouds(0, 0);
}

function setWorldCloudsAperture(presetName, options) {
    if (!worldClouds.built) buildWorldLowPolyClouds();
    const opts = options || {};
    let target;
    if (presetName === 'closed') {
        target = {
            cx: opts.centerX !== undefined ? opts.centerX : worldClouds.curCx,
            cz: opts.centerZ !== undefined ? opts.centerZ : worldClouds.curCz,
            rx: 0,
            rz: 0,
            closed: 1.0
        };
    } else {
        target = getWorldCloudPreset(presetName);
    }

    worldClouds.startCx = worldClouds.curCx;
    worldClouds.startCz = worldClouds.curCz;
    worldClouds.startRx = worldClouds.curRx;
    worldClouds.startRz = worldClouds.curRz;
    worldClouds.startClosed = worldClouds.curClosed;

    worldClouds.endCx = target.cx;
    worldClouds.endCz = target.cz;
    worldClouds.endRx = target.rx;
    worldClouds.endRz = target.rz;
    worldClouds.endClosed = target.closed;

    worldClouds.animProgress = 0;
    worldClouds.animDuration = opts.duration || 1.35;
    worldClouds.onComplete = opts.onDone || null;
    worldClouds.animating = true;
    worldClouds.floorDirty = true;
}

function updateWorldClouds(dt, elapsed) {
    if (!worldClouds.built || !s1CloudMesh || !_s1CloudDummy) return;

    if (worldClouds.animating) {
        worldClouds.animProgress += (dt || 0) / Math.max(0.15, worldClouds.animDuration);
        const t = Math.min(1, worldClouds.animProgress);
        const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

        worldClouds.curCx = worldClouds.startCx + (worldClouds.endCx - worldClouds.startCx) * ease;
        worldClouds.curCz = worldClouds.startCz + (worldClouds.endCz - worldClouds.startCz) * ease;
        worldClouds.curRx = worldClouds.startRx + (worldClouds.endRx - worldClouds.startRx) * ease;
        worldClouds.curRz = worldClouds.startRz + (worldClouds.endRz - worldClouds.startRz) * ease;
        worldClouds.curClosed = worldClouds.startClosed + (worldClouds.endClosed - worldClouds.startClosed) * ease;
        worldClouds.floorDirty = true;

        if (t >= 1) {
            worldClouds.animating = false;
            const cb = worldClouds.onComplete;
            worldClouds.onComplete = null;
            if (cb) cb();
        }
    }

    if (worldClouds.floorDirty) {
        updateWorldCloudFloorGeometry();
    }

    const cx = worldClouds.curCx;
    const cz = worldClouds.curCz;
    const curRx = worldClouds.curRx;
    const curRz = worldClouds.curRz;
    const closed = worldClouds.curClosed;

    _s1HorizonUniforms.uCloudCenter.value.set(cx, cz);
    if (scene && scene.background && scene.background.isColor) {
        _s1HorizonUniforms.uHorizonColor.value.copy(scene.background);
    }

    // Плавный масштаб облаков: в «Сахалин-2» чуть аккуратнее, в «Сахалин-1» — крупнее
    const openWideMix = Math.max(0, Math.min(1, (curRx - 228) / (334 - 228)));
    const capVisibility = closed * closed * (3 - 2 * closed);
    const liftY = closed * 10.5;

    for (let i = 0; i < s1CloudItems.length; i++) {
        const c = s1CloudItems[i];
        const driftX = Math.sin(elapsed * c.driftSpeed + c.phase) * 2.6;
        const bobY = Math.cos(elapsed * (c.driftSpeed * 1.3) + c.phase) * 0.65;

        if (c.isCap) {
            if (capVisibility <= 0.005) {
                _s1CloudDummy.position.set(cx, -500, cz);
                _s1CloudDummy.scale.set(0.001, 0.001, 0.001);
            } else {
                // При раскрытии центральные облака разлетаются в стороны и исчезают
                const disperse = (1.0 - capVisibility) * 145;
                const px = cx + c.cosA * (c.capRad + disperse) + driftX;
                const pz = cz + c.sinA * (c.capRad + disperse);
                const py = c.baseY + bobY + (1.0 - capVisibility) * 6.0;
                const sc = Math.max(0.01, capVisibility);
                _s1CloudDummy.position.set(px, py, pz);
                _s1CloudDummy.rotation.set(0, c.rotY, 0);
                _s1CloudDummy.scale.set(c.sx * sc, c.sy * sc, c.sz * sc);
            }
        } else if (c.isDrifter) {
            const openVis = 1.0 - closed;
            if (openVis <= 0.02 || curRx < 30) {
                _s1CloudDummy.position.set(cx, -500, cz);
                _s1CloudDummy.scale.set(0.001, 0.001, 0.001);
            } else {
                const rawCycle = (elapsed / c.lifePeriod) + c.lifeOffset;
                const cycleIdx = Math.floor(rawCycle);
                const lt = rawCycle - cycleIdx;
                const fadeIn = Math.min(1, lt / 0.22);
                const fadeOut = Math.min(1, (1 - lt) / 0.22);
                const env = Math.min(fadeIn, fadeOut);
                const smoothEnv = env * env * (3 - 2 * env) * openVis;

                if (smoothEnv <= 0.008) {
                    _s1CloudDummy.position.set(cx, -500, cz);
                    _s1CloudDummy.scale.set(0.001, 0.001, 0.001);
                } else {
                    // Остаётся на своей точке у кромки и плавно покачивается влево-вправо (без хода по кругу и без вращения)
                    const ang = c.baseAngle + cycleIdx * c.seedHash;
                    const arch = Math.sin(lt * Math.PI);
                    const rMul = 1.03 - arch * (0.03 + c.inwardDepth);
                    const swayX = Math.sin(elapsed * c.driftSpeed + c.phase) * 7.5;
                    const px = cx + Math.cos(ang) * (curRx * rMul) + swayX;
                    const pz = cz + Math.sin(ang) * (curRz * rMul);
                    const py = c.baseY + bobY * 0.7 + arch * 1.2;
                    const sizeFactor = (0.76 + 0.34 * openWideMix) * smoothEnv;

                    _s1CloudDummy.position.set(px, py, pz);
                    _s1CloudDummy.rotation.set(0, c.rotY, 0);
                    _s1CloudDummy.scale.set(c.sx * sizeFactor, c.sy * sizeFactor, c.sz * sizeFactor);
                }
            }
        } else {
            const rX = (curRx + c.addRx) * c.jitterR;
            const rZ = (curRz + c.addRz) * c.jitterR;
            const sizeFactor = (c.s2Scale + (1.0 - c.s2Scale) * openWideMix) * (1.0 + closed * 0.28);
            const px = cx + c.cosA * rX + c.offX * sizeFactor + driftX;
            const pz = cz + c.sinA * rZ + c.offZ * sizeFactor;
            const py = c.baseY + liftY + bobY;

            _s1CloudDummy.position.set(px, py, pz);
            _s1CloudDummy.rotation.set(0, c.rotY, 0);
            _s1CloudDummy.scale.set(c.sx * sizeFactor, c.sy * sizeFactor, c.sz * sizeFactor);
        }

        _s1CloudDummy.updateMatrix();
        s1CloudMesh.setMatrixAt(i, _s1CloudDummy.matrix);
    }
    s1CloudMesh.instanceMatrix.needsUpdate = true;
}

function updateSakhalin1CloudsAnimation(elapsed) {
    updateWorldClouds(0.016, elapsed);
}

function clampSakhalin1CameraTarget() {
    if (cameraTransition.active || !controls || worldClouds.curClosed > 0.25) return;
    const mobile = isMobileViewport();
    let minX, maxX, minZ, maxZ;
    if (isFarEastProject()) {
        if (mobile) {
            minX = -355; maxX = 120; minZ = -265; maxZ = 275;
        } else {
            minX = -395; maxX = 135; minZ = -275; maxZ = 285;
        }
    } else {
        if (mobile) {
            minX = -155; maxX = 135; minZ = -195; maxZ = 195;
        } else {
            minX = -225; maxX = 185; minZ = -205; maxZ = 205;
        }
    }
    const clampedX = Math.max(minX, Math.min(maxX, controls.target.x));
    const clampedZ = Math.max(minZ, Math.min(maxZ, controls.target.z));
    const dx = clampedX - controls.target.x;
    const dz = clampedZ - controls.target.z;
    if (dx !== 0 || dz !== 0) {
        controls.target.x = clampedX;
        controls.target.z = clampedZ;
        camera.position.x += dx;
        camera.position.z += dz;
    }
}

const _s1NbDaySummer = new THREE.Color(0x2b3e38);
const _s1NbDayWinter = new THREE.Color(0x475563);   // Спокойный тёмно-серый тон Китая, Кореи и Японии днём (чёткий контраст с Сибирью и снежной РФ)
const _s1NbNightSummer = new THREE.Color(0x162923);
const _s1NbNightWinter = new THREE.Color(0x283440); // Приглушённый тёмно-серый зимний оттенок ночью
const _s1KrDaySummer = new THREE.Color(0x22552f);   // Насыщенный таёжный зелёный в тон материка РФ и Сахалина
const _s1KrDayWinter = new THREE.Color(0xb4cde2);   // Сдержанный морозный снег в тон материка РФ днём
const _s1KrNightSummer = new THREE.Color(0x3b7a48); // Естественное ночное освещение, как у материка РФ
const _s1KrNightWinter = new THREE.Color(0x5c738a); // Арктический лунный тон в цвет Сахалина и ДВ (Япония не тронута)
const _s1NbTmpDay = new THREE.Color();
const _s1NbTmpNight = new THREE.Color();

function updateNeighborLandsColor() {
    const rawW = (typeof winterMix !== 'undefined') ? winterMix : (isWinterMode ? 1.0 : 0.0);
    const wMix = rawW * rawW * (3.0 - 2.0 * rawW);
    if (s1NeighborsMat) {
        _s1NbTmpDay.copy(_s1NbDaySummer).lerp(_s1NbDayWinter, wMix);
        _s1NbTmpNight.copy(_s1NbNightSummer).lerp(_s1NbNightWinter, wMix);
        s1NeighborsMat.color.copy(_s1NbTmpDay).lerp(_s1NbTmpNight, nightMix);
        s1NeighborsMat.emissive.setHex(isWinterMode ? 0x121d28 : 0x112922);
        s1NeighborsMat.emissiveIntensity = nightMix * (isWinterMode ? 0.18 : 0.38);
    }
    if (s1KurilsMat) {
        const wn = wMix * nightMix;
        _s1NbTmpDay.copy(_s1KrDaySummer).lerp(_s1KrDayWinter, wMix);
        _s1NbTmpNight.copy(_s1KrNightSummer).lerp(_s1KrNightWinter, wMix);
        s1KurilsMat.color.copy(_s1NbTmpDay).lerp(_s1NbTmpNight, nightMix);
        s1KurilsMat.roughness = 0.85 - wn * 0.09;
        s1KurilsMat.metalness = 0.03 + wn * 0.015;
        s1KurilsMat.emissive.setHex(0x000000);
        s1KurilsMat.emissiveIntensity = 0.0;
    }
    if (s1ChinaBorderMat) {
        if (isWinterMode) {
            s1ChinaBorderMat.color.setHex(nightMix > 0.5 ? 0x7dd3fc : 0x334155);
            s1ChinaBorderMat.emissive.setHex(nightMix > 0.5 ? 0x0284c7 : 0x1e293b);
            s1ChinaBorderMat.emissiveIntensity = nightMix > 0.5 ? 0.35 : 0.15;
            s1ChinaBorderMat.opacity = 0.92;
        } else {
            s1ChinaBorderMat.color.setHex(0xe2e8f0);
            s1ChinaBorderMat.emissive.setHex(0x64748b);
            s1ChinaBorderMat.emissiveIntensity = 0.28;
            s1ChinaBorderMat.opacity = 0.92 - nightMix * 0.20;
        }
    }
}

function buildNeighborLandsAndKurils() {
    s1NeighborsGroup = new THREE.Group();
    sakhalin1Group.add(s1NeighborsGroup);

    s1NeighborsMat = new THREE.MeshStandardMaterial({
        color: 0x2f3a48,
        roughness: 0.89,
        metalness: 0.04,
        flatShading: true
    });

    s1KurilsMat = new THREE.MeshStandardMaterial({
        color: 0x3b7a48,
        roughness: 0.85,
        metalness: 0.03,
        flatShading: true
    });

    // Вспомогательная функция создания плавного сглаженного полигона по координатам [lon, lat]
    const neighborShelfPolys = [];
    function addLowPolyLand(lonLatList, mat, depth = 0.30, yPos = 0.01, bevelSize = 0.28) {
        const smoothed = smoothPolygonLonLat(lonLatList, 2);
        const polyXZ = [];
        const shape = new THREE.Shape();
        smoothed.forEach(([lon, lat], idx) => {
            const [x, z] = lonLatToXZ(lon, lat);
            polyXZ.push([x, z]);
            if (idx === 0) shape.moveTo(x, -z);
            else shape.lineTo(x, -z);
        });
        shape.closePath();
        neighborShelfPolys.push(polyXZ);
        window.s1ExtraLandPolys = window.s1ExtraLandPolys || [];
        window.s1ExtraLandPolys.push({ poly: polyXZ, baseY: yPos + depth + 0.05 });

        const geo = new THREE.ExtrudeGeometry(shape, {
            depth: depth,
            bevelEnabled: true,
            bevelThickness: 0.05,
            bevelSize: bevelSize,
            bevelSegments: 2,
            curveSegments: 2
        });
        geo.rotateX(-Math.PI / 2);

        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.y = yPos;
        mesh.receiveShadow = true;
        s1NeighborsGroup.add(mesh);
        return mesh;
    }

    // Вспомогательная функция для гранёных лоу-поли гор и вулканов
    const ridgeConeGeo = new THREE.ConeGeometry(1, 1, 5);
    function addLowPolyRidge(lon, lat, rx, ry, rz, rotY, mat, baseY = 0.32) {
        const [x, z] = lonLatToXZ(lon, lat);
        const m = new THREE.Mesh(ridgeConeGeo, mat);
        m.scale.set(rx, ry, rz);
        m.rotation.y = rotY;
        m.position.set(x, baseY + ry * 0.42, z);
        m.receiveShadow = true;
        s1NeighborsGroup.add(m);
    }

    // -----------------------------------------------------------------
    // 1. СЕРЫЙ КИТАЙ (Маньчжурия) + Корейский полуостров
    //    Края на западе и юге уведены глубоко под облака (срезов не видно даже ночью),
    //    а стык с Приморьем и Владивостоком точно подогнан под рельеф без щелей и выступов
    // -----------------------------------------------------------------
    const CHINA_KOREA_LONLAT = [
        // Западный край глубоко под облаками
        [101.00, 50.25],
        // Нахлёст под серую плиту Забайкалья
        [116.40, 50.10], [118.20, 49.80], [119.80, 50.35], [120.75, 51.90],
        [121.55, 53.55], [123.30, 53.80],
        // Нахлёст под цветную Амурскую область и ЕАО вдоль Амура
        [124.20, 53.68], [125.10, 53.18], [126.20, 52.38], [126.85, 51.38],
        [127.50, 50.56], [128.75, 49.78], [129.95, 49.18], [130.85, 48.46],
        [131.85, 48.12], [133.10, 48.06], [134.05, 48.36], [134.92, 48.34],
        // Усиленный бесшовный нахлёст под склон Приморского края (Уссури -> Ханка -> Уссурийск -> Хасан)
        [134.86, 47.62], [134.50, 46.78], [134.22, 46.02], [133.86, 45.38],
        [133.32, 45.06], [132.72, 44.78], [132.14, 44.28], [131.64, 43.72],
        [131.22, 43.30], [131.02, 42.96], [130.96, 42.66], [130.88, 42.46],
        // Побережье Японского моря (КНДР -> Республика Корея -> глубоко под южные облака)
        [130.52, 42.16], [129.85, 41.35], [129.18, 40.38], [127.62, 39.28], [128.45, 38.45],
        [129.40, 37.10], [129.55, 35.40], [129.00, 34.20], [127.00, 31.80],
        [119.00, 31.50], [108.00, 31.50], [101.00, 33.00]
    ];
    addLowPolyLand(CHINA_KOREA_LONLAT, s1NeighborsMat, 0.20, 0.01, 0.10);

    // Лёгкие лоу-поли хребты Китая и Кореи (Большой/Малый Хинган, Чанбайшань)
    [
        { lon: 121.8, lat: 49.0, rx: 14, ry: 1.35, rz: 12, rot: 0.2 },
        { lon: 120.2, lat: 46.2, rx: 13, ry: 1.25, rz: 11, rot: -0.25 },
        { lon: 128.4, lat: 48.0, rx: 11, ry: 1.05, rz: 8, rot: 0.4 },
        { lon: 128.2, lat: 42.2, rx: 12, ry: 1.45, rz: 9, rot: -0.15 },
        { lon: 127.4, lat: 40.2, rx: 10, ry: 1.25, rz: 8, rot: 0.3 }
    ].forEach(r => addLowPolyRidge(r.lon, r.lat, r.rx, r.ry, r.rz, r.rot, s1NeighborsMat, 0.24));

    // Границу рисуем ТОЛЬКО на сухопутном участке южнее оз. Ханка до подхода к морю у Хасана
    // (вдоль Амура и Уссури границей естественно служит сама река; у Хасана останавливаемся плавно до узкого мыса)
    const primoryeLandBorder = [
        [132.02, 44.72], [131.66, 44.36], [131.32, 43.76],
        [131.04, 43.30], [130.92, 42.96], [130.88, 42.72]
    ];
    const borderRawVecs = primoryeLandBorder.map(([lon, lat]) => {
        const [x, z] = lonLatToXZ(lon, lat);
        return new THREE.Vector3(x, 0, z);
    });
    const borderBaseCurve = new THREE.CatmullRomCurve3(borderRawVecs, false, 'centripetal');
    const borderSampledRaw = borderBaseCurve.getPoints(48);
    const borderSnapped = borderSampledRaw.map((pt, idx) => {
        let bx = pt.x, bz = pt.z;
        if (typeof snapPointToChinaSeam === 'function') {
            const prev = borderSampledRaw[Math.max(0, idx - 1)];
            const next = borderSampledRaw[Math.min(borderSampledRaw.length - 1, idx + 1)];
            const tx = next.x - prev.x;
            const tz = next.z - prev.z;
            const tLen = Math.hypot(tx, tz) || 1;
            const hit = snapPointToChinaSeam(bx, bz, -tz / tLen, tx / tLen, 0.28);
            bx = hit.x;
            bz = hit.z;
        }
        return { x: bx, z: bz };
    });
    for (let pass = 0; pass < 3; pass++) {
        const prevSnap = borderSnapped.map(p => ({ x: p.x, z: p.z }));
        for (let i = 1; i < borderSnapped.length - 1; i++) {
            borderSnapped[i].x = prevSnap[i - 1].x * 0.25 + prevSnap[i].x * 0.50 + prevSnap[i + 1].x * 0.25;
            borderSnapped[i].z = prevSnap[i - 1].z * 0.25 + prevSnap[i].z * 0.50 + prevSnap[i + 1].z * 0.25;
        }
    }
    const borderSampled = borderSnapped.map(p => {
        const h = Math.max(0.28, getFarEastMeshElevation(p.x, p.z)) + 0.032;
        return new THREE.Vector3(p.x, h, p.z);
    });
    const borderSmoothCurve = new THREE.CatmullRomCurve3(borderSampled, false, 'centripetal');
    s1ChinaBorderMat = new THREE.MeshStandardMaterial({
        color: 0xcbd5e1,
        emissive: 0x64748b,
        emissiveIntensity: 0.12,
        roughness: 0.72,
        metalness: 0.04,
        transparent: true,
        opacity: 0.48,
        polygonOffset: true,
        polygonOffsetFactor: -3,
        polygonOffsetUnits: -3
    });
    const borderRibbon = new THREE.Mesh(
        new THREE.TubeGeometry(borderSmoothCurve, 48, 0.065, 6, false),
        s1ChinaBorderMat
    );
    s1NeighborsGroup.add(borderRibbon);

    // -----------------------------------------------------------------
    // 2. СЕРАЯ ЯПОНИЯ СНИЗУ (Хоккайдо и северная часть Хонсю)
    // -----------------------------------------------------------------
    const HOKKAIDO_LONLAT = [
        [141.94, 45.52], [142.95, 44.62], [144.20, 44.04], [145.32, 44.34],
        [145.04, 43.94], [145.78, 43.38], [144.38, 42.98], [143.25, 41.93],
        [142.20, 42.45], [141.35, 42.65], [140.92, 42.32], [141.15, 41.80],
        [140.73, 41.76], [140.12, 41.42], [139.85, 42.10], [140.40, 43.30],
        [141.35, 43.35], [141.65, 44.45]
    ];
    addLowPolyLand(HOKKAIDO_LONLAT, s1NeighborsMat, 0.30, 0.01, 0.24);

    // Горы Хоккайдо (Тайсэцудзан, Хидака)
    addLowPolyRidge(142.85, 43.65, 8.5, 1.35, 7.0, 0.35, s1NeighborsMat, 0.32);
    addLowPolyRidge(142.75, 42.70, 6.2, 1.10, 5.5, -0.2, s1NeighborsMat, 0.32);
    addLowPolyRidge(144.60, 43.65, 5.5, 0.95, 4.5, 0.5, s1NeighborsMat, 0.32);

    const HONSHU_NORTH_LONLAT = [
        [140.35, 41.25], [141.45, 41.42], [141.52, 40.55], [142.05, 39.65],
        [141.55, 38.45], [140.92, 37.90], [140.88, 36.60], [140.85, 35.75],
        [140.30, 34.90], [139.65, 35.15], [138.80, 34.60], [137.40, 34.20],
        [135.80, 33.40], [134.80, 34.20], [136.40, 35.80], [136.90, 37.30],
        [138.20, 37.20], [139.05, 38.05], [139.55, 38.90], [139.95, 39.75],
        [140.00, 40.65]
    ];
    addLowPolyLand(HONSHU_NORTH_LONLAT, s1NeighborsMat, 0.30, 0.01, 0.24);

    // Хребты Хонсю (Оу и Японские Альпы)
    addLowPolyRidge(140.75, 39.85, 7.0, 1.30, 9.5, 0.15, s1NeighborsMat, 0.32);
    addLowPolyRidge(140.35, 38.35, 6.5, 1.20, 8.0, -0.1, s1NeighborsMat, 0.32);
    addLowPolyRidge(138.60, 36.25, 8.0, 1.45, 7.5, 0.30, s1NeighborsMat, 0.32);

    // -----------------------------------------------------------------
    // 3. САХАЛИНСКИЕ КУРИЛЫ СПРАВА (Курильская гряда с вулканами)
    // -----------------------------------------------------------------
    // Крупные вытянутые острова: Кунашир, Итуруп, Уруп, Симушир, Парамушир
    const KUNASHIR_LONLAT = [
        [145.42, 43.72], [145.78, 43.82], [146.52, 44.46],
        [146.22, 44.52], [145.55, 44.05]
    ];
    addLowPolyLand(KUNASHIR_LONLAT, s1KurilsMat, 0.28, 0.01, 0.14);
    addLowPolyRidge(146.18, 44.32, 2.2, 1.05, 2.2, 0.4, s1KurilsMat, 0.28);

    const ITURUP_LONLAT = [
        [146.92, 44.45], [147.62, 44.78], [148.88, 45.42], [148.72, 45.56],
        [147.82, 45.22], [147.18, 44.82]
    ];
    addLowPolyLand(ITURUP_LONLAT, s1KurilsMat, 0.30, 0.01, 0.16);
    addLowPolyRidge(147.55, 44.85, 2.6, 1.15, 2.4, 0.2, s1KurilsMat, 0.30);
    addLowPolyRidge(148.45, 45.32, 2.4, 1.10, 2.2, -0.3, s1KurilsMat, 0.30);

    const URUP_LONLAT = [
        [149.45, 45.58], [150.52, 46.12], [150.32, 46.26], [149.35, 45.72]
    ];
    addLowPolyLand(URUP_LONLAT, s1KurilsMat, 0.28, 0.01, 0.14);
    addLowPolyRidge(149.95, 45.92, 2.3, 1.0, 2.0, 0.5, s1KurilsMat, 0.28);

    const SIMUSHIR_LONLAT = [
        [151.68, 46.80], [152.28, 47.10], [152.12, 47.20], [151.58, 46.88]
    ];
    addLowPolyLand(SIMUSHIR_LONLAT, s1KurilsMat, 0.26, 0.01, 0.12);
    addLowPolyRidge(151.95, 47.00, 1.8, 0.95, 1.8, 0.2, s1KurilsMat, 0.26);

    const PARAMUSHIR_LONLAT = [
        [155.35, 50.05], [156.28, 50.68], [156.02, 50.78], [155.18, 50.20]
    ];
    addLowPolyLand(PARAMUSHIR_LONLAT, s1KurilsMat, 0.28, 0.01, 0.15);
    addLowPolyRidge(155.75, 50.42, 2.5, 1.15, 2.3, 0.3, s1KurilsMat, 0.28);

    // Малая Курильская гряда и вулканические острова центральной/северной дуги
    const SMALL_KURILS = [
        { lon: 146.75, lat: 43.80, r: 2.3, h: 0.72 }, // Шикотан
        { lon: 146.18, lat: 43.52, r: 1.4, h: 0.42 }, // Хабомаи (Зелёный)
        { lon: 150.85, lat: 46.52, r: 1.5, h: 0.65 }, // Чёрные Братья
        { lon: 152.48, lat: 47.35, r: 1.6, h: 0.80 }, // Кетой
        { lon: 153.02, lat: 47.76, r: 1.5, h: 0.78 }, // Расшуа
        { lon: 153.20, lat: 48.08, r: 1.6, h: 0.92 }, // Матуа
        { lon: 154.08, lat: 48.82, r: 2.0, h: 0.90 }, // Шиашкотан
        { lon: 154.72, lat: 49.45, r: 2.4, h: 1.05 }  // Онекотан
    ];
    const smallIslandGeo = new THREE.CylinderGeometry(0.75, 1.0, 0.26, 6);
    const smallKurileCircles = [];
    SMALL_KURILS.forEach((isl, idx) => {
        const [ix, iz] = lonLatToXZ(isl.lon, isl.lat);
        smallKurileCircles.push({ x: ix, z: iz, r: isl.r * 1.15 });
        const base = new THREE.Mesh(smallIslandGeo, s1KurilsMat);
        base.scale.set(isl.r, 1, isl.r * 0.82);
        base.rotation.y = idx * 0.7;
        base.position.set(ix, 0.14, iz);
        base.receiveShadow = true;
        s1NeighborsGroup.add(base);

        addLowPolyRidge(isl.lon, isl.lat, isl.r * 0.72, isl.h, isl.r * 0.68, idx * 0.5, s1KurilsMat, 0.24);
    });

    if (typeof window.registerCoastalShelfShapes === 'function') {
        window.registerCoastalShelfShapes('fareast', neighborShelfPolys, smallKurileCircles);
    }

    updateNeighborLandsColor();
}

function buildSakhalin1NauticalGrid() {
    s1NauticalGridGroup = new THREE.Group();
    s1NauticalGridGroup.visible = isGridVisible && isFarEastProject();
    sakhalin1Group.add(s1NauticalGridGroup);

    const lineMat = new THREE.LineBasicMaterial({
        color: 0x7dd3fc,
        transparent: true,
        opacity: 0.22
    });

    const lats = [38, 42, 46, 50, 54, 58, 62];
    const lons = [115, 120, 125, 130, 135, 140, 145, 150, 155];

    // Параллели (°N), аккуратно повторяющие рельеф материка и океана
    lats.forEach(lat => {
        const pts = [];
        const steps = 44;
        for (let s = 0; s <= steps; s++) {
            const lon = 110 + (s / steps) * 48;
            const [x, z] = lonLatToXZ(lon, lat);
            const y = Math.max(0.42, getAnyLandElevation(x, z) + 0.28);
            pts.push(new THREE.Vector3(x, y, z));
        }
        const geo = new THREE.BufferGeometry().setFromPoints(pts);
        s1NauticalGridGroup.add(new THREE.Line(geo, lineMat));
    });

    // Меридианы (°E)
    lons.forEach(lon => {
        const pts = [];
        const steps = 40;
        for (let s = 0; s <= steps; s++) {
            const lat = 36 + (s / steps) * 28;
            const [x, z] = lonLatToXZ(lon, lat);
            const y = Math.max(0.42, getAnyLandElevation(x, z) + 0.28);
            pts.push(new THREE.Vector3(x, y, z));
        }
        const geo = new THREE.BufferGeometry().setFromPoints(pts);
        s1NauticalGridGroup.add(new THREE.Line(geo, lineMat));
    });

    // Подписи градусов сетки для вкладки «Сахалин-1»
    const layer = document.getElementById('markers-layer');
    s1GridDomList = [];
    const s1GridMarkers = [
        { text: '62°N', lon: 150.5, lat: 62.0 },
        { text: '58°N', lon: 150.5, lat: 58.0 },
        { text: '54°N', lon: 150.5, lat: 54.0 },
        { text: '50°N', lon: 150.5, lat: 50.0 },
        { text: '46°N', lon: 150.5, lat: 46.0 },
        { text: '42°N', lon: 150.5, lat: 42.0 },
        { text: '120°E', lon: 120.0, lat: 39.2 },
        { text: '125°E', lon: 125.0, lat: 39.2 },
        { text: '130°E', lon: 130.0, lat: 39.2 },
        { text: '135°E', lon: 135.0, lat: 39.2 },
        { text: '140°E', lon: 140.0, lat: 39.2 },
        { text: '145°E', lon: 145.0, lat: 39.2 },
        { text: '150°E', lon: 150.0, lat: 39.2 }
    ];
    s1GridMarkers.forEach(gm => {
        const [gx, gz] = lonLatToXZ(gm.lon, gm.lat);
        const el = document.createElement('div');
        el.className = 'grid-label-3d';
        el.textContent = gm.text;
        el.style.display = 'none';
        layer.appendChild(el);
        s1GridDomList.push({
            el,
            worldPos: new THREE.Vector3(gx, 0.85, gz),
            lastX: -9999,
            lastY: -9999,
            visible: false
        });
    });
}

// Предвычисленные фазы дрейфа облачных слоёв
const _CLOUD_PHASE_TABLE = [
    3711,3086,12219,4784,7249,12025,2313,4012,7181,8047,97,7409,3113,7033,551,6519,5062,4020,
    2640,4934,2593,6527,7161,9339,11915,3918,6329,3879,4546,6618,4149,1019,9557,11298,5160,12898,
    13030,1499,3750,2279,2558,171,3006,4229,13586,2758,7946,7795,1004,4121,644,5829,8051,4228,
    6493,2804,4448,3551,632,3455,12919,2438,6333,894,14909,1009,1249,1907,1613,3219,3667,14427,
    1609,1927,3492,3375,1033,15138,13263,13330,12650,2346,13346,12936,2209,4301,12584,1139,12578,1203,
    3133,4017,1576,7829,12291,3391,12860,12457,13738,13137,2740,12602,14190,16329,12990,13423,1536,491,
    13135,15919,6137,12932,759,14250,6997,12459,12657,15685,4518,12544,2091,12451,15372,16291,4624,3069,
    4783,1716,1281,16031,15865,5053,16221,529,227,985,7819,205,1551,5687,15156,5776,8124,374,
    646,5605,2422,5496,6657,6882,13992,1756,1980,14138,6158,7414,7397,12350,1451,7505,12727,7745,
    14671,4209,6365,12966,12901,4083,7983,5853,5223,4586,795,5767,7433,5097,4172,2052,1108,2883,
    8171,5486,14531,878,3664,4345,15807,4450,2618,461,4509,4832,16107,2126,5744,2625,2562,6000,
    16210,15214,2692,5465,4940,529,1413,5199,3403,8082,2013,6874,16331,15881,7885,1033,2017,233,
    5175,4240,6165,3642,5499,4044,7318,3372,13659,14095,13884,312,2228,1193,7583,1802,2073,12593,
    6208,4311,3876,3821,991,4831,2740,2116,515,7686,15720,15149,7438,3144,1745,3235,3038,3247,
    1873,15279,3879,2940,13996,15030,16263,5136,2014,5332,2552,1408,15854,846,14617,835,4681,667,
    2082,729,1769,5897,10,11348,8296,11093,11190,8037,5999,8183,7334,5318,7485,8441,2892,7320,
    8597,1973,902,10739,8391,203,711,10598,566,3987,1370,5752,9637,1090,4019,32282,6633,4670,
    3814,1903,1704,7594,2329,4986,11824,7556,5163,8192,9958,9540,2525,4426,6997,5625,10210,3828,
    6750,9883,10767,8104,9578,8535,9467,2065,2201,8513,11165,12110,12009,12176,11610,7067,4573,2655
];
