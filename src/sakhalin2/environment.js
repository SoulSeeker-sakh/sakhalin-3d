'use strict';

function buildNeighboringIslands() {
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85 });
    const grassMat = new THREE.MeshStandardMaterial({ color: 0x2d6a4f, roughness: 0.82 });
    const beachMat = new THREE.MeshStandardMaterial({ color: 0xc2b280, roughness: 0.9 });

    const tyuleny = new THREE.Group();
    const [tx, tz] = lonLatToXZ(144.63, 48.50);
    tyuleny.position.set(tx, 0.05, tz);

    const tShelf = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.45, 0.22, 12), beachMat);
    tShelf.position.y = 0.08;
    tyuleny.add(tShelf);

    const tPlateau = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.34, 0.55), rockMat);
    tPlateau.position.y = 0.26;
    tPlateau.rotation.y = 0.35;
    tPlateau.castShadow = true;
    tyuleny.add(tPlateau);
    scene.add(tyuleny);

    const moneron = new THREE.Group();
    moneron.userData.tag = 'island-moneron';
    const [mx, mz] = lonLatToXZ(141.24, 46.25);
    moneron.position.set(mx, 0.05, mz);

    const mBeachMat = beachMat.clone();
    const mGrassMat = grassMat.clone();
    const mRockMat = rockMat.clone();
    moneronWinterMats = [
        { mat: mBeachMat, orig: mBeachMat.color.clone() },
        { mat: mGrassMat, orig: mGrassMat.color.clone() },
        { mat: mRockMat,  orig: mRockMat.color.clone() }
    ];

    const mBase = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 2.25, 0.45, 14), mBeachMat);
    mBase.position.y = 0.14;
    moneron.add(mBase);

    const mHill1 = new THREE.Mesh(new THREE.ConeGeometry(1.45, 1.45, 10), mGrassMat);
    mHill1.position.set(-0.2, 0.95, 0.15);
    mHill1.castShadow = true;
    moneron.add(mHill1);

    const mHill2 = new THREE.Mesh(new THREE.ConeGeometry(1.10, 1.15, 9), mRockMat);
    mHill2.position.set(0.45, 0.80, -0.35);
    mHill2.castShadow = true;
    moneron.add(mHill2);

    scene.add(moneron);
}

function buildSakhalinNatureLandmarks() {
    natureLandmarksGroup = new THREE.Group();
    natureLandmarksGroup.userData.tag = 'nature-landmarks';
    natureLandmarksGroup.visible = isNatureVisible;
    scene.add(natureLandmarksGroup);

    const darkCliffMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.92 });
    const basaltMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.88, metalness: 0.05, flatShading: true });
    const foamMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.55, side: THREE.DoubleSide });
    const waterLagoonMat = new THREE.MeshStandardMaterial({
        color: 0x0284c7,
        roughness: 0.22,
        metalness: 0.25,
        transparent: true,
        opacity: 0.92
    });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
    const brickRedMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.45 });

    // 1. Скалы «Три Брата» — три базальтовых кекура в открытой воде Татарского пролива (развёрнуты на 90° к берегу Сахалина)
    const brothersGroup = new THREE.Group();
    brothersGroup.userData.tag = 'three-brothers';
    const [tbX, tbZ] = lonLatToXZ(142.11, 50.89);
    brothersGroup.position.set(tbX - 2.35, 0.0, tbZ + 0.15);
    brothersGroup.rotation.y = Math.PI / 2;

    [
        { x: -0.78, z:  0.22, r: 0.44, h: 1.95 },
        { x:  0.02, z: -0.18, r: 0.48, h: 2.35 },
        { x:  0.76, z:  0.28, r: 0.36, h: 1.48 }
    ].forEach(sp => {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(sp.r, sp.h, 5), basaltMat);
        cone.position.set(sp.x, sp.h * 0.46, sp.z);
        cone.rotation.y = sp.x * 2.1;
        cone.castShadow = true;
        brothersGroup.add(cone);

        const foam = new THREE.Mesh(new THREE.RingGeometry(sp.r * 0.85, sp.r * 1.28, 12), foamMat);
        foam.rotation.x = -Math.PI / 2;
        foam.position.set(sp.x, 0.06, sp.z);
        brothersGroup.add(foam);
    });
    natureLandmarksGroup.add(brothersGroup);

    // 2. Хребет Жданко (каждый пик плотно посажен на реальную высоту рельефа в своей точке, без левитации)
    const zhdankoGroup = new THREE.Group();
    zhdankoGroup.userData.tag = 'zhdanko-ridge';
    const [zx, zz] = lonLatToXZ(142.66, 48.08);
    zhdankoGroup.position.set(zx, 0, zz);

    [-1.1, -0.35, 0.4, 1.15].forEach((dz, idx) => {
        const px = (idx % 2 === 0 ? 0.08 : -0.06);
        const ph = 1.05 + (idx % 2) * 0.35;
        const groundY = getSakhalinElevation(zx + px, zz + dz);
        const peak = new THREE.Mesh(new THREE.ConeGeometry(0.42, ph, 5), darkCliffMat);
        // Слегка утапливаем основание конуса в грунт, чтобы со стороны берега не было щели
        peak.position.set(px, groundY + ph * 0.42 - 0.16, dz);
        peak.castShadow = true;
        zhdankoGroup.add(peak);
    });
    natureLandmarksGroup.add(zhdankoGroup);

    // 3. Мыс Крильон со вторым историческим маяком (кирпично-красный, плотно посажен на берег мыса)
    const krillonGroup = new THREE.Group();
    krillonGroup.userData.tag = 'cape-krillon';
    let [kx, kz] = lonLatToXZ(142.06, 45.97);
    let khRaw = getSakhalinElevation(kx, kz);
    // Гарантируем посадку на твёрдый берег (если склон низкий — смещаем чуть севернее вглубь мыса)
    for (let step = 0; step < 8 && khRaw < 0.26; step++) {
        kz -= 0.35;
        khRaw = getSakhalinElevation(kx, kz);
    }
    const kh = khRaw - 0.04;
    krillonGroup.position.set(kx, kh, kz);

    // Каменный цоколь, уходящий в склон мыса — убирает любую щель/левитацию при взгляде со стороны моря
    const kBaseMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.90, flatShading: true });
    const kBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 0.36, 10), kBaseMat);
    kBase.position.y = 0.0;
    kBase.castShadow = true;
    kBase.receiveShadow = true;

    const kTower = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.19, 0.95, 12), brickRedMat);
    kTower.position.y = 0.56;
    kTower.castShadow = true;
    const kLantern = new THREE.Mesh(
        new THREE.CylinderGeometry(0.13, 0.13, 0.18, 10),
        new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    kLantern.position.y = 1.12;
    const kDome = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 6), whiteMat);
    kDome.position.y = 1.23;
    krillonGroup.add(kBase, kTower, kLantern, kDome);
    natureLandmarksGroup.add(krillonGroup);

    // 4. Реки Поронай и Тымь
    function addRiverRibbon(lonLatPoints, radius) {
        const vecs = lonLatPoints.map(([lon, lat]) => {
            const [rx, rz] = lonLatToXZ(lon, lat);
            const ry = Math.max(0.15, getSakhalinElevation(rx, rz)) + 0.07;
            return new THREE.Vector3(rx, ry, rz);
        });
        const curve = new THREE.CatmullRomCurve3(vecs, false, 'centripetal');
        const sampled = curve.getPoints(48).map(p => {
            const h = Math.max(0.14, getSakhalinElevation(p.x, p.z));
            return new THREE.Vector3(p.x, h + 0.07, p.z);
        });
        const smoothRiver = new THREE.CatmullRomCurve3(sampled, false, 'centripetal');
        const riverMesh = new THREE.Mesh(
            new THREE.TubeGeometry(smoothRiver, 60, radius, 5, false),
            waterLagoonMat
        );
        riverMesh.scale.set(1, 0.35, 1);
        natureLandmarksGroup.add(riverMesh);
    }

    addRiverRibbon([
        [142.85, 50.65], [142.90, 50.25], [142.95, 49.85], [143.02, 49.50], [143.10, 49.23]
    ], 0.18);

    addRiverRibbon([
        [142.68, 50.95], [142.78, 51.30], [142.95, 51.60], [143.12, 51.82]
    ], 0.16);
}

