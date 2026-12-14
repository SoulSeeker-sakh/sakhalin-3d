'use strict';

// =========================================================================
// 14B. ШАНТАРЫ ЗИМОЙ + СПЛОШНОЙ ПРИПАЙ И ЛЕДОКОЛ ПРОВОДКИ В ДЕ-КАСТРИ (v23)
// =========================================================================
const shantarWinter = {
    entries: [],
    lastMix: -1
};

const _shantarSnowCol = new THREE.Color(0xe6f1fa);
const _shantarSnowNightCol = new THREE.Color(0x6e879e);
const _shantarSnowBlend = new THREE.Color();
const _shantarTmpCol = new THREE.Color();

// Автоматический поиск всех 3D-мешей Шантарских островов для сезонной покраски в снег
function initShantarWinterSupport() {
    shantarWinter.entries = [];
    shantarWinter.lastMix = -1;
    const [shX, shZ] = lonLatToXZ(137.65, 54.92);
    const bbox = new THREE.Box3();
    const center = new THREE.Vector3();
    const size = new THREE.Vector3();

    const skipGroups = new Set([
        farEastAlive.group,
        s1BackdropGroup,
        s1NeighborsGroup,
        s1NauticalGridGroup,
        s1CityLightsGroup,
        s1NightHalosGroup,
        s1NeighborLightsGroup
    ]);

    function scanRoot(root) {
        if (!root) return;
        root.updateMatrixWorld(true);
        root.traverse(obj => {
            if (!obj || !obj.isMesh || !obj.geometry || !obj.material) return;
            if (obj === s1MainlandMesh || obj === s1TaigaMesh || obj === s1SeaIceMesh || (typeof s1SeaIceDayMesh !== 'undefined' && obj === s1SeaIceDayMesh)) return;
            if (typeof sakhalinMesh !== 'undefined' && obj === sakhalinMesh) return;
            if (typeof waterMesh !== 'undefined' && obj === waterMesh) return;

            // Проверяем, не находится ли меш внутри пропускаемой служебной группы
            let p = obj.parent;
            while (p) {
                if (skipGroups.has(p)) return;
                if (typeof worldClouds !== 'undefined' && p === worldClouds.group) return;
                p = p.parent;
            }

            bbox.setFromObject(obj);
            if (bbox.isEmpty()) return;
            bbox.getCenter(center);
            bbox.getSize(size);

            // Шантарские острова лежат в радиусе 26 ед. от (137.65°E, 54.92°N) и имеют компактный размер
            const dist = Math.hypot(center.x - shX, center.z - shZ);
            if (dist < 26 && size.x < 34 && size.z < 34 && size.y < 14) {
                const mat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
                if (!mat) return;
                const entry = {
                    mesh: obj,
                    mat: mat,
                    origColor: mat.color ? mat.color.clone() : null,
                    origMap: mat.map || null,
                    origVertColors: null
                };
                const colAttr = obj.geometry.attributes && obj.geometry.attributes.color;
                if (colAttr && colAttr.array) {
                    entry.origVertColors = new Float32Array(colAttr.array);
                }
                shantarWinter.entries.push(entry);
            }
        });
    }

    scanRoot(sakhalin1Group);
    if (shantarWinter.entries.length === 0) {
        scanRoot(scene);
    }
    updateShantarWinterColor(true);
}

function updateShantarWinterColor(force) {
    const rawMix = (typeof winterMix !== 'undefined') ? winterMix : (isWinterMode ? 1.0 : 0.0);
    const nRaw = (typeof nightMix === 'number') ? nightMix : (isNightMode ? 1.0 : 0.0);
    const wMix = Math.round(rawMix * 25) / 25;
    const nMix = Math.round(nRaw * 25) / 25;
    const key = wMix * 100 + nMix;
    if (!force && shantarWinter.lastMix === key) return;
    shantarWinter.lastMix = key;

    _shantarSnowBlend.copy(_shantarSnowCol).lerp(_shantarSnowNightCol, nMix);

    for (let i = 0; i < shantarWinter.entries.length; i++) {
        const e = shantarWinter.entries[i];
        if (e.origVertColors && e.mesh.geometry && e.mesh.geometry.attributes.color) {
            const attr = e.mesh.geometry.attributes.color;
            const arr = attr.array;
            const orig = e.origVertColors;
            for (let k = 0; k < arr.length; k += 3) {
                arr[k]     = orig[k]     + (_shantarSnowBlend.r - orig[k])     * wMix;
                arr[k + 1] = orig[k + 1] + (_shantarSnowBlend.g - orig[k + 1]) * wMix;
                arr[k + 2] = orig[k + 2] + (_shantarSnowBlend.b - orig[k + 2]) * wMix;
            }
            attr.needsUpdate = true;
        } else if (e.mat && e.origColor) {
            if (e.origMap) {
                const wantMap = wMix > 0.5 ? null : e.origMap;
                if (e.mat.map !== wantMap) {
                    e.mat.map = wantMap;
                    e.mat.needsUpdate = true;
                }
            }
            _shantarTmpCol.copy(e.origColor).lerp(_shantarSnowBlend, wMix);
            e.mat.color.copy(_shantarTmpCol);
        }
    }
}

// Система сплошного зимнего припая и ледокола проводки в Татарском проливе (Де-Кастри)
const tatarIce = {
    built: false,
    fastIceMesh: null,
    fastIceStaticMesh: null,
    staticLayers: [],
    veilMesh: null,
    veilMat: null,
    fastIceGroup: null,
    fastIceMat: null,
    plates: [],
    boundsXZ: null,
    fastIceMix: 0,
    escortMix: 0,
    icebreakerGroup: null,
    spotlightMat: null,
    beaconMat: null,
    shards: [],
    escortLabelEl: null,
    escortLabelVisible: false,
    escortLastX: -9999,
    escortLastY: -9999,
    // Отслеживание Танкера S1
    tankerObj: null,
    tankerScanMap: new WeakMap(),
    tankerPrevX: 0,
    tankerPrevZ: 0,
    tankerHasPos: false,
    fwdX: 0,
    fwdZ: 1,
    ibX: 0,
    ibZ: 0,
    ibYaw: 0,
    ibInitialized: false
};

const _tatarDummy = new THREE.Object3D();
const _tatarProj = new THREE.Vector3();

