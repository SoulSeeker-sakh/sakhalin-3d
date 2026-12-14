'use strict';

// =========================================================================
// [BLOCK:MODELS_S2]
// 6. 3D-МОДЕЛИ ПЛАТФОРМ, ЗАВОДОВ, МАЯКА, ПРИРОДЫ, ПРИБОЯ, ТАЙГИ И ФЛОТА
// =========================================================================
function addOnshoreFoundation(group, width, depth, maxSkirtDepth = 1.35) {
    const slopeMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.90, metalness: 0.02 });
    const curbMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.72, metalness: 0.02 });
    const padMat = new THREE.MeshStandardMaterial({ color: 0x526378, roughness: 0.80, metalness: 0.04 });

    // Пологий трапециевидный откос-насыпь: аккуратно обнимает площадку и мягко врастает в склон
    const slopeGeo = new THREE.CylinderGeometry(1.0, 1.20, maxSkirtDepth, 4);
    slopeGeo.rotateY(Math.PI / 4);
    const slope = new THREE.Mesh(slopeGeo, slopeMat);
    slope.scale.set((width + 0.24) / Math.SQRT2, 1.0, (depth + 0.24) / Math.SQRT2);
    slope.position.y = -maxSkirtDepth * 0.5 + 0.02;
    slope.receiveShadow = true;
    slope.castShadow = true;
    group.add(slope);

    // Аккуратный светлый бордюр-терраса по периметру
    const curb = new THREE.Mesh(new THREE.BoxGeometry(width + 0.30, 0.09, depth + 0.30), curbMat);
    curb.position.y = 0.045;
    curb.receiveShadow = true;
    group.add(curb);

    // Верхнее ровное матовое покрытие площадки
    const pad = new THREE.Mesh(new THREE.BoxGeometry(width + 0.16, 0.06, depth + 0.16), padMat);
    pad.position.y = 0.11;
    pad.receiveShadow = true;
    group.add(pad);

    // Лёгкая контактная тень-подложка на площадке (0% нагрузки на GPU, убирает «парение» зданий)
    if (typeof getSoftBlobShadowTexture === 'function') {
        const shadowPlane = new THREE.Mesh(
            new THREE.PlaneGeometry(width * 0.96, depth * 0.96),
            new THREE.MeshBasicMaterial({
                map: getSoftBlobShadowTexture(),
                transparent: true,
                opacity: 0.85,
                depthWrite: false
            })
        );
        shadowPlane.rotation.x = -Math.PI / 2;
        shadowPlane.position.y = 0.145;
        group.add(shadowPlane);
    }
}

function addFlareBoom(group, startVec, endVec) {
    const dir = new THREE.Vector3().subVectors(endVec, startVec);
    const len = dir.length();
    if (len < 0.01) return;

    const boom = new THREE.Mesh(
        new THREE.CylinderGeometry(0.025, 0.04, len, 8),
        new THREE.MeshStandardMaterial({ color: 0x94a3b8 })
    );
    boom.position.copy(startVec).addScaledVector(dir, 0.5);
    boom.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    group.add(boom);

    const flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.14, 0.38, 10),
        new THREE.MeshBasicMaterial({ color: 0xffedd5 })
    );
    flame.position.copy(endVec).add(new THREE.Vector3(0, 0.14, 0));
    group.add(flame);

    const glow = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 10, 10),
        new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.6 })
    );
    glow.position.copy(flame.position);
    group.add(glow);

    flareFlames.push({ flame, glow, phase: Math.random() * Math.PI * 2 });
}

function createCleanHelipadAssembly(isOffshore, sideSign = -1) {
    const grp = new THREE.Group();
    grp.userData.tag = isOffshore ? 'helipad-offshore' : 'helipad-onshore';

    const padMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65, metalness: 0.25 });
    const strutMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.45 });
    const concreteMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85, flatShading: true });
    const yellowMat = new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide });
    const whiteMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
    const greenLedMat = new THREE.MeshBasicMaterial({ color: 0x34d399 });

    const r = isOffshore ? 0.92 : 0.98;
    const disk = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.96, 0.12, 8), padMat);
    grp.add(disk);

    const ring = new THREE.Mesh(new THREE.RingGeometry(r * 0.64, r * 0.78, 20), yellowMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.068;
    grp.add(ring);

    const h1 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.02, r * 0.78), whiteMat);
    h1.position.set(-r * 0.22, 0.072, 0);
    const h2 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.02, r * 0.78), whiteMat);
    h2.position.set(r * 0.22, 0.072, 0);
    const h3 = new THREE.Mesh(new THREE.BoxGeometry(r * 0.44, 0.02, 0.08), whiteMat);
    h3.position.set(0, 0.072, 0);
    grp.add(h1, h2, h3);

    for (let k = 0; k < 4; k++) {
        const ang = (k / 4) * Math.PI * 2 + Math.PI / 4;
        const led = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), greenLedMat);
        led.position.set(Math.cos(ang) * (r * 0.86), 0.09, Math.sin(ang) * (r * 0.86));
        grp.add(led);
    }

    if (isOffshore) {
        const inward = -sideSign;
        [-0.42, 0.42].forEach(zz => {
            const topBeam = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.09, 0.11), strutMat);
            topBeam.position.set(inward * 0.72, -0.05, zz);
            grp.add(topBeam);

            const diag = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.09, 0.10), strutMat);
            diag.position.set(inward * 0.68, -0.44, zz);
            diag.rotation.z = inward * 0.52;
            grp.add(diag);
        });
    } else {
        const plinth = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.06, r * 1.18, 1.35, 8), concreteMat);
        plinth.position.y = -0.73;
        grp.add(plinth);

        const walkway = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.18, 0.65), concreteMat);
        walkway.position.set(1.05, -0.08, 0);
        grp.add(walkway);
    }

    return grp;
}

function buildGravityPlatform3D(group, isLunA) {
    const concreteMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.75 });
    const iceCollarMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.35 });
    const deckMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4, metalness: 0.2 });
    const subDeckMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65, metalness: 0.3 });
    const accentColor = isLunA ? 0x0ea5e9 : 0xf59e0b;
    const accentMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.35 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.6, roughness: 0.3 });
    const craneMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3, metalness: 0.3 });
    const lifeboatMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.35 });
    const windowMat = new THREE.MeshBasicMaterial({ color: 0xfef3c7 });
    const railMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.4, metalness: 0.5 });

    const legOffsets = [[-0.68, -0.68], [0.68, -0.68], [-0.68, 0.68], [0.68, 0.68]];
    legOffsets.forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.33, 1.82, 12), concreteMat);
        leg.position.set(lx, 0.86, lz);
        leg.castShadow = true;
        group.add(leg);
    });
    if (typeof addMetallicIceBeltsToGravityPlatform === 'function') {
        addMetallicIceBeltsToGravityPlatform(group, false);
    }

    const underDeck = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.18, 1.84), subDeckMat);
    underDeck.position.y = 1.66;
    group.add(underDeck);

    const deck = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.26, 2.08), deckMat);
    deck.position.y = 1.86;
    deck.castShadow = true;
    group.add(deck);

    const trim = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.06, 2.12), accentMat);
    trim.position.y = 1.98;
    group.add(trim);

    const module1 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.58, 1.44), accentMat);
    module1.position.set(-0.54, 2.28, 0);
    module1.castShadow = true;
    group.add(module1);

    const roofCabin = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.22, 1.12), deckMat);
    roofCabin.position.set(-0.54, 2.68, 0);
    roofCabin.castShadow = true;
    group.add(roofCabin);

    const drillFloor = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.22, 0.76), subDeckMat);
    drillFloor.position.set(0.46, 2.10, 0);
    drillFloor.castShadow = true;
    group.add(drillFloor);

    [[-0.22, -0.22], [0.22, -0.22], [-0.22, 0.22], [0.22, 0.22]].forEach(([dx, dz]) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.042, 1.68, 6), steelMat);
        leg.position.set(0.46 + dx * 0.68, 3.0, dz * 0.68);
        leg.rotation.z = dx * 0.42;
        leg.rotation.x = -dz * 0.42;
        leg.castShadow = true;
        group.add(leg);
    });

    const crown = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.24), accentMat);
    crown.position.set(0.46, 3.84, 0);
    group.add(crown);

    const helipad = createCleanHelipadAssembly(true, -1);
    helipad.position.set(-2.01, 2.07, 0.12);
    group.add(helipad);

    const detailGroup = new THREE.Group();
    group.add(detailGroup);

    [2.55, 3.05, 3.50].forEach((ty, idx) => {
        const span = 0.50 - idx * 0.10;
        const frame = new THREE.Mesh(new THREE.BoxGeometry(span, 0.035, span), steelMat);
        frame.position.set(0.46, ty, 0);
        detailGroup.add(frame);
    });
    const monkeyBoard = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.06, 0.24), accentMat);
    monkeyBoard.position.set(0.62, 3.22, 0);
    detailGroup.add(monkeyBoard);
    const drillPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.62, 6), craneMat);
    drillPipe.position.set(0.46, 3.0, 0);
    detailGroup.add(drillPipe);

    const beacon = new THREE.Mesh(
        new THREE.SphereGeometry(0.055, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xf43f5e })
    );
    beacon.position.set(0.46, 3.96, 0);
    detailGroup.add(beacon);
    platformBeacons.push({ mesh: beacon, phase: Math.random() * Math.PI * 2 });

    [-0.42, 0.0, 0.42].forEach(wz => {
        const w1 = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.10, 0.24), windowMat);
        w1.position.set(-1.02, 2.38, wz);
        detailGroup.add(w1);

        const w2 = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.10, 0.24), windowMat);
        w2.position.set(-1.02, 2.18, wz);
        detailGroup.add(w2);
    });



    const cranePedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.13, 0.42, 10), craneMat);
    cranePedestal.position.set(0.02, 2.20, 0.78);
    detailGroup.add(cranePedestal);
    const craneCab = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.18, 0.24), subDeckMat);
    craneCab.position.set(0.02, 2.46, 0.78);
    detailGroup.add(craneCab);
    const craneBoom = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 1.38), craneMat);
    craneBoom.position.set(0.32, 2.86, 1.18);
    craneBoom.rotation.y = 0.42;
    craneBoom.rotation.x = -0.46;
    detailGroup.add(craneBoom);

    [-0.22, 0.22].forEach(bz => {
        const boat = new THREE.Mesh(createCapsuleGeometry(0.08, 0.24, 8), lifeboatMat);
        boat.rotation.z = Math.PI / 2;
        boat.position.set(-1.08, 1.96, bz);
        detailGroup.add(boat);
    });

    [-0.45, 0.45].forEach(vz => {
        const vessel = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.54, 10), deckMat);
        vessel.rotation.z = Math.PI / 2;
        vessel.position.set(0.05, 2.12, vz);
        detailGroup.add(vessel);
    });
    [-0.36, 0.36].forEach(ez => {
        const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 0.62, 8), subDeckMat);
        exhaust.position.set(-0.22, 2.85, ez);
        detailGroup.add(exhaust);
    });

    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.55, 6), steelMat);
    mast.position.set(-0.62, 3.04, -0.35);
    detailGroup.add(mast);
    const radarPivot = new THREE.Group();
    radarPivot.position.set(-0.62, 3.30, -0.35);
    const radarBar = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.04, 0.05), deckMat);
    radarPivot.add(radarBar);
    detailGroup.add(radarPivot);
    platformRadars.push({ pivot: radarPivot, speed: 2.2 });

    const railFront = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.05, 0.03), railMat);
    railFront.position.set(0, 2.06, 1.03);
    const railBack = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.05, 0.03), railMat);
    railBack.position.set(0, 2.06, -1.03);
    const railRight = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.05, 2.08), railMat);
    railRight.position.set(1.18, 2.06, 0);
    detailGroup.add(railFront, railBack, railRight);

    platformDetailLods.push({ parent: group, detail: detailGroup, thresholdSq: 68 * 68 });

    addFlareBoom(group, new THREE.Vector3(0.92, 2.02, -0.72), new THREE.Vector3(1.68, 3.05, -1.28));
}

