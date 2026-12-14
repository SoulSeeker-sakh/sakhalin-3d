'use strict';

// =========================================================================
// [BLOCK:TERRAIN_OCEAN]
// 5. ПОСТРОЕНИЕ 3D-РЕЛЬЕФА ОСТРОВА, ЗИМНЕГО СЕЗОНА, ЛЬДОВ И ОКЕАНА
// =========================================================================
// Общие uniform-параметры попиксельного берега (синхронно для Сахалина, ДВ и океана)
const terrainShoreUniforms = {
    uWinterMix: { value: 0 },
    uNightMix: { value: 0 },
    uSubseaMix: { value: 0 }
};

function applySmoothShorelineShader(mat) {
    if (!mat) return mat;
    mat.customProgramCacheKey = function () { return 'sakhalin_smooth_shore_v4'; };
    mat.onBeforeCompile = function (shader) {
        shader.uniforms.uWinterMix = terrainShoreUniforms.uWinterMix;
        shader.uniforms.uNightMix = terrainShoreUniforms.uNightMix;
        shader.uniforms.uSubseaMix = terrainShoreUniforms.uSubseaMix;

        shader.vertexShader = shader.vertexShader
            .replace(
                '#include <common>',
                `#include <common>
                varying float vShoreY;
                varying vec3 vShoreWorldPos;
                varying vec3 vShoreWorldNormal;`
            )
            .replace(
                '#include <begin_vertex>',
                `#include <begin_vertex>
                vShoreY = transformed.y;
                vec4 _swp = modelMatrix * vec4(transformed, 1.0);
                vShoreWorldPos = _swp.xyz;
                vShoreWorldNormal = normalize(mat3(modelMatrix) * objectNormal);`
            );

        shader.fragmentShader = shader.fragmentShader
            .replace(
                '#include <common>',
                `#include <common>
                uniform float uWinterMix;
                uniform float uNightMix;
                uniform float uSubseaMix;
                varying float vShoreY;
                varying vec3 vShoreWorldPos;
                varying vec3 vShoreWorldNormal;

                float _snowHash(vec2 p) {
                    p = fract(p * vec2(127.1, 311.7));
                    p += dot(p, p + 34.23);
                    return fract(p.x * p.y);
                }

                float _snowNoise(vec2 p) {
                    vec2 i = floor(p);
                    vec2 f = fract(p);
                    vec2 u = f * f * (3.0 - 2.0 * f);
                    float a = _snowHash(i);
                    float b = _snowHash(i + vec2(1.0, 0.0));
                    float c = _snowHash(i + vec2(0.0, 1.0));
                    float d = _snowHash(i + vec2(1.0, 1.0));
                    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
                }

                float _snowDriftH(vec2 p) {
                    const mat2 r1 = mat2(0.84, -0.54, 0.54, 0.84);
                    const mat2 r2 = mat2(0.62,  0.78, -0.78, 0.62);
                    vec2 p1 = r1 * p * vec2(0.11, 0.17);
                    vec2 p2 = r2 * p * 0.34;
                    vec2 p3 = p * 0.85;
                    return _snowNoise(p1) * 0.55 + _snowNoise(p2) * 0.30 + _snowNoise(p3) * 0.15;
                }

                float _macroReliefH(vec2 p) {
                    const mat2 rm = mat2(0.76, -0.65, 0.65, 0.76);
                    vec2 m1 = rm * p * vec2(0.028, 0.036);
                    vec2 m2 = p * 0.072;
                    return _snowNoise(m1) * 0.62 + _snowNoise(m2) * 0.38;
                }`
            )
            .replace(
                '#include <color_fragment>',
                `#include <color_fragment>
                {
                    float clipY = mix(-0.14, -0.012, uSubseaMix);
                    if (vShoreY < clipY) discard;

                    vec3 sSand = vec3(0.824, 0.765, 0.604);
                    vec3 wShore = mix(vec3(0.765, 0.855, 0.930), vec3(0.44, 0.56, 0.68), uNightMix);
                    vec3 shoreCol = mix(sSand, wShore, uWinterMix);
                    float sandBand = smoothstep(-0.005, 0.030, vShoreY) * (1.0 - smoothstep(0.065, 0.24, vShoreY));
                    diffuseColor.rgb = mix(diffuseColor.rgb, shoreCol, sandBand * 0.78);

                    // Живая снежная фактура в Зима + Ночь: микро-рельеф снежных перемётов ломает «пластилин»
                    // на пологих равнинах ДВ и подчёркивает объём горных хребтов Сахалина
                    float _wn = uWinterMix * uNightMix;
                    if (_wn > 0.001 && vShoreY > 0.02) {
                        vec3 _nBase = normalize(vShoreWorldNormal);
                        float _ridgeT = smoothstep(0.22, 2.05, vShoreY);
                        float _slopeT = 1.0 - clamp(_nBase.y, 0.0, 1.0);

                        // Процедурный градиент снежных перемётов (затухает на очень большом удалении без шума)
                        float _camD = length(cameraPosition - vShoreWorldPos);
                        float _texFade = smoothstep(460.0, 45.0, _camD);
                        vec2 _wp = vShoreWorldPos.xz;
                        float _eps = mix(0.35, 1.35, smoothstep(40.0, 320.0, _camD));
                        float _hC = _snowDriftH(_wp);
                        float _hX = _snowDriftH(_wp + vec2(_eps, 0.0));
                        float _hZ = _snowDriftH(_wp + vec2(0.0, _eps));
                        float _driftAmp = mix(1.35, 0.75, _slopeT) * _texFade;
                        vec3 _nSnow = normalize(_nBase + vec3((_hC - _hX) * _driftAmp, 0.0, (_hC - _hZ) * _driftAmp));

                        vec3 _moonDir = normalize(vec3(0.44, 0.68, 0.48));
                        float _moonDot = clamp(dot(_nSnow, _moonDir), 0.0, 1.0);
                        float _driftTone = mix(0.93, 1.07, _hC) * (1.0 - 0.10 * (1.0 - _texFade));
                        float _elevShade = mix(0.86, 1.15, _ridgeT) * (0.86 + 0.30 * _moonDot) * _driftTone;

                        vec3 _snowCol = diffuseColor.rgb * _elevShade;
                        vec3 _moonHi = vec3(0.74, 0.87, 0.98);
                        float _crestHi = smoothstep(0.52, 0.96, _moonDot) * (0.12 + 0.36 * _ridgeT + 0.32 * _slopeT);
                        _snowCol = mix(_snowCol, _moonHi, _crestHi * 0.34);
                        diffuseColor.rgb = mix(diffuseColor.rgb, _snowCol, _wn);
                    }

                    // Снежный день: объёмный зимний рельеф с прохладными голубыми тенями и светлыми гребнями
                    // (убирает «плоский белый лист», сохраняя чистый морозный дневной свет)
                    float _wd = uWinterMix * (1.0 - uNightMix);
                    if (_wd > 0.001 && vShoreY > 0.02) {
                        vec3 _nBase = normalize(vShoreWorldNormal);
                        float _ridgeT = smoothstep(0.15, 1.85, vShoreY);
                        float _slopeT = 1.0 - clamp(_nBase.y, 0.0, 1.0);
                        float _camD = length(cameraPosition - vShoreWorldPos);
                        float _texFade = smoothstep(680.0, 55.0, _camD);
                        vec2 _wp = vShoreWorldPos.xz;

                        float _eps = mix(0.42, 2.20, smoothstep(45.0, 420.0, _camD));
                        float _mC = _macroReliefH(_wp);
                        float _dC = _snowDriftH(_wp);
                        float _hC = _dC * 0.56 + _mC * 0.44;
                        float _hX = _snowDriftH(_wp + vec2(_eps, 0.0)) * 0.56 + _macroReliefH(_wp + vec2(_eps, 0.0)) * 0.44;
                        float _hZ = _snowDriftH(_wp + vec2(0.0, _eps)) * 0.56 + _macroReliefH(_wp + vec2(0.0, _eps)) * 0.44;
                        float _driftAmp = mix(2.65, 1.35, _slopeT) * (0.50 + 0.50 * _texFade);
                        vec3 _nDaySnow = normalize(_nBase + vec3((_hC - _hX) * _driftAmp, 0.0, (_hC - _hZ) * _driftAmp));

                        vec3 _sunDir = normalize(vec3(0.60, 0.40, 0.42));
                        float _sunDot = clamp(dot(_nDaySnow, _sunDir), 0.0, 1.0);

                        // Сдержанный серебристый альбедо снега даёт запас яркости под дневным солнцем,
                        // чтобы перемёты, ложбины и хребты читались так же объёмно, как ночью
                        vec3 _baseDaySnow = diffuseColor.rgb * vec3(0.70, 0.78, 0.88);
                        vec3 _shadowTint = vec3(0.45, 0.60, 0.78);
                        vec3 _sunCrest = vec3(0.97, 0.99, 1.0);

                        float _shadeF = mix(0.76, 1.16, _ridgeT) * mix(0.84, 1.16, _mC) * (0.72 + 0.46 * _sunDot);
                        vec3 _daySnowCol = _baseDaySnow * _shadeF;
                        float _inShadow = (1.0 - smoothstep(0.24, 0.70, _sunDot)) * (0.48 + 0.34 * _slopeT + 0.30 * (1.0 - _mC));
                        _daySnowCol = mix(_daySnowCol, _shadowTint, clamp(_inShadow * 0.62, 0.0, 0.62));
                        float _crestGlow = smoothstep(0.54, 0.94, _sunDot) * (0.24 + 0.44 * _ridgeT + 0.32 * _slopeT);
                        _daySnowCol = mix(_daySnowCol, _sunCrest, clamp(_crestGlow * 0.52, 0.0, 0.52));

                        diffuseColor.rgb = mix(diffuseColor.rgb, _daySnowCol, _wd);
                    }

                    // Летний день: чистый стилизованный 3D-макет с едва заметной живой фактурой
                    // (как в Зима-Ночь, но деликатно и в чистой природной зелёной палитре без серой «грязи»)
                    float _sd = (1.0 - uWinterMix) * (1.0 - uNightMix);
                    if (_sd > 0.001 && vShoreY > 0.02) {
                        vec3 _nBase = normalize(vShoreWorldNormal);
                        float _ridgeT = smoothstep(0.22, 2.00, vShoreY);
                        float _slopeT = 1.0 - clamp(_nBase.y, 0.0, 1.0);
                        float _camD = length(cameraPosition - vShoreWorldPos);
                        // Деликатная живая фактура работает и на обзоре (как в Зима-Ночь), плавно затухая к горизонту
                        float _texFade = smoothstep(480.0, 45.0, _camD);
                        vec2 _wp = vShoreWorldPos.xz;

                        float _eps = mix(0.36, 1.40, smoothstep(40.0, 340.0, _camD));
                        float _mC = _macroReliefH(_wp * 0.78);
                        float _dC = _snowDriftH(_wp);
                        float _hC = _dC * 0.65 + _mC * 0.35;
                        float _hX = _snowDriftH(_wp + vec2(_eps, 0.0)) * 0.65 + _macroReliefH((_wp + vec2(_eps, 0.0)) * 0.78) * 0.35;
                        float _hZ = _snowDriftH(_wp + vec2(0.0, _eps)) * 0.65 + _macroReliefH((_wp + vec2(0.0, _eps)) * 0.78) * 0.35;

                        float _reliefAmp = mix(1.42, 0.72, _slopeT) * _texFade;
                        vec3 _nSum = normalize(_nBase + vec3((_hC - _hX) * _reliefAmp, 0.0, (_hC - _hZ) * _reliefAmp));

                        vec3 _sunDir = normalize(vec3(0.54, 0.56, 0.44));
                        float _sunDot = clamp(dot(_nSum, _sunDir), 0.0, 1.0);

                        // Чистая природная палитра без серых пятен: свежая долина -> сочная тайга -> глубокие хвойные хребты
                        vec3 _freshValley = vec3(0.24, 0.46, 0.22);
                        vec3 _richTaiga   = vec3(0.11, 0.32, 0.17);
                        vec3 _deepRidge   = vec3(0.075, 0.245, 0.140);

                        float _macroSoft = smoothstep(0.24, 0.78, _mC);
                        vec3 _sumCol = mix(diffuseColor.rgb * 0.92, _richTaiga, 0.32);
                        _sumCol = mix(_sumCol, _freshValley, _macroSoft * (1.0 - _ridgeT * 0.85) * 0.36);
                        _sumCol = mix(_sumCol, _deepRidge, clamp(_ridgeT * 0.58 + (1.0 - _macroSoft) * 0.24, 0.0, 0.68));

                        // Мягкая светотень сопок + едва заметная живая зернистость/фактура по поверхности
                        float _realSlopeShade = clamp(dot(_nBase, _sunDir), 0.0, 1.0);
                        float _slopeShadow = (1.0 - smoothstep(0.28, 0.72, _realSlopeShade)) * smoothstep(0.03, 0.26, _slopeT);
                        float _microTone = mix(0.935, 1.065, _dC) * mix(0.96, 1.04, _mC);
                        float _hillShade = mix(0.80, 1.20, _sunDot) * mix(1.0, _microTone, 0.45 + 0.55 * _texFade);
                        _sumCol *= _hillShade;
                        _sumCol = mix(_sumCol, vec3(0.055, 0.175, 0.125), clamp(_slopeShadow * 0.44, 0.0, 0.44));

                        diffuseColor.rgb = mix(diffuseColor.rgb, _sumCol, _sd);
                    }

                    vec3 seaMatchDay = mix(vec3(0.068, 0.305, 0.455), vec3(0.090, 0.335, 0.480), uWinterMix);
                    vec3 seaMatchNight = vec3(0.016, 0.078, 0.160);
                    vec3 seaMatchCol = mix(seaMatchDay, seaMatchNight, uNightMix);
                    float subBlend = 1.0 - smoothstep(-0.025, 0.022, vShoreY);
                    diffuseColor.rgb = mix(diffuseColor.rgb, seaMatchCol, subBlend);
                }`
            );
    };
    return mat;
}

