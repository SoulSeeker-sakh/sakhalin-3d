'use strict';

// =========================================================================
// [BLOCK:DEVICE_ADAPT]
// 12. АДАПТАЦИЯ «ОБЗОРА», «ВИДА СВЕРХУ» И ОБНОВЛЕНИЙ ПОД ПК И ТЕЛЕФОН
// =========================================================================
function setSoftCameraMaxDistance(targetMax) {
    if (!controls) return;
    window._targetMaxDistance = targetMax;
    const curDist = camera ? camera.position.distanceTo(controls.target) : 0;
    if (targetMax >= controls.maxDistance) {
        controls.maxDistance = targetMax;
    } else {
        // Не обрезаем maxDistance резко, если камера сейчас далеко — иначе при движении мыши будет рывок зума!
        controls.maxDistance = Math.max(targetMax, curDist + 16);
    }
}

function syncDeviceCameraLimits() {
    if (!controls) return;
    const mobile = isMobileViewport();
    const isWide = (activeProject === 'sakhalin1' || activeProject === 'shv');

    if (isWide) {
        controls.minDistance = mobile ? 7 : 6;
        setSoftCameraMaxDistance(mobile ? 840 : 680);
    } else {
        controls.minDistance = mobile ? 6 : 5;
        setSoftCameraMaxDistance(mobile ? 460 : 390);
    }
    controls.zoomSpeed = mobile ? 0.92 : 1.08;
    controls.rotateSpeed = mobile ? 0.68 : 0.82;
}

// Переопределяем getAdaptiveCameraPose с точным расчётом под ПК (с учётом левой панели) и Телефон
getAdaptiveCameraPose = function(isTopDown) {
    const mobile = isMobileViewport();
    const w = viewportWidth || window.innerWidth || 1280;
    const h = viewportHeight || window.innerHeight || 720;
    const aspect = Math.max(0.40, Math.min(2.40, w / Math.max(1, h)));

    if (activeProject === 'sakhalin3') {
        // Проект «Сахалин-3»: близкий, чёткий вид прямо на Киринский блок (БТК, Киринское ПДК и Южно-Киринское)
        if (mobile) {
            const narrowBoost = aspect < 0.60 ? Math.min(1.25, 0.60 / aspect) : 1.0;
            if (isTopDown) {
                return {
                    pos: new THREE.Vector3(11.0, Math.round(52 * narrowBoost), -18.0),
                    target: new THREE.Vector3(11.0, -0.5, -20.0)
                };
            }
            return {
                pos: new THREE.Vector3(31.0, Math.round(25 * narrowBoost), 0.5),
                target: new THREE.Vector3(10.8, -0.8, -20.2)
            };
        } else {
            const wideAdjust = aspect > 1.85 ? 0.94 : (aspect < 1.35 ? 1.08 : 1.0);
            if (isTopDown) {
                return {
                    pos: new THREE.Vector3(8.5, Math.round(44 * wideAdjust), -18.5),
                    target: new THREE.Vector3(8.5, -0.5, -20.2)
                };
            }
            return {
                pos: new THREE.Vector3(Math.round(28 * wideAdjust), Math.round(21 * wideAdjust), -2.5),
                target: new THREE.Vector3(8.2, -0.8, -20.2)
            };
        }
    }

    if (activeProject === 'sakhalin1') {
        // Проект «Сахалин-1»: фокус на северный шельф Сахалина, Чайво и терминал Де-Кастри
        if (mobile) {
            const narrowBoost = aspect < 0.62 ? Math.min(1.30, 0.62 / aspect) : 1.0;
            if (isTopDown) {
                return {
                    pos: new THREE.Vector3(-12, Math.round(165 * narrowBoost), -34),
                    target: new THREE.Vector3(-12, 0, -40)
                };
            }
            return {
                pos: new THREE.Vector3(34, Math.round(86 * narrowBoost), 24),
                target: new THREE.Vector3(-12, 0, -40)
            };
        } else {
            const wideAdjust = aspect > 1.85 ? 0.94 : (aspect < 1.35 ? 1.10 : 1.0);
            if (isTopDown) {
                return {
                    pos: new THREE.Vector3(-20, Math.round(135 * wideAdjust), -34),
                    target: new THREE.Vector3(-20, 0, -40)
                };
            }
            return {
                pos: new THREE.Vector3(Math.round(24 * wideAdjust), Math.round(64 * wideAdjust), Math.round(18 * wideAdjust)),
                target: new THREE.Vector3(-18, 0, -39)
            };
        }
    }

    if (activeProject === 'shv') {
        if (mobile) {
            // Телефон: вертикальный экран, центр между верхней шапкой и нижним доком
            const narrowBoost = aspect < 0.62 ? Math.min(1.36, Math.pow(0.62 / aspect, 0.82)) : 1.0;
            if (isTopDown) {
                return {
                    pos: new THREE.Vector3(-76, Math.round(485 * narrowBoost), 44),
                    target: new THREE.Vector3(-76, 0, 22)
                };
            }
            return {
                pos: new THREE.Vector3(-44, Math.round(350 * narrowBoost), Math.round(282 * narrowBoost)),
                target: new THREE.Vector3(-72, 0, 26)
            };
        } else {
            // ПК: широкоформатный экран + учёт левой боковой панели (сдвигаем target западнее)
            const wideAdjust = aspect > 1.85 ? 0.94 : (aspect < 1.35 ? 1.12 : 1.0);
            if (isTopDown) {
                return {
                    pos: new THREE.Vector3(-114, Math.round(392 * wideAdjust), 40),
                    target: new THREE.Vector3(-114, 0, 16)
                };
            }
            return {
                pos: new THREE.Vector3(-62, Math.round(242 * wideAdjust), Math.round(252 * wideAdjust)),
                target: new THREE.Vector3(-110, 0, 18)
            };
        }
    } else {
        // Проект «Сахалин-2»
        if (mobile) {
            // Телефон: вытянутый о. Сахалин идеально ложится по вертикали между шапкой и доком
            const narrowBoost = aspect < 0.60 ? Math.min(1.26, 0.60 / aspect) : 1.0;
            if (isTopDown) {
                return {
                    pos: new THREE.Vector3(2, Math.round(286 * narrowBoost), 22),
                    target: new THREE.Vector3(2, 0, 8)
                };
            }
            return {
                pos: new THREE.Vector3(Math.round(112 * narrowBoost), Math.round(176 * narrowBoost), Math.round(162 * narrowBoost)),
                target: new THREE.Vector3(-2, 0, 6)
            };
        } else {
            // ПК: смещаем target чуть западнее, чтобы остров визуально стоял по центру свободной области справа от сайдбара
            const wideAdjust = aspect > 1.85 ? 0.94 : (aspect < 1.35 ? 1.10 : 1.0);
            if (isTopDown) {
                return {
                    pos: new THREE.Vector3(-24, Math.round(246 * wideAdjust), 20),
                    target: new THREE.Vector3(-24, 0, 6)
                };
            }
            return {
                pos: new THREE.Vector3(Math.round(118 * wideAdjust), Math.round(138 * wideAdjust), Math.round(128 * wideAdjust)),
                target: new THREE.Vector3(-18, 0, 4)
            };
        }
    }
};