function buildMolikpaq3D(group) {
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65, metalness: 0.35 });
    const iceBeltMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5, metalness: 0.45 });
    const deckMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.38 });
    const accentMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35 });
    const derrickSteelMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.6, roughness: 0.3 });
    const craneMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3, metalness: 0.3 });
    const lifeboatMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.35 });
    const windowMat = new THREE.MeshBasicMaterial({ color: 0xfef3c7 });
    const railMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.4, metalness: 0.5 });

    const caisson = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.46, 1.56, 8), steelMat);
    caisson.position.y = 0.78;
    caisson.castShadow = true;
    group.add(caisson);

    const iceBelt = new THREE.Mesh(new THREE.CylinderGeometry(1.36, 1.48, 0.36, 8), iceBeltMat);
    iceBelt.position.y = 0.18;
    group.add(iceBelt);

    const deck = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.26, 2.22), deckMat);
    deck.position.y = 1.68;
    deck.castShadow = true;
    group.add(deck);

    const trim = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.06, 2.26), accentMat);
    trim.position.y = 1.80;
    group.add(trim);

    const quarters = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.58, 1.32), accentMat);
    quarters.position.set(-0.52, 2.10, 0.08);
    quarters.castShadow = true;
    group.add(quarters);

    const topBridge = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.20, 0.96), deckMat);
    topBridge.position.set(-0.52, 2.48, 0.08);
    group.add(topBridge);

    [[-0.20, -0.20], [0.20, -0.20], [-0.20, 0.20], [0.20, 0.20]].forEach(([dx, dz]) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.04, 1.62, 6), derrickSteelMat);
        leg.position.set(0.44 + dx * 0.66, 2.66, dz * 0.66);
        leg.rotation.z = dx * 0.42;
        leg.rotation.x = -dz * 0.42;
        leg.castShadow = true;
        group.add(leg);
    });
    const crown = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.11, 0.22), accentMat);
    crown.position.set(0.44, 3.48, 0);
    group.add(crown);

    const helipad = createCleanHelipadAssembly(true, -1);
    helipad.position.set(-1.93, 1.89, 0.12);
    group.add(helipad);

    const detailGroup = new THREE.Group();
    group.add(detailGroup);

    [2.25, 2.72, 3.15].forEach((ty, idx) => {
        const span = 0.46 - idx * 0.09;
        const frame = new THREE.Mesh(new THREE.BoxGeometry(span, 0.035, span), derrickSteelMat);
        frame.position.set(0.44, ty, 0);
        detailGroup.add(frame);
    });
    const drillPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 1.56, 6), craneMat);
    drillPipe.position.set(0.44, 2.66, 0);
    detailGroup.add(drillPipe);

    const beacon = new THREE.Mesh(
        new THREE.SphereGeometry(0.055, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xf43f5e })
    );
    beacon.position.set(0.44, 3.59, 0);
    detailGroup.add(beacon);
    platformBeacons.push({ mesh: beacon, phase: Math.random() * Math.PI * 2 });

    [-0.32, 0.08, 0.48].forEach(wz => {
        const w1 = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.10, 0.22), windowMat);
        w1.position.set(-0.96, 2.20, wz);
        detailGroup.add(w1);
        const w2 = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.10, 0.22), windowMat);
        w2.position.set(-0.96, 2.00, wz);
        detailGroup.add(w2);
    });



    const cranePed = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.12, 0.38, 10), craneMat);
    cranePed.position.set(0.0, 2.0, 0.84);
    detailGroup.add(cranePed);
    const craneBoom = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 1.28), craneMat);
    craneBoom.position.set(0.30, 2.52, 1.22);
    craneBoom.rotation.y = 0.42;
    craneBoom.rotation.x = -0.45;
    detailGroup.add(craneBoom);

    [-0.18, 0.22].forEach(bz => {
        const boat = new THREE.Mesh(createCapsuleGeometry(0.075, 0.22, 8), lifeboatMat);
        boat.rotation.z = Math.PI / 2;
        boat.position.set(-1.02, 1.80, bz);
        detailGroup.add(boat);
    });

    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.50, 6), derrickSteelMat);
    mast.position.set(-0.56, 2.82, -0.26);
    detailGroup.add(mast);
    const radarPivot = new THREE.Group();
    radarPivot.position.set(-0.56, 3.06, -0.26);
    const radarBar = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.04, 0.05), deckMat);
    radarPivot.add(radarBar);
    detailGroup.add(radarPivot);
    platformRadars.push({ pivot: radarPivot, speed: -2.0 });

    const railFront = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.05, 0.03), railMat);
    railFront.position.set(0, 1.88, 1.10);
    const railBack = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.05, 0.03), railMat);
    railBack.position.set(0, 1.88, -1.10);
    detailGroup.add(railFront, railBack);

    platformDetailLods.push({ parent: group, detail: detailGroup, thresholdSq: 68 * 68 });

    addFlareBoom(group, new THREE.Vector3(0.82, 1.86, -0.76), new THREE.Vector3(1.52, 2.82, -1.26));
}