function buildSakhalinIsland() {
    const width = ISLAND_AABB.maxX - ISLAND_AABB.minX;
    const depth = ISLAND_AABB.maxZ - ISLAND_AABB.minZ;
    const centerX = (ISLAND_AABB.minX + ISLAND_AABB.maxX) * 0.5;
    const centerZ = (ISLAND_AABB.minZ + ISLAND_AABB.maxZ) * 0.5;

    const segX = 140;
    const segZ = 310;
    const cols = segX + 1;
    const rows = segZ + 1;

    const geo = new THREE.PlaneGeometry(width, depth, segX, segZ);
    geo.rotateX(-Math.PI / 2);
    geo.translate(centerX, 0, centerZ);

    const posAttr = geo.attributes.position;
    const count = posAttr.count;
    let heights = new Float32Array(count);

    for (let i = 0; i < count; i++) {
        heights[i] = getSakhalinElevation(posAttr.getX(i), posAttr.getZ(i));
    }

    let nextHeights = new Float32Array(count);
    for (let pass = 0; pass < 2; pass++) {
        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                const idx = r * cols + c;
                if (r === 0 || r === rows - 1 || c === 0 || c === cols - 1) {
                    nextHeights[idx] = heights[idx];
                    continue;
                }
                const sum =
                    heights[idx] * 4 +
                    heights[idx - 1] * 2 + heights[idx + 1] * 2 +
                    heights[idx - cols] * 2 + heights[idx + cols] * 2 +
                    heights[idx - cols - 1] + heights[idx - cols + 1] +
                    heights[idx + cols - 1] + heights[idx + cols + 1];
                nextHeights[idx] = sum / 16;
            }
        }
        const swap = heights;
        heights = nextHeights;
        nextHeights = swap;
    }

    // Применяем правки рельефа из Blender до расчёта летних/зимних цветов и нормалей
    if (typeof BLENDER_ISLAND_PATCH_DATA !== 'undefined' && BLENDER_ISLAND_PATCH_DATA.length) {
        for (let p = 0; p < BLENDER_ISLAND_PATCH_DATA.length; p += 4) {
            const vi = BLENDER_ISLAND_PATCH_DATA[p];
            if (vi >= 0 && vi < count) {
                posAttr.setX(vi, BLENDER_ISLAND_PATCH_DATA[p + 1]);
                posAttr.setZ(vi, BLENDER_ISLAND_PATCH_DATA[p + 3]);
                heights[vi] = BLENDER_ISLAND_PATCH_DATA[p + 2];
            }
        }
    }

    // Сохраняем актуальную сетку высот для точной посадки объектов, тайги и трубопроводов
    window.__sakhalinHeightGrid = {
        heights,
        cols,
        rows,
        segX,
        segZ,
        minX: ISLAND_AABB.minX,
        minZ: ISLAND_AABB.minZ,
        width,
        depth
    };

    islandSummerColors = new Float32Array(count * 3);
    islandWinterColors = new Float32Array(count * 3);
    const activeColors = new Float32Array(count * 3);

    const colDeepShelf = new THREE.Color(0x082f49);
    const colSand = new THREE.Color(0xcbb88d);
    const colValleyGreen = new THREE.Color(0x3d7d47);
    const colForestGreen = new THREE.Color(0x235834);
    const colHighTaiga = new THREE.Color(0x1b452a);
    const colRock = new THREE.Color(0x1e4f30);
    const colSnowPeak = new THREE.Color(0x265c39);

    const colWinterShelf = new THREE.Color(0x0e4766);
    const colWinterShore = new THREE.Color(0xbfd8ec);
    const colWinterSnow = new THREE.Color(0xe6f1fa);
    const colWinterHigh = new THREE.Color(0xf8fbff);

    const tempSummer = new THREE.Color();
    const tempWinter = new THREE.Color();

    for (let i = 0; i < count; i++) {
        const h = heights[i];
        // Естественная высота без искусственного подводного обрыва (* 3.0) —
        // подводная часть отсекается и растворяется попиксельно в шейдере берега
        posAttr.setY(i, h);

        if (h < 0.02) {
            tempSummer.copy(colSand);
            tempWinter.copy(colWinterShore);
        } else if (h < 0.28) {
            const t = Math.max(0, (h - 0.02) / 0.26);
            tempSummer.lerpColors(colSand, colValleyGreen, t);
            tempWinter.lerpColors(colWinterShore, colWinterSnow, t);
        } else if (h < 1.35) {
            const t = (h - 0.24) / 1.11;
            tempSummer.lerpColors(colValleyGreen, colForestGreen, t);
            tempWinter.lerpColors(colWinterShore, colWinterSnow, t);
        } else if (h < 2.30) {
            const t = (h - 1.35) / 0.95;
            tempSummer.lerpColors(colForestGreen, colHighTaiga, t);
            tempWinter.lerpColors(colWinterSnow, colWinterHigh, t);
        } else if (h < 2.95) {
            const t = (h - 2.30) / 0.65;
            tempSummer.lerpColors(colHighTaiga, colRock, t);
            tempWinter.copy(colWinterHigh);
        } else {
            const t = Math.min(1, (h - 2.95) / 0.65);
            tempSummer.lerpColors(colRock, colSnowPeak, t);
            tempWinter.copy(colWinterHigh);
        }

        const idx3 = i * 3;
        islandSummerColors[idx3] = tempSummer.r;
        islandSummerColors[idx3 + 1] = tempSummer.g;
        islandSummerColors[idx3 + 2] = tempSummer.b;

        islandWinterColors[idx3] = tempWinter.r;
        islandWinterColors[idx3 + 1] = tempWinter.g;
        islandWinterColors[idx3 + 2] = tempWinter.b;

        activeColors[idx3] = tempSummer.r;
        activeColors[idx3 + 1] = tempSummer.g;
        activeColors[idx3 + 2] = tempSummer.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(activeColors, 3));
    geo.computeVertexNormals();

    const islandMat = applySmoothShorelineShader(new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.88,
        metalness: 0.02
    }));

    islandMesh = new THREE.Mesh(geo, islandMat);
    islandMesh.receiveShadow = true;
    islandMesh.castShadow = true;
    scene.add(islandMesh);
}