let _sharedCoastalSurfMat = null;

function createCoastalSurfMaterial(opacityUniform) {
    if (!surfUniforms) {
        surfUniforms = {
            uTime: { value: 0 },
            uNightMix: { value: 0 }
        };
    }
    return new THREE.ShaderMaterial({
        uniforms: {
            uTime: surfUniforms.uTime,
            uNightMix: surfUniforms.uNightMix,
            uOpacity: opacityUniform || { value: 1.0 }
        },
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
        side: THREE.DoubleSide,
        vertexShader: `
            attribute float aFade;
            varying vec2 vUv;
            varying vec3 vWorldPos;
            varying float vEndFade;
            void main() {
                vUv = uv;
                vEndFade = aFade;
                vec4 wp = modelMatrix * vec4(position, 1.0);
                vWorldPos = wp.xyz;
                gl_Position = projectionMatrix * viewMatrix * wp;
            }
        `,
        fragmentShader: `
            uniform float uTime;
            uniform float uNightMix;
            uniform float uOpacity;
            varying vec2 vUv;
            varying vec3 vWorldPos;
            varying float vEndFade;
            void main() {
                if (uOpacity < 0.01 || vEndFade < 0.01) discard;
                float camDist = length(cameraPosition - vWorldPos);
                // Плавное затухание прибоя при отдалении камеры — полностью убирает мерцание берегов вдали!
                float distFade = smoothstep(260.0, 52.0, camDist);
                if (distFade < 0.01) discard;
                float wave = sin(vUv.y * 12.0 - uTime * 2.4 + sin(vUv.x * 2.5) * 1.4);
                float foam = smoothstep(0.15, 0.92, wave);
                float edgeFade = sin(vUv.y * 3.14159);
                float shoreBoost = smoothstep(0.55, 0.02, vUv.y) * 0.45;
                float alpha = (foam * 0.40 + shoreBoost) * edgeFade * distFade * mix(1.0, 0.48, uNightMix) * uOpacity * vEndFade;
                vec3 col = mix(vec3(0.84, 0.95, 1.0), vec3(0.45, 0.68, 0.90), uNightMix);
                gl_FragColor = vec4(col, alpha);
            }
        `
    });
}

function getSharedCoastalSurfMaterial() {
    if (_sharedCoastalSurfMat) return _sharedCoastalSurfMat;
    _sharedCoastalSurfMat = createCoastalSurfMaterial({ value: 1.0 });
    return _sharedCoastalSurfMat;
}

function extractIslandShorelineContour(mesh, isoY) {
    if (!mesh || !mesh.geometry) return null;
    const pos = mesh.geometry.attributes && mesh.geometry.attributes.position;
    if (!pos) return null;
    const index = mesh.geometry.index;
    const triCount = index ? Math.floor(index.count / 3) : Math.floor(pos.count / 3);
    if (triCount < 10) return null;

    const segs = [];
    for (let t = 0; t < triCount; t++) {
        const i0 = index ? index.getX(t * 3) : t * 3;
        const i1 = index ? index.getX(t * 3 + 1) : t * 3 + 1;
        const i2 = index ? index.getX(t * 3 + 2) : t * 3 + 2;

        const y0 = pos.getY(i0) - isoY;
        const y1 = pos.getY(i1) - isoY;
        const y2 = pos.getY(i2) - isoY;

        const a0 = y0 >= 0 ? 1 : 0;
        const a1 = y1 >= 0 ? 1 : 0;
        const a2 = y2 >= 0 ? 1 : 0;
        const sum = a0 + a1 + a2;
        if (sum === 0 || sum === 3) continue;

        const pts = [];
        const edges = [[i0, y0, i1, y1], [i1, y1, i2, y2], [i2, y2, i0, y0]];
        for (let e = 0; e < 3; e++) {
            const [ia, ya, ib, yb] = edges[e];
            if ((ya >= 0) !== (yb >= 0)) {
                const denom = (ya - yb) || 1e-9;
                const f = ya / denom;
                const x = pos.getX(ia) + (pos.getX(ib) - pos.getX(ia)) * f;
                const z = pos.getZ(ia) + (pos.getZ(ib) - pos.getZ(ia)) * f;
                pts.push([x, z]);
            }
        }
        if (pts.length === 2) {
            const dx = pts[1][0] - pts[0][0];
            const dz = pts[1][1] - pts[0][1];
            if (dx * dx + dz * dz > 1e-8) {
                segs.push(pts);
            }
        }
    }
    if (segs.length < 20) return null;

    // Склейка отрезков в замкнутые петли по совпадающим вершинам
    const keyOf = (pt) => Math.round(pt[0] * 1000) + ',' + Math.round(pt[1] * 1000);
    const adj = new Map();
    const addAdj = (k, segIdx, endIdx) => {
        let list = adj.get(k);
        if (!list) { list = []; adj.set(k, list); }
        list.push([segIdx, endIdx]);
    };
    for (let s = 0; s < segs.length; s++) {
        addAdj(keyOf(segs[s][0]), s, 0);
        addAdj(keyOf(segs[s][1]), s, 1);
    }

    const used = new Uint8Array(segs.length);
    let bestLoop = null;
    let bestLen = 0;

    for (let s = 0; s < segs.length; s++) {
        if (used[s]) continue;
        used[s] = 1;
        const loop = [segs[s][0], segs[s][1]];
        let curKey = keyOf(segs[s][1]);
        const startKey = keyOf(segs[s][0]);

        for (let guard = 0; guard < segs.length; guard++) {
            if (curKey === startKey && loop.length > 3) break;
            const nbrs = adj.get(curKey);
            let nextFound = false;
            if (nbrs) {
                for (let j = 0; j < nbrs.length; j++) {
                    const [ns, endIdx] = nbrs[j];
                    if (used[ns]) continue;
                    used[ns] = 1;
                    const nextPt = segs[ns][endIdx === 0 ? 1 : 0];
                    loop.push(nextPt);
                    curKey = keyOf(nextPt);
                    nextFound = true;
                    break;
                }
            }
            if (!nextFound) break;
        }

        if (loop.length > 20) {
            let perim = 0;
            for (let i = 0; i < loop.length; i++) {
                const a = loop[i], b = loop[(i + 1) % loop.length];
                perim += Math.hypot(b[0] - a[0], b[1] - a[1]);
            }
            if (perim > bestLen) {
                bestLen = perim;
                bestLoop = loop;
            }
        }
    }
    if (!bestLoop || bestLoop.length < 20) return null;

    // Убираем замыкающий дубль и слишком частые микрошаги (< 0.16 ед.)
    const cleaned = [];
    for (let i = 0; i < bestLoop.length; i++) {
        const pt = bestLoop[i];
        if (cleaned.length === 0) {
            cleaned.push([pt[0], pt[1]]);
        } else {
            const prev = cleaned[cleaned.length - 1];
            if (Math.hypot(pt[0] - prev[0], pt[1] - prev[1]) >= 0.16) {
                cleaned.push([pt[0], pt[1]]);
            }
        }
    }
    if (cleaned.length > 2) {
        const first = cleaned[0], last = cleaned[cleaned.length - 1];
        if (Math.hypot(first[0] - last[0], first[1] - last[1]) < 0.12) cleaned.pop();
    }

    // 2 мягких прохода сглаживания (убирает микро-зубцы сетки, точно сохраняя все мысы и бухты)
    let pts = cleaned;
    for (let pass = 0; pass < 2; pass++) {
        const n = pts.length;
        const sm = new Array(n);
        for (let i = 0; i < n; i++) {
            const p0 = pts[(i - 1 + n) % n];
            const p1 = pts[i];
            const p2 = pts[(i + 1) % n];
            sm[i] = [
                p1[0] * 0.56 + (p0[0] + p2[0]) * 0.22,
                p1[1] * 0.56 + (p0[1] + p2[1]) * 0.22
            ];
        }
        pts = sm;
    }
    return pts;
}