// Построение детализированного 3D-ледокола проводки в одном стиле с Танкером S1 (v24)
function createEscortIcebreakerModel() {
    const grp = new THREE.Group();
    grp.visible = false;

    if (typeof hasBlenderInfraModel === 'function' && hasBlenderInfraModel('s1-escort-icebreaker')) {
        buildBlenderInfraModel(grp, 's1-escort-icebreaker');
        tatarIce.beaconMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.95 });
        const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), tatarIce.beaconMat);
        beacon.position.set(0, 1.69, 0.26);
        grp.add(beacon);

        const portNav = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), new THREE.MeshBasicMaterial({ color: 0xf43f5e }));
        portNav.position.set(-0.58, 1.02, 0.36);
        const stbdNav = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), new THREE.MeshBasicMaterial({ color: 0x22c55e }));
        stbdNav.position.set(0.58, 1.02, 0.36);
        grp.add(portNav, stbdNav);
    } else {
    const hullRedMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.42, metalness: 0.18 });
    const beltDarkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.52, metalness: 0.25 });
    const deckGrayMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.72 });
    const cabinWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.42, metalness: 0.06 });
    const accentOrangeMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.46, metalness: 0.12 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x0b1628, roughness: 0.18, metalness: 0.65 });
    const glowYellowMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

    // 1. Обтекаемый ледокольный корпус (ExtrudeGeometry — плавный широкий нос без торчащего клюва)
    const hullShape = new THREE.Shape();
    hullShape.moveTo(0, 1.52); // Округлённый усиленный форштевень (+Z)
    hullShape.bezierCurveTo(0.46, 1.24, 0.56, 0.62, 0.55, 0.05);
    hullShape.lineTo(0.52, -1.16);
    hullShape.quadraticCurveTo(0.42, -1.32, 0, -1.32);
    hullShape.quadraticCurveTo(-0.42, -1.32, -0.52, -1.16);
    hullShape.lineTo(-0.55, 0.05);
    hullShape.bezierCurveTo(-0.56, 0.62, -0.46, 1.24, 0, 1.52);

    // Основной красный корпус ледокола (нижние 2/3 борта)
    const hullGeo = new THREE.ExtrudeGeometry(hullShape, {
        depth: 0.24,
        bevelEnabled: true,
        bevelThickness: 0.032,
        bevelSize: 0.030,
        bevelSegments: 2
    });
    hullGeo.rotateX(Math.PI / 2);
    const hullMesh = new THREE.Mesh(hullGeo, hullRedMat);
    hullMesh.position.y = 0.26;
    grp.add(hullMesh);

    // Верхняя синяя полоса борта (та же ширина с фаской — чёткий триколор: белая надстройка -> синяя полоса -> красный корпус)
    const blueTricolorMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.36, metalness: 0.22 });
    const blueStripeGeo = new THREE.ExtrudeGeometry(hullShape, {
        depth: 0.11,
        bevelEnabled: true,
        bevelThickness: 0.024,
        bevelSize: 0.031,
        bevelSegments: 2
    });
    blueStripeGeo.rotateX(Math.PI / 2);
    const blueStripeMesh = new THREE.Mesh(blueStripeGeo, blueTricolorMat);
    blueStripeMesh.position.y = 0.39;
    grp.add(blueStripeMesh);

    // Носовой фальшборт и бак (слегка приподнятая передняя палуба)
    const foreDeck = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.09, 0.85), deckGrayMat);
    foreDeck.position.set(0, 0.42, 0.62);
    grp.add(foreDeck);

    // 2. Многоярусная белая надстройка с синей полосой и выносными крыльями ходового мостика
    const tier1 = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.28, 1.22), cabinWhiteMat);
    tier1.position.set(0, 0.56, 0.02);
    grp.add(tier1);

    const tierBlueBand = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.06, 1.24), blueTricolorMat);
    tierBlueBand.position.set(0, 0.47, 0.02);
    grp.add(tierBlueBand);

    const tier2 = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.24, 0.86), cabinWhiteMat);
    tier2.position.set(0, 0.80, 0.10);
    grp.add(tier2);

    // Выступающие в стороны крылья капитанского мостика (фирменный силуэт ледокола!)
    const bridgeWings = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.15, 0.34), cabinWhiteMat);
    bridgeWings.position.set(0, 0.96, 0.34);
    grp.add(bridgeWings);

    // Панорамное тёмное остекление рубки и тёплые иллюминаторы
    const bridgeGlass = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.075, 0.26), glassMat);
    bridgeGlass.position.set(0, 0.97, 0.41);
    grp.add(bridgeGlass);

    const cabinGlow = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.055, 0.96), glowYellowMat);
    cabinGlow.position.set(0, 0.60, 0.02);
    grp.add(cabinGlow);

    // 3. Две парные дымовые трубы (триколорный синий акцент + белый пояс + тёмный оголовок)
    [-0.19, 0.19].forEach(fx => {
        const fn = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.115, 0.42, 10), blueTricolorMat);
        fn.position.set(fx, 1.06, -0.32);
        fn.rotation.x = -0.14;
        grp.add(fn);

        const fnBand = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.102, 0.08, 10), cabinWhiteMat);
        fnBand.position.set(fx, 1.12, -0.33);
        fnBand.rotation.x = -0.14;
        grp.add(fnBand);

        const top = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.09, 10), beltDarkMat);
        top.position.set(fx, 1.28, -0.35);
        top.rotation.x = -0.14;
        grp.add(top);
    });

    // 4. Решётчатая фок-мачта с радаром и ходовым огнём
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.045, 0.62, 8), cabinWhiteMat);
    mast.position.set(0, 1.32, 0.26);
    grp.add(mast);

    const radarBar = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.035, 0.05), cabinWhiteMat);
    radarBar.position.set(0, 1.54, 0.26);
    grp.add(radarBar);

    tatarIce.beaconMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.95 });
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), tatarIce.beaconMat);
    beacon.position.set(0, 1.65, 0.26);
    grp.add(beacon);

    // 5. Кормовая вертолётная площадка с окантовкой и буквой «H» + палубный кран
    const heliBase = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.38, 0.06, 16), deckGrayMat);
    heliBase.position.set(0, 0.43, -0.88);
    grp.add(heliBase);

    const heliRing = new THREE.Mesh(
        new THREE.RingGeometry(0.25, 0.30, 18),
        new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide })
    );
    heliRing.rotation.x = -Math.PI / 2;
    heliRing.position.set(0, 0.468, -0.88);
    grp.add(heliRing);

    const hMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const hL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.01, 0.22), hMat);
    hL.position.set(-0.08, 0.47, -0.88);
    grp.add(hL);
    const hR = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.01, 0.22), hMat);
    hR.position.set(0.08, 0.47, -0.88);
    grp.add(hR);
    const hMid = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.01, 0.04), hMat);
    hMid.position.set(0, 0.47, -0.88);
    grp.add(hMid);

    // Мини-кран у надстройки
    const craneArm = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.45), accentOrangeMat);
    craneArm.position.set(0.32, 0.68, -0.52);
    craneArm.rotation.x = 0.42;
    grp.add(craneArm);

    // Бортовые ходовые огни на крыльях капитанского мостика
    const portNav = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), new THREE.MeshBasicMaterial({ color: 0xf43f5e }));
    portNav.position.set(-0.56, 1.00, 0.36);
    const stbdNav = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), new THREE.MeshBasicMaterial({ color: 0x22c55e }));
    stbdNav.position.set(0.56, 1.00, 0.36);
    grp.add(portNav, stbdNav);
    }

    // 6. Мягкий объёмный носовой ледовый прожектор (шейдерный луч без резких краёв + пятно света на воде и льду)
    if (typeof createVolumetricSearchlight === 'function') {
        const sl = createVolumetricSearchlight({
            length: 6.2,
            rNear: 0.08,
            rFar: 1.32,
            pitch: 0.145,
            y: 0.96,
            z: 0.56,
            coreHex: 0xfff8dc,
            outerHex: 0xbae6fd,
            poolWidth: 2.40,
            poolLength: 5.0,
            poolZ: 3.75,
            maxIntensity: 0.96
        });
        grp.add(sl.group);
        tatarIce.spotlightUniforms = sl.uniforms;
        tatarIce.spotlightMat = null;
    }

    // 7. Аккуратные плоские обломки ломаемого льда у носа ледокола (в арктическом тоне припая)
    const shardGeo = new THREE.CylinderGeometry(0.11, 0.135, 0.042, 6);
    const shardMat = new THREE.MeshStandardMaterial({
        color: 0x9cd1ee,
        roughness: 0.34,
        metalness: 0.08,
        flatShading: false
    });
    tatarIce.shards = [];
    for (let i = 0; i < 12; i++) {
        const sm = new THREE.Mesh(shardGeo, shardMat);
        sm.visible = false;
        grp.add(sm);
        tatarIce.shards.push({
            mesh: sm,
            side: i % 2 === 0 ? 1 : -1,
            phase: i / 12,
            aspect: 0.78 + ((i * 37) % 10) * 0.05
        });
    }

    grp.userData.sternDist = 1.28;
    grp.userData.navLightHeight = 1.65;
    return grp;
}

// Построение скруглённого 3D-полигона Вороного (плоский верх + мягкие фаски + подгонка под берег)
function buildVoronoiFloeGeometryData(polyXZ, cx, cz, height, bevelH, cornerFrac, worldSpace) {
    const nPts = polyXZ.length;
    if (nPts < 3) return null;

    // 1. Скругляем углы выпуклого многоугольника в плоскости XZ (CCW в XZ)
    const ringPts = [];
    const ringNrm = [];
    const cornerSegs = 2;

    for (let i = 0; i < nPts; i++) {
        const pPrev = polyXZ[(i - 1 + nPts) % nPts];
        const pCurr = polyXZ[i];
        const pNext = polyXZ[(i + 1) % nPts];

        const v1x = pPrev[0] - pCurr[0], v1z = pPrev[1] - pCurr[1];
        const v2x = pNext[0] - pCurr[0], v2z = pNext[1] - pCurr[1];
        const l1 = Math.hypot(v1x, v1z) || 1e-5;
        const l2 = Math.hypot(v2x, v2z) || 1e-5;
        const d = Math.min(l1, l2) * (cornerFrac || 0.24);

        const aX = pCurr[0] + (v1x / l1) * d;
        const aZ = pCurr[1] + (v1z / l1) * d;
        const bX = pCurr[0] + (v2x / l2) * d;
        const bZ = pCurr[1] + (v2z / l2) * d;

        // Внешние нормали двух смежных рёбер (полигон CCW в плоскости X-вправо, Z-вниз -> внешняя нормаль ребра (dx, dz) это (-dz, dx) или проверяем от центра)
        let n1x = -(pCurr[1] - pPrev[1]), n1z = (pCurr[0] - pPrev[0]);
        const nl1 = Math.hypot(n1x, n1z) || 1;
        n1x /= nl1; n1z /= nl1;
        if (n1x * (pCurr[0] - cx) + n1z * (pCurr[1] - cz) < 0) { n1x = -n1x; n1z = -n1z; }

        let n2x = -(pNext[1] - pCurr[1]), n2z = (pNext[0] - pCurr[0]);
        const nl2 = Math.hypot(n2x, n2z) || 1;
        n2x /= nl2; n2z /= nl2;
        if (n2x * (pCurr[0] - cx) + n2z * (pCurr[1] - cz) < 0) { n2x = -n2x; n2z = -n2z; }

        for (let s = 0; s <= cornerSegs; s++) {
            const t = s / cornerSegs;
            const omt = 1 - t;
            // Квадратичная кривая Безье для мягкого скруглённого угла
            const qx = omt * omt * aX + 2 * omt * t * pCurr[0] + t * t * bX;
            const qz = omt * omt * aZ + 2 * omt * t * pCurr[1] + t * t * bZ;
            let nx = n1x * omt + n2x * t;
            let nz = n1z * omt + n2z * t;
            const nl = Math.hypot(nx, nz) || 1;
            ringPts.push([qx, qz]);
            ringNrm.push([nx / nl, nz / nl]);
        }
    }

    // Убеждаемся, что контур ориентирован против часовой стрелки при взгляде сверху (+Y), т.е. signedArea < 0 в (X, Z)
    let area2 = 0;
    const M = ringPts.length;
    for (let i = 0; i < M; i++) {
        const a = ringPts[i];
        const b = ringPts[(i + 1) % M];
        area2 += (a[0] * b[1] - b[0] * a[1]);
    }
    if (area2 > 0) {
        ringPts.reverse();
        ringNrm.reverse();
    }

    const hHalf = (height || 0.14) * 0.5;
    const bH = Math.min(bevelH || 0.048, hHalf * 0.85);
    const bevelInset = bH * 1.15;

    // 4 кольца профиля: край плоского верха -> 2 кольца мягкой фаски -> низ боковины
    const profile = [
        { inset: bevelInset,        y:  hHalf,            ny: 1.0,   nr: 0.0   },
        { inset: bevelInset * 0.45, y:  hHalf - bH * 0.22, ny: 0.866, nr: 0.500 },
        { inset: bevelInset * 0.08, y:  hHalf - bH * 0.72, ny: 0.500, nr: 0.866 },
        { inset: -0.02,             y: -hHalf,             ny: 0.05,  nr: 0.999 }
    ];

    const positions = [];
    const normals = [];
    const indices = [];

    const ox = worldSpace ? 0 : cx;
    const oz = worldSpace ? 0 : cz;
    const baseY = worldSpace ? 0.078 : 0;

    // Плавная подгонка высоты под пологий берег, чтобы лёд плотно уходил под склон без чёрных щелей и без протыкания суши
    function getShoreDrop(wx, wz) {
        const lh = getAnyLandElevation(wx, wz);
        if (lh <= 0.03) return 0;
        return Math.min(0.18, (lh - 0.03) * 0.72);
    }

    const cDrop = getShoreDrop(cx, cz);
    positions.push(cx - ox, baseY + hHalf - cDrop, cz - oz);
    normals.push(0, 1, 0);

    const ringStart = 1;
    for (let p = 0; p < profile.length; p++) {
        const pr = profile[p];
        for (let m = 0; m < M; m++) {
            const pt = ringPts[m];
            const nm = ringNrm[m];
            // Монотонное сжатие выпуклого контура к центроиду — математически исключает самопересечение на узких углах
            const dxC = pt[0] - cx;
            const dzC = pt[1] - cz;
            const distC = Math.hypot(dxC, dzC) || 0.01;
            const rScale = Math.max(0.55, 1.0 - pr.inset / distC);
            const wx = cx + dxC * rScale;
            const wz = cz + dzC * rScale;
            const drop = getShoreDrop(wx, wz);

            positions.push(wx - ox, baseY + pr.y - drop, wz - oz);
            normals.push(nm[0] * pr.nr, pr.ny, nm[1] * pr.nr);
        }
    }

    // Верхняя крышка
    for (let m = 0; m < M; m++) {
        const mNext = (m + 1) % M;
        indices.push(0, ringStart + m, ringStart + mNext);
    }

    // Боковые ленты фаски и стенки
    for (let p = 0; p < profile.length - 1; p++) {
        const r0 = ringStart + p * M;
        const r1 = ringStart + (p + 1) * M;
        for (let m = 0; m < M; m++) {
            const mNext = (m + 1) % M;
            const a = r0 + m;
            const b = r0 + mNext;
            const c = r1 + m;
            const d = r1 + mNext;
            indices.push(a, c, d);
            indices.push(a, d, b);
        }
    }

    return { positions, normals, indices };
}