const _arcticWhite = new THREE.Color(0xffffff);
const _arcticSakhalinNight = new THREE.Color(0x9bb2c8);
const _arcticMainlandNight = new THREE.Color(0x627a92);
const _arcticIslandTarget = new THREE.Color();
const _arcticSeaIceDay = new THREE.Color(0x5aa3d6);
const _arcticSeaIceNight = new THREE.Color(0x7bb7da);
let _lastArcticMixKey = -1;

function updateArcticNightPalette(force) {
    const wRaw = (typeof winterMix === 'number') ? winterMix : (isWinterMode ? 1.0 : 0.0);
    const nRaw = (typeof nightMix === 'number') ? nightMix : (isNightMode ? 1.0 : 0.0);
    const wEase = wRaw * wRaw * (3.0 - 2.0 * wRaw);
    const nEase = nRaw * nRaw * (3.0 - 2.0 * nRaw);
    const wn = wEase * nEase;
    const mlRaw = (typeof mainlandFade !== 'undefined' && sakhalin1Built) ? mainlandFade.alpha : 0.0;
    const mlVis = mlRaw * mlRaw * (3.0 - 2.0 * mlRaw);
    const key = Math.round(wn * 200) + Math.round(mlVis * 50) * 1000 + (sakhalin1Built ? 100000 : 0);
    if (!force && key === _lastArcticMixKey) return;
    _lastArcticMixKey = key;

    // Благородная бархатная матовость снега (0.76 вместо «пластилинового» глянца)
    const landRough = 0.88 - wn * 0.12;
    const landMetal = 0.02 + wn * 0.015;

    if (islandMesh && islandMesh.material && islandMesh.material.color) {
        // В S2/S3 Сахалин остаётся лунно-серебристым, а в общей картине S1/СХВ плавно принимает единый тон с ДВ
        _arcticIslandTarget.copy(_arcticSakhalinNight).lerp(_arcticMainlandNight, mlVis);
        islandMesh.material.color.copy(_arcticWhite).lerp(_arcticIslandTarget, wn);
        islandMesh.material.roughness = landRough;
        islandMesh.material.metalness = landMetal;
    }
    if (typeof s1MainlandMesh !== 'undefined' && s1MainlandMesh && s1MainlandMesh.material && s1MainlandMesh.material.color) {
        s1MainlandMesh.material.color.copy(_arcticWhite).lerp(_arcticMainlandNight, wn);
        s1MainlandMesh.material.roughness = landRough;
        s1MainlandMesh.material.metalness = landMetal;
    }
    if (seaIceMesh && seaIceMesh.material && seaIceMesh.material.color) {
        seaIceMesh.material.color.copy(_arcticSeaIceDay).lerp(_arcticSeaIceNight, wn);
        seaIceMesh.material.roughness = 0.56 - wn * 0.22;
        seaIceMesh.material.metalness = 0.02 + wn * 0.06;
    }
    if (typeof s1SeaIceDayMesh !== 'undefined' && s1SeaIceDayMesh && s1SeaIceDayMesh.material && s1SeaIceDayMesh.material.color) {
        s1SeaIceDayMesh.material.color.copy(_arcticSeaIceDay);
        s1SeaIceDayMesh.material.roughness = 0.56;
        s1SeaIceDayMesh.material.metalness = 0.02;
    }
    if (typeof s1SeaIceMesh !== 'undefined' && s1SeaIceMesh && s1SeaIceMesh.material && s1SeaIceMesh.material.color) {
        s1SeaIceMesh.material.color.copy(_arcticWhite).lerp(_arcticSeaIceNight, wn);
        s1SeaIceMesh.material.roughness = 0.44 - wn * 0.10;
        s1SeaIceMesh.material.metalness = 0.03 + wn * 0.05;
    }
}