function buildLngPlant3D(group) {
    // =========================================================================
    // ЕДИНЫЙ МОНОЛИТНЫЙ ПК «ПРИГОРОДНОЕ» (ЗАВОД СПГ + ТОН + ТОНКИЙ МОСТ СПГ + СЛУЖЕБНЫЙ ПИРС + ВПУ)
    // Компоновка по реальному аэрофото: всё на одном ровном участке лицом к заливу Анива (+Z)
    // =========================================================================
    const concreteMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.88, metalness: 0.02 });
    const curbMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.72, metalness: 0.02 });
    const padSurfaceMat = new THREE.MeshStandardMaterial({ color: 0x4b5c70, roughness: 0.78, metalness: 0.05 });
    const tankMat = new THREE.MeshStandardMaterial({ color: 0xf4f7fb, roughness: 0.48, metalness: 0.04 });
    const domeMat = new THREE.MeshStandardMaterial({ color: 0xe6edf5, roughness: 0.50, metalness: 0.03 });
    const plantMat = new THREE.MeshStandardMaterial({ color: 0xe66820, roughness: 0.56, metalness: 0.04 });
    const orangeMat = new THREE.MeshStandardMaterial({ color: 0xf08532, roughness: 0.56, metalness: 0.04 });
    const pipeMat = new THREE.MeshStandardMaterial({ color: 0x73859c, metalness: 0.18, roughness: 0.52 });
    const lngAccentMat = new THREE.MeshStandardMaterial({ color: 0x14968c, roughness: 0.52, metalness: 0.04 });
    const yellowMat = new THREE.MeshStandardMaterial({ color: 0xf2c94c, roughness: 0.48, metalness: 0.06 });
    const blackHoseMat = new THREE.MeshStandardMaterial({ color: 0x263447, roughness: 0.76 });
    const windowMat = new THREE.MeshBasicMaterial({ color: 0xfef3c7 });
    const winGlowMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.0 });
    s2Runtime.tonNightMats.push(winGlowMat);

    // 1. СТУПЕНЧАТАЯ БЕРЕГОВАЯ ТЕРРАСА-ОТКОС (аккуратная берегозащитная берма + верхняя плита)
    const bermGeo = new THREE.CylinderGeometry(1.0, 1.22, 1.85, 4);
    bermGeo.rotateY(Math.PI / 4);
    const basePlinth = new THREE.Mesh(bermGeo, concreteMat);
    basePlinth.scale.set(5.12 / Math.SQRT2, 1.0, 2.56 / Math.SQRT2);
    basePlinth.position.set(0, -0.90, 0);
    basePlinth.castShadow = true;
    basePlinth.receiveShadow = true;
    group.add(basePlinth);

    // Нижняя берегоукрепительная берма у кромки воды (цвет мокрого камня — плавно уходит в берег и воду)
    const lowerBermMat = new THREE.MeshStandardMaterial({ color: 0x526375, roughness: 0.92, metalness: 0.02 });
    const lowerBermGeo = new THREE.CylinderGeometry(1.0, 1.24, 0.78, 4);
    lowerBermGeo.rotateY(Math.PI / 4);
    const lowerBerm = new THREE.Mesh(lowerBermGeo, lowerBermMat);
    lowerBerm.scale.set(5.46 / Math.SQRT2, 1.0, 2.92 / Math.SQRT2);
    lowerBerm.position.set(0, -0.82, 0.04);
    lowerBerm.receiveShadow = true;
    group.add(lowerBerm);

    const padCurb = new THREE.Mesh(new THREE.BoxGeometry(5.22, 0.09, 2.66), curbMat);
    padCurb.position.set(0, 0.045, 0);
    padCurb.receiveShadow = true;
    group.add(padCurb);

    const padTop = new THREE.Mesh(new THREE.BoxGeometry(5.06, 0.07, 2.50), padSurfaceMat);
    padTop.position.set(0, 0.105, 0);
    padTop.receiveShadow = true;
    group.add(padTop);

    // Лёгкие контактные тени под ключевыми резервуарами и корпусами промплощадки
    if (typeof getSoftBlobShadowTexture === 'function') {
        const blobMat = new THREE.MeshBasicMaterial({
            map: getSoftBlobShadowTexture(),
            transparent: true,
            opacity: 0.82,
            depthWrite: false
        });
        [
            [-1.92, -0.45, 1.18, 1.18],
            [-1.04, -0.45, 1.18, 1.18],
            [0.86,  -0.42, 1.32, 1.32],
            [1.88,  -0.42, 1.32, 1.32],
            [-1.12,  0.43, 2.35, 1.05],
            [1.36,   0.46, 1.75, 1.08]
        ].forEach(([sx, sz, sw, sd]) => {
            const sh = new THREE.Mesh(new THREE.PlaneGeometry(sw, sd), blobMat);
            sh.rotation.x = -Math.PI / 2;
            sh.position.set(sx, 0.145, sz);
            group.add(sh);
        });
    }

    // 2. ЗАПАДНАЯ ПОЛОВИНА ПЛОЩАДКИ (x < 0): ЗАВОД СПГ (2 белых купольных резервуара + 2 линии сжижения + факел)
    [-1.92, -1.04].forEach(tx => {
        const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.68, 18), tankMat);
        tank.position.set(tx, 0.48, -0.45);
        tank.castShadow = true;
        group.add(tank);

        const dome = new THREE.Mesh(
            new THREE.SphereGeometry(0.38, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2),
            domeMat
        );
        dome.position.set(tx, 0.82, -0.45);
        group.add(dome);
    });

    // Две технологические линии СПГ (смотрят ровно к морю, без поворотов)
    const train1 = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.44, 0.66), plantMat);
    train1.position.set(-0.62, 0.36, 0.42);
    train1.castShadow = true;
    group.add(train1);

    const train2 = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.38, 0.62), pipeMat);
    train2.position.set(-1.74, 0.33, 0.44);
    train2.castShadow = true;
    group.add(train2);

    // Факельная башня между технологическими линиями и резервуарами ТОН
    addFlareBoom(group, new THREE.Vector3(-0.02, 0.38, -0.58), new THREE.Vector3(0.12, 1.62, -0.78));

    // 3. ВОСТОЧНАЯ ПОЛОВИНА ПЛОЩАДКИ (x > 0): ТЕРМИНАЛ ОТГРУЗКИ НЕФТИ (ТОН — в ту же сторону!)
    [0.86, 1.88].forEach(tx => {
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.64, 16), tankMat);
        body.position.set(tx, 0.46, -0.42);
        body.castShadow = true;
        group.add(body);

        const band = new THREE.Mesh(new THREE.CylinderGeometry(0.462, 0.462, 0.12, 16), orangeMat);
        band.position.set(tx, 0.64, -0.42);
        group.add(band);

        const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.44, 0.05, 16), concreteMat);
        roof.position.set(tx, 0.80, -0.42);
        group.add(roof);
    });

    const pumpHouse = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.46, 0.72), tankMat);
    pumpHouse.position.set(1.36, 0.37, 0.46);
    pumpHouse.castShadow = true;
    group.add(pumpHouse);

    const pumpRoof = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.08, 0.78), orangeMat);
    pumpRoof.position.set(1.36, 0.63, 0.46);
    group.add(pumpRoof);

    const pumpWin = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.11, 0.44), winGlowMat);
    pumpWin.position.set(1.36, 0.42, 0.46);
    group.add(pumpWin);

    // Соединительная эстакада-трубопровод между СПГ и ТОН внутри единой площадки
    const linkRack = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.9, 8), pipeMat);
    linkRack.rotation.z = Math.PI / 2;
    linkRack.position.set(0.25, 0.45, 0.05);
    group.add(linkRack);

    // 4. ТОНКИЙ РЕАЛИСТИЧНЫЙ МОСТ-ПРИЧАЛ СПГ (как на реальном аэрофото Пригородного!)
    //    Узкая длинная эстакада без громоздкой плиты посередине + лёгкие боковые швартовные мостики с изломом
    const jettyGroup = new THREE.Group();
    jettyGroup.userData.tag = 'lng-jetty';
    const jettyX = -1.10;
    const jettyLen = 4.95;
    const jettyStartZ = 1.25;
    const jettyEndZ = jettyStartZ + jettyLen;
    const jettyLocalY = -group.position.y;

    const jDeckMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.65, metalness: 0.25 });
    const jPileMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.75 });
    const jCryoMat = new THREE.MeshStandardMaterial({ color: 0xe0f2fe, emissive: 0x38bdf8, emissiveIntensity: 0.24, roughness: 0.35 });

    // Тонкий настил эстакады СПГ (0.28 вместо громоздкой 0.58)
    const span = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, jettyLen), jDeckMat);
    span.position.set(jettyX, jettyLocalY + 0.36, jettyStartZ + jettyLen * 0.5);
    jettyGroup.add(span);

    // Две аккуратные тонкие криогенные нитки вдоль моста
    [-0.065, 0.065].forEach(ox => {
        const cp = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, jettyLen + 0.15, 6), jCryoMat);
        cp.rotation.x = Math.PI / 2;
        cp.position.set(jettyX + ox, jettyLocalY + 0.42, jettyStartZ + jettyLen * 0.5);
        jettyGroup.add(cp);
    });

    // Тонкие сваи-опоры вдоль всей длины эстакады
    for (let p = 0; p < 6; p++) {
        const pz = jettyStartZ + 0.55 + p * 0.85;
        [-0.11, 0.11].forEach(ox => {
            const pile = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.54, 6), jPileMat);
            pile.position.set(jettyX + ox, jettyLocalY + 0.12, pz);
            jettyGroup.add(pile);
        });
    }

    // Компактная головная технологическая площадка со стендерами на конце эстакады
    const headPad = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.12, 0.56), jDeckMat);
    headPad.position.set(jettyX, jettyLocalY + 0.38, jettyEndZ);
    jettyGroup.add(headPad);

    [-0.16, 0, 0.16].forEach(ax => {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.36, 0.06), yellowMat);
        arm.position.set(jettyX + ax, jettyLocalY + 0.60, jettyEndZ + 0.08);
        arm.rotation.x = 0.20;
        jettyGroup.add(arm);
    });

    // Пара фирменных жёлтых технических модулей на эстакаде (как на реальном фото причала СПГ!)
    [-0.16, 0.16].forEach(bx => {
        const mod = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.42), yellowMat);
        mod.position.set(jettyX + bx, jettyLocalY + 0.45, jettyStartZ + jettyLen * 0.48);
        jettyGroup.add(mod);
    });

    // Реальная асимметричная схема кончика причала СПГ (по фото):
    // 1) От самого конца моста уходит тонкий мостик ВЛЕВО (на восток +X) с лёгким изломом и 2 палами
    // 2) Чуть БЛИЖЕ К БЕРЕГУ (на стволе моста) отходит второе тонкое крыло ВПРАВО (на запад -X) вдоль кормы газовоза!
    const buildMooringArm = (pointsXZ) => {
        for (let i = 0; i < pointsXZ.length - 1; i++) {
            const [ax, az] = pointsXZ[i];
            const [bx, bz] = pointsXZ[i + 1];
            const segLen = Math.hypot(bx - ax, bz - az);
            const seg = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.05, segLen), jPileMat);
            seg.position.set((ax + bx) * 0.5, jettyLocalY + 0.33, (az + bz) * 0.5);
            seg.rotation.y = Math.atan2(bx - ax, bz - az);
            jettyGroup.add(seg);

            const dol = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.115, 0.50, 8), jPileMat);
            dol.position.set(bx, jettyLocalY + 0.15, bz);
            jettyGroup.add(dol);
        }
    };
    // Переднее швартовное крыло — идеально прямая линия вперёд в море (+Z) по оси моста
    buildMooringArm([
        [jettyX, jettyEndZ + 0.26],
        [jettyX, jettyEndZ + 1.08],
        [jettyX, jettyEndZ + 1.92]
    ]);
    // Заднее швартовное крыло — аккуратный Г-отвод и идеально прямая линия параллельно стволу моста к жёлтым модулям
    buildMooringArm([
        [jettyX - 0.30, jettyEndZ],
        [jettyX - 0.44, jettyEndZ],
        [jettyX - 0.44, jettyEndZ - 0.92],
        [jettyX - 0.44, jettyEndZ - 1.84]
    ]);

    // 5. СЛУЖЕБНЫЙ ПИРС ПОРТФЛОТА СПРАВА (ровный аккуратный пирс правее моста СПГ)
    const srvLen = 2.00;
    const srvX = 1.25;
    const srvZ = jettyStartZ + srvLen * 0.5;
    const srvPier = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.10, srvLen), jDeckMat);
    srvPier.position.set(srvX, jettyLocalY + 0.28, srvZ);
    srvPier.rotation.y = 0.06;
    jettyGroup.add(srvPier);

    for (let sp = 0; sp < 3; sp++) {
        const frac = (sp + 0.5) / 3;
        const px = srvX + Math.sin(0.06) * (frac - 0.5) * srvLen;
        const pz = srvZ + Math.cos(0.06) * (frac - 0.5) * srvLen;
        const pile = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.44, 6), jPileMat);
        pile.position.set(px, jettyLocalY + 0.08, pz);
        jettyGroup.add(pile);
    }

    group.add(jettyGroup);

    // 6. ДЕТАЛИЗАЦИЯ LOD (полосы на резервуарах, колонны ректификации, прожекторы)
    const detailGroup = new THREE.Group();
    group.add(detailGroup);

    [-1.92, -1.04].forEach(tx => {
        const band = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.07, 18), lngAccentMat);
        band.position.set(tx, 0.66, -0.45);
        detailGroup.add(band);

        const stair = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.68, 0.09), pipeMat);
        stair.position.set(tx + 0.39, 0.48, -0.45);
        detailGroup.add(stair);
    });

    [-0.86, -0.42].forEach(cx => {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 1.18, 12), domeMat);
        col.position.set(cx, 0.72, 0.36);
        col.castShadow = true;
        detailGroup.add(col);
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), plantMat);
        cap.position.set(cx, 1.30, 0.36);
        detailGroup.add(cap);
    });

    const winStrip = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.08, 0.03), windowMat);
    winStrip.position.set(-1.74, 0.38, 0.76);
    detailGroup.add(winStrip);

    [[-2.35, -1.05], [2.35, -1.05], [-2.35, 1.05], [2.35, 1.05]].forEach(([mx, mz]) => {
        const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.92, 6), pipeMat);
        mast.position.set(mx, 0.58, mz);
        detailGroup.add(mast);
        const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.045, 0.055), windowMat);
        lamp.position.set(mx, 1.04, mz);
        detailGroup.add(lamp);
    });

    platformDetailLods.push({ parent: group, detail: detailGroup, thresholdSq: 70 * 70 });

    // 7. ВЫНОСНОЕ ПРИЧАЛЬНОЕ УСТРОЙСТВО (ВПУ ТОН) — СДВИНУТО ПРАВЕЕ И ПОДАЛЬШЕ В МОРЕ ОТ МОСТА СПГ!
    const [spmX, spmZ] = lonLatToXZ(143.18, 46.34);
    s2Runtime.tonSpmPos = new THREE.Vector3(spmX, 0.14, spmZ);

    const spmGroup = new THREE.Group();
    spmGroup.userData.tag = 'ton-spm';
    spmGroup.position.set(spmX, 0.0, spmZ);
    // Уменьшаем масштаб башни ВПУ до соразмерного и аккуратного по отношению к танкеру!
    spmGroup.scale.setScalar(0.54);

    const coneBase = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.84, 0.82, 12), yellowMat);
    coneBase.position.y = 0.34;
    spmGroup.add(coneBase);

    const column = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 1.08, 12), yellowMat);
    column.position.y = 1.22;
    spmGroup.add(column);

    const turntable = new THREE.Group();
    turntable.position.y = 1.82;
    turntable.rotation.y = -2.35;
    spmGroup.add(turntable);
    s2Runtime.tonSpmTurntable = turntable;

    const deckBox = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.44, 1.06), yellowMat);
    deckBox.position.set(0, 0.22, 0);
    turntable.add(deckBox);

    const cab = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.32, 0.58), tankMat);
    cab.position.set(0, 0.58, -0.16);
    turntable.add(cab);

    const boomL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.09, 2.20), yellowMat);
    boomL.position.set(-0.16, 0.62, 1.18);
    boomL.rotation.x = -0.22;
    turntable.add(boomL);
    const boomR = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.09, 2.20), yellowMat);
    boomR.position.set(0.16, 0.62, 1.18);
    boomR.rotation.x = -0.22;
    turntable.add(boomR);
    const boomTip = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.24), orangeMat);
    boomTip.position.set(0, 0.86, 2.20);
    turntable.add(boomTip);

    const hoseCurve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(0, 0.82, 2.20),
        new THREE.Vector3(0, 0.16, 2.90),
        new THREE.Vector3(0, 0.08, 3.85)
    );
    turntable.add(new THREE.Mesh(new THREE.TubeGeometry(hoseCurve, 14, 0.06, 6, false), blackHoseMat));

    const hawserCurve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(0, 0.20, 0.50),
        new THREE.Vector3(0.16, 0.09, 1.95),
        new THREE.Vector3(0.05, 0.07, 3.60)
    );
    turntable.add(new THREE.Mesh(new THREE.TubeGeometry(hawserCurve, 12, 0.03, 5, false), yellowMat));

    const spmBeaconMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.95 });
    const spmBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), spmBeaconMat);
    spmBeacon.position.set(0, 0.84, -0.16);
    turntable.add(spmBeacon);
    s2Runtime.tonSpmBeacons.push(spmBeaconMat);

    sakhalin2Group.add(spmGroup);
}