// Отсечение выпуклого полигона полуплоскостью (px - mx)*nx + (pz - mz)*nz <= 0
function clipConvexPolyHalfPlane(poly, mx, mz, nx, nz) {
    if (poly.length < 3) return [];
    const out = [];
    const n = poly.length;
    for (let i = 0; i < n; i++) {
        const a = poly[i];
        const b = poly[(i + 1) % n];
        const da = (a[0] - mx) * nx + (a[1] - mz) * nz;
        const db = (b[0] - mx) * nx + (b[1] - mz) * nz;
        if (da <= 0) {
            out.push(a);
            if (db > 0) {
                const t = da / (da - db);
                out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
            }
        } else if (db <= 0) {
            const t = da / (da - db);
            out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
        }
    }
    return out;
}

function buildTatarStraitIceAndEscort() {
    if (tatarIce.built || !farEastAlive.group) return;
    tatarIce.built = true;

    // 1. Строим единый живой припай (природные 4–7-угольные скруглённые льдины в одном стиле с океанскими)
    //    в Амурском лимане (Николаевск-на-Амуре), Сахалинском заливе, северной части Татарского пролива
    //    и прибрежную ледяную корку вдоль материка к Шантарским островам (как на спутнике NASA)
    const [c1x, c1z] = lonLatToXZ(139.20, 55.10);
    const [c2x, c2z] = lonLatToXZ(142.65, 49.95);
    const minX = Math.min(c1x, c2x);
    const maxX = Math.max(c1x, c2x);
    const minZ = Math.min(c1z, c2z);
    const maxZ = Math.max(c1z, c2z);
    tatarIce.boundsXZ = { minX, maxX, minZ, maxZ };
    tatarIce.dekastriPolynyaXZ = lonLatToXZ(141.22, 51.42);

    // Расширяем сетку генерации на северо-запад для прибрежной припай-корки у Шантарских островов
    const [sh1x, sh1z] = lonLatToXZ(135.15, 56.15);
    const gridMinX = Math.min(minX, sh1x);
    const gridMaxX = maxX;
    const gridMinZ = Math.min(minZ, sh1z);
    const gridMaxZ = maxZ;

    // Эллипсы Шантарских островов для плотного облегания островов припай-коркой
    const shantarIslands = [
        { lon: 137.55, lat: 54.92, rx: 3.1, rz: 2.4 }, // Большой Шантар
        { lon: 137.15, lat: 54.68, rx: 1.5, rz: 1.1 }, // Феклистова
        { lon: 137.88, lat: 54.52, rx: 1.1, rz: 0.85 } // Малый Шантар
    ].map(isl => {
        const [ix, iz] = lonLatToXZ(isl.lon, isl.lat);
        return { x: ix, z: iz, rx: isl.rx, rz: isl.rz };
    });

    function getShantarDist(wx, wz) {
        let best = Infinity;
        for (let i = 0; i < shantarIslands.length; i++) {
            const isl = shantarIslands[i];
            const dx = wx - isl.x;
            const dz = wz - isl.z;
            const d = Math.hypot(dx, dz) - Math.max(isl.rx, isl.rz);
            if (d < best) best = d;
        }
        return best;
    }

    function isInsideShantarCore(wx, wz) {
        for (let i = 0; i < shantarIslands.length; i++) {
            const isl = shantarIslands[i];
            const ex = (wx - isl.x) / (isl.rx * 0.92);
            const ez = (wz - isl.z) / (isl.rz * 0.92);
            if (ex * ex + ez * ez < 1.0) return true;
        }
        return false;
    }

    let seed = 93187;
    function rnd() {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
    }

    // Сетка семян Вороного с сильным природным разбросом (разные размеры и формы льдин)
    const cellW = 3.20;
    const cellH = 3.00;
    const allSites = [];
    let row = 0;
    for (let z = gridMinZ - cellH; z <= gridMaxZ + cellH; z += cellH) {
        row++;
        const rShift = (row % 2 === 0) ? cellW * 0.35 : 0;
        for (let x = gridMinX - cellW + rShift; x <= gridMaxX + cellW; x += cellW) {
            const sx = x + (rnd() - 0.5) * cellW * 0.80;
            const sz = z + (rnd() - 0.5) * cellH * 0.80;
            allSites.push({ x: sx, z: sz });
        }
    }

    // Маршрут Танкера S1, чтобы льдины вдоль ледокольного канала откалывались перед ледоколом и танкером
    const channelPts = [];
    if (tatarIce.dekastriPolynyaXZ) {
        channelPts.push({ x: tatarIce.dekastriPolynyaXZ[0], z: tatarIce.dekastriPolynyaXZ[1], r: 8.5 });
    }
    if (typeof s1MovingShips !== 'undefined' && s1MovingShips.length > 0) {
        const tEntry = s1MovingShips.find(s => s && s.facility && s.facility.id === 's1-tanker-dekastri') || s1MovingShips[0];
        if (tEntry && tEntry.curve) {
            for (let k = 0; k <= 36; k++) {
                const pt = tEntry.curve.getPointAt(k / 36);
                if (pt.x >= minX - 10 && pt.x <= maxX + 10 && pt.z >= minZ - 10 && pt.z <= maxZ + 10) {
                    channelPts.push({ x: pt.x, z: pt.z, r: 7.5 });
                }
            }
        }
    }

    // Единый арктический ледяно-голубой материал (четко отделяется от берега суши и не режет глаза ночью)
    tatarIce.fastIceMat = new THREE.MeshStandardMaterial({
        color: 0x8ac4e3,
        roughness: 0.34,
        metalness: 0.08,
        flatShading: false,
        transparent: true,
        opacity: 0.0,
        depthWrite: true,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -2
    });

    tatarIce.fastIceGroup = new THREE.Group();
    tatarIce.fastIceGroup.visible = false;
    farEastAlive.group.add(tatarIce.fastIceGroup);

    tatarIce.plates = [];
    tatarIce.staticLayers = [];

    // 6 лёгких батч-слоёв для внутреннего припая — дают живое разнофазное «дыхание» и микро-шевеление всего припая
    const LAYER_COUNT = 6;
    const layerBuffers = [];
    for (let li = 0; li < LAYER_COUNT; li++) {
        layerBuffers.push({ pos: [], nrm: [], idx: [], vOff: 0 });
    }

    // Сплошная тёмно-ледяная пелена под трещинами ядра Татарского пролива (убирает чёрные дыры при полном промерзании)
    tatarIce.veilMat = new THREE.MeshStandardMaterial({
        color: 0x427292,
        roughness: 0.42,
        metalness: 0.06,
        flatShading: false,
        transparent: true,
        opacity: 0.0,
        depthWrite: false
    });
    const veilPos = [];
    const veilNrm = [];
    const veilIdx = [];
    let veilVertOffset = 0;

    const searchR = Math.max(cellW, cellH) * 2.4;
    const searchR2 = searchR * searchR;

    for (let i = 0; i < allSites.length; i++) {
        const s = allSites[i];
        if (s.x < gridMinX || s.x > gridMaxX || s.z < gridMinZ || s.z > gridMaxZ) continue;

        // Повышенный допуск по высоте суши (0.58), чтобы прибрежные льдины у Николаевска-на-Амуре, пролива
        // и Шантарских заливов плотно уходили под береговой склон без чёрных щелей
        const centerLand = getAnyLandElevation(s.x, s.z);
        if (centerLand > 0.58) continue;

        const isShantarBelt = (s.x < minX) || (s.z < minZ);
        let isEdgeFloe = false;
        let edgeFactor = 0.0; // 0 = сплошное ядро, 1 = свободная краевая льдина

        if (isShantarBelt) {
            // Прибрежная корка вдоль материкового берега от Николаевска-на-Амуре к Шантарским островам
            // и внутри Тугурской / Удской губ (не превращаем всё открытое море в сплошную корку!)
            if (isInsideShantarCore(s.x, s.z)) continue;
            const shDist = getShantarDist(s.x, s.z);
            const waveS = Math.sin(s.x * 0.16 + s.z * 0.14) * 0.18;
            const nearMainland = centerLand > (-1.22 + waveS);
            const nearShantars = shDist < (8.5 + waveS * 8.0);
            if (!nearMainland && !nearShantars) continue;

            // Мягкая рваная внешняя кромка Шантарской корки, плавно переходящая в морские льдины
            const seaDepthT = nearMainland ? Math.max(0, Math.min(1, (-0.58 - centerLand) / 0.68)) : 1.0;
            const shOuterT = nearShantars ? Math.max(0, Math.min(1, (shDist - 3.2) / 5.5)) : 1.0;
            const outerT = Math.min(seaDepthT, shOuterT);
            if (outerT > 0.18) {
                const dropProb = outerT * outerT * 0.78;
                if (rnd() < dropProb) continue;
                edgeFactor = Math.max(edgeFactor, outerT * 0.85);
                if (outerT > 0.42) isEdgeFloe = true;
            }
        } else {
            const southT = (s.z - minZ) / Math.max(1, maxZ - minZ); // 0 = север (Охотское море), 1 = юг (к Сов. Гавани)
            const eastT = (s.x - minX) / Math.max(1, maxX - minX);

            // Плавный переход на севере (выход в Охотское море)
            const northWave = Math.sin(s.x * 0.17) * 0.055 + Math.cos(s.x * 0.31) * 0.03;
            const northDist = southT + northWave;
            if (northDist < 0.28) {
                const openSeaT = Math.max(0, Math.min(1, (0.28 - northDist) / 0.28));
                const shoreKeep = centerLand > -0.35 ? 0.65 : 0.0;
                const dropProb = Math.max(0, openSeaT * 0.86 - shoreKeep);
                if (rnd() < dropProb) continue;
                edgeFactor = Math.max(edgeFactor, openSeaT);
                if (openSeaT > 0.22) isEdgeFloe = true;
            }

            // Плавное разрежение на юге пролива (ниже Де-Кастри в сторону Советской Гавани)
            const windSlope = (1.0 - eastT) * 0.08;
            const southWave = Math.sin(s.x * 0.22) * 0.05 + (rnd() - 0.5) * 0.06;
            const southProg = southT + windSlope + southWave;
            if (southProg > 0.68) {
                const southFadeT = Math.max(0, Math.min(1, (southProg - 0.68) / 0.32));
                const dropProb = southFadeT * southFadeT * 0.92;
                if (rnd() < dropProb) continue;
                if (southProg > 0.78 && centerLand > -0.14) continue;
                edgeFactor = Math.max(edgeFactor, southFadeT);
                if (southFadeT > 0.18) isEdgeFloe = true;
            }
        }

        // Строим выпуклую ячейку Вороного
        let poly = [
            [s.x - searchR, s.z - searchR],
            [s.x + searchR, s.z - searchR],
            [s.x + searchR, s.z + searchR],
            [s.x - searchR, s.z + searchR]
        ];
        for (let j = 0; j < allSites.length; j++) {
            if (i === j) continue;
            const o = allSites[j];
            const dx = o.x - s.x;
            const dz = o.z - s.z;
            const d2 = dx * dx + dz * dz;
            if (d2 > searchR2 || d2 < 1e-6) continue;
            const mx = (s.x + o.x) * 0.5;
            const mz = (s.z + o.z) * 0.5;
            poly = clipConvexPolyHalfPlane(poly, mx, mz, dx, dz);
            if (poly.length < 3) break;
        }
        if (poly.length < 3) continue;

        // Проверяем, что хотя бы часть ячейки (вершина или середина ребра) выходит в воду
        let hasWaterVert = centerLand < 0.02;
        let hasShoreVert = centerLand > -0.18;
        let cx = 0, cz = 0;
        for (let k = 0; k < poly.length; k++) {
            const pA = poly[k];
            const pB = poly[(k + 1) % poly.length];
            cx += pA[0];
            cz += pA[1];
            const vh = getAnyLandElevation(pA[0], pA[1]);
            if (vh < -0.02) hasWaterVert = true;
            if (vh > -0.18) hasShoreVert = true;
            if (!hasWaterVert) {
                const mh = getAnyLandElevation((pA[0] + pB[0]) * 0.5, (pA[1] + pB[1]) * 0.5);
                if (mh < -0.02) hasWaterVert = true;
            }
        }
        if (!hasWaterVert) continue;
        cx /= poly.length;
        cz /= poly.length;

        // Сжатие-трещина между льдинами:
        // - в ядре пролива: плотно (0.94)
        // - на северной/южной кромке: плавно сжимается до свободных льдин (0.62–0.84) как в океане
        // - вершины у самого берега (vh > -0.18) НЕ сжимаются от берега, а слегка заводятся под склон (1.03),
        //   полностью устраняя чёрную щель у Николаевска-на-Амуре и по берегам пролива!
        const waterGapScale = Math.max(0.60, 0.94 - edgeFactor * 0.30 - (isEdgeFloe ? rnd() * 0.08 : 0));

        const insetPoly = [];
        for (let k = 0; k < poly.length; k++) {
            const vx = poly[k][0];
            const vz = poly[k][1];
            const vh = getAnyLandElevation(vx, vz);
            let sc = waterGapScale;
            if (vh > -0.22) {
                // Прибрежная вершина плотно стыкуется с берегом без щели
                sc = vh > -0.04 ? 1.04 : 0.99;
            }
            insetPoly.push([
                cx + (vx - cx) * sc,
                cz + (vz - cz) * sc
            ]);
        }

        // Проверяем, лежит ли льдина вдоль ледокольного канала (будет откалываться перед ледоколом и танкером)
        let isChannel = false;
        for (let c = 0; c < channelPts.length; c++) {
            const cp = channelPts[c];
            const dx = cx - cp.x;
            const dz = cz - cp.z;
            if (dx * dx + dz * dz < cp.r * cp.r) {
                isChannel = true;
                break;
            }
        }

        // Краевые свободные льдины (не припаянные к берегу) проверяем на пересечение со льдинами s1SeaIceFloes
        // (Шантары, Охотск, Советская Гавань), чтобы на стыке зон было 0% нахлёста!
        const isFreeEdge = isEdgeFloe && !hasShoreVert;
        if (isFreeEdge && typeof s1SeaIceFloes !== 'undefined' && s1SeaIceFloes.length > 0) {
            let maxR2 = 0;
            for (let k = 0; k < insetPoly.length; k++) {
                const dxp = insetPoly[k][0] - cx;
                const dzp = insetPoly[k][1] - cz;
                const r2 = dxp * dxp + dzp * dzp;
                if (r2 > maxR2) maxR2 = r2;
            }
            const cellRad = Math.sqrt(maxR2);
            let overlapsS1 = false;
            for (let k = 0; k < s1SeaIceFloes.length; k++) {
                const fl = s1SeaIceFloes[k];
                const minD = (cellRad + fl.rad) * 1.05 + 0.22;
                const dx = cx - fl.x;
                const dz = cz - fl.z;
                if (dx * dx + dz * dz < minD * minD) {
                    overlapsS1 = true;
                    break;
                }
            }
            if (overlapsS1) continue;
        }
        if (isChannel || isFreeEdge) {
            const data = buildVoronoiFloeGeometryData(insetPoly, cx, cz, 0.150, 0.050, 0.24, false);
            if (!data) continue;
            const geo = new THREE.BufferGeometry();
            geo.setAttribute('position', new THREE.Float32BufferAttribute(data.positions, 3));
            geo.setAttribute('normal', new THREE.Float32BufferAttribute(data.normals, 3));
            geo.setIndex(data.indices);

            const mesh = new THREE.Mesh(geo, tatarIce.fastIceMat);
            mesh.position.set(cx, 0.078, cz);
            mesh.receiveShadow = true;
            tatarIce.fastIceGroup.add(mesh);

            const isDrifter = isFreeEdge && edgeFactor > 0.35 && rnd() < 0.65;
            tatarIce.plates.push({
                mesh,
                x: cx,
                z: cz,
                isChannel: isChannel,
                isFreeEdge: isFreeEdge,
                isDrifter: isDrifter,
                hasShore: hasShoreVert,
                swayAmp: isDrifter ? (0.34 + rnd() * 0.36) : (isFreeEdge ? (0.14 + rnd() * 0.12) : 0.04),
                swayFreq: isDrifter ? (0.14 + rnd() * 0.12) : (0.32 + rnd() * 0.20),
                yawAmp: isDrifter ? (0.06 + rnd() * 0.08) : (isFreeEdge ? 0.025 : 0.0),
                openAmount: 0,
                pushX: 0,
                pushZ: 0,
                tiltX: 0,
                tiltZ: 0,
                phase: rnd() * Math.PI * 2
            });
        } else {
            const data = buildVoronoiFloeGeometryData(insetPoly, cx, cz, 0.150, 0.050, 0.24, true);
            if (!data) continue;
            // Прибрежные ячейки кладём в 0-й слой (почти неподвижные по XZ, только микро-дыхание по Y,
            // чтобы никогда не отрывались от берега), а внутренние распределяем по слоям 1..5
            const li = hasShoreVert ? 0 : (1 + (i % (LAYER_COUNT - 1)));
            const buf = layerBuffers[li];
            for (let k = 0; k < data.positions.length; k++) buf.pos.push(data.positions[k]);
            for (let k = 0; k < data.normals.length; k++) buf.nrm.push(data.normals[k]);
            for (let k = 0; k < data.indices.length; k++) buf.idx.push(data.indices[k] + buf.vOff);
            buf.vOff += data.positions.length / 3;

            // В ядре Татарского пролива и прибрежной корке Шантарских островов (кроме канала ледокола и свободных краевых льдин)
            // подкладываем сплошную тёмно-ледяную пелену на высоте y = 0.088 (строго выше гребня океанских волн 0.070,
            // но ниже фаски льдин 0.117–0.153), заводя прибрежные вершины глубоко под склон суши без щелей
            const nearShantarShore = isShantarBelt && getShantarDist(cx, cz) < 2.2;
            if (!isEdgeFloe || hasShoreVert || nearShantarShore) {
                const nP = poly.length;
                if (nP >= 3) {
                    const veilY = 0.088;
                    const baseIdx = veilVertOffset;
                    veilPos.push(cx, veilY, cz);
                    veilNrm.push(0, 1, 0);
                    for (let k = 0; k < nP; k++) {
                        const px = poly[k][0];
                        const pz = poly[k][1];
                        const vl = getAnyLandElevation(px, pz);
                        const isShoreV = vl > -0.38 || (isShantarBelt && getShantarDist(px, pz) < 2.0);
                        // Прибрежные вершины расширяем на 1.45, чтобы пелена полностью уходила под берег без пробелов;
                        // внутренние вершины — на 1.05, чтобы исключить микро-щели между ячейками
                        const expand = isShoreV ? 1.45 : 1.05;
                        const vx = cx + (px - cx) * expand;
                        const vz = cz + (pz - cz) * expand;
                        veilPos.push(vx, veilY, vz);
                        veilNrm.push(0, 1, 0);
                    }
                    // Проверяем ориентацию (CCW сверху = signedArea < 0 в XZ)
                    let a2 = 0;
                    for (let k = 0; k < nP; k++) {
                        const pa = poly[k];
                        const pb = poly[(k + 1) % nP];
                        a2 += (pa[0] * pb[1] - pb[0] * pa[1]);
                    }
                    for (let k = 0; k < nP; k++) {
                        const kNext = (k + 1) % nP;
                        if (a2 < 0) {
                            veilIdx.push(baseIdx, baseIdx + 1 + k, baseIdx + 1 + kNext);
                        } else {
                            veilIdx.push(baseIdx, baseIdx + 1 + kNext, baseIdx + 1 + k);
                        }
                    }
                    veilVertOffset += 1 + nP;
                }
            }
        }
    }

    if (veilPos.length > 0) {
        const veilGeo = new THREE.BufferGeometry();
        veilGeo.setAttribute('position', new THREE.Float32BufferAttribute(veilPos, 3));
        veilGeo.setAttribute('normal', new THREE.Float32BufferAttribute(veilNrm, 3));
        veilGeo.setIndex(veilIdx);
        tatarIce.veilMesh = new THREE.Mesh(veilGeo, tatarIce.veilMat);
        tatarIce.veilMesh.renderOrder = -1;
        tatarIce.veilMesh.receiveShadow = true;
        tatarIce.fastIceGroup.add(tatarIce.veilMesh);
    }

    for (let li = 0; li < LAYER_COUNT; li++) {
        const buf = layerBuffers[li];
        if (buf.pos.length === 0) continue;
        const layerGeo = new THREE.BufferGeometry();
        layerGeo.setAttribute('position', new THREE.Float32BufferAttribute(buf.pos, 3));
        layerGeo.setAttribute('normal', new THREE.Float32BufferAttribute(buf.nrm, 3));
        layerGeo.setIndex(buf.idx);
        const layerMesh = new THREE.Mesh(layerGeo, tatarIce.fastIceMat);
        layerMesh.receiveShadow = true;
        tatarIce.fastIceGroup.add(layerMesh);
        tatarIce.staticLayers.push({
            mesh: layerMesh,
            isShoreLocked: li === 0,
            phase: li * 1.15 + 0.4,
            freq: 0.42 + li * 0.07
        });
        if (li === 0) tatarIce.fastIceStaticMesh = layerMesh;
    }
    tatarIce.fastIceMesh = tatarIce.fastIceGroup;

    // 2. Создаём 3D-ледокол проводки и его метку (виден в режиме Зима + Ночь)
    tatarIce.icebreakerGroup = createEscortIcebreakerModel();
    farEastAlive.group.add(tatarIce.icebreakerGroup);

    const layer = document.getElementById('markers-layer');
    if (layer) {
        const el = document.createElement('div');
        el.className = 'fe-landmark-label-3d';
        el.style.borderColor = 'rgba(56, 189, 248, 0.68)';
        el.style.color = '#e0f2fe';
        el.textContent = (typeof tr === 'function') ? tr('Ледокол проводки', 'Escort Icebreaker') : 'Ледокол проводки';
        el.style.display = 'none';
        layer.appendChild(el);
        tatarIce.escortLabelEl = el;
    }
}