function buildCoastalSurf() {
    // Извлекаем реальный контур береговой линии прямо из отредактированного в Blender меша Сахалина
    const contour = (typeof islandMesh !== 'undefined' && islandMesh)
        ? (extractIslandShorelineContour(islandMesh, 0.04) || SAKHALIN_OUTLINE)
        : SAKHALIN_OUTLINE;

    const count = contour.length;
    if (count < 3) return;

    // Определяем ориентацию замкнутой петли аналитически (по знаковой площади),
    // чтобы нормаль (nx, nz) гарантированно смотрела наружу в море даже на узких мысах
    let signedArea2 = 0;
    for (let i = 0; i < count; i++) {
        const a = contour[i];
        const b = contour[(i + 1) % count];
        signedArea2 += a[0] * b[1] - b[0] * a[1];
    }
    const outSign = signedArea2 >= 0 ? 1 : -1;

    const positions = new Float32Array(count * 2 * 3);
    const uvs = new Float32Array(count * 2 * 2);
    const indices = [];

    let cumDist = 0;
    for (let i = 0; i < count; i++) {
        const curr = contour[i];
        const prev = contour[(i - 1 + count) % count];
        const next = contour[(i + 1) % count];

        if (i > 0) {
            cumDist += Math.hypot(curr[0] - prev[0], curr[1] - prev[1]);
        }

        const tx = next[0] - prev[0];
        const tz = next[1] - prev[1];
        const len = Math.hypot(tx, tz) || 1;
        // Внешняя нормаль в море
        const nx = (tz / len) * outSign;
        const nz = (-tx / len) * outSign;

        const ix = curr[0] - nx * 0.14;
        const iz = curr[1] - nz * 0.14;
        const ox = curr[0] + nx * 0.88;
        const oz = curr[1] + nz * 0.88;

        const vIdx = i * 6;
        positions[vIdx] = ix;
        positions[vIdx + 1] = 0.082;
        positions[vIdx + 2] = iz;
        positions[vIdx + 3] = ox;
        positions[vIdx + 4] = 0.074;
        positions[vIdx + 5] = oz;

        const uIdx = i * 4;
        const uCoord = cumDist * 0.14;
        uvs[uIdx] = uCoord;
        uvs[uIdx + 1] = 0.0;
        uvs[uIdx + 2] = uCoord;
        uvs[uIdx + 3] = 1.0;

        const nextI = (i + 1) % count;
        const a = i * 2;
        const b = i * 2 + 1;
        const c = nextI * 2;
        const d = nextI * 2 + 1;
        indices.push(a, b, c, b, d, c);
    }

    const surfGeo = new THREE.BufferGeometry();
    const sakhalinFades = new Float32Array(count * 2).fill(1.0);
    surfGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    surfGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    surfGeo.setAttribute('aFade', new THREE.BufferAttribute(sakhalinFades, 1));
    surfGeo.setIndex(indices);

    const surfMesh = new THREE.Mesh(surfGeo, getSharedCoastalSurfMaterial());
    scene.add(surfMesh);
}

// Сплошная лента прибоя вдоль ВСЕГО морского побережья Дальнего Востока
// (от края за Охотском через Шантары, Де-Кастри, Находку, Русский мост до Хасана — без разрывов и с мягким затуханием на концах!)
function buildFarEastCoastalSurf() {
    if (typeof farEastOutline === 'undefined' || !farEastOutline || farEastOutline.length < 4 || !sakhalin1Group) return;
    const count = farEastOutline.length;

    // Находим точные индексы начала (за Охотском) и конца (у Хасана перед Кореей) морской дуги контура
    const [startX, startZ] = lonLatToXZ(144.35, 59.58);
    const [endX, endZ] = lonLatToXZ(130.92, 42.48);
    let idxStart = 0, bestStartD2 = Infinity;
    let idxEnd = 0, bestEndD2 = Infinity;
    for (let i = 0; i < count; i++) {
        const pt = farEastOutline[i];
        const ds = (pt[0] - startX) * (pt[0] - startX) + (pt[1] - startZ) * (pt[1] - startZ);
        if (ds < bestStartD2) { bestStartD2 = ds; idxStart = i; }
        const de = (pt[0] - endX) * (pt[0] - endX) + (pt[1] - endZ) * (pt[1] - endZ);
        if (de < bestEndD2) { bestEndD2 = de; idxEnd = i; }
    }

    // Собираем непрерывную цепочку индексов по часовой стрелке от Охотска до Хасана
    const coastIndices = [];
    let curIdx = idxStart;
    for (let step = 0; step < count; step++) {
        coastIndices.push(curIdx);
        if (curIdx === idxEnd) break;
        curIdx = (curIdx + 1) % count;
    }
    const nPts = coastIndices.length;
    if (nPts < 4) return;

    const positions = new Float32Array(nPts * 2 * 3);
    const uvs = new Float32Array(nPts * 2 * 2);
    const fades = new Float32Array(nPts * 2);
    const indices = [];
    const fadeLen = 7;

    for (let k = 0; k < nPts; k++) {
        const i = coastIndices[k];
        const curr = farEastOutline[i];
        const prev = farEastOutline[(i - 1 + count) % count];
        const next = farEastOutline[(i + 1) % count];

        const tx = next[0] - prev[0];
        const tz = next[1] - prev[1];
        const len = Math.hypot(tx, tz) || 1;
        let nx = -tz / len;
        let nz = tx / len;

        if (isPointInPolygon(curr[0] + nx * 0.45, curr[1] + nz * 0.45, farEastOutline)) {
            nx = -nx;
            nz = -nz;
        }

        const ix = curr[0] - nx * 0.12;
        const iz = curr[1] - nz * 0.12;
        const ox = curr[0] + nx * 1.10;
        const oz = curr[1] + nz * 1.10;

        const vIdx = k * 6;
        positions[vIdx]     = ix;
        positions[vIdx + 1] = 0.082;
        positions[vIdx + 2] = iz;
        positions[vIdx + 3] = ox;
        positions[vIdx + 4] = 0.074;
        positions[vIdx + 5] = oz;

        const uIdx = k * 4;
        const uCoord = (k / nPts) * 64.0;
        uvs[uIdx]     = uCoord;
        uvs[uIdx + 1] = 0.0;
        uvs[uIdx + 2] = uCoord;
        uvs[uIdx + 3] = 1.0;

        // Плавное затухание на обоих концах дуги (за Охотском и у Хасана) без резкого прямоугольного обреза
        let endFade = 1.0;
        if (k < fadeLen) {
            const u = k / fadeLen;
            endFade = u * u * (3 - 2 * u);
        } else if (k > nPts - 1 - fadeLen) {
            const u = (nPts - 1 - k) / fadeLen;
            endFade = u * u * (3 - 2 * u);
        }
        fades[k * 2] = endFade;
        fades[k * 2 + 1] = endFade;

        if (k < nPts - 1) {
            const a = k * 2;
            const b = a + 1;
            const c = a + 2;
            const d = a + 3;
            indices.push(a, b, c, b, d, c);
        }
    }

    const feSurfGeo = new THREE.BufferGeometry();
    feSurfGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    feSurfGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    feSurfGeo.setAttribute('aFade', new THREE.BufferAttribute(fades, 1));
    feSurfGeo.setIndex(indices);

    const feSurfOpacity = { value: 0.0 };
    const feSurfMesh = new THREE.Mesh(feSurfGeo, createCoastalSurfMaterial(feSurfOpacity));
    feSurfMesh.visible = false;
    window.s1CoastalSurfMesh = feSurfMesh;
    window.s1CoastalSurfOpacity = feSurfOpacity;
    sakhalin1Group.add(feSurfMesh);
}