function buildOilTerminal3D(group) {
    // Объединено внутрь единого ПК «Пригородное» (buildLngPlant3D)
}

function buildOnshoreComplex3D(group, isObtk) {
    addOnshoreFoundation(group, isObtk ? 2.4 : 2.05, isObtk ? 1.9 : 1.7);

    const buildingMat = new THREE.MeshStandardMaterial({ color: isObtk ? 0xe56b26 : 0xde8b22, roughness: 0.56, metalness: 0.04 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0xf4f7fb, roughness: 0.50, metalness: 0.03 });
    const stackMat = new THREE.MeshStandardMaterial({ color: 0x526378, metalness: 0.16, roughness: 0.54 });
    const windowMat = new THREE.MeshBasicMaterial({ color: 0xfef3c7 });
    const accentMat = new THREE.MeshStandardMaterial({ color: 0x269fd9, roughness: 0.52, metalness: 0.04 });

    const mainHall = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.50, 1.02), buildingMat);
    mainHall.position.set(-0.14, 0.43, 0);
    mainHall.castShadow = true;
    group.add(mainHall);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.09, 1.12), roofMat);
    roof.position.set(-0.14, 0.70, 0);
    roof.castShadow = true;
    group.add(roof);

    [-0.44, 0.06].forEach(sx => {
        const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 1.12, 10), stackMat);
        stack.position.set(sx, 0.94, -0.28);
        stack.castShadow = true;
        group.add(stack);
    });

    if (isObtk) {
        const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.46, 16), roofMat);
        tank.position.set(0.80, 0.41, 0.24);
        tank.castShadow = true;
        group.add(tank);

        const obtkPad = createCleanHelipadAssembly(false, -1);
        obtkPad.position.set(-2.65, 0.18, 0.10);
        group.add(obtkPad);
    }

    const detailGroup = new THREE.Group();
    group.add(detailGroup);

    [-0.54, -0.14, 0.26].forEach(wx => {
        const win = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.11, 0.03), windowMat);
        win.position.set(wx, 0.48, 0.52);
        detailGroup.add(win);
    });

    [-0.42, 0.14].forEach(vx => {
        const hvac = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.28), stackMat);
        hvac.position.set(vx, 0.80, 0.18);
        detailGroup.add(hvac);
    });

    if (isObtk) {
        const tankRing = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.06, 16), buildingMat);
        tankRing.position.set(0.80, 0.56, 0.24);
        detailGroup.add(tankRing);

        const slugCatcher = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.72, 10), roofMat);
        slugCatcher.rotation.z = Math.PI / 2;
        slugCatcher.position.set(0.76, 0.30, -0.38);
        detailGroup.add(slugCatcher);
    } else {
        [-0.28, 0.28].forEach(cz => {
            const comp = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.24, 0.24), accentMat);
            comp.position.set(0.78, 0.30, cz);
            comp.castShadow = true;
            detailGroup.add(comp);

            // Лаконичная соединительная труба между главным зданием и компрессорным блоком
            const link = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.24, 6), stackMat);
            link.rotation.z = Math.PI / 2;
            link.position.set(0.62, 0.31, cz);
            detailGroup.add(link);
        });
    }

    const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.028, 0.92, 6), stackMat);
    antenna.position.set(-0.98, 0.64, -0.58);
    detailGroup.add(antenna);
    const antBeacon = new THREE.Mesh(
        new THREE.SphereGeometry(0.045, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xf43f5e })
    );
    antBeacon.position.set(-0.98, 1.12, -0.58);
    detailGroup.add(antBeacon);
    platformBeacons.push({ mesh: antBeacon, phase: isObtk ? 0.5 : 1.7 });

    platformDetailLods.push({ parent: group, detail: detailGroup, thresholdSq: 66 * 66 });
}