// Автоматический поиск движущегося Танкера S1 в группе sakhalin1Group
function detectS1TankerObject() {
    if (tatarIce.tankerObj) return tatarIce.tankerObj;

    // 1. Прямая привязка к модели «Танкер S1» из s1MovingShips (100% точность)
    if (typeof s1MovingShips !== 'undefined' && s1MovingShips.length > 0) {
        const entry = s1MovingShips.find(s => s && s.facility && s.facility.id === 's1-tanker-dekastri') || s1MovingShips[0];
        if (entry && entry.group) {
            tatarIce.tankerObj = entry.group;
            return entry.group;
        }
    }

    // 2. Проверяем уже найденные суда из модуля кильватера v19
    if (typeof goldMaster !== 'undefined' && goldMaster.shipTrackers) {
        for (let i = 0; i < goldMaster.shipTrackers.length; i++) {
            const sh = goldMaster.shipTrackers[i].ship;
            if (sh && sh.parent === sakhalin1Group && sh !== farEastAlive.ferryGroup && sh !== tatarIce.icebreakerGroup) {
                tatarIce.tankerObj = sh;
                return sh;
            }
        }
    }

    // Прямое отслеживание смещения групп на воде внутри sakhalin1Group
    if (!sakhalin1Group) return null;
    for (let i = 0; i < sakhalin1Group.children.length; i++) {
        const ch = sakhalin1Group.children[i];
        if (!ch || !ch.isGroup || !ch.visible) continue;
        if (
            ch === farEastAlive.group ||
            ch === farEastAlive.ferryGroup ||
            ch === s1BackdropGroup ||
            ch === s1NeighborsGroup ||
            ch === s1NauticalGridGroup ||
            ch === s1CityLightsGroup ||
            ch === s1NightHalosGroup ||
            ch === s1NeighborLightsGroup
        ) continue;
        if (ch.position.y < -0.5 || ch.position.y > 3.0) continue;

        const rec = tatarIce.tankerScanMap.get(ch);
        if (!rec) {
            tatarIce.tankerScanMap.set(ch, { x: ch.position.x, z: ch.position.z });
        } else {
            const moved = Math.hypot(ch.position.x - rec.x, ch.position.z - rec.z);
            rec.x = ch.position.x;
            rec.z = ch.position.z;
            if (moved > 0.008 && moved < 25 && getAnyLandElevation(ch.position.x, ch.position.z) < 0.15) {
                tatarIce.tankerObj = ch;
                return ch;
            }
        }
    }
    return null;
}