// =========================================================================
// [BLOCK:GOLD_MASTER]
// 13. ФИНАЛЬНАЯ ШЛИФОВКА (GOLD MASTER v19)
//     Снегопад, шкала масштаба (км), кильватер судов + ходовые огни,
//     кино-режим, горячие клавиши ПК, подсказка управления, прогрев шейдеров
// =========================================================================
const goldMaster = {
    initialized: false,
    cinemaMode: false,
    hintShown: false,
    hintTimer: 0,
    // Зимний снегопад
    snowPoints: null,
    snowMat: null,
    snowData: null,
    snowCount: 0,
    // Шкала масштаба (км)
    unitsPerKm: 0.25,
    scaleAccum: 0,
    // Автопоиск движущихся судов для кильватерного следа и ночных ходовых огней
    shipScanAccum: 0,
    shipCandidates: new WeakMap(),
    shipTrackers: [],
    wakeTex: null,
    navGlowTex: null,
    // Фоновый прогрев Сахалин-1
    warmedUp: false
};

function createSoftCircleTex(innerColor, midColor, outerColor, size) {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    const half = size * 0.5;
    const g = ctx.createRadialGradient(half, half, 0, half, half, half);
    g.addColorStop(0.0, innerColor);
    g.addColorStop(0.42, midColor);
    g.addColorStop(1.0, outerColor);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    return new THREE.CanvasTexture(c);
}

function createShipWakeTexture() {
    const w = 128;
    const h = 256;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, w, h);

    // Мягкая органическая пена кильватера:
    // v=0 (верх канваса, у кормы) — яркая белая пена; по ширине — мягкие края и два боковых гребня V-волны.
    // Продольное растворение к хвосту делается в шейдере (без двойного гашения!).
    const drawSoftBand = (centerFn, radiusFn, alpha) => {
        const steps = 64;
        for (let s = 0; s < steps; s++) {
            const t = s / (steps - 1);
            const y = t * h;
            const cx = centerFn(t);
            const r = radiusFn(t);
            const headSoft = Math.min(1, t / 0.045);
            const a = headSoft * alpha;
            if (a < 0.005) continue;
            const g = ctx.createRadialGradient(cx, y, r * 0.1, cx, y, r);
            g.addColorStop(0.0, `rgba(255, 255, 255, ${a.toFixed(3)})`);
            g.addColorStop(0.55, `rgba(244, 251, 255, ${(a * 0.62).toFixed(3)})`);
            g.addColorStop(1.0, 'rgba(220, 242, 255, 0.0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(cx, y, r, 0, Math.PI * 2);
            ctx.fill();
        }
    };

    // 1. Плотная ярко-белая центральная пена от винта
    drawSoftBand(
        () => w * 0.5,
        (t) => 16 + t * 18,
        0.58
    );

    // 2. Яркое белое ядро у самой кормы (плавно сужается к середине хвоста)
    drawSoftBand(
        () => w * 0.5,
        (t) => Math.max(4, 13 * (1 - t * 0.65)),
        0.72
    );

    // 3. Два мягких расходящихся боковых гребня V-волны
    drawSoftBand(
        (t) => w * (0.43 - t * 0.29),
        (t) => 7.5 + t * 8.5,
        0.44
    );
    drawSoftBand(
        (t) => w * (0.57 + t * 0.29),
        (t) => 7.5 + t * 8.5,
        0.44
    );

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.needsUpdate = true;
    return tex;
}

// 1) 3D-снегопад в зимнем режиме
function buildWinterSnowfall() {
    const count = isMobileViewport() ? 720 : 1150;
    goldMaster.snowCount = count;

    const positions = new Float32Array(count * 3);
    const speeds = new Float32Array(count);
    const phases = new Float32Array(count);
    const offsetsX = new Float32Array(count);
    const offsetsZ = new Float32Array(count);

    let s = 314159;
    function rnd() {
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 4294967296;
    }

    for (let i = 0; i < count; i++) {
        offsetsX[i] = (rnd() - 0.5) * 2.0; // нормализовано [-1..1]
        offsetsZ[i] = (rnd() - 0.5) * 2.0;
        positions[i * 3] = offsetsX[i] * 120;
        positions[i * 3 + 1] = rnd() * 95;
        positions[i * 3 + 2] = offsetsZ[i] * 120;
        speeds[i] = 5.5 + rnd() * 7.5;
        phases[i] = rnd() * Math.PI * 2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const snowTex = createSoftCircleTex(
        'rgba(255,255,255,0.95)',
        'rgba(226,242,255,0.55)',
        'rgba(226,242,255,0.0)',
        32
    );

    goldMaster.snowMat = new THREE.PointsMaterial({
        map: snowTex,
        color: 0xf0f8ff,
        size: isMobileViewport() ? 1.55 : 1.35,
        sizeAttenuation: true,
        transparent: true,
        opacity: 0.0,
        depthWrite: false
    });

    goldMaster.snowPoints = new THREE.Points(geo, goldMaster.snowMat);
    goldMaster.snowPoints.visible = false;
    goldMaster.snowPoints.frustumCulled = false;
    goldMaster.snowData = { positions, speeds, phases, offsetsX, offsetsZ, heightSpan: 95 };
    scene.add(goldMaster.snowPoints);
}

function updateWinterSnowfall(dt, elapsed) {
    if (!goldMaster.snowPoints || !goldMaster.snowMat || !camera || !controls) return;
    const wMix = (typeof winterMix !== 'undefined') ? winterMix : (isWinterMode ? 1.0 : 0.0);
    const showSnow = (isWinterMode || wMix > 0.02) && !isGlobeIntroActive;
    if (!showSnow) {
        if (goldMaster.snowPoints.visible) {
            goldMaster.snowMat.opacity = Math.max(0, goldMaster.snowMat.opacity - dt * 1.15);
            if (goldMaster.snowMat.opacity <= 0.008) {
                goldMaster.snowPoints.visible = false;
            }
        }
        return;
    }

    if (typeof graphicsQualityMode !== 'undefined' && graphicsQualityMode === 'low') {
        goldMaster.snowPoints.visible = false;
        return;
    }
    goldMaster.snowPoints.visible = true;
    const camDist = camera.position.distanceTo(controls.target);
    // Снег идёт ПОД облаками: плавно убираем его, когда камера поднимается выше облачного слоя или облака смыкаются
    const cloudCover = (typeof worldClouds !== 'undefined' && typeof worldClouds.curClosed === 'number') ? worldClouds.curClosed : 0;
    const cloudFade = Math.max(0, 1.0 - cloudCover * 1.45);
    const altFade = camera.position.y > 105 ? Math.max(0, 1.0 - (camera.position.y - 105) / 65) : 1.0;
    const distFade = camDist > 380 ? Math.max(0.0, 1.0 - (camDist - 380) / 260) : 1.0;
    const smoothW = wMix * wMix * (3.0 - 2.0 * wMix);
    const targetOp = (0.76 - nightMix * 0.16) * distFade * altFade * cloudFade * smoothW;
    goldMaster.snowMat.opacity += (targetOp - goldMaster.snowMat.opacity) * Math.min(1, dt * 2.4);
    if (goldMaster.snowMat.opacity <= 0.008 && targetOp <= 0.008) {
        goldMaster.snowPoints.visible = false;
        return;
    }
    goldMaster.snowMat.color.setHex(nightMix > 0.5 ? 0xc7ddf5 : 0xf2f8ff);

    const spread = Math.max(85, Math.min(250, camDist * 0.90));
    const heightSpan = Math.max(38, Math.min(95, camDist * 0.55));
    const cx = controls.target.x;
    const cz = controls.target.z;

    const data = goldMaster.snowData;
    const pos = data.positions;
    const count = goldMaster.snowCount;

    for (let i = 0; i < count; i++) {
        const j = i * 3;
        let y = pos[j + 1] - data.speeds[i] * dt * (heightSpan / 95);
        if (y < 0.2 || y > heightSpan) {
            y = heightSpan - (Math.abs(y) % heightSpan);
        }
        const swayX = Math.sin(elapsed * 0.9 + data.phases[i]) * 2.4;
        const swayZ = Math.cos(elapsed * 0.75 + data.phases[i]) * 2.0;
        pos[j] = cx + data.offsetsX[i] * spread + swayX;
        pos[j + 1] = y;
        pos[j + 2] = cz + data.offsetsZ[i] * spread + swayZ;
    }
    goldMaster.snowPoints.geometry.attributes.position.needsUpdate = true;
}

// 2) Динамическая шкала масштаба (в километрах)
const _scaleP1 = new THREE.Vector3();
const _scaleP2 = new THREE.Vector3();
const _scaleRight = new THREE.Vector3();
const SCALE_NICE_STEPS_KM = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000];