function buildValveStation3D(group) {
    addOnshoreFoundation(group, 1.5, 1.3);

    const boxMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.5, roughness: 0.4 });
    const greenMat = new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.4 });
    const windowMat = new THREE.MeshBasicMaterial({ color: 0xfef3c7 });

    const station = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.42, 0.82), boxMat);
    station.position.set(0, 0.39, 0);
    station.castShadow = true;
    group.add(station);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.08, 0.88), roofMat);
    roof.position.set(0, 0.62, 0);
    group.add(roof);

    const detailGroup = new THREE.Group();
    group.add(detailGroup);

    const win = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.10, 0.03), windowMat);
    win.position.set(0, 0.44, 0.42);
    detailGroup.add(win);

    [-0.25, 0.25].forEach(vx => {
        const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.34, 8), greenMat);
        pipe.position.set(vx, 0.32, -0.54);
        detailGroup.add(pipe);
        const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.015, 6, 12), boxMat);
        wheel.rotation.x = Math.PI / 2;
        wheel.position.set(vx, 0.48, -0.54);
        detailGroup.add(wheel);
    });

    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.025, 0.78, 6), steelMat);
    mast.position.set(-0.56, 0.56, -0.44);
    detailGroup.add(mast);
    const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.04, 0.06, 10), roofMat);
    dish.rotation.x = Math.PI / 3;
    dish.position.set(-0.56, 0.84, -0.40);
    detailGroup.add(dish);

    platformDetailLods.push({ parent: group, detail: detailGroup, thresholdSq: 62 * 62 });
}

function buildAnivaLighthouse3D(group) {
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9 });
    const baseMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.7 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
    const redMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.4 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });
    const windowMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.92, 1), rockMat);
    rock.scale.set(1.2, 0.65, 1.0);
    rock.position.y = 0.24;
    rock.castShadow = true;
    group.add(rock);

    const annex = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.56, 0.90), baseMat);
    annex.position.set(-0.18, 0.70, 0);
    annex.castShadow = true;
    group.add(annex);

    const lowerTower = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.30, 0.84, 14), whiteMat);
    lowerTower.position.set(0.16, 0.94, 0);
    lowerTower.castShadow = true;
    group.add(lowerTower);

    const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.44, 14), redMat);
    stripe.position.set(0.16, 1.56, 0);
    group.add(stripe);

    const upperTower = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.22, 0.44, 14), whiteMat);
    upperTower.position.set(0.16, 2.00, 0);
    group.add(upperTower);

    const lantern = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.18, 0.26, 12),
        new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.6 })
    );
    lantern.position.set(0.16, 2.36, 0);
    group.add(lantern);

    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.20, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), redMat);
    dome.position.set(0.16, 2.49, 0);
    group.add(dome);

    const detailGroup = new THREE.Group();
    group.add(detailGroup);

    const gallery = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.25, 0.05, 16), darkMat);
    gallery.position.set(0.16, 2.22, 0);
    detailGroup.add(gallery);
    const galleryRail = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.014, 6, 18), whiteMat);
    galleryRail.rotation.x = Math.PI / 2;
    galleryRail.position.set(0.16, 2.28, 0);
    detailGroup.add(galleryRail);

    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.018, 0.26, 6), whiteMat);
    spire.position.set(0.16, 2.74, 0);
    detailGroup.add(spire);

    [1.12, 1.88].forEach(wy => {
        const tWin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.04), windowMat);
        tWin.position.set(0.16, wy, 0.24);
        detailGroup.add(tWin);
    });
    [-0.22, 0.22].forEach(az => {
        const aWin = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.12, 0.12), windowMat);
        aWin.position.set(-0.52, 0.74, az);
        detailGroup.add(aWin);
    });

    [[0.85, 0.55], [-0.82, -0.52], [0.42, -0.78]].forEach(([rx, rz]) => {
        const subRock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), rockMat);
        subRock.scale.set(1.2, 0.55, 1.0);
        subRock.position.set(rx, 0.08, rz);
        detailGroup.add(subRock);
    });

    platformDetailLods.push({ parent: group, detail: detailGroup, thresholdSq: 65 * 65 });

}

// Общий объёмный морской прожектор (мягкий градиентный луч без резких краёв + световое пятно на воде/льду)
function createVolumetricSearchlight(opts) {
    const cfg = opts || {};
    const len = cfg.length || 5.0;
    const rNear = cfg.rNear || 0.08;
    const rFar = cfg.rFar || 1.25;
    const pitch = cfg.pitch !== undefined ? cfg.pitch : 0.14;
    const posY = cfg.y !== undefined ? cfg.y : 0.88;
    const posZ = cfg.z !== undefined ? cfg.z : 0.80;
    const coreHex = cfg.coreHex || 0xfff8dc;
    const outerHex = cfg.outerHex || 0xbae6fd;
    const maxInt = cfg.maxIntensity !== undefined ? cfg.maxIntensity : 0.82;

    const grp = new THREE.Group();
    const sharedUniforms = {
        uIntensity: { value: 0.0 },
        uMaxIntensity: { value: maxInt },
        uTime: { value: 0.0 },
        uCoreColor: { value: new THREE.Color(coreHex) },
        uOuterColor: { value: new THREE.Color(outerHex) }
    };

    // 1. Объёмный луч в воздухе (гладкий цилиндр-усечённый конус с Fresnel-растворением границ)
    const beamGeo = new THREE.CylinderGeometry(rNear, rFar, len, 32, 10, true);
    beamGeo.translate(0, -len * 0.5, 0);
    beamGeo.rotateX(-Math.PI / 2);

    const beamMat = new THREE.ShaderMaterial({
        uniforms: sharedUniforms,
        vertexShader: `
            varying vec2 vUv;
            varying vec3 vNormalV;
            varying vec3 vViewDir;
            void main() {
                vUv = uv;
                vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
                vNormalV = normalize(normalMatrix * normal);
                vViewDir = normalize(-mvPos.xyz);
                gl_Position = projectionMatrix * mvPos;
            }
        `,
        fragmentShader: `
            uniform float uIntensity;
            uniform float uMaxIntensity;
            uniform float uTime;
            uniform vec3 uCoreColor;
            uniform vec3 uOuterColor;
            varying vec2 vUv;
            varying vec3 vNormalV;
            varying vec3 vViewDir;
            void main() {
                if (uIntensity < 0.005) discard;
                // vUv.y = 1 у прожектора, 0 на дальнем конце луча — плавное затухание без резкого обреза
                float axial = smoothstep(0.0, 0.84, vUv.y) * smoothstep(1.0, 0.94, vUv.y);
                axial = pow(axial, 1.45);
                // Мягкое растворение боковых граней (Fresnel) — никаких пластиковых краёв конуса!
                float ndv = abs(dot(normalize(vNormalV), normalize(vViewDir)));
                float edge = pow(ndv, 1.85);
                float haze = 0.94 + 0.06 * sin(vUv.y * 12.0 - uTime * 2.2 + vUv.x * 6.2831);
                float coreMix = clamp(pow(vUv.y, 1.5) * edge * 1.15, 0.0, 1.0);
                vec3 col = mix(uOuterColor, uCoreColor, coreMix);
                float alpha = axial * edge * haze * uIntensity * uMaxIntensity * 0.44;
                if (alpha < 0.003) discard;
                gl_FragColor = vec4(col, alpha);
            }
        `,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide
    });

    const beamMesh = new THREE.Mesh(beamGeo, beamMat);
    beamMesh.position.set(0, posY, posZ);
    beamMesh.rotation.x = pitch;
    beamMesh.renderOrder = 4;
    beamMesh.userData.isSearchlightBeam = true;
    grp.add(beamMesh);

    // 2. Мягкое световое пятно на воде / льду впереди носа судна
    const poolW = cfg.poolWidth || (rFar * 1.85);
    const poolL = cfg.poolLength || (len * 0.82);
    const poolZ = cfg.poolZ !== undefined ? cfg.poolZ : (posZ + len * 0.50);
    const poolGeo = new THREE.PlaneGeometry(poolW, poolL, 1, 1);
    poolGeo.rotateX(-Math.PI / 2);

    const poolMat = new THREE.ShaderMaterial({
        uniforms: sharedUniforms,
        vertexShader: `
            varying vec2 vUv;
            void main() {
                vUv = uv;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
        `,
        fragmentShader: `
            uniform float uIntensity;
            uniform float uMaxIntensity;
            uniform vec3 uCoreColor;
            uniform vec3 uOuterColor;
            varying vec2 vUv;
            void main() {
                if (uIntensity < 0.005) discard;
                // Вытянутый мягкий эллипс-капля света на воде перед носом
                vec2 p = (vUv - vec2(0.5, 0.44)) * vec2(2.05, 2.05);
                float r = length(p);
                float falloff = pow(max(0.0, 1.0 - r), 2.5);
                vec3 col = mix(uOuterColor, uCoreColor, clamp(falloff * 1.2, 0.0, 1.0));
                float alpha = falloff * uIntensity * uMaxIntensity * 0.30;
                if (alpha < 0.003) discard;
                gl_FragColor = vec4(col, alpha);
            }
        `,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide
    });

    const poolMesh = new THREE.Mesh(poolGeo, poolMat);
    poolMesh.position.set(0, 0.115, poolZ);
    poolMesh.renderOrder = 3;
    poolMesh.userData.isSearchlightBeam = true;
    grp.add(poolMesh);

    // 3. Яркая линза самого прожектора на носу / мостике
    const lensMat = new THREE.ShaderMaterial({
        uniforms: sharedUniforms,
        vertexShader: `
            void main() {
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
        `,
        fragmentShader: `
            uniform float uIntensity;
            uniform vec3 uCoreColor;
            void main() {
                float a = clamp(0.25 + uIntensity * 0.75, 0.0, 1.0);
                gl_FragColor = vec4(uCoreColor, a);
            }
        `,
        transparent: true,
        depthWrite: false
    });
    const lens = new THREE.Mesh(new THREE.SphereGeometry(0.046, 10, 8), lensMat);
    lens.position.set(0, posY, posZ);
    lens.userData.isSearchlightBeam = true;
    grp.add(lens);

    return { group: grp, uniforms: sharedUniforms };
}