function updateTatarStraitIceAndEscort(dt, elapsed, isS1Visible, s1Alpha) {
    if (!tatarIce.built) return;

    // Припай в Татарском проливе исчезает днём и плавно появляется только зимней ночью
    const targetMix = isWinterMode ? nightMix : 0.0;
    tatarIce.fastIceMix += (targetMix - tatarIce.fastIceMix) * Math.min(1, dt * 1.65);
    if (Math.abs(targetMix - tatarIce.fastIceMix) < 0.003) tatarIce.fastIceMix = targetMix;

    tatarIce.escortMix += (targetMix - tatarIce.escortMix) * Math.min(1, dt * 2.1);
    if (Math.abs(targetMix - tatarIce.escortMix) < 0.003) tatarIce.escortMix = targetMix;

    // 1. Обновляем трекинг Танкера S1 (нужен и днём для раздвигания льдин, и ночью для ледокола!)
    const tanker = isS1Visible ? detectS1TankerObject() : tatarIce.tankerObj;
    if (tanker && isS1Visible) {
        const tx = tanker.position.x;
        const tz = tanker.position.z;
        if (tatarIce.tankerHasPos) {
            const dx = tx - tatarIce.tankerPrevX;
            const dz = tz - tatarIce.tankerPrevZ;
            const step = Math.hypot(dx, dz);
            if (step > 0.0015 && step < 18) {
                const nx = dx / step;
                const nz = dz / step;
                const turnRate = Math.min(1, dt * 4.2);
                tatarIce.fwdX += (nx - tatarIce.fwdX) * turnRate;
                tatarIce.fwdZ += (nz - tatarIce.fwdZ) * turnRate;
                const fLen = Math.hypot(tatarIce.fwdX, tatarIce.fwdZ) || 1;
                tatarIce.fwdX /= fLen;
                tatarIce.fwdZ /= fLen;
            }
        } else {
            tatarIce.tankerHasPos = true;
        }
        tatarIce.tankerPrevX = tx;
        tatarIce.tankerPrevZ = tz;

        // Поворотная стрела ВПУ Де-Кастри плавно следит за танкером S1 при подходе и погрузке (как на ПК «Пригородное»)
        if (window.s1DeKastriSpm && window.s1DeKastriSpm.turntable && window.s1DeKastriSpm.pos) {
            const spm = window.s1DeKastriSpm.pos;
            const ttb = window.s1DeKastriSpm.turntable;
            const sdx = tx - spm.x;
            const sdz = tz - spm.z;
            const sDist = Math.hypot(sdx, sdz);
            const wantYaw = sDist < 12.0 ? Math.atan2(sdx, sdz) : (1.45 + Math.sin(elapsed * 0.25) * 0.14);
            let dy = (wantYaw - ttb.rotation.y) % (Math.PI * 2);
            if (dy > Math.PI) dy -= Math.PI * 2;
            if (dy < -Math.PI) dy += Math.PI * 2;
            ttb.rotation.y += dy * Math.min(1, dt * (sDist < 12.0 ? 3.5 : 0.8));
        }
    }

    // 2. Обновляем 3D-ледокол проводки впереди Танкера S1 (Зима + Ночь)
    const tankerEntry = (typeof s1MovingShips !== 'undefined' && s1MovingShips.length > 0)
        ? (s1MovingShips.find(s => s && s.facility && s.facility.id === 's1-tanker-dekastri') || s1MovingShips[0])
        : null;
    const isTankerDocked = Boolean(tankerEntry && tankerEntry.state === 'docked');

    const showEscort = isS1Visible && s1Alpha > 0.02 && Boolean(tanker) && tatarIce.escortMix > 0.02;
    if (tatarIce.icebreakerGroup) {
        tatarIce.icebreakerGroup.visible = showEscort;
        if (showEscort) {
            const tx = tanker.position.x;
            const tz = tanker.position.z;

            let targetX;
            let targetZ;
            let wantYaw;
            if (isTankerDocked) {
                // Пока танкер грузится в полынье у ВПУ Де-Кастри, ледокол ждёт строго на линии маршрута чуть впереди по курсу
                if (tankerEntry && tankerEntry.curve) {
                    const waitT = Math.min(0.99, tankerEntry.t + 0.048);
                    const waitPt = tankerEntry.curve.getPointAt(waitT);
                    const waitTan = tankerEntry.curve.getTangentAt(waitT);
                    targetX = waitPt.x;
                    targetZ = waitPt.z;
                    wantYaw = Math.atan2(waitTan.x, waitTan.z);
                } else {
                    targetX = tx + 2.85;
                    targetZ = tz + 2.65;
                    wantYaw = Math.atan2(0.35, 0.94);
                }
            } else if (tankerEntry && tankerEntry.curve) {
                // Идём строго по самой кривой маршрута Танкера S1 чуть впереди него — ледокол никогда не съезжает с линии!
                const leadT = Math.min(0.995, tankerEntry.t + 0.048);
                const leadPt = tankerEntry.curve.getPointAt(leadT);
                const leadTan = tankerEntry.curve.getTangentAt(leadT);
                targetX = leadPt.x;
                targetZ = leadPt.z;
                wantYaw = Math.atan2(leadTan.x, leadTan.z);
            } else {
                // Фоллбэк, если кривая недоступна
                let lead = 4.8;
                targetX = tx + tatarIce.fwdX * lead;
                targetZ = tz + tatarIce.fwdZ * lead;
                while (lead > 1.8 && getAnyLandElevation(targetX, targetZ) > -0.35) {
                    lead -= 0.50;
                    targetX = tx + tatarIce.fwdX * lead;
                    targetZ = tz + tatarIce.fwdZ * lead;
                }
                wantYaw = Math.atan2(tatarIce.fwdX, tatarIce.fwdZ);
            }
            // Страховочный сдвиг в открытый пролив (+X), если точка всё ещё близка к мелководью/суше
            let guard = 0;
            while (getAnyLandElevation(targetX, targetZ) > -0.35 && guard < 12) {
                targetX += 0.85;
                guard++;
            }

            if (!tatarIce.ibInitialized || Math.hypot(targetX - tatarIce.ibX, targetZ - tatarIce.ibZ) > 10.0) {
                tatarIce.ibX = targetX;
                tatarIce.ibZ = targetZ;
                tatarIce.ibYaw = wantYaw;
                tatarIce.ibInitialized = true;
            } else {
                const follow = Math.min(1, dt * 4.5);
                tatarIce.ibX += (targetX - tatarIce.ibX) * follow;
                tatarIce.ibZ += (targetZ - tatarIce.ibZ) * follow;
                let diff = (wantYaw - tatarIce.ibYaw) % (Math.PI * 2);
                if (diff > Math.PI) diff -= Math.PI * 2;
                if (diff < -Math.PI) diff += Math.PI * 2;
                tatarIce.ibYaw += diff * Math.min(1, dt * 4.8);
            }

            const shipFade = (s1MovingShips && s1MovingShips[0] && s1MovingShips[0].fadeAlpha !== undefined)
                ? s1MovingShips[0].fadeAlpha
                : 1.0;
            const es = tatarIce.escortMix * tatarIce.escortMix * (3 - 2 * tatarIce.escortMix) * shipFade;
            const shipScale = Math.max(0.85, Math.min(1.45, tanker.scale ? tanker.scale.x * 1.05 : 1.12)) * es;

            tatarIce.icebreakerGroup.position.set(
                tatarIce.ibX,
                0.06 + Math.sin(elapsed * 3.1) * 0.018,
                tatarIce.ibZ
            );
            tatarIce.icebreakerGroup.rotation.set(
                Math.sin(elapsed * 2.4) * 0.03,
                tatarIce.ibYaw,
                Math.cos(elapsed * 2.8) * 0.025
            );
            tatarIce.icebreakerGroup.scale.setScalar(Math.max(0.01, shipScale));

            if (tatarIce.spotlightUniforms) {
                tatarIce.spotlightUniforms.uIntensity.value = es * s1Alpha * nightMix;
                tatarIce.spotlightUniforms.uTime.value = elapsed;
            } else if (tatarIce.spotlightMat) {
                tatarIce.spotlightMat.opacity = 0.28 * es * s1Alpha * Math.max(0.04, nightMix);
            }
            if (tatarIce.beaconMat) {
                tatarIce.beaconMat.opacity = (0.55 + Math.sin(elapsed * 6.5) * 0.45) * es * s1Alpha;
            }

            // Плоские льдинки-обломки, расходящиеся от форштевня вдоль бортов по самой воде
            const inIceZone = tatarIce.boundsXZ &&
                tatarIce.ibX >= tatarIce.boundsXZ.minX && tatarIce.ibX <= tatarIce.boundsXZ.maxX &&
                tatarIce.ibZ >= tatarIce.boundsXZ.minZ && tatarIce.ibZ <= tatarIce.boundsXZ.maxZ;

            for (let i = 0; i < tatarIce.shards.length; i++) {
                const sh = tatarIce.shards[i];
                if (!inIceZone || tatarIce.fastIceMix < 0.25) {
                    sh.mesh.visible = false;
                    continue;
                }
                sh.mesh.visible = true;
                const cyc = (elapsed * 0.95 + sh.phase) % 1.0;
                const arch = Math.sin(cyc * Math.PI);
                sh.mesh.position.set(
                    sh.side * (0.42 + Math.pow(cyc, 0.72) * 0.92),
                    0.065 + arch * 0.085,
                    1.34 - cyc * 1.95
                );
                sh.mesh.rotation.set(arch * 0.48, cyc * 2.2 * sh.side, arch * 0.65 * sh.side);
                const sc = Math.max(0.05, (1.0 - cyc * 0.68) * tatarIce.fastIceMix);
                sh.mesh.scale.set(sc * sh.aspect, sc, sc);
            }
        }
    }

    // 3. Обновляем сплошной припай Вороного и проламываемый тёмный канал во льду
    const showFastIce = isS1Visible && s1Alpha > 0.015 && tatarIce.fastIceMix > 0.01 && tatarIce.fastIceGroup;
    if (tatarIce.fastIceGroup) {
        tatarIce.fastIceGroup.visible = showFastIce;
        if (showFastIce) {
            const fEase = tatarIce.fastIceMix * tatarIce.fastIceMix * (3.0 - 2.0 * tatarIce.fastIceMix);
            const finalOp = Math.min(1.0, 1.0 * fEase * s1Alpha);
            tatarIce.fastIceMat.opacity = finalOp;
            tatarIce.fastIceMat.depthWrite = finalOp > 0.96;
            if (tatarIce.veilMat) {
                tatarIce.veilMat.opacity = Math.min(0.88, 0.88 * fEase * s1Alpha);
            }

            // Список судов и рабочей полыньи у ВПУ Де-Кастри, поддерживающих открытый тёмный канал
            const breakers = [];
            if (tatarIce.dekastriPolynyaXZ) {
                breakers.push({ x: tatarIce.dekastriPolynyaXZ[0], z: tatarIce.dekastriPolynyaXZ[1], r: 3.95 });
            }
            if (showEscort) {
                breakers.push({ x: tatarIce.ibX, z: tatarIce.ibZ, r: 4.15 });
            }
            if (tanker) {
                breakers.push({ x: tanker.position.x, z: tanker.position.z, r: 3.75 });
            }

            // Живое мягкое «дыхание» и микро-подёргивание слоёв внутреннего припая (береговой слой 0 не отрывается от земли)
            const layers = tatarIce.staticLayers;
            for (let li = 0; li < layers.length; li++) {
                const ly = layers[li];
                if (!ly.mesh) continue;
                const yBob = Math.sin(elapsed * ly.freq + ly.phase) * 0.008;
                if (ly.isShoreLocked) {
                    ly.mesh.position.set(0, yBob * 0.55, 0);
                } else {
                    const sx = Math.sin(elapsed * (ly.freq * 0.65) + ly.phase) * 0.048;
                    const sz = Math.cos(elapsed * (ly.freq * 0.55) + ly.phase * 1.3) * 0.048;
                    ly.mesh.position.set(sx, yBob, sz);
                }
            }

            const plates = tatarIce.plates;
            for (let i = 0; i < plates.length; i++) {
                const pl = plates[i];
                let hit = false;
                if (pl.isChannel) {
                    for (let b = 0; b < breakers.length; b++) {
                        const br = breakers[b];
                        const dx = pl.x - br.x;
                        const dz = pl.z - br.z;
                        const dSq = dx * dx + dz * dz;
                        if (dSq < br.r * br.r) {
                            const dist = Math.sqrt(dSq) || 0.05;
                            const impact = Math.min(1.0, (1.0 - dist / br.r) * 1.75 + 0.38);
                            if (impact > pl.openAmount) pl.openAmount = impact;
                            pl.pushX = (dx / dist) * 1.05;
                            pl.pushZ = (dz / dist) * 1.05;
                            pl.tiltX = (dz / dist) * 0.32;
                            pl.tiltZ = -(dx / dist) * 0.32;
                            hit = true;
                        }
                    }
                }

                if (!hit && pl.openAmount > 0) {
                    // Тёмный канал остаётся открытым за ледоколом, пока идёт танкер, затем плавно замерзает
                    pl.openAmount = Math.max(0, pl.openAmount - dt * 0.052);
                }

                const brk = pl.openAmount * pl.openAmount * (3.0 - 2.0 * pl.openAmount);
                const sc = Math.max(0.001, (1.0 - brk * 0.94));
                const m = pl.mesh;
                if (m) {
                    m.visible = sc > 0.02;
                    // Свободные краевые льдины на стыке с океаном и к югу живо дрейфуют/подёргиваются, как океанские
                    const amp = pl.hasShore ? 0.0 : (pl.swayAmp || 0.04);
                    const freq = pl.swayFreq || 0.35;
                    const driftX = amp > 0 ? Math.sin(elapsed * freq + pl.phase) * amp : 0;
                    const driftZ = amp > 0 ? Math.cos(elapsed * (freq * 0.85) + pl.phase * 1.25) * amp : 0;
                    const yawOsc = pl.yawAmp ? Math.sin(elapsed * (freq * 0.7) + pl.phase) * pl.yawAmp : 0;
                    m.position.set(
                        pl.x + driftX + pl.pushX * brk,
                        0.078 - brk * 0.11 + Math.sin(elapsed * 1.1 + pl.phase) * 0.008,
                        pl.z + driftZ + pl.pushZ * brk
                    );
                    m.rotation.set(pl.tiltX * brk, yawOsc, pl.tiltZ * brk);
                    m.scale.set(sc, Math.max(0.001, 1.0 - brk * 0.55), sc);
                }
            }
        }
    }

    // 4. DOM-метка «Ледокол проводки» (видна только ночью зимой при приближении)
    if (tatarIce.escortLabelEl) {
        const camDist = (camera && controls) ? camera.position.distanceTo(controls.target) : 400;
        const mobileMult = isMobileViewport() ? 1.24 : 1.0;
        const allowLabel = showEscort && tatarIce.escortMix > 0.55 &&
            isFarEastProject() && areLabelsVisible && !isGlobeIntroActive &&
            !(typeof goldMaster !== 'undefined' && goldMaster.cinemaMode) &&
            camDist < 225 * mobileMult;

        if (!allowLabel) {
            if (tatarIce.escortLabelVisible) {
                tatarIce.escortLabelEl.style.display = 'none';
                tatarIce.escortLabelVisible = false;
            }
        } else {
            const w = viewportWidth || window.innerWidth;
            const h = viewportHeight || window.innerHeight;
            _tatarProj.set(tatarIce.ibX, 2.2, tatarIce.ibZ).project(camera);
            if (_tatarProj.z > 1) {
                if (tatarIce.escortLabelVisible) {
                    tatarIce.escortLabelEl.style.display = 'none';
                    tatarIce.escortLabelVisible = false;
                }
            } else {
                const sx = Math.round((_tatarProj.x * 0.5 + 0.5) * w);
                const sy = Math.round((-_tatarProj.y * 0.5 + 0.5) * h);
                if (sx < -80 || sx > w + 80 || sy < -40 || sy > h + 40) {
                    if (tatarIce.escortLabelVisible) {
                        tatarIce.escortLabelEl.style.display = 'none';
                        tatarIce.escortLabelVisible = false;
                    }
                } else {
                    if (!tatarIce.escortLabelVisible) {
                        tatarIce.escortLabelEl.style.display = 'flex';
                        tatarIce.escortLabelVisible = true;
                    }
                    if (sx !== tatarIce.escortLastX || sy !== tatarIce.escortLastY) {
                        tatarIce.escortLabelEl.style.transform = 'translate3d(' + sx + 'px, ' + sy + 'px, 0) translate(-50%, -100%)';
                        tatarIce.escortLastX = sx;
                        tatarIce.escortLastY = sy;
                    }
                }
            }
        }
    }
}