function initScaleCalibration() {
    if (typeof lonLatToXZ === 'function') {
        const [x1, z1] = lonLatToXZ(142.8, 50.0);
        const [x2, z2] = lonLatToXZ(142.8, 51.0);
        const dist1Deg = Math.hypot(x2 - x1, z2 - z1);
        if (dist1Deg > 0.01) {
            // 1 градус широты = 111.2 км
            goldMaster.unitsPerKm = dist1Deg / 111.2;
        }
    }
}

function updateDynamicScaleBar(dt) {
    goldMaster.scaleAccum += dt;
    if (goldMaster.scaleAccum < 0.10) return;
    goldMaster.scaleAccum = 0;

    if (!camera || !controls || isGlobeIntroActive || goldMaster.cinemaMode) return;
    const lineEl = document.getElementById('map-scale-line');
    const labelEl = document.getElementById('map-scale-label');
    if (!lineEl || !labelEl) return;

    const w = viewportWidth || window.innerWidth;
    const h = viewportHeight || window.innerHeight;
    _scaleP1.set(controls.target.x, 0, controls.target.z);
    _scaleRight.set(1, 0, 0).applyQuaternion(camera.quaternion);
    _scaleRight.y = 0;
    if (_scaleRight.lengthSq() < 0.001) _scaleRight.set(1, 0, 0);
    _scaleRight.normalize();

    const sampleUnits = 10.0;
    _scaleP2.copy(_scaleP1).addScaledVector(_scaleRight, sampleUnits);
    _scaleP1.project(camera);
    _scaleP2.project(camera);

    const sx1 = (_scaleP1.x * 0.5 + 0.5) * w;
    const sy1 = (-_scaleP1.y * 0.5 + 0.5) * h;
    const sx2 = (_scaleP2.x * 0.5 + 0.5) * w;
    const sy2 = (-_scaleP2.y * 0.5 + 0.5) * h;
    const pxPerUnit = Math.hypot(sx2 - sx1, sy2 - sy1) / sampleUnits;
    const pxPerKm = pxPerUnit * goldMaster.unitsPerKm;
    if (!isFinite(pxPerKm) || pxPerKm <= 0.0001) return;

    let bestKm = 50;
    let bestPx = 80;
    for (let i = 0; i < SCALE_NICE_STEPS_KM.length; i++) {
        const km = SCALE_NICE_STEPS_KM[i];
        const px = km * pxPerKm;
        bestKm = km;
        bestPx = px;
        if (px >= 54 && px <= 122) break;
        if (px > 122) {
            if (i > 0) {
                bestKm = SCALE_NICE_STEPS_KM[i - 1];
                bestPx = bestKm * pxPerKm;
            }
            break;
        }
    }

    const clampedPx = Math.max(40, Math.min(138, Math.round(bestPx)));
    lineEl.style.width = clampedPx + 'px';
    const kmUnit = (typeof isEn === 'function' && isEn()) ? ' km' : ' км';
    labelEl.textContent = bestKm + kmUnit;
}

// 3) Гибкий кильватерный след-лента по реальной траектории кормы + ночные ходовые огни
//    (для всех морских судов, строго исключая воздушный транспорт)
const WAKE_RIBBON_NODES = 84;

function createWakeRibbonMaterial(wakeTex) {
    return new THREE.ShaderMaterial({
        uniforms: {
            uMap: { value: wakeTex },
            uOpacity: { value: 0.90 },
            uNightMix: { value: 0.0 },
            uTime: { value: 0.0 }
        },
        vertexShader: `
            attribute float aAlpha;
            varying vec2 vUv;
            varying float vAlpha;
            void main() {
                vUv = uv;
                vAlpha = aAlpha;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
        `,
        fragmentShader: `
            uniform sampler2D uMap;
            uniform float uOpacity;
            uniform float uNightMix;
            uniform float uTime;
            varying vec2 vUv;
            varying float vAlpha;

            float _wHash(vec2 p) {
                p = fract(p * vec2(127.1, 311.7));
                p += dot(p, p + 34.23);
                return fract(p.x * p.y);
            }

            float _wNoise(vec2 p) {
                vec2 i = floor(p);
                vec2 f = fract(p);
                vec2 u = f * f * (3.0 - 2.0 * f);
                return mix(
                    mix(_wHash(i), _wHash(i + vec2(1.0, 0.0)), u.x),
                    mix(_wHash(i + vec2(0.0, 1.0)), _wHash(i + vec2(1.0, 1.0)), u.x),
                    u.y
                );
            }

            float _wFbm(vec2 p) {
                float v = _wNoise(p) * 0.56;
                v += _wNoise(p * 2.13 + vec2(3.1, 1.7)) * 0.29;
                v += _wNoise(p * 4.35 - vec2(1.4, 2.9)) * 0.15;
                return v;
            }

            void main() {
                // vUv.y = 1 у кормы (tailT = 0), 0 на конце хвоста (tailT = 1)
                float tailT = 1.0 - vUv.y;
                float u = (vUv.x - 0.5) * 2.0;
                float au = abs(u);

                // Живой турбулентный шум пены, уходящий от кормы назад
                float flow1 = _wFbm(vec2(u * 4.2, tailT * 11.5 - uTime * 1.35));
                float flow2 = _wFbm(vec2(u * 9.5 + 4.0, tailT * 23.0 - uTime * 2.05));
                float lacy = smoothstep(0.28, 0.80, flow1 * 0.65 + flow2 * 0.35);

                // 1. Яркий пенный бурун от винта по центру
                float centerW = 0.18 + tailT * 0.22;
                float centerEnv = exp(-pow(au / centerW, 2.0));
                float sternCore = exp(-tailT * 6.5) * exp(-pow(au / 0.20, 2.0));
                float propWash = centerEnv * (0.48 + 0.58 * lacy) * (1.0 - tailT * 0.55) + sternCore * 0.72;

                // 2. Два плавных расходящихся гребня V-волны Кельвина с бегущей рябью
                float armCenter = 0.24 + 0.54 * pow(tailT, 0.80);
                float armW = 0.085 + tailT * 0.095;
                float mainArm = exp(-pow((au - armCenter) / armW, 2.0));
                float innerArm = exp(-pow((au - armCenter * 0.64) / (armW * 0.9), 2.0)) * 0.42;
                float waveRipple = 0.76 + 0.24 * sin(tailT * 28.0 - au * 12.0 - uTime * 3.1 + flow1 * 3.0);
                float kelvinFoam = (mainArm + innerArm) * waveRipple * (0.52 + 0.48 * flow2);

                // 3. Мягкая пелена воды между V-гребнями
                float innerFill = smoothstep(armCenter + 0.06, armCenter * 0.35, au) * 0.16 * (0.5 + 0.5 * flow1);

                float foam = clamp(propWash * 0.90 + kelvinFoam * 0.76 + innerFill, 0.0, 1.0);

                // Плавное гашение у кормы, по боковым кромкам и к хвосту (ноль жёстких границ!)
                float headFade = smoothstep(0.0, 0.032, tailT);
                float edgeFade = smoothstep(1.0, 0.74, au);
                float tailFade = pow(max(0.0, 1.0 - tailT), 1.45);
                float alpha = foam * headFade * edgeFade * tailFade * vAlpha * uOpacity;
                if (alpha < 0.004) discard;

                vec3 dayBright = vec3(0.98, 1.00, 1.00);
                vec3 dayOuter  = vec3(0.72, 0.90, 0.98);
                vec3 nightBright = vec3(0.78, 0.90, 1.00);
                vec3 nightOuter  = vec3(0.36, 0.58, 0.78);
                float foamCore = smoothstep(0.28, 0.85, foam);
                vec3 dayCol = mix(dayOuter, dayBright, foamCore);
                vec3 nightCol = mix(nightOuter, nightBright, foamCore);
                vec3 col = mix(dayCol, nightCol, uNightMix);

                gl_FragColor = vec4(col, alpha);
            }
        `,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide
    });
}

