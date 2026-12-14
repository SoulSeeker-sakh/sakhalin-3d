# Архитектура проекта «Интерактивная 3D-карта Сахалин-2 и Сахалин-1»

Краткая шпаргалка по порядку загрузки скриптов, глобальному состоянию и синхронизации файлов.
Нужна, чтобы вносить точечные правки, не сканируя весь `src/`.

---

## 1. Почему глобальные скрипты (без ES-модулей)
Проект открывается локально по `file://` двойным кликом по главному HTML-файлу **без локального сервера**.
Из-за политики CORS браузеров модули `<script type="module">` на `file://` не работают, поэтому все файлы `src/` подключаются обычными тегами `<script src="...">` в строгом порядке и делят общую глобальную область видимости.

---

## 2. Порядок загрузки скриптов (критично!)

Внешние CDN:
1. `Tailwind CSS`
2. `Three.js r128` (`three.min.js`)
3. `OrbitControls.js` (`three@0.128.0`)

Локальные модули `src/` (порядок в `Интерактивная_3D_карта_проекта_«Сахалин_2»_v29.html` и `index.html`):
1. `src/core/state.js` — глобальное состояние, диагностика ошибок, проекция `lonLatToXZ()`, режим ПК/Телефон.
2. `src/data/coastline.js` — полигон береговой линии Сахалина.
3. `src/data/facilities.js` — справочники объектов S2 / S1 / S3 / СХВ, городов, природы, пресетов.
4. `src/data/blender-infra-models.js` — **геометрия (~1.1 МБ, не читать целиком)**, отредактированные в Blender 3D-модели инфраструктуры (`buildBlenderInfraModel`).
4. `src/data/partner-logos-data.js` — **base64 (117 КБ, не читать целиком)**, встроенные логотипы.
5. `src/terrain/utils.js` — `localStorage`, проверка полигона, расчёт высот рельефа (`getSakhalinElevation`).
6. `src/terrain/ocean-and-island.js` — 3D-остров, океан, сезоны Лето/Зима, льдины.
7. `src/sakhalin2/models.js` — 3D-модели платформ, СПГ, ТОН, маяка, судов S2.
8. `src/sakhalin2/environment.js` — Тюлений/Монерон, природа, прибой, X-Ray, тайга, огни, вертолёт.
9. `src/sakhalin2/pipelines.js` — трубопроводы S2 и ВПУ.
10. `src/sakhalin2/scene.js` — расстановка объектов S2, маршруты, DOM-маркеры.
11. `src/sakhalin1/far-east-terrain.js` — материк ДВ, реки, Ханка, Шантары.
12. `src/sakhalin1/models-and-pipelines.js` — 3D-модели и трубопроводы S1, ВПУ Де-Кастри.
13. `src/sakhalin1/clouds-and-neighbors.js` — облака (`worldClouds`), соседние страны, Курилы, сетка S1.
14. `src/sakhalin1/project-switch.js` — ленивая сборка S1, переключение `S2 ↔ S1`, проекция DOM-меток.
15. `src/ui/controls.js` — шторки, карточки, камера, автотур, телеметрия, свайпы.
16. `src/engine/main-loop.js` — `initScene()`, подписки событий, главный цикл `animate()`.
17. `src/intro/sakhgu-emblem-data.js` — **base64 (481 КБ, не читать целиком)**, эмблема СахГУ.
18. `src/intro/globe.js` — стартовый 3D-глобус, влёт в карту и возврат.
19. `src/polish/device-and-effects.js` — лимиты камеры, снегопад, масштабная линейка, кино-режим, прогрев S1.
20. `src/sakhalin1/alive-world.js` — живой мир ДВ (мосты, космодром, паром, самолёты, киты, Тятя).
21. `src/sakhalin1/alive-ice-and-infra.js` — зимние Шантары, припай, ледокол, Zoom LOD промзон S1.
22. `src/audio/sound.js` — фильтр «Натуральный» и процедурный Web Audio звук.
23. `src/sakhalin2/runtime.js` — рантайм S2 (живой вертолёт, ВПУ, карточка «Три Брата»).
24. `src/i18n/i18n.js` — локализация RU / EN.
25. `src/engine/bootstrap.js` — финальная точка входа `startApp()`.
26. *(Только в `Синематик_Сахалин_3D.html`)* `src/cinematic/director.js` — режиссёр 90-секундного ролика.