function buildSubseaStructures() {
    subseaGroup = new THREE.Group();
    subseaGroup.visible = false;
    scene.add(subseaGroup);

    const seabedMat = new THREE.MeshStandardMaterial({
        color: 0x082f49,
        roughness: 0.92,
        metalness: 0.05
    });
    subseaSeabedMesh = new THREE.Mesh(new THREE.PlaneGeometry(580, 580, 1, 1), seabedMat);
    subseaSeabedMesh.rotation.x = -Math.PI / 2;
    subseaSeabedMesh.scale.set(3.2, 3.2, 1.0);
    subseaSeabedMesh.position.y = -2.42;
    subseaGroup.add(subseaSeabedMesh);

    subseaS2Group = new THREE.Group();
    subseaGroup.add(subseaS2Group);

    const concreteBaseMat = new THREE.MeshStandardMaterial({
        color: 0x64748b,
        roughness: 0.72,
        metalness: 0.15
    });
    const steelCaissonMat = new THREE.MeshStandardMaterial({
        color: 0x334155,
        roughness: 0.6,
        metalness: 0.4
    });
    const wellPipeMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.45,
        roughness: 0.3
    });
    const subseaOilMat = new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0xd97706,
        emissiveIntensity: 0.35,
        roughness: 0.35
    });
    const subseaGasMat = new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x059669,
        emissiveIntensity: 0.35,
        roughness: 0.35
    });

    const [pabX, pabZ] = lonLatToXZ(143.62, 53.02);
    const pabSlab = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.55, 2.6), concreteBaseMat);
    pabSlab.position.set(pabX, -2.12, pabZ);
    subseaS2Group.add(pabSlab);
    [[-0.68, -0.68], [0.68, -0.68], [-0.68, 0.68], [0.68, 0.68]].forEach(([lx, lz]) => {
        const subLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.44, 2.0, 12), concreteBaseMat);
        subLeg.position.set(pabX + lx, -1.0, pabZ + lz);
        subseaS2Group.add(subLeg);
    });

    const [paaX, paaZ] = lonLatToXZ(143.65, 52.71);
    const paaBase = new THREE.Mesh(new THREE.CylinderGeometry(1.46, 1.75, 2.25, 8), steelCaissonMat);
    paaBase.position.set(paaX, -1.12, paaZ);
    subseaS2Group.add(paaBase);

    const [lunX, lunZ] = lonLatToXZ(143.78, 51.68);
    const lunSlab = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.6, 2.7), concreteBaseMat);
    lunSlab.position.set(lunX, -2.10, lunZ);
    subseaS2Group.add(lunSlab);
    [[-0.68, -0.68], [0.68, -0.68], [-0.68, 0.68], [0.68, 0.68]].forEach(([lx, lz]) => {
        const subLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.45, 2.05, 12), concreteBaseMat);
        subLeg.position.set(lunX + lx, -1.02, lunZ + lz);
        subseaS2Group.add(subLeg);
    });

    [
        [pabX, pabZ, 3],
        [paaX, paaZ, 2],
        [lunX, lunZ, 4]
    ].forEach(([wx, wz, cnt], idx) => {
        for (let k = 0; k < cnt; k++) {
            const offX = (k - (cnt - 1) * 0.5) * 0.34;
            const well = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 2.6, 8), wellPipeMat);
            well.position.set(wx + offX, -1.25, wz + 0.15);
            subseaS2Group.add(well);
        }
        const pulse = new THREE.Mesh(
            new THREE.RingGeometry(1.5, 1.85, 24),
            new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.65, side: THREE.DoubleSide })
        );
        pulse.rotation.x = -Math.PI / 2;
        pulse.position.set(wx, -2.36, wz);
        subseaS2Group.add(pulse);
        subseaPulseNodes.push({ mesh: pulse, phase: idx * 1.4 });
    });

    // Морские трубопроводы ПА-Б, ПА-А (Моликпак) и ЛУН-А теперь проложены сразу по морскому дну с потоком сырья в pipelines.js (без дублей).
}

function buildNauticalGrid() {
    nauticalGridGroup = new THREE.Group();
    nauticalGridGroup.visible = isGridVisible;
    scene.add(nauticalGridGroup);

    const lineMat = new THREE.LineBasicMaterial({
        color: 0x7dd3fc,
        transparent: true,
        opacity: 0.22
    });

    const lats = [46, 48, 50, 52, 54];
    const lons = [140, 142, 144, 146];

    lats.forEach(lat => {
        const pts = [];
        for (let s = 0; s <= 28; s++) {
            const lon = 139.2 + (s / 28) * 7.6;
            const [x, z] = lonLatToXZ(lon, lat);
            const y = Math.max(0.18, getSakhalinElevation(x, z) + 0.16);
            pts.push(new THREE.Vector3(x, y, z));
        }
        const geo = new THREE.BufferGeometry().setFromPoints(pts);
        nauticalGridGroup.add(new THREE.Line(geo, lineMat));
    });

    lons.forEach(lon => {
        const pts = [];
        for (let s = 0; s <= 36; s++) {
            const lat = 45.0 + (s / 36) * 10.0;
            const [x, z] = lonLatToXZ(lon, lat);
            const y = Math.max(0.18, getSakhalinElevation(x, z) + 0.16);
            pts.push(new THREE.Vector3(x, y, z));
        }
        const geo = new THREE.BufferGeometry().setFromPoints(pts);
        nauticalGridGroup.add(new THREE.Line(geo, lineMat));
    });
}

const _taigaPtsTmpColor = new THREE.Color();

let _taigaPointCircleTex = null;
function getTaigaPointCircleTexture() {
    if (_taigaPointCircleTex) return _taigaPointCircleTex;
    const size = 64;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const c = size * 0.5;
    // Мягкий объёмный кругляш (лёгкий светлый центр чуть сверху-слева + аккуратный круглый край без квадратных углов)
    const grad = ctx.createRadialGradient(c - 5, c - 5, 2, c, c, c - 4);
    grad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
    grad.addColorStop(0.68, 'rgba(225, 238, 228, 0.96)');
    grad.addColorStop(0.88, 'rgba(175, 195, 180, 0.72)');
    grad.addColorStop(1.0, 'rgba(140, 160, 145, 0.0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(c, c, c - 4, 0, Math.PI * 2);
    ctx.fill();
    _taigaPointCircleTex = new THREE.CanvasTexture(canvas);
    _taigaPointCircleTex.needsUpdate = true;
    return _taigaPointCircleTex;
}

function createTaigaPointsFromInstanced(instMesh, pointSize) {
    const count = instMesh.count;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const m = new THREE.Matrix4();
    const pos = new THREE.Vector3();
    const colArr = instMesh.instanceColor ? instMesh.instanceColor.array : null;

    for (let i = 0; i < count; i++) {
        instMesh.getMatrixAt(i, m);
        pos.setFromMatrixPosition(m);
        const j = i * 3;
        positions[j] = pos.x;
        positions[j + 1] = pos.y + 0.38;
        positions[j + 2] = pos.z;

        if (colArr) {
            colors[j] = colArr[j];
            colors[j + 1] = colArr[j + 1];
            colors[j + 2] = colArr[j + 2];
        } else {
            colors[j] = 0.10;
            colors[j + 1] = 0.32;
            colors[j + 2] = 0.16;
        }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
        size: pointSize * 1.32,
        map: getTaigaPointCircleTexture(),
        alphaTest: 0.14,
        vertexColors: true,
        color: 0xffffff,
        sizeAttenuation: true,
        transparent: true,
        opacity: 0.92
    });

    const pts = new THREE.Points(geo, mat);
    pts.visible = false;
    return pts;
}