// =========================================================================
// 14C. ДЕТАЛИЗИРОВАННАЯ ИНФРАСТРУКТУРА «САХАЛИН-1» НА ДВ (ZOOM LOD, v25)
// =========================================================================
const s1DetailInfra = {
    built: false,
    group: null,
    flares: [],
    steamPuffs: [],
    beacons: [],
    nightMats: [],
    lodMix: 0
};

function buildSakhalin1DetailedInfra() {
    if (s1DetailInfra.built || !farEastAlive.group) return;
    s1DetailInfra.built = true;

    s1DetailInfra.group = new THREE.Group();
    farEastAlive.group.add(s1DetailInfra.group);

    // Независимые наборы материалов для проектов S1 и СХВ (чтобы приглушение одного проекта
    // в s1ProjectExtraObjects никогда не делало полупрозрачными узлы другого проекта!)
    function createInfraPalette() {
        const p = {
            tankWhiteMat: new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.42, metalness: 0.18 }),
            tankBlueMat: new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.48, metalness: 0.22 }),
            steelMat: new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.45, metalness: 0.55 }),
            darkSteelMat: new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.58, metalness: 0.45 }),
            concreteMat: new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.86, flatShading: true }),
            orangeAccentMat: new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.46, metalness: 0.16 }),
            redStripeMat: new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 }),
            winGlowMat: new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.0 }),
            floodGlowMat: new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.0 })
        };
        s1DetailInfra.nightMats.push(p.winGlowMat, p.floodGlowMat);
        return p;
    }
    const palS1 = createInfraPalette();
    const palShv = createInfraPalette();

    function addOilTank(parent, x, z, r, h, accentMat, pal) {
        const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 14), pal.tankWhiteMat);
        body.position.set(x, h * 0.5, z);
        parent.add(body);

        const band = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.015, r * 1.015, h * 0.22, 14), accentMat || pal.tankBlueMat);
        band.position.set(x, h * 0.72, z);
        parent.add(band);

        const roof = new THREE.Mesh(new THREE.ConeGeometry(r * 1.02, h * 0.22, 14), pal.steelMat);
        roof.position.set(x, h + h * 0.11, z);
        parent.add(roof);
    }

    function addFlareStack(parent, x, z, height, pal) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.09, height, 6), pal.darkSteelMat);
        pole.position.set(x, height * 0.5, z);
        parent.add(pole);

        const flameMat = new THREE.MeshBasicMaterial({ color: 0xfb923c, transparent: true, opacity: 0.92 });
        const flame = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.68, 6), flameMat);
        flame.position.set(x, height + 0.30, z);
        parent.add(flame);

        const coreMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.95 });
        const core = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.38, 6), coreMat);
        core.position.set(x, height + 0.20, z);
        parent.add(core);

        s1DetailInfra.flares.push({ flame, core, baseY: height + 0.30, phase: Math.random() * Math.PI * 2 });
    }

    function addLightMast(parent, x, z, h, pal) {
        const m = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.045, h, 5), pal.steelMat);
        m.position.set(x, h * 0.5, z);
        parent.add(m);
        const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 0.12), pal.floodGlowMat);
        lamp.position.set(x, h + 0.04, z);
        parent.add(lamp);
    }

    function addSitePadWithSkirt(parent, w, d, cx = 0, cz = 0, pal = palS1) {
        const pad = new THREE.Mesh(new THREE.BoxGeometry(w, 0.14, d), pal.concreteMat);
        pad.position.set(cx, 0.07, cz);
        parent.add(pad);
        const skirt = new THREE.Mesh(new THREE.BoxGeometry(w - 0.08, 1.45, d - 0.08), pal.darkSteelMat);
        skirt.position.set(cx, -0.72, cz);
        parent.add(skirt);
    }

    // -----------------------------------------------------------------
    // 1. ДЕ-КАСТРИ — только сигнальный маячок на выносной башне ВПУ в бухте Чихачёва
    //    (дублирующие площадки Де-Кастри, Комсомольска, Хабаровска и Владивостока удалены,
    //     чтобы не нависали над основными 3D-моделями и не давали призрачных отголосков при прозрачности)
    // -----------------------------------------------------------------
    {
        const [bx, bz] = lonLatToXZ(141.08, 51.44);
        const spmBeaconMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.95 });
        const spmBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), spmBeaconMat);
        spmBeacon.position.set(bx - 0.12, 1.86, bz);
        s1DetailInfra.beacons.push({ mat: spmBeaconMat, phase: 0.4 });
        s1DetailInfra.group.add(spmBeacon);
        if (typeof s1ProjectExtraObjects !== 'undefined') s1ProjectExtraObjects.push({ mesh: spmBeacon, projects: ['sakhalin1'] });
    }

    // -----------------------------------------------------------------
    // 5. ЧАЙВО (Береговой комплекс подготовки нефти и газа + факел)
    // -----------------------------------------------------------------
    {
        const [cx, cz] = lonLatToXZ(143.12, 52.38);
        const cy = Math.max(0.28, getSakhalinElevation(cx, cz));
        const chv = new THREE.Group();
        chv.position.set(cx - 1.45, cy, cz + 0.85);
        s1DetailInfra.group.add(chv);
        if (typeof s1ProjectExtraObjects !== 'undefined') s1ProjectExtraObjects.push({ mesh: chv, projects: ['sakhalin1'] });

        addOilTank(chv, -0.45, 0.0, 0.36, 0.48, palS1.orangeAccentMat, palS1);
        addOilTank(chv,  0.35, 0.0, 0.36, 0.48, palS1.tankBlueMat, palS1);
        addFlareStack(chv, -0.95, -0.65, 1.85, palS1);
    }
}