function applyWinterTerrainBlend(mix) {
    terrainShoreUniforms.uWinterMix.value = mix;
    if (islandMesh && islandSummerColors && islandWinterColors) {
        const colAttr = islandMesh.geometry.attributes.color;
        const arr = colAttr.array;
        const inv = 1 - mix;
        for (let i = 0; i < arr.length; i++) {
            arr[i] = islandSummerColors[i] * inv + islandWinterColors[i] * mix;
        }
        colAttr.needsUpdate = true;
    }
    if (taigaMesh && taigaMesh.material) {
        taigaMesh.material.color.lerpColors(_summerTaigaTint, _winterTaigaTint, mix);
        updateTaigaPointsTint();
    }
    updateSakhalin1CloudsColor();
    const s1IceAlpha = (typeof mainlandFade !== 'undefined' && sakhalin1Built) ? mainlandFade.alpha : 0.0;
    const nEaseUnified = (typeof nightMix === 'number') ? (nightMix * nightMix * (3.0 - 2.0 * nightMix)) : 0.0;
    if (seaIceMesh) {
        const s2Alpha = Math.max(0, 1.0 - s1IceAlpha);
        // В режиме Зима + Ночь единый Восточно-Сахалинский пояс остаётся видимым во всех 4 проектах (S2, S3, S1, СХВ)
        const unifiedAlpha = Math.max(s2Alpha, nEaseUnified);
        seaIceMesh.visible = mix > 0.02 && unifiedAlpha > 0.02;
        seaIceMesh.material.opacity = Math.min(1.0, mix) * unifiedAlpha;
    }
    for (let i = 0; i < moneronWinterMats.length; i++) {
        const entry = moneronWinterMats[i];
        entry.mat.color.copy(entry.orig).lerp(_moneronSnowColor, mix);
    }
    if (sakhalin1Built && s1MainlandMesh && s1SummerColors && s1WinterColors) {
        const s1Attr = s1MainlandMesh.geometry.attributes.color;
        const s1Arr = s1Attr.array;
        const inv = 1 - mix;
        for (let i = 0; i < s1Arr.length; i++) {
            s1Arr[i] = s1SummerColors[i] * inv + s1WinterColors[i] * mix;
        }
        s1Attr.needsUpdate = true;
        if (s1TaigaMesh && s1TaigaMesh.material) {
            s1TaigaMesh.material.color.lerpColors(_summerTaigaTint, _winterTaigaTint, mix);
        }
        const nEase = (typeof nightMix === 'number') ? (nightMix * nightMix * (3.0 - 2.0 * nightMix)) : 0.0;
        if (s1SeaIceMesh) {
            s1SeaIceMesh.visible = mix * nEase > 0.02 && s1IceAlpha > 0.02;
            s1SeaIceMesh.material.opacity = Math.min(1.0, mix) * s1IceAlpha * nEase;
        }
        if (typeof s1SeaIceDayMesh !== 'undefined' && s1SeaIceDayMesh) {
            const dEase = 1.0 - nEase;
            s1SeaIceDayMesh.visible = mix * dEase > 0.02 && s1IceAlpha > 0.02;
            s1SeaIceDayMesh.material.opacity = Math.min(1.0, mix) * s1IceAlpha * dEase;
        }
        updateNeighborLandsColor();
        updateSakhalin1CloudsColor();
        updateFarEastBackdropColor();
    }
    updateArcticNightPalette(true);
}

let seaIceObstacles = [];