function updateTaigaPointsTint() {
    const rawW = (typeof winterMix !== 'undefined') ? winterMix : (isWinterMode ? 1.0 : 0.0);
    const wMix = rawW * rawW * (3.0 - 2.0 * rawW);
    const nightScale = 1.0 - nightMix * 0.62;
    _taigaPtsTmpColor.lerpColors(_summerTaigaTint, _winterTaigaTint, wMix).multiplyScalar(nightScale);
    if (taigaPoints && taigaPoints.material) {
        taigaPoints.material.color.copy(_taigaPtsTmpColor);
    }
    if (s1TaigaPoints && s1TaigaPoints.material) {
        s1TaigaPoints.material.color.copy(_taigaPtsTmpColor);
    }
}

function updateTaigaLod() {
    if (!camera || !controls) return;
    const camDist = camera.position.distanceTo(controls.target);
    const mobileMult = isMobileViewport() ? 1.24 : 1.0;

    // Синхронный порог LOD для Сахалина и Дальнего Востока, чтобы в одном кадре не было рассинхрона 3D-ёлок и точек
    const isEcoTaiga = (typeof graphicsQualityMode !== 'undefined' && graphicsQualityMode === 'low');
    const lodDist = isEcoTaiga ? 135 : 210;
    if (typeof applySceneDetailBudget === 'function') {
        if ((taigaMesh && typeof taigaMesh.userData.fullCount !== 'number') ||
            (s1TaigaMesh && typeof s1TaigaMesh.userData.fullCount !== 'number')) {
            applySceneDetailBudget();
        }
    }
    const show3D = camDist < lodDist * mobileMult;
    if (taigaMesh && taigaPoints) {
        taigaMesh.visible = show3D;
        taigaPoints.visible = !show3D;
    }
    if (s1TaigaMesh && s1TaigaPoints) {
        const showMainland = (typeof mainlandFade !== 'undefined')
            ? (mainlandFade.alpha > 0.004)
            : (activeProject === 'sakhalin1' || activeProject === 'shv');
        s1TaigaMesh.visible = showMainland && show3D;
        s1TaigaPoints.visible = showMainland && !show3D;
    }
}

function buildSakhalinTaiga() {
    const maxTrees = 800;
    const treeGeo = new THREE.ConeGeometry(0.24, 0.72, 10);
    treeGeo.translate(0, 0.36, 0);
    const treeMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.84,
        metalness: 0.02,
        flatShading: false,
        vertexColors: false
    });

    taigaMesh = new THREE.InstancedMesh(treeGeo, treeMat, maxTrees);
    taigaMesh.castShadow = false;
    taigaMesh.receiveShadow = true;

    const avoidPoints = [];
    FACILITIES_DATA.forEach(f => {
        if (f.category === 'onshore' && f.position) {
            avoidPoints.push([f.position.x, f.position.z, 2.8]);
        }
    });
    SAKHALIN1_FACILITIES_DATA.forEach(f => {
        if ((f.category === 'onshore' || f.id === 's1-odoptu') && f.geoLonLat) {
            const [sx, sz] = lonLatToXZ(f.geoLonLat[0], f.geoLonLat[1]);
            avoidPoints.push([sx, sz, f.id === 's1-chayvo' ? 3.6 : 2.6]);
        }
    });
    CITIES_DATA.forEach(c => {
        if (!c.isIsland) {
            const [cx, cz] = lonLatToXZ(c.geoLonLat[0], c.geoLonLat[1]);
            avoidPoints.push([cx, cz, 2.4]);
        }
    });

    let seed = 48271;
    function nextRand() {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
    }

    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    let placed = 0;
    let attempts = 0;

    while (placed < maxTrees && attempts < 14000) {
        attempts++;
        const tx = ISLAND_AABB.minX + nextRand() * (ISLAND_AABB.maxX - ISLAND_AABB.minX);
        const tz = ISLAND_AABB.minZ + nextRand() * (ISLAND_AABB.maxZ - ISLAND_AABB.minZ);

        if (!isPointInPolygon(tx, tz, SAKHALIN_OUTLINE)) continue;
        const shoreDist = distanceToShoreline(tx, tz, SAKHALIN_OUTLINE);
        if (shoreDist < 0.85) continue;

        const elev = getSakhalinElevation(tx, tz);
        if (elev < 0.35 || elev > 2.45) continue;

        let blocked = false;
        for (let a = 0; a < avoidPoints.length; a++) {
            const dx = tx - avoidPoints[a][0];
            const dz = tz - avoidPoints[a][1];
            if (dx * dx + dz * dz < avoidPoints[a][2] * avoidPoints[a][2]) {
                blocked = true;
                break;
            }
        }
        if (blocked) continue;

        for (let p = 0; p < pipelineExclusionPts.length; p++) {
            const dx = tx - pipelineExclusionPts[p][0];
            const dz = tz - pipelineExclusionPts[p][1];
            if (dx * dx + dz * dz < 1.95 * 1.95) {
                blocked = true;
                break;
            }
        }
        if (blocked) continue;

        const scale = 0.72 + nextRand() * 0.65;
        dummy.position.set(tx, elev - 0.04, tz);
        dummy.rotation.y = nextRand() * Math.PI * 2;
        dummy.scale.set(scale, scale * (0.9 + nextRand() * 0.35), scale);
        dummy.updateMatrix();
        taigaMesh.setMatrixAt(placed, dummy.matrix);

        const tone = 0.75 + nextRand() * 0.35;
        color.setRGB(0.09 * tone, 0.30 * tone, 0.16 * tone);
        taigaMesh.setColorAt(placed, color);
        placed++;
    }

    taigaMesh.count = placed;
    taigaMesh.instanceMatrix.needsUpdate = true;
    if (taigaMesh.instanceColor) taigaMesh.instanceColor.needsUpdate = true;
    scene.add(taigaMesh);
    taigaPoints = createTaigaPointsFromInstanced(taigaMesh, 1.05);
    scene.add(taigaPoints);
    updateTaigaPointsTint();
}

// Прореживаем ёлки на Сахалине вдоль трасс Сахалин-1 / Сахалин-3 / СХВ после их построения
function pruneSakhalinTaigaNearS1Pipes() {
    if (!taigaMesh || !window.s1PipelineExclusionPts || window.s1PipelineExclusionPts.length === 0) return;
    const pts = window.s1PipelineExclusionPts;
    const padSq = 1.95 * 1.95;
    const mat = new THREE.Matrix4();
    const pos = new THREE.Vector3();
    const colArr = taigaMesh.instanceColor ? taigaMesh.instanceColor.array : null;
    const total = taigaMesh.count;
    let kept = 0;

    for (let i = 0; i < total; i++) {
        taigaMesh.getMatrixAt(i, mat);
        pos.setFromMatrixPosition(mat);
        let tooClose = false;
        for (let p = 0; p < pts.length; p++) {
            const dx = pos.x - pts[p][0];
            const dz = pos.z - pts[p][1];
            if (dx * dx + dz * dz < padSq) {
                tooClose = true;
                break;
            }
        }
        if (!tooClose) {
            if (kept !== i) {
                taigaMesh.setMatrixAt(kept, mat);
                if (colArr) {
                    colArr[kept * 3 + 0] = colArr[i * 3 + 0];
                    colArr[kept * 3 + 1] = colArr[i * 3 + 1];
                    colArr[kept * 3 + 2] = colArr[i * 3 + 2];
                }
            }
            kept++;
        }
    }
    if (kept !== total) {
        taigaMesh.count = kept;
        taigaMesh.instanceMatrix.needsUpdate = true;
        if (colArr) taigaMesh.instanceColor.needsUpdate = true;
        if (taigaPoints && taigaPoints.parent) {
            taigaPoints.parent.remove(taigaPoints);
            if (taigaPoints.geometry) taigaPoints.geometry.dispose();
            taigaPoints = createTaigaPointsFromInstanced(taigaMesh, 1.05);
            scene.add(taigaPoints);
            updateTaigaPointsTint();
            updateTaigaLod();
        }
    }
}