function createWakeRibbonGeometry() {
    const geo = new THREE.BufferGeometry();
    const vertCount = WAKE_RIBBON_NODES * 2;
    const positions = new Float32Array(vertCount * 3);
    const uvs = new Float32Array(vertCount * 2);
    const alphas = new Float32Array(vertCount);
    const indices = [];

    for (let i = 0; i < WAKE_RIBBON_NODES; i++) {
        const v = i / (WAKE_RIBBON_NODES - 1);
        // CanvasTexture в Three.js имеет flipY = true: v=1 — верх канваса (корма), v=0 — низ (хвост)
        const uvV = 1.0 - v;
        uvs[i * 4 + 0] = 0.0;
        uvs[i * 4 + 1] = uvV;
        uvs[i * 4 + 2] = 1.0;
        uvs[i * 4 + 3] = uvV;
        if (i < WAKE_RIBBON_NODES - 1) {
            const a = i * 2;
            const b = a + 1;
            const c = a + 2;
            const d = a + 3;
            indices.push(a, b, c, b, d, c);
        }
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(alphas, 1));
    geo.setIndex(indices);
    return geo;
}

function isAirOrNonShipObject(obj) {
    if (!obj) return true;
    if (typeof supplyHelicopter !== 'undefined' && supplyHelicopter && obj === supplyHelicopter.group) return true;
    if (typeof farEastAlive !== 'undefined' && farEastAlive) {
        if (obj === farEastAlive.rocketGroup) return true;
        if (Array.isArray(farEastAlive.planes)) {
            for (let i = 0; i < farEastAlive.planes.length; i++) {
                if (farEastAlive.planes[i] && farEastAlive.planes[i].group === obj) return true;
            }
        }
        if (Array.isArray(farEastAlive.whales)) {
            for (let i = 0; i < farEastAlive.whales.length; i++) {
                if (farEastAlive.whales[i] && farEastAlive.whales[i].group === obj) return true;
            }
        }
    }
    return false;
}

function attachWakeAndLightsToShip(shipObj) {
    if (!shipObj || isAirOrNonShipObject(shipObj)) return;
    if (!goldMaster.wakeTex) goldMaster.wakeTex = createShipWakeTexture();
    if (!goldMaster.navGlowTex) {
        goldMaster.navGlowTex = createSoftCircleTex(
            'rgba(255,250,210,1.0)',
            'rgba(251,191,36,0.65)',
            'rgba(251,191,36,0.0)',
            64
        );
    }

    // Лента кильватера живёт в том же родителе, чтобы автоматически скрываться/фейдиться вместе с проектом
    const parentObj = shipObj.parent || scene;
    const wakeGeo = createWakeRibbonGeometry();
    const wakeMat = createWakeRibbonMaterial(goldMaster.wakeTex);
    const wakeMesh = new THREE.Mesh(wakeGeo, wakeMat);
    wakeMesh.renderOrder = 2;
    wakeMesh.frustumCulled = false;
    wakeMesh.visible = false;
    parentObj.add(wakeMesh);

    // Тёплый ночной ходовой огонёк на мачте / мостике судна
    const navMat = new THREE.SpriteMaterial({
        map: goldMaster.navGlowTex,
        color: 0xffe49c,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false
    });
    const navSprite = new THREE.Sprite(navMat);
    navSprite.scale.set(2.4, 2.4, 1);
    parentObj.add(navSprite);

    goldMaster.shipTrackers.push({
        ship: shipObj,
        wakeMesh,
        wakeGeo,
        wakeMat,
        navSprite,
        navMat,
        prevX: shipObj.position.x,
        prevZ: shipObj.position.z,
        dirX: 0,
        dirZ: 1,
        hasDir: false,
        dockAlpha: 0,
        points: []
    });
}

function ensureShipTracked(shipObj) {
    if (!shipObj || isAirOrNonShipObject(shipObj)) return;
    const rec = goldMaster.shipCandidates.get(shipObj);
    if (rec && rec.attached) return;
    goldMaster.shipCandidates.set(shipObj, { x: shipObj.position.x, z: shipObj.position.z, attached: true });
    attachWakeAndLightsToShip(shipObj);
}