function updateSakhalin1DetailedInfra(dt, elapsed, isS1Visible, s1Alpha) {
    if (!s1DetailInfra.built || !s1DetailInfra.group) return;

    const camDist = (camera && controls) ? camera.position.distanceTo(controls.target) : 400;
    const mobileMult = isMobileViewport() ? 1.24 : 1.0;
    // Инфраструктура плавно «прорастает» и раскрывается при приближении (Zoom LOD)
    const wantVisible = isS1Visible && camDist < 290 * mobileMult;
    const targetLod = wantVisible ? 1.0 : 0.0;
    s1DetailInfra.lodMix += (targetLod - s1DetailInfra.lodMix) * Math.min(1, dt * 4.5);
    if (Math.abs(targetLod - s1DetailInfra.lodMix) < 0.004) s1DetailInfra.lodMix = targetLod;

    const show = s1DetailInfra.lodMix > 0.01 && isS1Visible;
    s1DetailInfra.group.visible = show;
    if (!show) return;

    // Ночная подсветка окон и прожекторов промзон
    for (let i = 0; i < s1DetailInfra.nightMats.length; i++) {
        s1DetailInfra.nightMats[i].opacity = nightMix * 0.90 * s1Alpha * s1DetailInfra.lodMix;
    }

    // Живое пламя на факелах Де-Кастри и Чайво
    for (let i = 0; i < s1DetailInfra.flares.length; i++) {
        const fl = s1DetailInfra.flares[i];
        const flicker = 0.82 + Math.sin(elapsed * 21.0 + fl.phase) * 0.18 + Math.cos(elapsed * 33.0 + fl.phase) * 0.10;
        fl.flame.scale.set(0.95 + Math.sin(elapsed * 14 + fl.phase) * 0.12, flicker, 0.95);
        fl.core.scale.set(1.0, flicker * 0.9, 1.0);
        fl.flame.material.opacity = (0.78 + nightMix * 0.22) * s1Alpha;
    }

    // Пар над градирней во Владивостоке
    for (let i = 0; i < s1DetailInfra.steamPuffs.length; i++) {
        const sp = s1DetailInfra.steamPuffs[i];
        const t = (elapsed * 0.28 + sp.phase) % 1.0;
        sp.mesh.position.set(
            sp.baseX + t * 0.75 + Math.sin(elapsed * 1.6 + i) * 0.10,
            sp.baseY + t * 2.1,
            sp.baseZ - t * 0.35
        );
        sp.mesh.scale.setScalar(0.45 + t * 1.25);
        sp.mat.opacity = Math.sin(t * Math.PI) * (isWinterMode ? 0.56 : 0.38) * s1Alpha * s1DetailInfra.lodMix;
    }

    // Мигающие сигнальные маячки ВПУ
    for (let i = 0; i < s1DetailInfra.beacons.length; i++) {
        const b = s1DetailInfra.beacons[i];
        const blink = Math.sin(elapsed * 4.5 + b.phase) > 0.25 ? 1.0 : 0.18;
        b.mat.opacity = blink * (0.45 + nightMix * 0.55) * s1Alpha;
    }
}

function buildFarEastAlive() {
    if (farEastAlive.built || !sakhalin1Group) return;
    farEastAlive.built = true;

    farEastAlive.group = new THREE.Group();
    sakhalin1Group.add(farEastAlive.group);

    buildFarEastRiversAndLakes();
    buildFarEastBridges();
    buildVostochnyCosmodrome();
    buildVaninoKholmskFerry();
    buildFarEastAirRoutes();
    buildFarEastNatureEffects();
    buildFarEastAliveDomLabels();
    initShantarWinterSupport();
    buildTatarStraitIceAndEscort();
    buildSakhalin1DetailedInfra();
}