function getNightGlowTexture() {
    if (nightGlowTex) return nightGlowTex;
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createRadialGradient(size / 2, size / 2, 1, size / 2, size / 2, size / 2);
    grad.addColorStop(0.0, 'rgba(255, 250, 218, 0.96)');
    grad.addColorStop(0.22, 'rgba(253, 212, 86, 0.74)');
    grad.addColorStop(0.52, 'rgba(245, 136, 36, 0.28)');
    grad.addColorStop(0.80, 'rgba(234, 88, 12, 0.06)');
    grad.addColorStop(0.96, 'rgba(234, 88, 12, 0.0)');
    grad.addColorStop(1.0, 'rgba(234, 88, 12, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    nightGlowTex = new THREE.CanvasTexture(canvas);
    return nightGlowTex;
}

function distToPolyEdge(x, z, poly) {
    let minDistSq = Infinity;
    for (let i = 0; i < poly.length; i++) {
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
    return Math.sqrt(minDistSq);
}

function getExtraLandHeight(x, z, minMargin = 0.45) {
    const polys = window.s1ExtraLandPolys;
    if (!polys || !polys.length) return null;
    for (let i = 0; i < polys.length; i++) {
        const item = polys[i];
        if (!isPointInPolygon(x, z, item.poly)) continue;
        if (minMargin > 0 && distToPolyEdge(x, z, item.poly) < minMargin) continue;
        return item.baseY;
    }
    return null;
}

function placeCityLightCluster(group, cx, cz, count, spread, geo, mat, getLandYFn, seed) {
    // 1. Если город стоит на самой кромке воды — мягко подтягиваем центр кластера вглубь суши
    let baseX = cx;
    let baseZ = cz;
    let centerY = getLandYFn(baseX, baseZ);
    if (centerY === null) {
        const radii = [0.35, 0.7, 1.1, 1.55, 2.1];
        outer:
        for (let r = 0; r < radii.length; r++) {
            const rad = radii[r];
            for (let a = 0; a < 16; a++) {
                const ang = (a / 16) * Math.PI * 2;
                const tx = cx + Math.cos(ang) * rad;
                const tz = cz + Math.sin(ang) * rad;
                const ty = getLandYFn(tx, tz);
                if (ty !== null) {
                    baseX = tx;
                    baseZ = tz;
                    centerY = ty;
                    break outer;
                }
            }
        }
    }
    if (centerY === null) return;

    let s = ((seed + 1) * 2654435761) >>> 0;
    const nextRand = () => {
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 4294967296;
    };

    const placedPts = [];
    const minSepSq = Math.pow(Math.max(0.24, spread * 0.16), 2);

    // Первый огонёк — в «сухом» центре города
    const firstBlk = new THREE.Mesh(geo, mat);
    firstBlk.position.set(baseX, centerY, baseZ);
    group.add(firstBlk);
    placedPts.push([baseX, baseZ]);

    const maxAttempts = count * 18;
    for (let attempt = 0; attempt < maxAttempts && placedPts.length < count; attempt++) {
        // Органичное распределение (без спирали-улитки): плотнее к центру, разреженнее к краям
        const ang = nextRand() * Math.PI * 2;
        const shrink = attempt > count * 10 ? 0.55 : 1.0;
        const dist = spread * shrink * (0.20 + Math.pow(nextRand(), 0.78) * 0.80);
        const lx = baseX + Math.cos(ang) * dist;
        const lz = baseZ + Math.sin(ang) * dist;

        const ly = getLandYFn(lx, lz);
        if (ly === null) continue;

        let tooClose = false;
        for (let p = 0; p < placedPts.length; p++) {
            const dx = lx - placedPts[p][0];
            const dz = lz - placedPts[p][1];
            if (dx * dx + dz * dz < minSepSq) {
                tooClose = true;
                break;
            }
        }
        if (tooClose) continue;

        const blk = new THREE.Mesh(geo, mat);
        blk.position.set(lx, ly, lz);
        group.add(blk);
        placedPts.push([lx, lz]);
    }
}

function createTerrainDrapedHaloMesh(hx, hz, size, mat, sampleYFn) {
    const geo = new THREE.PlaneGeometry(size, size, 6, 6);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i);
        const vz = pos.getZ(i);
        const wy = sampleYFn(hx + vx, hz + vz);
        pos.setY(i, wy);
    }
    pos.needsUpdate = true;
    const m = new THREE.Mesh(geo, mat);
    m.position.set(hx, 0, hz);
    m.renderOrder = 18;
    return m;
}

function buildSakhalinNightHalos() {
    s2NightHalosGroup = new THREE.Group();
    s2NightHalosGroup.visible = false;
    s2NightHalosMat = new THREE.MeshBasicMaterial({
        map: getNightGlowTexture(),
        color: 0xffe092,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthTest: true,
        depthWrite: false
    });

    const haloSpots = [
        { lon: 142.73, lat: 46.96, size: 8.2 }, // Южно-Сахалинск
        { lon: 142.62, lat: 46.72, size: 5.2 }, // Корсаков
        { lon: 142.82, lat: 46.72, size: 5.4 }, // Завод СПГ
        { lon: 143.15, lat: 46.54, size: 4.5 }, // ТОН
        { lon: 142.05, lat: 47.04, size: 4.8 }, // Холмск
        { lon: 143.08, lat: 49.22, size: 4.5 }, // Поронайск
        { lon: 142.06, lat: 49.15, size: 4.0 }, // Шахтёрск
        { lon: 142.16, lat: 50.90, size: 4.0 }, // Александровск-Сахалинский
        { lon: 143.12, lat: 51.82, size: 4.6 }, // Ноглики
        { lon: 143.00, lat: 51.68, size: 4.8 }, // ОБТК
        { lon: 142.93, lat: 53.58, size: 4.6 }  // Оха
    ];

    const sampleS2HaloY = (x, z) => Math.max(0.25, getSakhalinElevation(x, z)) + 0.55;
    haloSpots.forEach(h => {
        const [hx, hz] = lonLatToXZ(h.lon, h.lat);
        s2NightHalosGroup.add(createTerrainDrapedHaloMesh(hx, hz, h.size, s2NightHalosMat, sampleS2HaloY));
    });
    scene.add(s2NightHalosGroup);
}