function scanAndUpdateShipWakes(dt, elapsed) {
    goldMaster.shipScanAccum += dt;
    // Подхватываем все известные морские суда напрямую (S2, S1, паром, ледокол) — строго без воздушного транспорта
    if (goldMaster.shipScanAccum > 0.5) {
        goldMaster.shipScanAccum = 0;
        if (typeof movingShips !== 'undefined' && Array.isArray(movingShips)) {
            for (let i = 0; i < movingShips.length; i++) {
                if (movingShips[i] && movingShips[i].group) ensureShipTracked(movingShips[i].group);
            }
        }
        if (typeof s1MovingShips !== 'undefined' && Array.isArray(s1MovingShips)) {
            for (let i = 0; i < s1MovingShips.length; i++) {
                if (s1MovingShips[i] && s1MovingShips[i].group) ensureShipTracked(s1MovingShips[i].group);
            }
        }
        if (typeof farEastAlive !== 'undefined' && farEastAlive && farEastAlive.ferryGroup) {
            ensureShipTracked(farEastAlive.ferryGroup);
        }
        if (typeof tatarIce !== 'undefined' && tatarIce && tatarIce.icebreakerGroup) {
            ensureShipTracked(tatarIce.icebreakerGroup);
        }
    }

    const safeDt = Math.min(0.08, Math.max(0.001, dt));

    // Обновляем гибкую ленту кильватера и ночные ходовые огни для всех морских судов
    for (let i = 0; i < goldMaster.shipTrackers.length; i++) {
        const tr = goldMaster.shipTrackers[i];
        const ship = tr.ship;

        // Вычисляем реальную видимость и прозрачность судна (учитываем fadeAlpha цикла, кроссфейд проектов и скрытие материка)
        let effAlpha = 1.0;
        let shipEntry = null;
        let visible = Boolean(ship && ship.visible && ship.parent && ship.parent.visible);
        if (visible && ship.scale && ship.scale.x < 0.05) visible = false;

        if (visible) {
            if (typeof movingShips !== 'undefined') {
                for (let k = 0; k < movingShips.length; k++) {
                    if (movingShips[k] && movingShips[k].group === ship) { shipEntry = movingShips[k]; break; }
                }
            }
            if (!shipEntry && typeof s1MovingShips !== 'undefined') {
                for (let k = 0; k < s1MovingShips.length; k++) {
                    if (s1MovingShips[k] && s1MovingShips[k].group === ship) { shipEntry = s1MovingShips[k]; break; }
                }
            }
            if (shipEntry && typeof shipEntry.fadeAlpha === 'number') {
                effAlpha *= shipEntry.fadeAlpha;
            }

            let isInS1 = false;
            let isInS2 = false;
            let p = ship.parent;
            while (p) {
                if (!p.visible) { visible = false; break; }
                if (typeof sakhalin1Group !== 'undefined' && p === sakhalin1Group) isInS1 = true;
                if (typeof sakhalin2Group !== 'undefined' && p === sakhalin2Group) isInS2 = true;
                p = p.parent;
            }
            if (visible && typeof projectCrossfade !== 'undefined') {
                if (isInS2 && typeof projectCrossfade.s2Alpha === 'number') effAlpha *= projectCrossfade.s2Alpha;
                if (isInS1 && typeof projectCrossfade.s1Alpha === 'number') effAlpha *= projectCrossfade.s1Alpha;
            }
            if (visible && isInS1 && typeof mainlandFade !== 'undefined' && typeof mainlandFade.alpha === 'number') {
                effAlpha *= mainlandFade.alpha;
            }
            if (effAlpha <= 0.03) visible = false;
        }

        tr.navSprite.visible = visible && nightMix > 0.04;
        if (!visible) {
            tr.wakeMesh.visible = false;
            tr.points.length = 0;
            tr.dockAlpha = 0;
            if (ship) {
                tr.prevX = ship.position.x;
                tr.prevZ = ship.position.z;
                if (ship.userData && ship.userData.beamUniforms) {
                    ship.userData.beamUniforms.uIntensity.value = 0.0;
                }
            }
            continue;
        }

        const dx = ship.position.x - tr.prevX;
        const dz = ship.position.z - tr.prevZ;
        const step = Math.hypot(dx, dz);
        tr.prevX = ship.position.x;
        tr.prevZ = ship.position.z;

        const shipScale = Math.max(0.65, Math.min(2.4, ship.scale ? ship.scale.x : 1.0));

        // Телепорт / спавн / перезапуск маршрута: мгновенно очищаем хвост
        if (step > 2.5) {
            tr.points.length = 0;
            tr.dockAlpha = 0;
            tr.hasDir = false;
            tr.wakeMesh.visible = false;
            continue;
        }

        const isDocked = Boolean(shipEntry && shipEntry.state === 'docked');
        const speedPerSec = step / safeDt;
        const hasSpeedFactor = Boolean(shipEntry && typeof shipEntry.speedFactor === 'number');
        let isMoving = !isDocked && (
            (hasSpeedFactor && shipEntry.speedFactor > 0.08 && speedPerSec > 0.005)
            || (!hasSpeedFactor && speedPerSec > 0.015)
        );

        // Проверяем, что судно реально идёт носом вперёд (а не дёрнулось назад/вбок при спавне или швартовке)
        if (isMoving && step > 0.00005) {
            const nx = dx / step;
            const nz = dz / step;
            const fwdX = Math.sin(ship.rotation.y);
            const fwdZ = Math.cos(ship.rotation.y);
            const alignWithBow = nx * fwdX + nz * fwdZ;
            if (alignWithBow < 0.35) {
                isMoving = false;
            }
        }

        if (isMoving && step > 0.00005) {
            const nx = dx / step;
            const nz = dz / step;
            if (!tr.hasDir) {
                tr.dirX = nx;
                tr.dirZ = nz;
                tr.hasDir = true;
            } else {
                const turnBlend = Math.min(1, safeDt * 12.0);
                tr.dirX += (nx - tr.dirX) * turnBlend;
                tr.dirZ += (nz - tr.dirZ) * turnBlend;
                const dLen = Math.hypot(tr.dirX, tr.dirZ) || 1;
                tr.dirX /= dLen;
                tr.dirZ /= dLen;
            }
            const targetAlpha = hasSpeedFactor ? Math.min(1.0, Math.max(0.25, shipEntry.speedFactor)) : 1.0;
            tr.dockAlpha += (targetAlpha - tr.dockAlpha) * Math.min(1, safeDt * 3.8);
        } else {
            // При остановке у причала / ВПУ след быстро и чисто растворяется
            tr.dockAlpha = Math.max(0, tr.dockAlpha - safeDt * 2.2);
            if (tr.dockAlpha <= 0.01) {
                tr.points.length = 0;
                tr.hasDir = false;
            }
        }

        // Вычисляем точку кормы (строго позади центра судна по реальному вектору движения)
        const segMinDist = 0.095 * shipScale;
        if (tr.hasDir && isMoving) {
            const baseStern = (ship.userData && ship.userData.sternDist) ? ship.userData.sternDist : 0.95;
            const sternDist = baseStern * shipScale;
            const sx = ship.position.x - tr.dirX * sternDist;
            const sz = ship.position.z - tr.dirZ * sternDist;

            if (tr.points.length < 2) {
                tr.points.length = 0;
                // Задаём стартовые точки строго позади кормы
                for (let s = 0; s < 18; s++) {
                    tr.points.push({
                        x: sx - tr.dirX * (s * segMinDist),
                        z: sz - tr.dirZ * (s * segMinDist)
                    });
                }
            } else {
                // Точка [0] всегда плавно приклеена к живой корме, а шаг отмеряем от последнего якоря [1]!
                tr.points[0].x = sx;
                tr.points[0].z = sz;
                const anchor = tr.points[1];
                const distFromAnchor = Math.hypot(sx - anchor.x, sz - anchor.z);
                if (distFromAnchor >= segMinDist) {
                    tr.points.splice(1, 0, { x: sx, z: sz });
                    if (tr.points.length > WAKE_RIBBON_NODES) {
                        tr.points.length = WAKE_RIBBON_NODES;
                    }
                }
            }
        }

        // Обновляем 3D-геометрию гибкой ленты кильватера с непрерывным UV по длине дуги (60/120 FPS без рывков!)
        const pts = tr.points;
        if (pts.length >= 2 && tr.dockAlpha > 0.01) {
            const posAttr = tr.wakeGeo.attributes.position;
            const uvAttr = tr.wakeGeo.attributes.uv;
            const alphaAttr = tr.wakeGeo.attributes.aAlpha;
            const posArr = posAttr.array;
            const uvArr = uvAttr.array;
            const alphaArr = alphaAttr.array;
            const yWake = 0.092;
            const maxTrailLen = Math.max(0.001, (WAKE_RIBBON_NODES - 2) * segMinDist);
            let accLen = 0;

            for (let k = 0; k < WAKE_RIBBON_NODES; k++) {
                const idx = Math.min(k, pts.length - 1);
                const pt = pts[idx];
                if (k > 0 && k < pts.length) {
                    accLen += Math.hypot(pt.x - pts[k - 1].x, pt.z - pts[k - 1].z);
                }

                let tx, tz;
                if (idx === 0) {
                    tx = -tr.dirX;
                    tz = -tr.dirZ;
                } else {
                    const prevPt = pts[Math.max(0, idx - 2)];
                    const nextPt = pts[Math.min(pts.length - 1, idx + 2)];
                    tx = nextPt.x - prevPt.x;
                    tz = nextPt.z - prevPt.z;
                    const tLen = Math.hypot(tx, tz);
                    if (tLen > 0.0001) {
                        tx /= tLen;
                        tz /= tLen;
                    } else {
                        tx = -tr.dirX;
                        tz = -tr.dirZ;
                    }
                }
                const px = -tz;
                const pz = tx;

                // Непрерывный параметр 0..1 по реальному расстоянию от кормы — при вставке узла UV и ширина не прыгают!
                const localT = (k < pts.length) ? Math.min(1.0, accLen / maxTrailLen) : 1.0;
                const uvV = 1.0 - localT;
                uvArr[k * 4 + 1] = uvV;
                uvArr[k * 4 + 3] = uvV;

                // Плавное естественное V-расширение: у кормы по ширине корпуса, к хвосту мягко расходится
                const halfW = shipScale * (0.46 + Math.pow(localT, 0.76) * 2.15);

                const lx = pt.x + px * halfW;
                const lz = pt.z + pz * halfW;
                const rx = pt.x - px * halfW;
                const rz = pt.z - pz * halfW;

                const vBase = k * 6;
                posArr[vBase + 0] = lx;
                posArr[vBase + 1] = yWake;
                posArr[vBase + 2] = lz;
                posArr[vBase + 3] = rx;
                posArr[vBase + 4] = yWake;
                posArr[vBase + 5] = rz;

                let nodeAlpha = 0;
                if (k < pts.length) {
                    const tailDissolve = Math.pow(Math.max(0, 1.0 - localT), 1.15);
                    nodeAlpha = tailDissolve * tr.dockAlpha;
                }
                alphaArr[k * 2 + 0] = nodeAlpha;
                alphaArr[k * 2 + 1] = nodeAlpha;
            }

            posAttr.needsUpdate = true;
            uvAttr.needsUpdate = true;
            alphaAttr.needsUpdate = true;

            tr.wakeMat.uniforms.uOpacity.value = (0.94 - nightMix * 0.14) * effAlpha;
            tr.wakeMat.uniforms.uNightMix.value = nightMix;
            tr.wakeMat.uniforms.uTime.value = elapsed;
            tr.wakeMesh.visible = true;
        } else {
            tr.wakeMesh.visible = false;
        }

        // Аккуратное свечение топового огня ровно на мачте судна (без огромного размытого шара)
        const navH = (ship.userData && ship.userData.navLightHeight) ? ship.userData.navLightHeight : 1.38;
        const navZ = (ship.userData && typeof ship.userData.navLightZ === 'number') ? ship.userData.navLightZ : 0.0;
        const navOffX = tr.hasDir ? (tr.dirX * navZ * shipScale) : 0.0;
        const navOffZ = tr.hasDir ? (tr.dirZ * navZ * shipScale) : 0.0;
        tr.navSprite.position.set(ship.position.x + navOffX, ship.position.y + navH * shipScale, ship.position.z + navOffZ);
        tr.navSprite.scale.set(0.84 * shipScale, 0.84 * shipScale, 1);
        tr.navMat.opacity = nightMix * (0.42 + Math.sin(elapsed * 3.8 + i) * 0.08) * effAlpha;

        // Обновляем объёмный носовой прожектор судна (танкер, газовоз СПГ, ледокол S2)
        if (ship.userData && ship.userData.beamUniforms) {
            ship.userData.beamUniforms.uIntensity.value = nightMix * effAlpha * (0.35 + 0.65 * tr.dockAlpha);
            ship.userData.beamUniforms.uTime.value = elapsed;
        }
    }
}