---

## 3. Цепочка запуска (`src/engine/bootstrap.js`)

При `DOMContentLoaded` / `load` однократно вызывается `startApp()`:
1. `initScene()` (`src/engine/main-loop.js`) — создаёт `scene`, `camera`, `renderer`, `controls`, остров и сцену S2.
2. `syncDeviceCameraLimits()` (`src/polish/device-and-effects.js`) — лимиты камеры под ПК/Телефон.
3. `initGoldMasterPolish()` (`src/polish/device-and-effects.js`) — снегопад, шкала масштаба, горячие клавиши.
4. `initSakhalin2Runtime()` (`src/sakhalin2/runtime.js`) — живой рантайм S2.
5. `initSoundDesignV25()` (`src/audio/sound.js`) — инициализация Web Audio.
6. `applyPermanentNaturalFilter()` (`src/audio/sound.js`) — визуальный фильтр сцены.
7. `animate()` (`src/engine/main-loop.js`) — запуск цикла `requestAnimationFrame`.
8. `initGlobeIntro()` (`src/intro/globe.js`) — стартовый 3D-глобус поверх карты.

Ошибки перехватываются через `window.error` / `unhandledrejection` → `showRuntimeError(err)` → баннер `#error-banner`.

---

## 4. Главные глобальные переменные (`src/core/state.js`)

- **Проекция:** `CENTER_LON`, `CENTER_LAT`, `LAT_SCALE`, `LON_SCALE`, `lonLatToXZ(lon, lat)`, `lonLatToVec3(lon, lat, y)`.
- **Three.js ядро:** `scene`, `camera`, `renderer`, `controls`, `raycaster`, `mouse`, `clock`.
- **Состояние режимов:** `activeProject` (`'sakhalin2'` / `'sakhalin1'` / `'sakhalin3'` / `'shv'`), `activeFacilityId`, `isGlobeIntroActive`, `isNightMode` / `nightMix`, `isWinterMode` / `winterMix`, `isFlowEnabled`, `areLabelsVisible`, `platformModePreference`.
- **Группы и карты объектов:**
  - S2: `sakhalin2Group`, `facilityModelsMap`, `markerDomMap`, `clickableObjects`, `pipelineSegments`, `movingShips`.
  - S1 / ДВ: `sakhalin1Built`, `sakhalin1Group`, `s1FacilityModelsMap`, `s1MarkerDomMap`, `s1ClickableObjects`, `s1PipelineSegments`, `s1MovingShips`.

---

## 5. Связь и синхронизация файлов проекта

| Файл | Роль | Когда обновлять |
|---|---|---|
| `Интерактивная_3D_карта_проекта_«Сахалин_2»_v29.html` | Главный локальный файл запуска (`file://`) | При любых правках HTML-разметки или списка `<script>`. |
| `index.html` | Копия для GitHub Pages / PWA | Синхронизировать при правках разметки или `<script>` в `v29.html`. |
| `Синематик_Сахалин_3D.html` | Отдельный вход для 3D-синематика | Синхронизировать, если добавляется новый файл в `src/`. |
| `sw.js` | Service Worker (кэш PWA `CACHE_NAME`) | Добавить новый файл в массив `ASSETS` и поднять версию `CACHE_NAME`, если добавлялись модули `src/`. |
| `portable/Сахалин_3D_карта.html` | Автономная однофайловая сборка | Пересобирать только по запросу перед выдачей/презентацией (содержит весь код внутри). |

---

## 6. Идеи на будущее (пока не внедрено)
- **Скрипт пересборки `tools/build.ps1`:** брать `v29.html` как источник правды, автоматически синхронизировать `index.html` и собирать однофайловый `portable/Сахалин_3D_карта.html` (встраивая `src/styles/main.css` и все 25 локальных `<script src="src/...">` с предварительным бэкапом и прогоном `tools/check.ps1`).