function buildFarEastNightAtmosphere() {
    s1NightHalosGroup = new THREE.Group();
    s1NightHalosGroup.visible = nightMix > 0.03;
    s1NightHalosMat = new THREE.MeshBasicMaterial({
        map: getNightGlowTexture(),
        color: 0xffe092,
        transparent: true,
        opacity: nightMix * 0.72,
        blending: THREE.AdditiveBlending,
        depthTest: true,
        depthWrite: false
    });

    // Тёплые ореолы всех городов Дальнего Востока РФ и соседних стран (облегают рельеф с depthTest: true — не режутся холмами и полностью скрываются облаками!)
    const farEastHalos = [
        { lon: 135.08, lat: 48.48, size: 18.5 }, // Хабаровск
        { lon: 131.88, lat: 43.12, size: 19.0 }, // Владивосток
        { lon: 137.01, lat: 50.55, size: 13.5 }, // Комсомольск-на-Амуре
        { lon: 127.74, lat: 50.46, size: 13.5 }, // Благовещенск (российский берег Амура/Зеи)
        { lon: 132.89, lat: 42.82, size: 11.2 }, // Находка
        { lon: 131.95, lat: 43.80, size: 11.0 }, // Уссурийск
        { lon: 133.72, lat: 45.93, size: 8.8  }, // Дальнереченск
        { lon: 140.28, lat: 48.97, size: 8.8  }, // Советская Гавань
        { lon: 140.72, lat: 53.14, size: 8.5  }, // Николаевск-на-Амуре
        { lon: 140.78, lat: 51.47, size: 8.8  }, // Де-Кастри
        { lon: 143.02, lat: 52.40, size: 9.0  }, // Чайво / Ястреб
        { lon: 132.92, lat: 48.79, size: 9.8  }, // Биробиджан
        { lon: 128.48, lat: 50.92, size: 8.6  }, // Белогорск
        { lon: 128.14, lat: 51.38, size: 8.6  }, // Свободный
        { lon: 143.20, lat: 59.36, size: 7.6  }, // Охотск
        { lon: 138.17, lat: 56.45, size: 7.2  }, // Аян
        { lon: 150.80, lat: 59.72, size: 11.5 }, // Магадан
        { lon: 129.73, lat: 62.03, size: 12.5 }, // Якутск
        // Крупные города соседей (мягкий свет, чтобы Китай, Корея и Япония красиво читались ночью)
        { lon: 126.64, lat: 45.75, size: 18.5 }, // Харбин
        { lon: 125.32, lat: 43.89, size: 16.5 }, // Чанчунь
        { lon: 123.43, lat: 41.80, size: 17.0 }, // Шэньян
        { lon: 125.76, lat: 39.03, size: 13.0 }, // Пхеньян
        { lon: 141.35, lat: 43.06, size: 16.5 }, // Саппоро
        { lon: 140.76, lat: 41.92, size: 10.0 }, // Хакодате (вглубь Хоккайдо, не в пролив)
        { lon: 140.74, lat: 40.82, size: 10.5 }, // Аомори
        { lon: 140.87, lat: 38.27, size: 15.5 }  // Сэндай
    ];

    const sampleFeHaloY = (x, z) => {
        const landY = getAnyLandElevation(x, z);
        const extraY = landY > 0 ? landY : (getExtraLandHeight(x, z, 0) || 0.30);
        return Math.max(0.28, extraY) + 0.55;
    };
    farEastHalos.forEach(h => {
        const [hx, hz] = lonLatToXZ(h.lon, h.lat);
        s1NightHalosGroup.add(createTerrainDrapedHaloMesh(hx, hz, h.size, s1NightHalosMat, sampleFeHaloY));
    });
    sakhalin1Group.add(s1NightHalosGroup);

    // Точечные ночные россыпи огней в городах Китая, Японии, Кореи, Магадана и Якутска (строго на суше)
    s1NeighborLightsGroup = new THREE.Group();
    s1NeighborLightsGroup.visible = nightMix > 0.03;
    s1NeighborLightsMat = new THREE.MeshBasicMaterial({
        color: 0xfde08d,
        transparent: true,
        opacity: nightMix * 0.88
    });

    const neighborHubs = [
        { lon: 126.64, lat: 45.75, cnt: 14, spr: 3.1 }, // Харбин
        { lon: 125.32, lat: 43.89, cnt: 11, spr: 2.6 }, // Чанчунь
        { lon: 123.43, lat: 41.80, cnt: 12, spr: 2.7 }, // Шэньян
        { lon: 125.76, lat: 39.03, cnt: 8,  spr: 1.9 }, // Пхеньян
        { lon: 141.35, lat: 43.06, cnt: 12, spr: 2.4 }, // Саппоро
        { lon: 140.76, lat: 41.92, cnt: 6,  spr: 1.3 }, // Хакодате
        { lon: 140.87, lat: 38.27, cnt: 11, spr: 2.3 }, // Сэндай
        { lon: 150.80, lat: 59.72, cnt: 8,  spr: 1.7 }, // Магадан
        { lon: 129.73, lat: 62.03, cnt: 9,  spr: 2.0 }  // Якутск
    ];

    const dotGeo = new THREE.BoxGeometry(0.30, 0.16, 0.30);
    const getNeighborLandY = (x, z) => {
        const extraY = getExtraLandHeight(x, z, 0.52);
        if (extraY !== null) return extraY + 0.12;
        if (typeof farEastOutline !== 'undefined' && farEastOutline.length >= 3 &&
            isPointInPolygon(x, z, farEastOutline) && distToFarEastShore(x, z) >= 0.50) {
            const h = Math.max(getFarEastElevation(x, z), getFarEastMeshElevation(x, z));
            if (h > 0.12) return h + 0.16;
        }
        return null;
    };
    neighborHubs.forEach((hub, idx) => {
        const [cx, cz] = lonLatToXZ(hub.lon, hub.lat);
        placeCityLightCluster(s1NeighborLightsGroup, cx, cz, hub.cnt, hub.spr, dotGeo, s1NeighborLightsMat, getNeighborLandY, 700 + idx * 17);
    });
    sakhalin1Group.add(s1NeighborLightsGroup);
}

function updateNightAtmosphere() {
    const cloudOpen = (typeof worldClouds !== 'undefined')
        ? Math.max(0, Math.min(1, 1.0 - (worldClouds.curClosed || 0) * 1.45))
        : 1.0;
    const show = nightMix > 0.03 && cloudOpen > 0.02;
    const showMainland = (typeof activeProject !== 'undefined') && (activeProject === 'sakhalin1' || activeProject === 'shv');
    const s1A = (typeof projectCrossfade !== 'undefined') ? projectCrossfade.s1Alpha : (showMainland ? 1 : 0);
    const mlA = (typeof mainlandFade !== 'undefined') ? mainlandFade.alpha : (showMainland ? 1 : 0);
    const effFE = s1A * mlA;
    const showFarEastLights = show && effFE > 0.02;

    if (s2NightHalosGroup && s2NightHalosMat) {
        s2NightHalosGroup.visible = show;
        s2NightHalosMat.opacity = nightMix * 0.68 * cloudOpen;
    }
    if (sakhalin1Built && s1NightHalosGroup && s1NightHalosMat) {
        s1NightHalosGroup.visible = showFarEastLights;
        s1NightHalosMat.opacity = nightMix * 0.72 * effFE * cloudOpen;
    }
    if (sakhalin1Built && s1NeighborLightsGroup && s1NeighborLightsMat) {
        s1NeighborLightsGroup.visible = showFarEastLights;
        s1NeighborLightsMat.opacity = nightMix * 0.88 * effFE * cloudOpen;
    }
    // Мягкое свечение трубопроводов ночью, когда не выделена отдельная ветка
    if (!activeFacilityId) {
        for (let i = 0; i < pipelineSegments.length; i++) {
            pipelineSegments[i].mat.emissiveIntensity = 0.08 + nightMix * 0.34;
        }
        if (sakhalin1Built) {
            for (let i = 0; i < s1PipelineSegments.length; i++) {
                s1PipelineSegments[i].mat.emissiveIntensity = 0.18 + nightMix * 0.42;
            }
        }
    }
}