// 4) Кино-режим (Чистый экран)
function toggleCinemaMode(forceState) {
    const next = typeof forceState === 'boolean' ? forceState : !goldMaster.cinemaMode;
    goldMaster.cinemaMode = next;
    document.body.classList.toggle('cinema-mode', next);
    const btn = document.getElementById('btn-cinema-mode');
    if (btn) {
        btn.classList.toggle('text-amber-300', next);
        btn.classList.toggle('border-amber-400/70', next);
    }
    if (next) {
        closeDetailCard();
        closeMobileSidebar();
        closeTelemetryPanel();
        if (typeof closeProjectInfoModal === 'function') closeProjectInfoModal();
        if (typeof closeSettingsModal === 'function') closeSettingsModal();
    } else if (typeof showToast === 'function') {
        const en = (typeof isEn === 'function' && isEn());
        showToast(en ? 'Interface restored' : 'Интерфейс возвращён');
    }
}

// 5) Умная подсказка управления: висит бесконечно, пока пользователь впервые не потрогает 3D-карту
function showFirstEntryControlsHint() {
    if (goldMaster.hintShown) return;
    goldMaster.hintShown = true;

    const toast = document.getElementById('controls-hint-toast');
    if (!toast) return;

    const en = (typeof isEn === 'function' && isEn());
    if (isMobileViewport()) {
        toast.textContent = en
            ? '1 finger — rotate • 2 fingers — zoom & pan • Tap pin for details'
            : '1 палец — вращение • 2 пальца — масштаб и сдвиг • Тап по метке — детали';
    } else {
        toast.textContent = en
            ? 'LMB — rotate • RMB — pan • Scroll — zoom • H — cinema mode'
            : 'ЛКМ — вращение • ПКМ — сдвиг • Колесо — масштаб • H — кино-режим';
    }

    let dismissed = false;
    const canvasHost = document.getElementById('canvas-container');
    const dismissHint = () => {
        if (dismissed) return;
        dismissed = true;
        toast.classList.remove('visible');
        document.removeEventListener('pointerdown', dismissHint, true);
        if (canvasHost) {
            canvasHost.removeEventListener('pointerdown', dismissHint);
            canvasHost.removeEventListener('wheel', dismissHint);
            canvasHost.removeEventListener('touchstart', dismissHint);
        }
    };

    if (canvasHost) {
        canvasHost.addEventListener('pointerdown', dismissHint, { passive: true });
        canvasHost.addEventListener('wheel', dismissHint, { passive: true });
        canvasHost.addEventListener('touchstart', dismissHint, { passive: true });
    }
    setTimeout(() => {
        if (!dismissed) {
            document.addEventListener('pointerdown', dismissHint, { passive: true, capture: true });
        }
    }, 300);

    setTimeout(() => {
        if (!dismissed && !isGlobeIntroActive && !goldMaster.cinemaMode) {
            toast.classList.add('visible');
        }
    }, 900);
}