function createSleekHullShape(halfW, bowZ, sternZ, shoulderZ, transomHalfW) {
    const s = new THREE.Shape();
    const tw = transomHalfW !== undefined ? transomHalfW : (halfW * 0.76);
    const sZ = shoulderZ !== undefined ? shoulderZ : (bowZ * 0.42);
    s.moveTo(0, bowZ);
    s.bezierCurveTo(halfW * 0.62, bowZ * 0.88, halfW * 1.02, sZ + (bowZ - sZ) * 0.42, halfW, sZ);
    s.lineTo(halfW * 0.98, sternZ + 0.24);
    s.quadraticCurveTo(halfW * 0.90, sternZ, tw, sternZ);
    s.lineTo(-tw, sternZ);
    s.quadraticCurveTo(-halfW * 0.90, sternZ, -halfW * 0.98, sternZ + 0.24);
    s.lineTo(-halfW, sZ);
    s.bezierCurveTo(-halfW * 1.02, sZ + (bowZ - sZ) * 0.42, -halfW * 0.62, bowZ * 0.88, 0, bowZ);
    s.closePath();
    return s;
}

function buildVessel3D(group, shipType) {
    // Высокодетализированные гладкие 3D-суда в едином стиле с ледоколом проводки
    // (обтекаемые корпуса ExtrudeGeometry с фасками, ледовый пояс, многоярусные рубки, огни и мягкий прожектор)
    const isTanker = shipType === 'oil-tanker' || shipType === 'oil-tanker-s1';
    const isLng = shipType === 'lng-carrier';

    const superWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.36, metalness: 0.08 });
    const beltDarkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.48, metalness: 0.28 });
    const deckSlateMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.66, metalness: 0.12 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x0b1628, roughness: 0.16, metalness: 0.72 });
    const glowWarmMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const lifeboatMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.38, metalness: 0.10 });
    const yellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.38, metalness: 0.14 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.36, metalness: 0.42 });

    const portLight = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), new THREE.MeshBasicMaterial({ color: 0xf43f5e }));
    const stbdLight = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), new THREE.MeshBasicMaterial({ color: 0x22c55e }));
    const mastLight = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfef9c3 }));

    const detailGroup = new THREE.Group();
    group.add(detailGroup);

    // Кильватерный след единый и гибкий (лента по траектории кормы в device-and-effects.js)
    group.userData.wakeMat = null;

    if (isTanker) {
        // =================================================================
        // 1. НЕФТЕНАЛИВНОЙ ТАНКЕР (Афрамакс S1 «Де-Кастри» и S2 «Анива», модели из Blender)
        // =================================================================
        const tankerKey = shipType === 'oil-tanker-s1' ? 's1-tanker-dekastri' : 'tanker-oil';
        if (typeof hasBlenderInfraModel === 'function' && hasBlenderInfraModel(tankerKey)) {
            buildBlenderInfraModel(group, tankerKey);
            portLight.position.set(-0.49, 1.08, -0.84);
            stbdLight.position.set(0.49, 1.08, -0.84);
            mastLight.position.set(0, 1.56, -0.88);
        } else {
        const hullMat = new THREE.MeshStandardMaterial({ color: 0xa61b2b, roughness: 0.40, metalness: 0.22 });
        const cargoDeckMat = new THREE.MeshStandardMaterial({ color: 0x6b212a, roughness: 0.62, metalness: 0.12 });
        const stripeMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.42, metalness: 0.08 });

        const halfW = 0.44;
        const bowZ = 1.66;
        const sternZ = -1.46;
        const hullShape = createSleekHullShape(halfW, bowZ, sternZ, 0.72, halfW * 0.78);

        const hullGeo = new THREE.ExtrudeGeometry(hullShape, {
            depth: 0.34,
            bevelEnabled: true,
            bevelThickness: 0.035,
            bevelSize: 0.026,
            bevelSegments: 3,
            curveSegments: 16
        });
        hullGeo.rotateX(Math.PI / 2);
        const hullMesh = new THREE.Mesh(hullGeo, hullMat);
        hullMesh.position.y = 0.37;
        hullMesh.castShadow = true;
        hullMesh.receiveShadow = true;
        group.add(hullMesh);

        // Тёмный ледовый пояс вдоль ватерлинии
        const beltGeo = new THREE.ExtrudeGeometry(hullShape, { depth: 0.11, bevelEnabled: false, curveSegments: 16 });
        beltGeo.rotateX(Math.PI / 2);
        const beltMesh = new THREE.Mesh(beltGeo, beltDarkMat);
        beltMesh.scale.set(1.028, 1.0, 1.014);
        beltMesh.position.y = 0.13;
        group.add(beltMesh);

        // Грузовая палуба с контрастной белой окантовкой фальшборта
        const deckGeo = new THREE.ExtrudeGeometry(hullShape, { depth: 0.03, bevelEnabled: false, curveSegments: 16 });
        deckGeo.rotateX(Math.PI / 2);
        const deckMesh = new THREE.Mesh(deckGeo, cargoDeckMat);
        deckMesh.scale.set(0.93, 1.0, 0.96);
        deckMesh.position.y = 0.412;
        group.add(deckMesh);

        // Приподнятый носовой бак с волноломом и мачтой
        const fcShape = createSleekHullShape(halfW * 0.92, bowZ * 0.98, 0.96, 1.15, halfW * 0.88);
        const fcGeo = new THREE.ExtrudeGeometry(fcShape, {
            depth: 0.10,
            bevelEnabled: true,
            bevelThickness: 0.015,
            bevelSize: 0.015,
            bevelSegments: 2,
            curveSegments: 12
        });
        fcGeo.rotateX(Math.PI / 2);
        const fcMesh = new THREE.Mesh(fcGeo, hullMat);
        fcMesh.position.y = 0.49;
        group.add(fcMesh);

        // Продольная палубная магистраль труб и мостик-трап
        [-0.10, 0.0, 0.10].forEach((px, idx) => {
            const pMat = idx === 1 ? yellowMat : steelMat;
            const pRad = idx === 1 ? 0.032 : 0.022;
            const pipe = new THREE.Mesh(new THREE.CylinderGeometry(pRad, pRad, 1.68, 10), pMat);
            pipe.rotation.x = Math.PI / 2;
            pipe.position.set(px, 0.445, 0.14);
            group.add(pipe);
        });

        // Центральный погрузочный манифольд и шланговые краны
        const manifold = new THREE.Mesh(new THREE.BoxGeometry(halfW * 1.62, 0.11, 0.22), yellowMat);
        manifold.position.set(0, 0.46, 0.12);
        group.add(manifold);

        const deckGlowStrip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.015, 1.25), glowWarmMat);
        deckGlowStrip.position.set(0, 0.478, 0.16);
        detailGroup.add(deckGlowStrip);

        [-0.24, 0.24].forEach(cx => {
            const post = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.032, 0.28, 8), yellowMat);
            post.position.set(cx, 0.56, 0.10);
            const boom = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.26), yellowMat);
            boom.position.set(cx, 0.67, 0.20);
            boom.rotation.x = -0.35;
            detailGroup.add(post, boom);
        });

        // Многоярусная кормовая белая надстройка с крыльями мостика
        const tier1 = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.24, 0.58), superWhiteMat);
        tier1.position.set(0, 0.53, -0.98);
        tier1.castShadow = true;
        group.add(tier1);

        const tier2 = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.22, 0.46), superWhiteMat);
        tier2.position.set(0, 0.74, -1.00);
        group.add(tier2);

        const tier3 = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.18, 0.36), superWhiteMat);
        tier3.position.set(0, 0.92, -0.96);
        group.add(tier3);

        const bridgeWings = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.12, 0.22), superWhiteMat);
        bridgeWings.position.set(0, 1.03, -0.86);
        group.add(bridgeWings);

        const bridgeGlass = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.065, 0.18), glassMat);
        bridgeGlass.position.set(0, 1.04, -0.82);
        group.add(bridgeGlass);

        // Тёплые светящиеся иллюминаторы жилых палуб
        const cabinGlow1 = new THREE.Mesh(new THREE.BoxGeometry(0.70, 0.042, 0.50), glowWarmMat);
        cabinGlow1.position.set(0, 0.56, -0.97);
        const cabinGlow2 = new THREE.Mesh(new THREE.BoxGeometry(0.60, 0.040, 0.38), glowWarmMat);
        cabinGlow2.position.set(0, 0.76, -0.99);
        group.add(cabinGlow1, cabinGlow2);

        // Наклонная труба с тёмным оголовком
        const funnel = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.115, 0.36, 12), hullMat);
        funnel.scale.set(0.85, 1.0, 1.25);
        funnel.position.set(0, 1.12, -1.16);
        funnel.rotation.x = -0.16;
        group.add(funnel);
        const funnelCap = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.086, 0.09, 12), beltDarkMat);
        funnelCap.scale.set(0.85, 1.0, 1.25);
        funnelCap.position.set(0, 1.31, -1.19);
        funnelCap.rotation.x = -0.16;
        group.add(funnelCap);

        // Фок-мачта на носу + радарная мачта на мостике
        const bowMast = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.024, 0.38, 8), stripeMat);
        bowMast.position.set(0, 0.68, 1.34);
        const radarMast = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.036, 0.44, 8), superWhiteMat);
        radarMast.position.set(0, 1.28, -0.88);
        group.add(radarMast);
        detailGroup.add(bowMast);

        const radarPivot = new THREE.Group();
        radarPivot.position.set(0, 1.44, -0.88);
        radarPivot.add(new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.032, 0.042), superWhiteMat));
        detailGroup.add(radarPivot);
        platformRadars.push({ pivot: radarPivot, speed: 2.5 });

        // Спасательные шлюпки по бортам
        [-1, 1].forEach(side => {
            const boat = new THREE.Mesh(createCapsuleGeometry(0.048, 0.16, 8), lifeboatMat);
            boat.rotation.x = Math.PI / 2;
            boat.position.set(side * 0.37, 0.68, -0.96);
            detailGroup.add(boat);
        });

        portLight.position.set(-0.48, 1.06, -0.84);
        stbdLight.position.set(0.48, 1.06, -0.84);
        mastLight.position.set(0, 1.54, -0.88);
        }

        // Мягкий объёмный носовой прожектор танкера
        const sl = createVolumetricSearchlight({
            length: 4.5,
            rNear: 0.06,
            rFar: 0.92,
            pitch: 0.145,
            y: 0.72,
            z: 1.38,
            coreHex: 0xfff7d6,
            outerHex: 0xbae6fd,
            poolWidth: 1.65,
            poolLength: 3.6,
            poolZ: 3.45,
            maxIntensity: 0.68
        });
        group.add(sl.group);
        group.userData.beamUniforms = sl.uniforms;
        group.userData.sternDist = 1.44;
        group.userData.navLightHeight = 1.54;
        group.userData.navLightZ = -0.88;
    } else if (isLng) {
        // =================================================================
        // 2. ГАЗОВОЗ СПГ («Гранд Анива» S2 — сферические танки Moss, модель из Blender)
        // =================================================================
        if (typeof hasBlenderInfraModel === 'function' && hasBlenderInfraModel('lng-carrier')) {
            buildBlenderInfraModel(group, 'lng-carrier');
            portLight.position.set(-0.54, 1.16, -0.98);
            stbdLight.position.set(0.54, 1.16, -0.98);
            mastLight.position.set(0, 1.66, -1.02);
        } else {
        const hullMat = new THREE.MeshStandardMaterial({ color: 0x0f1d35, roughness: 0.38, metalness: 0.24 });
        const bootMat = new THREE.MeshStandardMaterial({ color: 0x881337, roughness: 0.48, metalness: 0.18 });
        const tealMat = new THREE.MeshStandardMaterial({ color: 0x0d9488, roughness: 0.34, metalness: 0.16 });
        const sphereMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.24, metalness: 0.14 });

        const halfW = 0.48;
        const bowZ = 1.80;
        const sternZ = -1.60;
        const hullShape = createSleekHullShape(halfW, bowZ, sternZ, 0.84, halfW * 0.80);

        const hullGeo = new THREE.ExtrudeGeometry(hullShape, {
            depth: 0.38,
            bevelEnabled: true,
            bevelThickness: 0.036,
            bevelSize: 0.026,
            bevelSegments: 3,
            curveSegments: 16
        });
        hullGeo.rotateX(Math.PI / 2);
        const hullMesh = new THREE.Mesh(hullGeo, hullMat);
        hullMesh.position.y = 0.41;
        hullMesh.castShadow = true;
        hullMesh.receiveShadow = true;
        group.add(hullMesh);

        // Красный подводный пояс + фирменная бирюзовая полоса Сахалин-2 по борту
        const bootGeo = new THREE.ExtrudeGeometry(hullShape, { depth: 0.11, bevelEnabled: false, curveSegments: 16 });
        bootGeo.rotateX(Math.PI / 2);
        const bootMesh = new THREE.Mesh(bootGeo, bootMat);
        bootMesh.scale.set(1.028, 1.0, 1.014);
        bootMesh.position.y = 0.13;
        group.add(bootMesh);

        const stripeGeo = new THREE.ExtrudeGeometry(hullShape, { depth: 0.045, bevelEnabled: false, curveSegments: 16 });
        stripeGeo.rotateX(Math.PI / 2);
        const stripeMesh = new THREE.Mesh(stripeGeo, tealMat);
        stripeMesh.scale.set(1.022, 1.0, 1.010);
        stripeMesh.position.y = 0.36;
        group.add(stripeMesh);

        // Палуба и носовой бак
        const deckGeo = new THREE.ExtrudeGeometry(hullShape, { depth: 0.03, bevelEnabled: false, curveSegments: 16 });
        deckGeo.rotateX(Math.PI / 2);
        const deckMesh = new THREE.Mesh(deckGeo, deckSlateMat);
        deckMesh.scale.set(0.93, 1.0, 0.96);
        deckMesh.position.y = 0.448;
        group.add(deckMesh);

        const fcShape = createSleekHullShape(halfW * 0.92, bowZ * 0.98, 1.12, 1.30, halfW * 0.88);
        const fcGeo = new THREE.ExtrudeGeometry(fcShape, {
            depth: 0.10,
            bevelEnabled: true,
            bevelThickness: 0.015,
            bevelSize: 0.015,
            bevelSegments: 2,
            curveSegments: 12
        });
        fcGeo.rotateX(Math.PI / 2);
        const fcMesh = new THREE.Mesh(fcGeo, hullMat);
        fcMesh.position.y = 0.52;
        group.add(fcMesh);

        // 4 гладких сферических танка СПГ системы Moss с опорными юбками и экваториальными кольцами
        const tankZ = [-0.52, -0.02, 0.48, 0.96];
        tankZ.forEach(sz => {
            const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.30, 0.14, 20), beltDarkMat);
            skirt.position.set(0, 0.48, sz);
            group.add(skirt);

            const tank = new THREE.Mesh(new THREE.SphereGeometry(0.295, 24, 16), sphereMat);
            tank.position.set(0, 0.58, sz);
            tank.castShadow = true;
            group.add(tank);

            const eqRing = new THREE.Mesh(new THREE.TorusGeometry(0.296, 0.016, 8, 24), tealMat);
            eqRing.rotation.x = Math.PI / 2;
            eqRing.position.set(0, 0.58, sz);
            detailGroup.add(eqRing);

            const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.08, 0.04, 12), steelMat);
            cap.position.set(0, 0.88, sz);
            detailGroup.add(cap);
        });

        // Криогенный центральный газопровод и верхний переходной мостик над танками
        const catwalk = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.032, 1.72), steelMat);
        catwalk.position.set(0, 0.905, 0.22);
        group.add(catwalk);
        const pipeGlow = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.012, 1.56), glowWarmMat);
        pipeGlow.position.set(0, 0.925, 0.22);
        detailGroup.add(pipeGlow);

        // Многоярусная кормовая надстройка газовоза
        const tier1 = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.26, 0.58), superWhiteMat);
        tier1.position.set(0, 0.57, -1.12);
        tier1.castShadow = true;
        group.add(tier1);

        const tier2 = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.24, 0.46), superWhiteMat);
        tier2.position.set(0, 0.80, -1.14);
        group.add(tier2);

        const tier3 = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.20, 0.36), superWhiteMat);
        tier3.position.set(0, 1.00, -1.10);
        group.add(tier3);

        const bridgeWings = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.13, 0.22), superWhiteMat);
        bridgeWings.position.set(0, 1.12, -1.00);
        group.add(bridgeWings);

        const bridgeGlass = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.068, 0.18), glassMat);
        bridgeGlass.position.set(0, 1.13, -0.96);
        group.add(bridgeGlass);

        const cabinGlow1 = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.044, 0.50), glowWarmMat);
        cabinGlow1.position.set(0, 0.60, -1.11);
        const cabinGlow2 = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.042, 0.38), glowWarmMat);
        cabinGlow2.position.set(0, 0.82, -1.13);
        group.add(cabinGlow1, cabinGlow2);

        // Две фирменные бирюзовые дымовые трубы
        [-0.14, 0.14].forEach(fx => {
            const fn = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.088, 0.38, 12), tealMat);
            fn.position.set(fx, 1.20, -1.32);
            fn.rotation.x = -0.15;
            group.add(fn);
            const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.068, 0.08, 12), beltDarkMat);
            cap.position.set(fx, 1.40, -1.35);
            cap.rotation.x = -0.15;
            group.add(cap);
        });

        const bowMast = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.024, 0.40, 8), superWhiteMat);
        bowMast.position.set(0, 0.72, 1.50);
        const radarMast = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.038, 0.46, 8), superWhiteMat);
        radarMast.position.set(0, 1.38, -1.02);
        group.add(radarMast);
        detailGroup.add(bowMast);

        const radarPivot = new THREE.Group();
        radarPivot.position.set(0, 1.54, -1.02);
        radarPivot.add(new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.034, 0.044), superWhiteMat));
        detailGroup.add(radarPivot);
        platformRadars.push({ pivot: radarPivot, speed: -2.4 });

        [-1, 1].forEach(side => {
            const boat = new THREE.Mesh(createCapsuleGeometry(0.050, 0.17, 8), lifeboatMat);
            boat.rotation.x = Math.PI / 2;
            boat.position.set(side * 0.40, 0.72, -1.10);
            detailGroup.add(boat);
        });

        portLight.position.set(-0.53, 1.15, -0.98);
        stbdLight.position.set(0.53, 1.15, -0.98);
        mastLight.position.set(0, 1.64, -1.02);
        }

        const sl = createVolumetricSearchlight({
            length: 4.8,
            rNear: 0.065,
            rFar: 0.98,
            pitch: 0.145,
            y: 0.78,
            z: 1.52,
            coreHex: 0xf8fafc,
            outerHex: 0x99f6e4,
            poolWidth: 1.75,
            poolLength: 3.9,
            poolZ: 3.75,
            maxIntensity: 0.72
        });
        group.add(sl.group);
        group.userData.beamUniforms = sl.uniforms;
        group.userData.sternDist = 1.58;
        group.userData.navLightHeight = 1.64;
        group.userData.navLightZ = -1.02;
    } else {
        // =================================================================
        // 3. ЛЕДОКОЛ ПРОЕКТА САХАЛИН-2 («Фёдор Ушаков» — судно обеспечения, модель из Blender)
        // =================================================================
        if (typeof hasBlenderInfraModel === 'function' && hasBlenderInfraModel('supply-vessel')) {
            buildBlenderInfraModel(group, 'supply-vessel');
            portLight.position.set(-0.56, 1.02, 0.56);
            stbdLight.position.set(0.56, 1.02, 0.56);
            mastLight.position.set(0, 1.65, 0.44);
        } else {
        const hullMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.38, metalness: 0.22 });
        const hullRedBottomMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.42, metalness: 0.18 });
        const accentOrangeMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.42, metalness: 0.12 });
        const workDeckMat = new THREE.MeshStandardMaterial({ color: 0x3b495e, roughness: 0.72, metalness: 0.10 });

        const halfW = 0.50;
        const bowZ = 1.46;
        const sternZ = -1.24;
        const hullShape = createSleekHullShape(halfW, bowZ, sternZ, 0.22, halfW * 0.84);

        // Верхний синий борт (над красной ватерлинией)
        const hullGeo = new THREE.ExtrudeGeometry(hullShape, {
            depth: 0.22,
            bevelEnabled: true,
            bevelThickness: 0.030,
            bevelSize: 0.028,
            bevelSegments: 3,
            curveSegments: 16
        });
        hullGeo.rotateX(Math.PI / 2);
        const hullMesh = new THREE.Mesh(hullGeo, hullMat);
        hullMesh.position.y = 0.39;
        hullMesh.castShadow = true;
        hullMesh.receiveShadow = true;
        group.add(hullMesh);

        // Красное днище / ватерлиния (отчётливо видно над водой — триколор: белый -> синий -> красный)
        const beltGeo = new THREE.ExtrudeGeometry(hullShape, {
            depth: 0.12,
            bevelEnabled: true,
            bevelThickness: 0.024,
            bevelSize: 0.030,
            bevelSegments: 2,
            curveSegments: 16
        });
        beltGeo.rotateX(Math.PI / 2);
        const beltMesh = new THREE.Mesh(beltGeo, hullRedBottomMat);
        beltMesh.position.y = 0.14;
        beltMesh.castShadow = true;
        beltMesh.receiveShadow = true;
        group.add(beltMesh);

        // Тонкая белая полоса по самой верхней кромке борта (чёткий переход от синего к белой надстройке)
        const stripeGeo = new THREE.ExtrudeGeometry(hullShape, {
            depth: 0.036,
            bevelEnabled: true,
            bevelThickness: 0.010,
            bevelSize: 0.029,
            bevelSegments: 2,
            curveSegments: 16
        });
        stripeGeo.rotateX(Math.PI / 2);
        const stripeMesh = new THREE.Mesh(stripeGeo, superWhiteMat);
        stripeMesh.position.y = 0.415;
        group.add(stripeMesh);

        // Рабочая кормовая грузовая палуба с контейнерами и палубным краном
        const aftDeck = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.05, 1.12), workDeckMat);
        aftDeck.position.set(0, 0.415, -0.62);
        group.add(aftDeck);

        const cargo1 = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.19, 0.36), accentOrangeMat);
        cargo1.position.set(-0.18, 0.53, -0.78);
        const cargo2 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.17, 0.34), yellowMat);
        cargo2.position.set(0.14, 0.52, -0.84);
        const cargo3 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.15, 0.28), superWhiteMat);
        cargo3.position.set(-0.16, 0.51, -0.40);
        detailGroup.add(cargo1, cargo2, cargo3);

        // Гидравлический палубный кран на корме
        const craneBase = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.070, 0.24, 10), yellowMat);
        craneBase.position.set(0.28, 0.54, -0.34);
        const craneBoom = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.055, 0.52), accentOrangeMat);
        craneBoom.position.set(0.28, 0.72, -0.54);
        craneBoom.rotation.x = 0.36;
        detailGroup.add(craneBase, craneBoom);

        // Многоярусная носовая белая надстройка ледокола снабжения
        const tier1 = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.28, 0.96), superWhiteMat);
        tier1.position.set(0, 0.56, 0.30);
        tier1.castShadow = true;
        group.add(tier1);

        const tier2 = new THREE.Mesh(new THREE.BoxGeometry(0.70, 0.24, 0.72), superWhiteMat);
        tier2.position.set(0, 0.80, 0.34);
        group.add(tier2);

        const bridgeWings = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.15, 0.30), superWhiteMat);
        bridgeWings.position.set(0, 0.96, 0.50);
        group.add(bridgeWings);

        const bridgeGlass = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.075, 0.24), glassMat);
        bridgeGlass.position.set(0, 0.97, 0.56);
        group.add(bridgeGlass);

        const cabinGlow1 = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.052, 0.82), glowWarmMat);
        cabinGlow1.position.set(0, 0.60, 0.30);
        const cabinGlow2 = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.044, 0.58), glowWarmMat);
        cabinGlow2.position.set(0, 0.82, 0.34);
        group.add(cabinGlow1, cabinGlow2);

        // Аккуратная приподнятая носовая палуба (чистый бак без лишней вертолётной площадки)
        const foreDeck = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.06, 0.56), workDeckMat);
        foreDeck.position.set(0, 0.435, 0.96);
        group.add(foreDeck);

        // Парные обтекаемые дымовые трубы позади надстройки
        [-0.20, 0.20].forEach(fx => {
            const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.098, 0.42, 12), accentOrangeMat);
            stack.position.set(fx, 1.02, -0.04);
            stack.rotation.x = -0.14;
            group.add(stack);
            const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.075, 0.08, 12), beltDarkMat);
            cap.position.set(fx, 1.24, -0.07);
            cap.rotation.x = -0.14;
            group.add(cap);
        });

        // Фок-мачта с вращающимся радаром
        const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.040, 0.56, 8), superWhiteMat);
        mast.position.set(0, 1.28, 0.38);
        group.add(mast);

        const radarPivot = new THREE.Group();
        radarPivot.position.set(0, 1.48, 0.38);
        radarPivot.add(new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.034, 0.044), superWhiteMat));
        detailGroup.add(radarPivot);
        platformRadars.push({ pivot: radarPivot, speed: 2.8 });

        portLight.position.set(-0.54, 0.99, 0.52);
        stbdLight.position.set(0.54, 0.99, 0.52);
        mastLight.position.set(0, 1.58, 0.38);
        }

        // Мощный объёмный ледовый прожектор ледокола S2
        const sl = createVolumetricSearchlight({
            length: 5.4,
            rNear: 0.075,
            rFar: 1.18,
            pitch: 0.145,
            y: 1.02,
            z: 0.66,
            coreHex: 0xfff8dc,
            outerHex: 0xbae6fd,
            poolWidth: 2.15,
            poolLength: 4.5,
            poolZ: 3.45,
            maxIntensity: 0.88
        });
        group.add(sl.group);
        group.userData.beamUniforms = sl.uniforms;
        group.userData.sternDist = 1.22;
        group.userData.navLightHeight = 1.58;
        group.userData.navLightZ = 0.38;
    }

    detailGroup.add(portLight, stbdLight, mastLight);
    // Помечаем непрозрачные материалы судна, чтобы кроссфейд проектов никогда не запоминал промежуточный fade цикла
    group.traverse(obj => {
        if (!obj.material || (obj.userData && obj.userData.isSearchlightBeam)) return;
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (let i = 0; i < mats.length; i++) {
            const m = mats[i];
            if (m && !m.isShaderMaterial && !m.transparent) {
                m.userData = m.userData || {};
                m.userData._shipOpaque = true;
            }
        }
    });
    platformDetailLods.push({ parent: group, detail: detailGroup, thresholdSq: 72 * 72 });
}