function updateFarEastAlive(dt, elapsed) {
    if (!farEastAlive.built) return;

    const rawS1Alpha = (typeof projectCrossfade !== 'undefined') ? projectCrossfade.s1Alpha : (isFarEastProject() ? 1 : 0);
    const mlRaw = (typeof mainlandFade !== 'undefined') ? mainlandFade.alpha : (isFarEastProject() ? 1 : 0);
    const mlVisual = mlRaw * mlRaw * (3.0 - 2.0 * mlRaw);
    const s1Alpha = rawS1Alpha * mlVisual;
    const isS1Visible = Boolean(sakhalin1Group && sakhalin1Group.visible && s1Alpha > 0.015);
    updateShantarWinterColor(false);
    updateTatarStraitIceAndEscort(dt, elapsed, isS1Visible, s1Alpha);
    updateSakhalin1DetailedInfra(dt, elapsed, isS1Visible, s1Alpha);

    // 1. Синхронизация цвета рек/озёр (лето -> зима день: нежно-голубая -> зима ночь: белый лёд + синий ободок по берегам)
    if (isS1Visible) {
        const wMix = (typeof winterMix !== 'undefined') ? winterMix : (isWinterMode ? 1.0 : 0.0);
        if (farEastAlive.russkyIslandMat) {
            const dayCol = isWinterMode ? 0xddeaf5 : 0x3c7d52;
            const nightCol = isWinterMode ? 0x3b5369 : 0x1a3b28;
            _feWaterTmpDay.setHex(dayCol);
            _feWaterTmpNight.setHex(nightCol);
            farEastAlive.russkyIslandMat.color.copy(_feWaterTmpDay).lerp(_feWaterTmpNight, nightMix);
        }
        // Реки ДВ (Амур, Уссури, Зея, Бурея)
        if (typeof updateFarEastRiverTexture === 'function') {
            updateFarEastRiverTexture(wMix, nightMix, false);
        }
        const riverEmissiveInt = (1.0 - wMix) * (nightMix * 0.08) + wMix * (0.06 + nightMix * 0.06);
        const riverRoughness = 0.24 + wMix * (0.10 + nightMix * 0.02);
        const riverMetalness = 0.18 * (1.0 - wMix) + wMix * (0.10 * (1.0 - nightMix) + 0.08 * nightMix);
        if (farEastAlive.riverMat) {
            farEastAlive.riverMat.emissiveIntensity = riverEmissiveInt;
            farEastAlive.riverMat.roughness = riverRoughness;
            farEastAlive.riverMat.metalness = riverMetalness;
        }
        if (farEastAlive.amurMouthMat) {
            farEastAlive.amurMouthMat.emissiveIntensity = riverEmissiveInt;
            farEastAlive.amurMouthMat.roughness = riverRoughness;
            farEastAlive.amurMouthMat.metalness = riverMetalness;
        }
        // Озеро Ханка: гладь (зимой днём нежно-голубая, ночью — арктический ледяно-голубой в цвет льдов)
        if (farEastAlive.waterMat) {
            _feWaterTmpDay.copy(_feWaterDaySummer).lerp(_feWaterDayWinter, wMix);
            _feWaterTmpNight.copy(_feWaterNightSummer).lerp(_feWaterNightWinter, wMix);
            farEastAlive.waterMat.color.copy(_feWaterTmpDay).lerp(_feWaterTmpNight, nightMix);
            _feRiverTmpA.setHex(0x051526);
            _feRiverTmpB.copy(_feWaterDayWinter).lerp(_feWaterNightWinter, nightMix);
            farEastAlive.waterMat.emissive.copy(_feRiverTmpA).lerp(_feRiverTmpB, wMix);
            farEastAlive.waterMat.emissiveIntensity = (1.0 - wMix) * (nightMix * 0.08) + wMix * (0.06 + nightMix * 0.06);
            farEastAlive.waterMat.roughness = riverRoughness;
            farEastAlive.waterMat.metalness = riverMetalness;
        }
        // Береговая кромка озера Ханка: зимой ночью становится мягким ледяным ободком в тон рекам
        if (farEastAlive.shoreRimMat) {
            _feWaterTmpDay.setHex(0x3f6b58).lerp(_feRiverEdgeDayWinter, wMix);
            _feWaterTmpNight.setHex(0x1a3529).lerp(_feRiverEdgeNightWinter, wMix);
            farEastAlive.shoreRimMat.color.copy(_feWaterTmpDay).lerp(_feWaterTmpNight, nightMix);
            farEastAlive.shoreRimMat.emissive.copy(_feRiverEdgeNightWinter);
            farEastAlive.shoreRimMat.emissiveIntensity = wMix * (0.04 + nightMix * 0.10);
        }
        for (let i = 0; i < farEastAlive.bridgeGlowMats.length; i++) {
            farEastAlive.bridgeGlowMats[i].opacity = nightMix * 0.92 * s1Alpha;
        }

        // 2. Движение парома Ванино — Холмск (скрывается, когда Татарский пролив закрыт ночным припаем)
        if (farEastAlive.ferryGroup && farEastAlive.ferryCurve) {
            const fastIceClosed = (typeof tatarIce !== 'undefined' && tatarIce.fastIceMix > 0.18);
            farEastAlive.ferryGroup.visible = !fastIceClosed;
            if (!fastIceClosed) {
                farEastAlive.ferryProgress += dt * 0.036 * farEastAlive.ferryDir;
                if (farEastAlive.ferryProgress >= 0.96) {
                    farEastAlive.ferryProgress = 0.96;
                    farEastAlive.ferryDir = -1;
                } else if (farEastAlive.ferryProgress <= 0.04) {
                    farEastAlive.ferryProgress = 0.04;
                    farEastAlive.ferryDir = 1;
                }
                const p = farEastAlive.ferryCurve.getPoint(farEastAlive.ferryProgress);
                const nextT = Math.max(0, Math.min(1, farEastAlive.ferryProgress + 0.02 * farEastAlive.ferryDir));
                const pNext = farEastAlive.ferryCurve.getPoint(nextT);
                farEastAlive.ferryGroup.position.set(p.x, 0.05 + Math.sin(elapsed * 2.2) * 0.014, p.z);
                farEastAlive.ferryGroup.lookAt(pNext.x, 0.05, pNext.z);
            }
        }

        // 3. Полёт 3D-самолётов по авиадугам ДВ
        for (let i = 0; i < farEastAlive.planes.length; i++) {
            const pl = farEastAlive.planes[i];
            pl.t += dt * pl.speed * pl.dir;
            if (pl.t >= 0.99) {
                pl.t = 0.99;
                pl.dir = -1;
            } else if (pl.t <= 0.01) {
                pl.t = 0.01;
                pl.dir = 1;
            }
            pl.curve.getPoint(pl.t, _fePlanePos);
            const nt = Math.max(0, Math.min(1, pl.t + 0.015 * pl.dir));
            pl.curve.getPoint(nt, _fePlaneNext);
            pl.mesh.position.copy(_fePlanePos);
            pl.mesh.lookAt(_fePlaneNext);

            const blink = Math.sin(elapsed * 7.5 + pl.phase) > 0.35 ? 1.0 : 0.15;
            pl.strobeMat.opacity = blink * (0.45 + nightMix * 0.55) * s1Alpha;
        }

        // 4. Анимация старта ракеты на космодроме «Восточный»
        const rk = farEastAlive.rocket;
        if (rk.group && rk.flame) {
            rk.cycleTime = (rk.cycleTime + dt) % rk.cycleDuration;
            const launchStart = 12.0;
            const launchEnd = 20.5;
            if (rk.cycleTime >= launchStart && rk.cycleTime <= launchEnd) {
                const lt = (rk.cycleTime - launchStart) / (launchEnd - launchStart);
                const lift = Math.pow(lt, 2.35) * 44.0;
                rk.group.visible = true;
                rk.group.position.set(0.15 + Math.pow(lt, 2.6) * 6.5, 0.24 + lift, 0.10);
                rk.group.rotation.z = -Math.pow(lt, 1.5) * 0.36;
                const fadeOut = lt > 0.78 ? Math.max(0.01, 1.0 - (lt - 0.78) / 0.22) : 1.0;
                rk.group.scale.setScalar(fadeOut);

                rk.flame.visible = true;
                rk.flame.scale.set(1.0, 0.85 + Math.sin(elapsed * 32) * 0.25, 1.0);
                rk.flame.material.opacity = 0.92 * fadeOut * s1Alpha;

                // Клубы дыма у стартового стола в первые секунды запуска
                for (let p = 0; p < rk.plumePuffs.length; p++) {
                    const pf = rk.plumePuffs[p];
                    const pt = (rk.cycleTime - launchStart - pf.delay) / 2.6;
                    if (pt > 0 && pt < 1) {
                        pf.mesh.visible = true;
                        const spread = pt * 2.6 * pf.drift;
                        pf.mesh.position.set(
                            0.15 + Math.cos(pf.ang) * spread,
                            0.45 + pt * 1.9,
                            0.10 + Math.sin(pf.ang) * spread
                        );
                        pf.mesh.scale.setScalar(0.55 + pt * 1.45);
                        pf.mat.opacity = (1.0 - pt) * 0.65 * s1Alpha;
                    } else {
                        pf.mesh.visible = false;
                    }
                }
            } else {
                // Ракета стоит на стартовом столе в ожидании запуска
                rk.group.visible = true;
                rk.group.position.set(0.15, 0.24, 0.10);
                rk.group.rotation.set(0, 0, 0);
                const appear = rk.cycleTime < 1.2 ? (rk.cycleTime / 1.2) : 1.0;
                rk.group.scale.setScalar(Math.max(0.01, appear));
                rk.flame.visible = false;
                for (let p = 0; p < rk.plumePuffs.length; p++) {
                    rk.plumePuffs[p].mesh.visible = false;
                }
            }
        }

        // 5. Дымок над вулканом Тятя (о. Кунашир)
        for (let i = 0; i < farEastAlive.volcanoPuffs.length; i++) {
            const vp = farEastAlive.volcanoPuffs[i];
            const t = (elapsed * 0.18 + vp.phase) % 1.0;
            vp.mesh.position.set(
                vp.baseX + t * 2.2 + Math.sin(elapsed + i) * 0.18,
                vp.baseY + t * 3.8,
                vp.baseZ - t * 1.1
            );
            vp.mesh.scale.setScalar(0.42 + t * 1.35);
            vp.mat.opacity = Math.sin(t * Math.PI) * 0.45 * s1Alpha;
        }

        // 6. Фонтаны гренландских китов у Шантарских островов (летом, пока море не замёрзло)
        for (let i = 0; i < farEastAlive.whaleSpouts.length; i++) {
            const ws = farEastAlive.whaleSpouts[i];
            if (isWinterMode) {
                ws.mesh.visible = false;
                continue;
            }
            const cycle = (elapsed * 0.32 + ws.phase) % 3.2;
            if (cycle < 1.0) {
                ws.mesh.visible = true;
                const s = Math.sin(cycle * Math.PI);
                ws.mesh.scale.set(0.75 + s * 0.45, Math.max(0.05, s * 1.15), 0.75 + s * 0.45);
                ws.mat.opacity = s * 0.72 * s1Alpha;
            } else {
                ws.mesh.visible = false;
            }
        }
    }

    // 7. Проекция DOM-меток природных памятников и 3D-символов ДВ (строго по Zoom LOD, скрыты на вкладке «Сахалин-3»)
    const camDist = (camera && controls) ? camera.position.distanceTo(controls.target) : 400;
    const mobileMult = isMobileViewport() ? 1.24 : 1.0;
    const showFeDetails = (activeProject === 'sakhalin1' || activeProject === 'shv') && areLabelsVisible && !isGlobeIntroActive && !(typeof goldMaster !== 'undefined' && goldMaster.cinemaMode) && camDist < 268 * mobileMult;
    const w = viewportWidth || window.innerWidth;
    const h = viewportHeight || window.innerHeight;

    for (let i = 0; i < farEastAlive.domLabels.length; i++) {
        const item = farEastAlive.domLabels[i];
        const allowed = showFeDetails && (item.kind === 'landmark' || isNatureVisible);
        if (!allowed) {
            if (item.visible) {
                item.el.style.display = 'none';
                item.visible = false;
            }
            continue;
        }
        _feProjVec.copy(item.worldPos).project(camera);
        if (_feProjVec.z > 1) {
            if (item.visible) {
                item.el.style.display = 'none';
                item.visible = false;
            }
            continue;
        }
        const sx = Math.round((_feProjVec.x * 0.5 + 0.5) * w);
        const sy = Math.round((-_feProjVec.y * 0.5 + 0.5) * h);
        if (sx < -80 || sx > w + 80 || sy < -40 || sy > h + 40) {
            if (item.visible) {
                item.el.style.display = 'none';
                item.visible = false;
            }
        } else {
            if (!item.visible) {
                item.el.style.display = 'flex';
                item.visible = true;
            }
            if (sx !== item.lastX || sy !== item.lastY) {
                item.el.style.transform = 'translate3d(' + sx + 'px, ' + sy + 'px, 0) translate(-50%, -100%)';
                item.lastX = sx;
                item.lastY = sy;
            }
        }
    }
}