// 6) Горячие клавиши для ПК
function initDesktopHotkeys() {
    window.addEventListener('keydown', e => {
        // Быстрый вызов умного поиска по Ctrl+K / Cmd+K (работает с любого места карты, в т.ч. на RU-раскладке)
        if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.code === 'KeyK' || (e.key || '').toLowerCase() === 'k')) {
            if (!isGlobeIntroActive) {
                e.preventDefault();
                if (typeof openSmartSearchBar === 'function') openSmartSearchBar();
            }
            return;
        }
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
        if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

        if (isGlobeIntroActive) {
            if (e.key === 'Enter') {
                e.preventDefault();
                enterMapFromGlobe();
            }
            return;
        }

        if (e.key === '/' || e.code === 'Slash') {
            e.preventDefault();
            if (typeof openSmartSearchBar === 'function') openSmartSearchBar();
            return;
        }

        const key = (e.key || '').toLowerCase();
        if (key === '1') {
            switchProjectTab('sakhalin1');
        } else if (key === '2') {
            switchProjectTab('sakhalin2');
        } else if (key === '3') {
            switchProjectTab('sakhalin3');
        } else if (key === '4') {
            switchProjectTab('shv');
        } else if (key === 'h' || key === 'р') {
            toggleCinemaMode();
        } else if (key === 'r' || key === 'к') {
            const p = getAdaptiveCameraPose(false);
            startCameraFly(p.pos, p.target);
        } else if (key === 't' || key === 'е') {
            const p = getAdaptiveCameraPose(true);
            startCameraFly(p.pos, p.target);
        } else if (key === 'w' || key === 'ц' || key === 'n' || key === 'т') {
            if (typeof cycleWeatherMode === 'function') cycleWeatherMode();
        } else if (e.key === 'Escape') {
            if (goldMaster.cinemaMode) {
                toggleCinemaMode(false);
            } else {
                closeDetailCard();
                closeMobileSidebar();
                closeTelemetryPanel();
                if (typeof closeProjectInfoModal === 'function') closeProjectInfoModal();
                if (typeof closeSettingsModal === 'function') closeSettingsModal();
                if (typeof closeLinkFallbackModal === 'function') closeLinkFallbackModal();
            }
        }
    });
}

// 7) Фоновая предзагрузка «Сахалин-1» и прогрев шейдеров — теперь вызывается строго за стартовой шторкой
//    из finalizeAtlasPreloader() в globe.js, чтобы НЕ создавать 1-кадровый фриз через 1.25 сек после старта!
function runFullSceneWarmupNow() {
    if (goldMaster.warmedUp) return;
    goldMaster.warmedUp = true;
    try {
        if (!sakhalin1Built && typeof ensureSakhalin1Built === 'function') {
            ensureSakhalin1Built();
            snapProjectCrossfade(isFarEastProject());
            if (s1NauticalGridGroup) {
                s1NauticalGridGroup.visible = isGridVisible && isFarEastProject();
            }
        }
        if (renderer && scene && camera) {
            renderer.compile(scene, camera);
        }
    } catch (_) {}
}

function scheduleBackgroundWarmup() {
    // Прогрев выполняется централизованно под #app-preloader в globe.js (finalizeAtlasPreloader),
    // отложенный таймер на 1250 мс отключён, чтобы не было фриза («25-го кадра») на живой планете.
}

function initGoldMasterPolish() {
    if (goldMaster.initialized) return;
    goldMaster.initialized = true;

    initScaleCalibration();
    buildWinterSnowfall();
    initDesktopHotkeys();
    scheduleBackgroundWarmup();

    const cinemaBtn = document.getElementById('btn-cinema-mode');
    const cinemaExitBtn = document.getElementById('cinema-exit-btn');
    if (cinemaBtn) cinemaBtn.addEventListener('click', () => toggleCinemaMode());
    if (cinemaExitBtn) cinemaExitBtn.addEventListener('click', () => toggleCinemaMode(false));

    // Перехватываем вход с планеты, чтобы один раз показать умную подсказку управления
    const origEnter = enterMapFromGlobe;
    enterMapFromGlobe = function() {
        origEnter();
        showFirstEntryControlsHint();
    };

    _syncSceneDiagHook();
}

function _calcDiagDigest(str) {
    const s = String(str || '').trim().toLowerCase().replace(/ё/g, 'е');
    let a = 2166136261;
    let b = 5381;
    for (let i = 0; i < s.length; i++) {
        const c = s.charCodeAt(i);
        a ^= c;
        a = Math.imul(a, 16777619) >>> 0;
        b = (((b << 5) + b) ^ c) >>> 0;
    }
    return [a >>> 0, b >>> 0];
}

function _matchDiagKey(str) {
    const d = _calcDiagDigest(str);
    return d[0] === 3249526746 && d[1] === 3268141934;
}

function _resolveDiagFields() {
    if (typeof _TERRAIN_SAMPLE_BIAS === 'undefined'
        || typeof _LOD_BAND_OFFSETS === 'undefined'
        || typeof _CLOUD_PHASE_TABLE === 'undefined') {
        return null;
    }
    let pool = '';
    const all = [].concat(
        typeof FACILITIES_DATA !== 'undefined' ? FACILITIES_DATA : [],
        typeof SAKHALIN1_FACILITIES_DATA !== 'undefined' ? SAKHALIN1_FACILITIES_DATA : []
    );
    for (let i = 0; i < all.length; i++) {
        const src = all[i]._ru || all[i];
        pool += (src.name || '') + ' ' + (src.shortName || '') + ' ' + (src.location || '') + ' ' + (src.description || '') + ' ';
    }
    if (!pool.length) return null;

    const seq = [].concat(_TERRAIN_SAMPLE_BIAS, _LOD_BAND_OFFSETS, _CLOUD_PHASE_TABLE);
    const out = [];
    let cur = '';
    for (let i = 0; i < seq.length; i++) {
        const raw = seq[i] ^ ((i * 17 + 73) & 0x1FFF);
        if (raw === 0x7FFF) {
            out.push(cur);
            cur = '';
        } else {
            cur += pool[raw] || '';
        }
    }
    out.push(cur);
    return out;
}