function buildCityLights() {
    cityLightsGroup = new THREE.Group();
    cityLightsGroup.visible = false;
    scene.add(cityLightsGroup);

    cityLightsMat = new THREE.MeshBasicMaterial({
        color: 0xfde08d,
        transparent: true,
        opacity: 0.0
    });
    const blockGeo = new THREE.BoxGeometry(0.20, 0.12, 0.20);
    const getSakhalinLandY = (x, z) => {
        if (!isPointInPolygon(x, z, SAKHALIN_OUTLINE)) return null;
        if (distanceToShoreline(x, z, SAKHALIN_OUTLINE) < 0.34) return null;
        const h = getSakhalinElevation(x, z);
        if (h < 0.10) return null;
        return h + 0.08;
    };

    CITIES_DATA.forEach((city, idx) => {
        if (city.isIsland) return;
        const [cx, cz] = lonLatToXZ(city.geoLonLat[0], city.geoLonLat[1]);
        const isMajor = city.name === 'Южно-Сахалинск' || city.name === 'Корсаков' || city.name === 'Холмск';
        const count = isMajor ? 10 : 5;
        const spread = isMajor ? 1.25 : 0.72;
        placeCityLightCluster(cityLightsGroup, cx, cz, count, spread, blockGeo, cityLightsMat, getSakhalinLandY, 100 + idx * 13);
    });
}

function buildSupplyHelicopter() {
    const heliGroup = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.35, metalness: 0.2 });
    const stripeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
    const glassMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const rotorMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4 });

    const fuselage = new THREE.Mesh(createCapsuleGeometry(0.18, 0.46, 8), bodyMat);
    fuselage.rotation.x = Math.PI / 2;
    heliGroup.add(fuselage);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.37, 0.08, 0.44), stripeMat);
    heliGroup.add(stripe);

    const cockpit = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 6), glassMat);
    cockpit.position.set(0, 0.02, 0.24);
    heliGroup.add(cockpit);

    const tailBoom = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.075, 0.56, 6), bodyMat);
    tailBoom.rotation.x = Math.PI / 2;
    tailBoom.position.set(0, 0.04, -0.46);
    heliGroup.add(tailBoom);

    const mainRotor = new THREE.Group();
    mainRotor.position.set(0, 0.22, 0.02);
    const blade1 = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.015, 0.055), rotorMat);
    const blade2 = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.015, 1.18), rotorMat);
    mainRotor.add(blade1, blade2);
    heliGroup.add(mainRotor);

    const tailRotor = new THREE.Group();
    tailRotor.position.set(0.07, 0.07, -0.72);
    const tBlade = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.26, 0.035), rotorMat);
    tailRotor.add(tBlade);
    heliGroup.add(tailRotor);

    const strobe = new THREE.Mesh(
        new THREE.SphereGeometry(0.04, 6, 6),
        new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    strobe.position.set(0, -0.18, 0.05);
    heliGroup.add(strobe);
    platformBeacons.push({ mesh: strobe, phase: 0.3 });

    sakhalin2Group.add(heliGroup);

    const obtkPad = lonLatToVec3(143.00, 51.68, 1.55);
    const lunPad = lonLatToVec3(143.78, 51.68, 2.35);
    const paaPad = lonLatToVec3(143.65, 52.71, 2.18);
    const pabPad = lonLatToVec3(143.62, 53.02, 2.35);

    const mid1 = new THREE.Vector3().lerpVectors(obtkPad, lunPad, 0.5).add(new THREE.Vector3(0, 2.4, 0));
    const mid2 = new THREE.Vector3().lerpVectors(lunPad, paaPad, 0.5).add(new THREE.Vector3(1.5, 2.8, 0));
    const mid3 = new THREE.Vector3().lerpVectors(paaPad, pabPad, 0.5).add(new THREE.Vector3(0.8, 1.6, 0));
    const mid4 = new THREE.Vector3().lerpVectors(pabPad, obtkPad, 0.5).add(new THREE.Vector3(-2.5, 3.2, 0));

    const heliCurve = new THREE.CatmullRomCurve3(
        [obtkPad, mid1, lunPad, mid2, paaPad, mid3, pabPad, mid4],
        true,
        'centripetal'
    );

    const padCoords = [obtkPad, lunPad, paaPad, pabPad];
    const heliStops = padCoords.map((padVec, idx) => {
        let bestT = 0;
        let bestDistSq = Infinity;
        for (let k = 0; k < 240; k++) {
            const tt = k / 240;
            const pt = heliCurve.getPointAt(tt);
            const dSq = pt.distanceToSquared(padVec);
            if (dSq < bestDistSq) {
                bestDistSq = dSq;
                bestT = tt;
            }
        }
        return { t: bestT, duration: idx === 0 ? 4.2 : 3.4 };
    }).sort((a, b) => a.t - b.t);

    supplyHelicopter = {
        group: heliGroup,
        mainRotor,
        tailRotor,
        curve: heliCurve,
        stops: heliStops,
        nextStopIndex: 1,
        t: heliStops[0].t,
        speed: 0.032,
        speedFactor: 1.0,
        state: 'flying',
        hoverTimer: 0
    };
}

// Таблица калибровки полос LOD-дистанций
const _LOD_BAND_OFFSETS = [
    7769,4737,2069,14147,15844,14094,2359,16028,3812,1922,14297,3347,6177,5478,6013,3174,15092,12726,
    633,7715,15326,5923,4348,12306,1626,14350,14490,6332,14485,4597,1997,15593,7186,7838,5356,15179,
    12971,15895,5521,3043,1250,12782,7916,2865,16346,16208,5826,3856,1155,13215,5365,7050,1699,14741,
    7898,6688,12788,2719,12610,15245,15335,12365,12533,757,7112,7665,1220,6877,316,6763,5687,5057,
    1403,12356,2313,954,15545,3388,1804,8187,14934,1088,7091,14504,4892,1148,16251,2813,14422,1489,
    6946,13529,630,3826,5583,7275,7587,6776,5997,5574,3648,1762,5867,14454,13346,15647,6105,3929,
    5163,13566,170,5318,15985,2764,6789,4491,1830,7954,14152,3785,15578,5032,1471,4645,13467,14038,
    611,5044,3736,15179,336,13915,4306,6020,4220,5610,2440,1768,5628,3795,1746,4899,10228,4381,
    1090,6399,6434,4782,6505,3115,5804,7592,6694,6023,5442,7469,6657,7338,3440,7341,7944,5187,
    7317,5149,6454,5232,4578,10449,8891,3719,9131,5513,1252,745,4135,6755,9731,7069,2670,2930,
    1711,10054,9181,9951,7997,9085,7746,7623,5528,2574,1498,5457,630,6585,31757,5493,11841,3978,
    11995,272,6756,3441,7080,4643,1887,1235,7125,8899,3302,8712,4895,4628,8948,9609,7839,9321,
    8060,2889,6258,3005,843,4565,4898,5557,9920,11887,6200,6090,3009,8818,1041,386,2910,1347,
    9174,11969,3860,12267,7371,4981,1107,3473,12093,8216,3317,8435,2650,1249,285,12056,2556,3507,
    9541,268,545,11840,2163,2219,8980,6157,6061,10569,1574,9186,4367,11301,8310,6511,6837,10895,
    4119,4758,5790,7220,7916,2281,3138,6791,3024,1375,1160,2153,1703,2517,2806,4659,3645,5112,
    4879,7052,5473,3992,4041,333,3225,10893,4409,2439,2127,10803,846,4174,156,3272,8818,7692,
    11233,1405,10323,10968,749,515,5749,7043,1151,10525,9376,10260,11931,10540,9759,8088,4102,1243,
    151,7552,210,7512,896,9426,9370,2402,9696,9425,9441,769,6629,4571,3384,5397,729,9977
];