function createBeveledFloeGeometry(sides, topR, botR, height, bevelH, cornerR, jitterSeed) {
    const N = sides || 6;
    const hHalf = (height || 0.155) * 0.5;
    const bH = Math.min(bevelH || 0.050, hHalf * 0.85);
    const cFrac = Math.min(0.32, Math.max(0.14, cornerR || 0.24));
    const cornerSegs = 2;

    // 1. Строим природный слегка асимметричный выпуклый N-угольник (единый стиль с припаем Вороного)
    let jSeed = (jitterSeed !== undefined ? jitterSeed : 1337) >>> 0;
    function jRand() {
        jSeed = (jSeed * 1664525 + 1013904223) >>> 0;
        return jSeed / 4294967296;
    }

    const baseVerts = [];
    const stepA = (Math.PI * 2) / N;
    for (let k = 0; k < N; k++) {
        const ang = k * stepA + (jRand() - 0.5) * stepA * 0.26;
        const rad = 0.84 + jRand() * 0.30;
        baseVerts.push([Math.cos(ang) * rad, Math.sin(ang) * rad]);
    }

    // Центрируем контур в (0, 0) и нормализуем средний радиус к 1.0
    let cx = 0, cz = 0;
    for (let k = 0; k < N; k++) { cx += baseVerts[k][0]; cz += baseVerts[k][1]; }
    cx /= N; cz /= N;
    let avgR = 0;
    for (let k = 0; k < N; k++) {
        baseVerts[k][0] -= cx;
        baseVerts[k][1] -= cz;
        avgR += Math.hypot(baseVerts[k][0], baseVerts[k][1]);
    }
    avgR = (avgR / N) || 1.0;
    for (let k = 0; k < N; k++) {
        baseVerts[k][0] /= avgR;
        baseVerts[k][1] /= avgR;
    }

    // Скругляем углы квадратичной кривой Безье (как в припае Татарского пролива)
    const ringPts = [];
    const ringNrm = [];
    for (let i = 0; i < N; i++) {
        const pPrev = baseVerts[(i - 1 + N) % N];
        const pCurr = baseVerts[i];
        const pNext = baseVerts[(i + 1) % N];

        const v1x = pPrev[0] - pCurr[0], v1z = pPrev[1] - pCurr[1];
        const v2x = pNext[0] - pCurr[0], v2z = pNext[1] - pCurr[1];
        const l1 = Math.hypot(v1x, v1z) || 1e-5;
        const l2 = Math.hypot(v2x, v2z) || 1e-5;
        const d = Math.min(l1, l2) * cFrac;

        const aX = pCurr[0] + (v1x / l1) * d;
        const aZ = pCurr[1] + (v1z / l1) * d;
        const bX = pCurr[0] + (v2x / l2) * d;
        const bZ = pCurr[1] + (v2z / l2) * d;

        let n1x = -(pCurr[1] - pPrev[1]), n1z = (pCurr[0] - pPrev[0]);
        const nl1 = Math.hypot(n1x, n1z) || 1;
        n1x /= nl1; n1z /= nl1;
        if (n1x * pCurr[0] + n1z * pCurr[1] < 0) { n1x = -n1x; n1z = -n1z; }

        let n2x = -(pNext[1] - pCurr[1]), n2z = (pNext[0] - pCurr[0]);
        const nl2 = Math.hypot(n2x, n2z) || 1;
        n2x /= nl2; n2z /= nl2;
        if (n2x * pCurr[0] + n2z * pCurr[1] < 0) { n2x = -n2x; n2z = -n2z; }

        for (let s = 0; s <= cornerSegs; s++) {
            const t = s / cornerSegs;
            const omt = 1 - t;
            const qx = omt * omt * aX + 2 * omt * t * pCurr[0] + t * t * bX;
            const qz = omt * omt * aZ + 2 * omt * t * pCurr[1] + t * t * bZ;
            let nx = n1x * omt + n2x * t;
            let nz = n1z * omt + n2z * t;
            const nl = Math.hypot(nx, nz) || 1;
            ringPts.push([qx, qz]);
            ringNrm.push([nx / nl, nz / nl]);
        }
    }

    // Убеждаемся, что контур ориентирован по часовой стрелке в (X, Z) (area2 > 0), чтобы верхняя крышка (0 -> next -> curr) смотрела в +Y
    let area2 = 0;
    const M = ringPts.length;
    for (let i = 0; i < M; i++) {
        const a = ringPts[i];
        const b = ringPts[(i + 1) % M];
        area2 += (a[0] * b[1] - b[0] * a[1]);
    }
    if (area2 < 0) {
        ringPts.reverse();
        ringNrm.reverse();
    }

    // 2. Вертикальные кольца профиля (радиус-масштаб, высота Y, наклон нормали theta от +Y)
    const topFlatR = Math.max(0.15, topR - bH * 1.15);
    const botFlatR = Math.max(0.15, botR - bH * 0.9);
    const profile = [
        { r: topFlatR,                           y:  hHalf,             ny: 1.0,   nr: 0.0   },
        { r: topFlatR + bH * 1.15 * 0.48,        y:  hHalf - bH * 0.14, ny: 0.866, nr: 0.500 },
        { r: topFlatR + bH * 1.15 * 0.86,        y:  hHalf - bH * 0.50, ny: 0.500, nr: 0.866 },
        { r: topR,                               y:  hHalf - bH,        ny: 0.08,  nr: 0.997 },
        { r: botR,                               y: -hHalf + bH * 0.7,  ny: -0.15, nr: 0.989 },
        { r: botFlatR,                           y: -hHalf,             ny: -1.0,  nr: 0.0   }
    ];

    const positions = [];
    const normals = [];
    const indices = [];

    // Верхний центр (индекс 0)
    positions.push(0, hHalf, 0);
    normals.push(0, 1, 0);

    // Кольца профиля
    const ringStart = 1;
    for (let p = 0; p < profile.length; p++) {
        const pr = profile[p];
        for (let m = 0; m < M; m++) {
            const pt = ringPts[m];
            const nm = ringNrm[m];
            positions.push(pt[0] * pr.r, pr.y, pt[1] * pr.r);
            normals.push(nm[0] * pr.nr, pr.ny, nm[1] * pr.nr);
        }
    }

    // Нижний центр
    const botCenterIdx = ringStart + profile.length * M;
    positions.push(0, -hHalf, 0);
    normals.push(0, -1, 0);

    // Верхняя крышка
    for (let m = 0; m < M; m++) {
        const mNext = (m + 1) % M;
        indices.push(0, ringStart + mNext, ringStart + m);
    }

    // Боковые ленты между кольцами профиля
    for (let p = 0; p < profile.length - 1; p++) {
        const r0 = ringStart + p * M;
        const r1 = ringStart + (p + 1) * M;
        for (let m = 0; m < M; m++) {
            const mNext = (m + 1) % M;
            const a = r0 + m;
            const b = r0 + mNext;
            const c = r1 + m;
            const d = r1 + mNext;
            indices.push(a, b, d);
            indices.push(a, d, c);
        }
    }

    // Нижняя крышка
    const lastRing = ringStart + (profile.length - 1) * M;
    for (let m = 0; m < M; m++) {
        const mNext = (m + 1) % M;
        indices.push(botCenterIdx, lastRing + m, lastRing + mNext);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geo.setIndex(indices);
    return geo;
}

function isFloeClearOfSakhalin(fx, fz, radius) {
    const pad = radius + 0.85;
    if (isPointInPolygon(fx, fz, SAKHALIN_OUTLINE)) return false;
    if (distanceToShoreline(fx, fz, SAKHALIN_OUTLINE) < pad) return false;
    if (typeof getSakhalinElevation === 'function') {
        if (getSakhalinElevation(fx, fz) > -0.18) return false;
        const checkR = radius + 0.55;
        for (let k = 0; k < 8; k++) {
            const a = k * (Math.PI * 0.25);
            const px = fx + Math.cos(a) * checkR;
            const pz = fz + Math.sin(a) * checkR;
            if (isPointInPolygon(px, pz, SAKHALIN_OUTLINE)) return false;
            if (getSakhalinElevation(px, pz) > -0.10) return false;
        }
    }
    return true;
}

function buildSeaIceFloes() {
    // Единый Восточно-Сахалинский пояс льда (работает синхронно в S2, S3, S1 и СХВ в режиме Зима + Ночь)
    const floeCount = 96;
    const iceGeo = createBeveledFloeGeometry(6, 0.98, 1.08, 0.155, 0.050, 0.24, 4177);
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

    seaIceMesh = new THREE.InstancedMesh(iceGeo, iceMat, floeCount);
    seaIceMesh.visible = false;
    seaIceFloes = [];

    const obstacleSpecs = [
        { lon: 143.62, lat: 53.02, r: 3.6 }, // ПА-Б
        { lon: 143.65, lat: 52.71, r: 3.5 }, // ПА-А «Моликпак»
        { lon: 143.78, lat: 51.68, r: 3.6 }, // ЛУН-А
        { lon: 143.92, lat: 52.44, r: 4.0 }, // Беркут (S1)
        { lon: 143.56, lat: 52.32, r: 3.5 }, // Орлан (S1)
        { lon: 144.63, lat: 48.50, r: 4.8 }, // о. Тюлений (широкий обход)
        { lon: 143.15, lat: 46.54, r: 3.4 }, // ТОН
        { lon: 143.43, lat: 46.01, r: 3.2 }  // Маяк Анива
    ];
    seaIceObstacles = obstacleSpecs.map(o => {
        const [ox, oz] = lonLatToXZ(o.lon, o.lat);
        return { x: ox, z: oz, r: o.r };
    });

    let seed = 918273;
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

    // Плавная дуга внутренней кромки Восточно-Сахалинского течения:
    // аккуратно огибает «ручку» (п-ов Терпения + о. Тюлений) снаружи и плавно спускается на южный «хвост» (Южно-Сахалинск / Корсаков)
    function getEastInnerLon(lat) {
        if (lat >= 50.2) {
            const t = Math.min(1, (lat - 50.2) / 4.2);
            return 143.78 - t * 0.48; // 143.78 -> 143.30 к п-ову Шмидта
        }
        if (lat >= 48.55) {
            // Плавный выход наружу вокруг полуострова Терпения («ручки»)
            const t = (50.2 - lat) / (50.2 - 48.55); // 0 у 50.2 -> 1 у кончика ручки 48.55
            const s = t * t * (3 - 2 * t);
            return 143.78 + s * 1.24; // 143.78 -> 145.02 (строго восточнее ручки и о. Тюлений)
        }
        if (lat >= 47.45) {
            // После огибания о. Тюлений поток плавно сворачивает к восточному берегу южного «хвоста»
            const t = (48.55 - lat) / (48.55 - 47.45);
            const s = t * t * (3 - 2 * t);
            return 145.02 - s * 1.62; // 145.02 -> 143.40 (выход к Долинску / Южно-Сахалинску)
        }
        // Аккуратное падение вдоль восточной стороны «хвоста» (Южно-Сахалинск -> восточнее Корсакова -> мыс Анива)
        const t = Math.min(1, (47.45 - lat) / (47.45 - 46.08));
        return 143.40 + t * 0.28; // 143.40 -> 143.68 (строго восточнее Тонино-Анивского п-ова)
    }

    let placed = 0;
    let dayVisibleCount = 0;
    let attempts = 0;
    const [anivaMaxX, anivaMinZ] = lonLatToXZ(143.52, 47.02);
    const [, laPerouseMaxZ] = lonLatToXZ(143.55, 46.06);

    while (placed < floeCount && attempts < 28000) {
        attempts++;
        // Плотность плавно выше на севере и убывает к южному хвосту
        const latNorm = Math.pow(nextRand(), 0.78);
        const lat = 46.08 + latNorm * 8.32; // 46.08 .. 54.40

        // Ослабляем плотность на самом южном кончике хвоста и на широте залива Терпения
        if (lat < 46.55 && nextRand() < 0.45) continue;

        const innerLon = getEastInnerLon(lat);
        const wave = Math.sin(lat * 1.22) * 0.38 + Math.cos(lat * 2.45) * 0.20;
        const isOuterTail = nextRand() < 0.10;

        // Компактная полоса вдоль Охи и восточного берега (как на снимке NASA — без лишнего льда далеко в океане!)
        let beltWidth;
        if (lat >= 50.0) {
            beltWidth = 1.35 + 1.25 * ((lat - 50.0) / 4.4);
        } else if (lat >= 48.1) {
            beltWidth = 1.40 + 0.35 * ((lat - 48.1) / 1.9);
        } else {
            beltWidth = 0.65 + 0.95 * ((lat - 46.08) / 2.02);
        }
        const totalSpan = Math.max(0.55, beltWidth + wave + (isOuterTail ? 0.65 : 0.0));
        const lonOffset = Math.pow(nextRand(), isOuterTail ? 1.25 : 1.78) * totalSpan;
        const lon = innerLon + lonOffset;

        // Жёсткий барьер: не залезаем в карман залива Терпения (рядом с «ручкой» в центре)
        if (lat > 47.92 && lat < 49.55 && lon < innerLon + 0.05) continue;

        const [fx, fz] = lonLatToXZ(lon, lat);

        // Залив Анива (Пригородное / Корсаков) и пролив Лаперуза ниже мыса Анива держим полностью чистыми
        if (fz > anivaMinZ && fx < anivaMaxX) continue;
        if (fz > laPerouseMaxZ) continue;

        const shoreProx = Math.max(0, 1.0 - lonOffset / Math.max(0.6, totalSpan));
        // Крупные выразительные природные льдины (не мелкие «прыщики»), мягко уменьшающиеся к внешней кромке и к хвосту
        const southTaper = lat < 47.4 ? (0.72 + 0.28 * ((lat - 46.08) / 1.32)) : 1.0;
        const localSize = ((isOuterTail ? 0.62 : 0.80) + 0.58 * (0.55 * shoreProx + 0.45 * latNorm)) * southTaper;
        const sizeBase = (0.98 + nextRand() * 0.92) * localSize;
        const sx = sizeBase * (0.78 + nextRand() * 0.46);
        const sz = sizeBase * (0.78 + nextRand() * 0.46);
        const approxRad = Math.max(sx, sz) * 1.06;

        // Проверка дистанции от берега Сахалина (для «ручки» чуть больший зазор, чтобы аккуратно огибать)
        const extraHandlePad = (lat > 48.15 && lat < 49.55) ? 1.85 : 0.0;
        const shoreDist = distanceToShoreline(fx, fz, SAKHALIN_OUTLINE);
        if (shoreDist < approxRad + 0.85 + extraHandlePad) continue;
        const maxAllowedDist = (lat > 50.0 ? 22.0 : 23.0) + nextRand() * 7.5;
        if (shoreDist > maxAllowedDist) continue;
        if (!isFloeClearOfSakhalin(fx, fz, approxRad)) continue;

        let hitsObs = false;
        for (let k = 0; k < seaIceObstacles.length; k++) {
            const ob = seaIceObstacles[k];
            if (Math.hypot(fx - ob.x, fz - ob.z) < ob.r + approxRad + 0.45) {
                hitsObs = true;
                break;
            }
        }
        if (hitsObs) continue;

        // Просторные естественные зазоры — убираем «сыпь» и перекрытия
        let overlaps = false;
        for (let k = 0; k < seaIceFloes.length; k++) {
            const o = seaIceFloes[k];
            const minD = (approxRad + o.rad) * 1.24 + 0.75;
            const dx = fx - o.x;
            const dz = fz - o.z;
            if (dx * dx + dz * dz < minD * minD) {
                overlaps = true;
                break;
            }
        }
        if (overlaps) continue;

        const wantDayVisible = dayVisibleCount < 42 && !isOuterTail && nextRand() < 0.45;
        if (wantDayVisible) dayVisibleCount++;

        const yLayer = 0.088 + (placed % 4) * 0.003;
        const isDrifter = isOuterTail || shoreProx < 0.58 || nextRand() < 0.35;

        const floe = {
            baseX: fx,
            baseZ: fz,
            x: fx,
            z: fz,
            yBase: yLayer,
            rad: approxRad,
            driftSpeed: 0.22 + nextRand() * 0.16,
            isDrifter: isDrifter,
            driftAmpX: isDrifter ? (0.45 + nextRand() * 0.65) : (0.10 + nextRand() * 0.08),
            driftAmpZ: isDrifter ? (0.65 + nextRand() * 0.95) : (0.10 + nextRand() * 0.08),
            driftRate: isDrifter ? (0.11 + nextRand() * 0.09) : (0.30 + nextRand() * 0.16),
            rotY: nextRand() * Math.PI * 2,
            rotSpeed: 0,
            scaleX: sx,
            scaleZ: sz,
            phase: nextRand() * Math.PI * 2,
            nightOnly: !wantDayVisible
        };
        seaIceFloes.push(floe);

        _iceDummy.position.set(floe.x, floe.yBase, floe.z);
        _iceDummy.rotation.set(0, floe.rotY, 0);
        _iceDummy.scale.set(floe.scaleX, 1, floe.scaleZ);
        _iceDummy.updateMatrix();
        seaIceMesh.setMatrixAt(placed, _iceDummy.matrix);
        seaIceMesh.setColorAt(placed, icePalette[placed % icePalette.length]);
        placed++;
    }

    seaIceMesh.count = placed;
    seaIceMesh.instanceMatrix.needsUpdate = true;
    if (seaIceMesh.instanceColor) seaIceMesh.instanceColor.needsUpdate = true;
    scene.add(seaIceMesh);
}

function toggleWinterMode() {
    isWinterMode = !isWinterMode;
    applyWinterTerrainBlend(isWinterMode ? 1.0 : 0.0);

    const dText = document.getElementById('desktop-winter-text');
    const mBtn = document.getElementById('btn-mobile-winter');
    const en = (typeof isEn === 'function' && isEn());
    if (dText) dText.textContent = isWinterMode ? (en ? 'Season: Winter' : 'Сезон: Зима') : (en ? 'Season: Summer' : 'Сезон: Лето');
    if (mBtn) {
        mBtn.classList.toggle('text-sky-300', isWinterMode);
        mBtn.classList.toggle('border-sky-300/70', isWinterMode);
        mBtn.classList.toggle('bg-sky-500/20', isWinterMode);
        mBtn.classList.toggle('text-slate-300', !isWinterMode);
    }
    showToast(isWinterMode
        ? (en ? 'Winter season: snow & drifting sea ice' : 'Зимний сезон: снег и дрейфующий лёд')
        : (en ? 'Summer season: green Sakhalin taiga' : 'Летний сезон: зелёная тайга Сахалина'));
}

// =========================================================================
// БАТИМЕТРИЧЕСКАЯ КАРТА МЕЛКОВОДЬЯ (uShelfMap):
// Канал R — Сахалин (виден всегда), Канал G — Дальний Восток, Япония, Курилы, Китай/Корея, Сибирь
// =========================================================================
const SHELF_MAP_BOUNDS = { minX: -420, spanX: 840, minZ: -420, spanZ: 940, size: 512 };
let _shelfCanvasR = null;
let _shelfCanvasG = null;
let _shelfCanvasMerged = null;
let _shelfTexture = null;

function _ensureShelfCanvases() {
    if (_shelfTexture) return _shelfTexture;
    const sz = SHELF_MAP_BOUNDS.size;
    _shelfCanvasR = document.createElement('canvas');
    _shelfCanvasR.width = sz;
    _shelfCanvasR.height = sz;

    _shelfCanvasG = document.createElement('canvas');
    _shelfCanvasG.width = sz;
    _shelfCanvasG.height = sz;

    _shelfCanvasMerged = document.createElement('canvas');
    _shelfCanvasMerged.width = sz;
    _shelfCanvasMerged.height = sz;

    _shelfTexture = new THREE.CanvasTexture(_shelfCanvasMerged);
    _shelfTexture.wrapS = THREE.ClampToEdgeWrapping;
    _shelfTexture.wrapT = THREE.ClampToEdgeWrapping;
    _shelfTexture.minFilter = THREE.LinearFilter;
    _shelfTexture.magFilter = THREE.LinearFilter;
    _shelfTexture.generateMipmaps = false;
    return _shelfTexture;
}

function _rebuildMergedShelfTexture() {
    _ensureShelfCanvases();
    const sz = SHELF_MAP_BOUNDS.size;
    const ctx = _shelfCanvasMerged.getContext('2d');
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, sz, sz);
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(_shelfCanvasR, 0, 0);
    ctx.drawImage(_shelfCanvasG, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    _shelfTexture.needsUpdate = true;
}

// Добавляет полигоны (в мировых [x, z]) и/или круги ({ x, z, r }) в канал 'sakhalin' (R) или 'fareast' (G)
window.registerCoastalShelfShapes = function(channel, polygonsXZ, circlesXZ) {
    _ensureShelfCanvases();
    const isSakhalin = (channel === 'sakhalin');
    const targetCanvas = isSakhalin ? _shelfCanvasR : _shelfCanvasG;
    const colorStr = isSakhalin ? '#ff0000' : '#00ff00';
    const ctx = targetCanvas.getContext('2d');
    const { minX, spanX, minZ, spanZ, size } = SHELF_MAP_BOUNDS;

    function toCX(x) { return ((x - minX) / spanX) * size; }
    function toCY(z) { return ((z - minZ) / spanZ) * size; }

    function traceAll() {
        ctx.beginPath();
        if (polygonsXZ && polygonsXZ.length) {
            for (let p = 0; p < polygonsXZ.length; p++) {
                const poly = polygonsXZ[p];
                if (!poly || poly.length < 3) continue;
                ctx.moveTo(toCX(poly[0][0]), toCY(poly[0][1]));
                for (let i = 1; i < poly.length; i++) {
                    ctx.lineTo(toCX(poly[i][0]), toCY(poly[i][1]));
                }
                ctx.closePath();
            }
        }
        if (circlesXZ && circlesXZ.length) {
            for (let c = 0; c < circlesXZ.length; c++) {
                const cir = circlesXZ[c];
                const cx = toCX(cir.x);
                const cy = toCY(cir.z);
                const cr = Math.max(1.2, (cir.r / spanX) * size);
                ctx.moveTo(cx + cr, cy);
                ctx.arc(cx, cy, cr, 0, Math.PI * 2);
            }
        }
    }

    // 3 мягких прохода размытия создают естественный плавный градиент мелководья от берега в глубину океана
    const passes = [
        { blur: 20, alpha: 0.34 },
        { blur: 10, alpha: 0.46 },
        { blur: 3.5, alpha: 0.72 }
    ];
    ctx.save();
    ctx.fillStyle = colorStr;
    ctx.shadowColor = colorStr;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
    for (let k = 0; k < passes.length; k++) {
        ctx.shadowBlur = passes[k].blur;
        ctx.globalAlpha = passes[k].alpha;
        traceAll();
        ctx.fill();
    }
    ctx.restore();

    _rebuildMergedShelfTexture();
};

function buildRealisticOcean() {
    const shelfTex = _ensureShelfCanvases();
    if (typeof SAKHALIN_OUTLINE !== 'undefined' && SAKHALIN_OUTLINE && SAKHALIN_OUTLINE.length >= 3) {
        window.registerCoastalShelfShapes('sakhalin', [SAKHALIN_OUTLINE], null);
    }

    waterUniforms = {
        uTime: { value: 0 },
        uNightMix: terrainShoreUniforms.uNightMix,
        uSubseaMix: terrainShoreUniforms.uSubseaMix,
        uFarEastMix: { value: 0 },
        uFarEastShelfAlpha: { value: 0 },
        uShelfMap: { value: shelfTex },
        uSunDir: { value: new THREE.Vector3(0.58, 0.72, 0.38).normalize() },
        uFastWater: { value: 0.0 }
    };

    let _startEcoWater = false;
    try { _startEcoWater = (localStorage.getItem('sakhalin_gfx_quality') === 'low'); } catch (_) {}
    const waterSeg = _startEcoWater ? 56 : 96;
    const waterGeo = new THREE.PlaneGeometry(600, 600, waterSeg, waterSeg);
    const waterMat = new THREE.ShaderMaterial({
        uniforms: waterUniforms,
        transparent: false,
        depthWrite: true,
        vertexShader: `
            uniform float uTime;
            uniform float uSubseaMix;
            varying vec3 vWorldPos;
            varying float vWaveH;
            void main() {
                vec4 worldPosition = modelMatrix * vec4(position, 1.0);
                float w1 = sin(worldPosition.x * 0.055 + worldPosition.z * 0.032 + uTime * 0.85) * 0.034;
                float w2 = cos(worldPosition.z * 0.068 - worldPosition.x * 0.044 - uTime * 0.72) * 0.024;
                float w3 = sin((worldPosition.x * 0.095 - worldPosition.z * 0.082) + uTime * 1.15) * 0.012;
                float wave = (w1 + w2 + w3) * mix(1.0, 0.35, uSubseaMix);
                worldPosition.y += wave;
                vWaveH = wave;
                vWorldPos = worldPosition.xyz;
                gl_Position = projectionMatrix * viewMatrix * worldPosition;
            }
        `,
        fragmentShader: `
            uniform float uTime;
            uniform float uNightMix;
            uniform float uSubseaMix;
            uniform float uFarEastMix;
            uniform float uFarEastShelfAlpha;
            uniform sampler2D uShelfMap;
            uniform vec3 uSunDir;
            uniform float uFastWater;
            varying vec3 vWorldPos;
            varying float vWaveH;

            float hash21(vec2 p) {
                p = fract(p * vec2(123.34, 456.21));
                p += dot(p, p + 45.32);
                return fract(p.x * p.y);
            }

            float vnoise(vec2 p) {
                vec2 i = floor(p);
                vec2 f = fract(p);
                vec2 u = f * f * (3.0 - 2.0 * f);
                float a = hash21(i);
                float b = hash21(i + vec2(1.0, 0.0));
                float c = hash21(i + vec2(0.0, 1.0));
                float d = hash21(i + vec2(1.0, 1.0));
                return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
            }

            float sampleWaveHeight(vec2 p, float t, float detailFade, float nearFade) {
                const mat2 rotA = mat2(0.80, -0.60, 0.60, 0.80);
                const mat2 rotB = mat2(0.64,  0.77, -0.77, 0.64);
                float h = vnoise(p * 0.048 + vec2(t * 0.14, -t * 0.10)) * 0.58;
                if (detailFade > 0.01) {
                    vec2 p2 = rotA * p;
                    h += vnoise(p2 * 0.135 + vec2(-t * 0.21, t * 0.17)) * 0.28 * detailFade;
                }
                if (nearFade > 0.01) {
                    vec2 p3 = rotB * p;
                    h += vnoise(p3 * 0.34 + vec2(t * 0.30, t * 0.22)) * 0.14 * nearFade;
                }
                return h;
            }

            void main() {
                vec2 p = vWorldPos.xz;
                float camDist = length(cameraPosition - vWorldPos);
                // Плавное затухание мелкой ряби по расстоянию — полностью убирает «вафлю» и муар при отдалении!
                float swellFade  = smoothstep(760.0, 110.0, camDist);
                float detailFade = smoothstep(310.0, 42.0, camDist);
                float nearFade   = smoothstep(125.0, 16.0, camDist);

                float hC;
                vec3 normal;
                if (uFastWater > 0.5) {
                    hC = vnoise(p * 0.052 + vec2(uTime * 0.14, -uTime * 0.10));
                    float sx = sin(p.x * 0.075 + uTime * 0.9) * 0.09;
                    float sz = cos(p.y * 0.075 - uTime * 0.8) * 0.09;
                    normal = normalize(vec3(sx * swellFade, 1.0, sz * swellFade));
                } else {
                    float eps = mix(0.35, 2.2, smoothstep(30.0, 320.0, camDist));
                    hC = sampleWaveHeight(p, uTime, detailFade, nearFade);
                    float hX = sampleWaveHeight(p + vec2(eps, 0.0), uTime, detailFade, nearFade);
                    float hZ = sampleWaveHeight(p + vec2(0.0, eps), uTime, detailFade, nearFade);

                    float normalStrength = (0.18 + 0.32 * detailFade + 0.16 * nearFade) * (0.32 + 0.68 * swellFade);
                    normal = normalize(vec3(
                        (hC - hX) * normalStrength,
                        1.0,
                        (hC - hZ) * normalStrength
                    ));
                }

                vec3 viewDir = normalize(cameraPosition - vWorldPos);
                float fresnel = pow(1.0 - max(dot(viewDir, normal), 0.0), 3.0);

                // Благородная палитра океана с точной батиметрией вдоль всех берегов
                vec3 deepSea    = mix(vec3(0.028, 0.155, 0.295), vec3(0.008, 0.034, 0.090), uNightMix);
                vec3 midSea     = mix(vec3(0.052, 0.245, 0.405), vec3(0.015, 0.068, 0.145), uNightMix);
                vec3 shallowSea = mix(vec3(0.096, 0.395, 0.545), vec3(0.024, 0.110, 0.205), uNightMix);

                vec2 shelfUV = vec2((p.x + 420.0) / 840.0, 1.0 - (p.y + 420.0) / 940.0);
                vec2 shelfSample = (shelfUV.x >= 0.0 && shelfUV.x <= 1.0 && shelfUV.y >= 0.0 && shelfUV.y <= 1.0)
                    ? texture2D(uShelfMap, shelfUV).rg
                    : vec2(0.0);
                float coastalShelf = max(shelfSample.r, shelfSample.g * uFarEastShelfAlpha);
                coastalShelf = clamp(coastalShelf + (hC - 0.5) * 0.08 * smoothstep(0.04, 0.35, coastalShelf), 0.0, 1.0);

                float shelfNoise = (hC - 0.5) * 18.0;
                float distSakhalin = length((p - vec2(4.0, 5.0)) * vec2(1.25, 0.42)) + shelfNoise;
                float baseShelfS2 = smoothstep(145.0, 18.0, distSakhalin) * 0.46;
                float shelfFactor = max(baseShelfS2, coastalShelf);

                vec3 waterCol = mix(deepSea, midSea, smoothstep(0.02, 0.58, shelfFactor));
                waterCol = mix(waterCol, shallowSea, smoothstep(0.30, 0.95, shelfFactor) * 0.85);
                // Живая объёмная игра света на гребнях и впадинах волн
                float crestShade = clamp(vWaveH * 6.5, -0.35, 0.45);
                waterCol *= 0.94 + (0.11 * hC + 0.08 * crestShade) * swellFade;
                vec3 crestTint = mix(vec3(0.14, 0.44, 0.60), vec3(0.04, 0.14, 0.26), uNightMix);
                waterCol = mix(waterCol, crestTint, smoothstep(0.018, 0.066, vWaveH) * 0.26 * swellFade);

                vec3 halfVec = normalize(uSunDir + viewDir);
                float nDotH = max(dot(normal, halfVec), 0.0);
                float broadSpec = pow(nDotH, 26.0) * mix(0.16, 0.10, uNightMix);
                float crispSpec = pow(nDotH, mix(92.0, 136.0, uNightMix)) * mix(0.42, 0.34, uNightMix) * (0.20 + 0.80 * detailFade);
                vec3 glintColor = mix(vec3(1.0, 0.96, 0.88), vec3(0.68, 0.84, 1.0), uNightMix);
                vec3 sunGlint = glintColor * (broadSpec + crispSpec);

                vec3 skyReflect = mix(vec3(0.28, 0.54, 0.76), vec3(0.06, 0.13, 0.26), uNightMix);
                vec3 finalColor = mix(waterCol, skyReflect, fresnel * 0.42) + sunGlint;

                // В подводном режиме X-Ray держим воду чистой и гладкой (без грубой синей клетки)
                vec3 fogCol = mix(vec3(0.020, 0.094, 0.180), vec3(0.008, 0.026, 0.078), uNightMix);
                float fogStart = mix(175.0, 560.0, uFarEastMix);
                float fogEnd = mix(320.0, 1040.0, uFarEastMix);
                float fogFactor = smoothstep(fogStart, fogEnd, length(p));
                finalColor = mix(finalColor, fogCol, fogFactor);

                float waterAlpha = mix(1.0, 0.34, uSubseaMix);
                gl_FragColor = vec4(finalColor, waterAlpha);
            }
        `
    });

    waterMesh = new THREE.Mesh(waterGeo, waterMat);
    waterMesh.rotation.x = -Math.PI / 2;
    waterMesh.position.y = 0.0;
    waterMesh.receiveShadow = true;
    scene.add(waterMesh);
}