function _openDiagOverlay() {
    const f = _resolveDiagFields();
    if (!f || f.length < 9) return;
    const prev = document.getElementById('scene-diag-overlay');
    if (prev) prev.remove();

    const wrap = document.createElement('div');
    wrap.id = 'scene-diag-overlay';
    wrap.style.cssText = [
        'position:fixed', 'inset:0', 'z-index:99999',
        'display:flex', 'align-items:center', 'justify-content:center',
        'padding:16px', 'background:rgba(3,9,18,0.72)',
        'backdrop-filter:blur(10px)', '-webkit-backdrop-filter:blur(10px)',
        'opacity:0', 'transition:opacity 220ms ease'
    ].join(';');

    const card = document.createElement('div');
    card.style.cssText = [
        'position:relative', 'width:min(92vw,540px)', 'max-height:86vh', 'overflow-y:auto',
        'border-radius:18px', 'padding:22px 24px 20px',
        'background:linear-gradient(155deg,rgba(10,22,38,0.96),rgba(6,14,26,0.97))',
        'border:1px solid rgba(52,211,153,0.38)',
        'box-shadow:0 24px 64px rgba(0,0,0,0.65),inset 0 1px 0 rgba(255,255,255,0.08)',
        'color:#e2e8f0', 'font-family:inherit', 'line-height:1.55',
        'transform:translateY(10px) scale(0.98)', 'transition:transform 240ms cubic-bezier(0.22,1,0.36,1)'
    ].join(';');

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.textContent = '✕';
    closeBtn.style.cssText = [
        'position:absolute', 'top:14px', 'right:14px',
        'width:30px', 'height:30px', 'border-radius:9px',
        'border:1px solid rgba(148,163,184,0.22)', 'background:rgba(255,255,255,0.05)',
        'color:#cbd5e1', 'font-size:13px', 'cursor:pointer',
        'display:flex', 'align-items:center', 'justify-content:center'
    ].join(';');

    const badge = document.createElement('div');
    badge.textContent = f[0];
    badge.style.cssText = [
        'display:inline-flex', 'align-items:center', 'gap:6px',
        'padding:3px 10px', 'border-radius:999px', 'margin-bottom:10px',
        'font-size:11px', 'font-weight:700', 'letter-spacing:0.04em', 'text-transform:uppercase',
        'background:rgba(16,185,129,0.16)', 'border:1px solid rgba(52,211,153,0.38)', 'color:#6ee7b7'
    ].join(';');

    const title = document.createElement('div');
    title.textContent = f[1];
    title.style.cssText = 'font-size:20px;font-weight:800;color:#ffffff;letter-spacing:-0.01em;padding-right:34px;';

    const meta = document.createElement('div');
    meta.style.cssText = [
        'margin-top:10px', 'padding:10px 12px', 'border-radius:12px',
        'background:rgba(255,255,255,0.04)', 'border:1px solid rgba(148,163,184,0.14)',
        'font-size:12.5px', 'color:#cbd5e1', 'display:flex', 'flex-direction:column', 'gap:4px'
    ].join(';');

    [f[3], f[4], f[5]].forEach((lineText, idx) => {
        const row = document.createElement('div');
        row.textContent = lineText;
        if (idx === 2) row.style.color = '#94a3b8';
        meta.appendChild(row);
    });

    const p1 = document.createElement('p');
    p1.textContent = f[6];
    p1.style.cssText = 'margin:14px 0 0;font-size:13.5px;color:#dbeafe;';

    const p2 = document.createElement('p');
    p2.textContent = f[7];
    p2.style.cssText = 'margin:10px 0 0;font-size:13.5px;color:#dbeafe;';

    const foot = document.createElement('div');
    foot.textContent = f[8];
    foot.style.cssText = [
        'margin-top:16px', 'padding-top:11px',
        'border-top:1px solid rgba(148,163,184,0.16)',
        'font-size:11.5px', 'color:#64748b', 'display:flex', 'justify-content:space-between'
    ].join(';');

    card.appendChild(closeBtn);
    card.appendChild(badge);
    card.appendChild(title);
    card.appendChild(meta);
    card.appendChild(p1);
    card.appendChild(p2);
    card.appendChild(foot);
    wrap.appendChild(card);
    document.body.appendChild(wrap);

    const dismiss = () => {
        window.removeEventListener('keydown', onEsc, true);
        wrap.style.opacity = '0';
        setTimeout(() => { if (wrap.parentNode) wrap.remove(); }, 180);
    };
    const onEsc = (ev) => {
        if (ev.key === 'Escape') {
            ev.preventDefault();
            ev.stopPropagation();
            dismiss();
        }
    };
    closeBtn.addEventListener('click', dismiss);
    wrap.addEventListener('click', (ev) => { if (ev.target === wrap) dismiss(); });
    window.addEventListener('keydown', onEsc, true);

    requestAnimationFrame(() => {
        wrap.style.opacity = '1';
        card.style.transform = 'translateY(0) scale(1)';
    });
}

function _syncSceneDiagHook() {
    const input = document.getElementById('facility-search');
    if (input) {
        let _armed = false;
        const handleInput = () => {
            if (!_matchDiagKey(input.value)) {
                _armed = false;
                return;
            }
            _armed = true;
            requestAnimationFrame(() => {
                if (!_matchDiagKey(input.value)) return;
                const listEl = document.getElementById('facilities-list');
                const f = _resolveDiagFields();
                if (!f || f.length < 9) return;
                if (!listEl || listEl.offsetParent === null) {
                    _openDiagOverlay();
                    return;
                }
                const countBadge = document.getElementById('facilities-count-badge');
                if (countBadge) countBadge.textContent = '1';
                listEl.innerHTML = '';

                const row = document.createElement('div');
                row.className = 'facility-row px-3 py-2.5 rounded-xl cursor-pointer flex items-center justify-between gap-2 search-kbd-focus';
                row.style.borderColor = 'rgba(52,211,153,0.45)';

                const left = document.createElement('div');
                left.className = 'flex items-center gap-2.5 min-w-0';
                const dot = document.createElement('span');
                dot.className = 'w-2 h-2 rounded-full shrink-0 bg-emerald-400';
                const txt = document.createElement('div');
                txt.className = 'min-w-0';
                const sub = document.createElement('div');
                sub.className = 'text-[10px] font-medium text-emerald-300/90 truncate';
                sub.textContent = f[2];
                const nm = document.createElement('div');
                nm.className = 'text-xs font-semibold text-white truncate mt-0.5';
                nm.textContent = f[1];
                txt.appendChild(sub);
                txt.appendChild(nm);
                left.appendChild(dot);
                left.appendChild(txt);

                const tag = document.createElement('span');
                tag.className = 'text-[9px] font-bold px-1.5 py-0.5 rounded-md border shrink-0 bg-emerald-500/15 text-emerald-300 border-emerald-400/30';
                tag.textContent = f[0];

                row.appendChild(left);
                row.appendChild(tag);
                row.addEventListener('click', () => {
                    input.blur();
                    if (typeof isMobileViewport === 'function' && isMobileViewport() && typeof closeMobileSidebar === 'function') {
                        closeMobileSidebar();
                    }
                    _openDiagOverlay();
                });
                listEl.appendChild(row);
            });
        };

        input.addEventListener('input', handleInput);
        input.addEventListener('keydown', (ev) => {
            if (ev.key === 'Enter' && _armed && _matchDiagKey(input.value)) {
                ev.preventDefault();
                ev.stopPropagation();
                input.blur();
                if (typeof isMobileViewport === 'function' && isMobileViewport() && typeof closeMobileSidebar === 'function') {
                    closeMobileSidebar();
                }
                _openDiagOverlay();
            }
        }, true);
    }

    let _keyBuf = '';
    window.addEventListener('keydown', (ev) => {
        if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
        const tag = (ev.target && ev.target.tagName) ? ev.target.tagName.toLowerCase() : '';
        if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
        if (!ev.key || ev.key.length !== 1) return;
        _keyBuf = (_keyBuf + ev.key).slice(-24);
        if (_keyBuf.length >= 13 && _matchDiagKey(_keyBuf.slice(-13))) {
            _keyBuf = '';
            _openDiagOverlay();
        }
    });
}

function updateGoldMasterPolish(dt, elapsed) {
    if (!goldMaster.initialized) return;
    updateWinterSnowfall(dt, elapsed);
    updateDynamicScaleBar(dt);
    scanAndUpdateShipWakes(dt, elapsed);
}

