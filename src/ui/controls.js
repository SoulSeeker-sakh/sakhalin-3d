'use strict';

// =========================================================================
// [BLOCK:UI_CAMERA]
// 9. УПРАВЛЕНИЕ МОБИЛЬНЫМИ ШТОРКАМИ, КАМЕРОЙ И ВЫБОРОМ ОБЪЕКТОВ
// =========================================================================
function setMobileBackdrop(visible) {
    const bd = document.getElementById('mobile-backdrop');
    if (!bd) return;
    if (visible && isMobileViewport()) {
        bd.classList.remove('opacity-0', 'pointer-events-none');
        bd.classList.add('opacity-100', 'pointer-events-auto');
    } else {
        bd.classList.add('opacity-0', 'pointer-events-none');
        bd.classList.remove('opacity-100', 'pointer-events-auto');
    }
}

let isMobileSidebarFullscreen = false;
let mobileSidebarStage = 'normal'; // 'compact' | 'normal' | 'fullscreen'
let _mobileSidebarCloseTimer = null;
let mobileDetailStage = 'normal'; // 'collapsed' | 'normal' | 'fullscreen'

function syncMobileSidebarProjectLabel() {
    const lbl = document.getElementById('mobile-sidebar-project-label');
    if (!lbl) return;
    const sub = document.getElementById('header-brand-sub');
    const title = document.getElementById('header-brand-title');
    const parts = [sub ? sub.textContent.trim() : '', title ? title.textContent.trim() : ''].filter(Boolean);
    if (parts.length) lbl.textContent = parts.join(' • ');
}

function setMobileSidebarStage(stage) {
    const next = (stage === 'compact' || stage === 'fullscreen') ? stage : 'normal';
    mobileSidebarStage = next;
    isMobileSidebarFullscreen = (next === 'fullscreen');
    const en = (typeof isEn === 'function' && isEn());
    const sb = document.getElementById('sidebar-panel');
    const btn = document.getElementById('btn-toggle-sidebar-size');
    const chev = document.getElementById('sidebar-size-chevron');
    if (sb) {
        sb.style.height = '';
        sb.style.maxHeight = '';
        sb.classList.remove('sheet-dragging');
        sb.classList.toggle('sheet-compact', next === 'compact');
        sb.classList.toggle('sheet-fullscreen', next === 'fullscreen');
    }
    if (btn) {
        const label = next === 'fullscreen'
            ? (en ? 'Smaller' : 'Меньше')
            : (en ? 'Full screen' : 'На весь экран');
        btn.setAttribute('title', label);
        btn.setAttribute('aria-label', label);
        btn.classList.toggle('proj-badge-accent', next === 'fullscreen');
    }
    if (chev) {
        chev.style.transform = next === 'fullscreen' ? 'rotate(180deg)' : 'rotate(0deg)';
    }
}

function setMobileSidebarFullscreen(full) {
    setMobileSidebarStage(full ? 'fullscreen' : 'normal');
}

function toggleMobileSidebarSize() {
    setMobileSidebarStage(mobileSidebarStage === 'fullscreen' ? 'normal' : 'fullscreen');
}

function setMobileLegendExpanded(expanded) {
    const card = document.getElementById('sidebar-legend-card');
    const btn = document.getElementById('btn-toggle-legend');
    const chev = document.getElementById('sidebar-legend-chevron');
    const en = (typeof isEn === 'function' && isEn());
    const next = !!expanded;
    if (card) card.classList.toggle('legend-expanded', next);
    if (btn) {
        const label = next
            ? (en ? 'Collapse legend' : 'Свернуть условные обозначения')
            : (en ? 'Expand legend' : 'Показать условные обозначения');
        btn.setAttribute('title', label);
        btn.setAttribute('aria-label', label);
        btn.setAttribute('aria-expanded', next ? 'true' : 'false');
        btn.classList.toggle('proj-badge-accent', next);
    }
    if (chev) {
        chev.style.transform = next ? 'rotate(180deg)' : 'rotate(0deg)';
    }
}

function toggleMobileLegend() {
    const card = document.getElementById('sidebar-legend-card');
    if (!card) return;
    setMobileLegendExpanded(!card.classList.contains('legend-expanded'));
}

function openMobileSidebar() {
    const _ht = document.getElementById('controls-hint-toast');
    if (_ht) _ht.classList.remove('visible');
    const sb = document.getElementById('sidebar-panel');
    const card = document.getElementById('detail-card');
    if (_mobileSidebarCloseTimer) {
        clearTimeout(_mobileSidebarCloseTimer);
        _mobileSidebarCloseTimer = null;
    }
    closeTelemetryPanel();
    if (card && isMobileViewport()) {
        card.classList.add('hidden');
        card.classList.remove('flex');
    }
    syncMobileSidebarProjectLabel();
    setMobileLegendExpanded(false);
    sb.classList.remove('hidden', 'sheet-visible');
    sb.classList.add('flex', 'mobile-open-forced');
    setMobileSidebarStage('normal');
    setMobileBackdrop(true);
    requestAnimationFrame(() => {
        requestAnimationFrame(() => {
            sb.classList.add('sheet-visible');
        });
    });
}

function closeMobileSidebar() {
    const sb = document.getElementById('sidebar-panel');
    if (isMobileViewport() && sb) {
        sb.classList.remove('sheet-visible', 'sheet-dragging');
        sb.style.height = '';
        sb.style.maxHeight = '';
        if (_mobileSidebarCloseTimer) clearTimeout(_mobileSidebarCloseTimer);
        _mobileSidebarCloseTimer = setTimeout(() => {
            _mobileSidebarCloseTimer = null;
            if (!sb.classList.contains('sheet-visible')) {
                sb.classList.add('hidden');
                sb.classList.remove('flex', 'mobile-open-forced');
                setMobileSidebarStage('normal');
                setMobileLegendExpanded(false);
            }
        }, 280);
    }
    setMobileBackdrop(false);
}

function setMobileDetailStage(stage) {
    const next = (stage === 'fullscreen') ? 'fullscreen' : 'normal';
    mobileDetailStage = next;
    isMobileDetailCollapsed = false;
    const en = (typeof isEn === 'function' && isEn());
    const card = document.getElementById('detail-card');
    const btn = document.getElementById('btn-toggle-detail-size');
    const chev = document.getElementById('detail-size-chevron');
    if (!card) return;
    card.classList.remove('sheet-collapsed');
    card.classList.toggle('sheet-fullscreen', next === 'fullscreen');
    if (btn) {
        const label = next === 'fullscreen'
            ? (en ? 'Smaller' : 'Меньше')
            : (en ? 'Full screen' : 'На весь экран');
        btn.setAttribute('title', label);
        btn.setAttribute('aria-label', label);
        btn.classList.toggle('proj-badge-accent', next === 'fullscreen');
    }
    if (chev) {
        chev.style.transform = next === 'fullscreen' ? 'rotate(180deg)' : 'rotate(0deg)';
    }
}

function setMobileDetailCollapsed(collapsed) {
    setMobileDetailStage('normal');
}

function cycleMobileDetailSize() {
    setMobileDetailStage(mobileDetailStage === 'fullscreen' ? 'normal' : 'fullscreen');
}

function updateShipStatusCard(ship) {
    const statusBox = document.getElementById('card-ship-status');
    if (!statusBox) return;
    if (!ship) {
        statusBox.classList.add('hidden');
        return;
    }
    statusBox.classList.remove('hidden');
    const stText = document.getElementById('ship-status-text');
    const stPhase = document.getElementById('ship-status-phase');
    const trShip = (typeof translateShipLiveText === 'function') ? translateShipLiveText : (s => s);
    if (stText) stText.textContent = trShip(ship.statusText);
    if (stPhase) stPhase.textContent = trShip(ship.phaseLabel);

    const dot = document.getElementById('ship-status-dot');
    const progWrap = document.getElementById('ship-progress-wrap');
    const progBar = document.getElementById('ship-progress-bar');

    if (ship.state === 'docked') {
        dot.className = 'w-2 h-2 rounded-full shrink-0';
        dot.style.backgroundColor = 'var(--proj-accent)';
        progWrap.classList.remove('hidden');
        progBar.style.width = `${Math.round(ship.progress * 100)}%`;
    } else {
        dot.className = 'w-2 h-2 rounded-full bg-emerald-400 shrink-0';
        dot.style.backgroundColor = '';
        progWrap.classList.add('hidden');
    }
}

function startCameraFly(endPos, endTarget, options) {
    const opts = options || {};
    const dist = camera ? camera.position.distanceTo(endPos) : 0;
    const isTopDownDest = Math.abs(endPos.x - endTarget.x) < 12 && Math.abs(endPos.z - endTarget.z) < 55 && endPos.y > 180;

    cameraTransition.active = true;
    cameraTransition.progress = 0;
    cameraTransition.duration = opts.duration !== undefined
        ? opts.duration
        : (dist > 140 ? 1.38 : 1.12);
    cameraTransition.arcHeight = opts.arcHeight !== undefined
        ? opts.arcHeight
        : (isTopDownDest ? 0 : Math.min(24, dist * 0.07));
    cameraTransition.smoothMode = opts.smoothMode !== undefined ? Boolean(opts.smoothMode) : true;
    cameraTransition.followShipId = opts.followShipId || null;
    cameraTransition.followOffset = opts.followOffset ? opts.followOffset.clone() : null;
    cameraTransition.startPos.copy(camera.position);
    cameraTransition.startTarget.copy(controls.target);
    cameraTransition.endPos.copy(endPos);
    cameraTransition.endTarget.copy(endTarget);
}

function updateShipRouteHighlight() {
    const isS1 = isFarEastProject();
    const chainMap = isS1 ? SAKHALIN1_CHAIN_MAP : FACILITY_CHAIN_MAP;
    const chainInfo = activeFacilityId ? chainMap[activeFacilityId] : null;
    const linkedShips = chainInfo ? chainInfo.ships : [];

    movingShips.forEach(s => {
        const isSel = !isS1 && (s.facility.id === activeFacilityId || linkedShips.includes(s.facility.id));
        const isVis = !isS1 && (currentFilter === 'all' || s.facility.category === currentFilter);
        s.routeLine.visible = isVis;
        s.routeMat.opacity = isSel ? 0.90 : (chainInfo ? 0.16 : 0.28);
    });

    if (sakhalin1Built) {
        const isS1Only = (activeProject === 'sakhalin1');
        s1MovingShips.forEach(s => {
            const isSel = isS1Only && (s.facility.id === activeFacilityId || linkedShips.includes(s.facility.id));
            const isVis = isS1Only && (currentFilter === 'all' || s.facility.category === currentFilter);
            s.routeLine.visible = isVis;
            s.routeMat.opacity = isSel ? 0.92 : (chainInfo ? 0.20 : 0.36);
        });
    }
}

function highlightPipelineChain(facilityId) {
    const isS1 = isFarEastProject();
    const chainMap = isS1 ? SAKHALIN1_CHAIN_MAP : FACILITY_CHAIN_MAP;
    const chainInfo = facilityId ? chainMap[facilityId] : null;
    const segments = isS1 ? s1PipelineSegments : pipelineSegments;
    const particles = isS1 ? s1PipelineFlowParticles : pipelineFlowParticles;
    // Разделение на ветки газа/нефти сохраняется в FACILITY_CHAIN_MAP / SAKHALIN1_CHAIN_MAP,
    // но при выборе любого объекта подсвечивается весь трубопровод текущего просматриваемого проекта целиком
    const defaultProjTags = (isS1 && typeof PROJECT_DEFAULT_PIPES !== 'undefined') ? PROJECT_DEFAULT_PIPES[activeProject] : null;
    const activeTags = isS1 ? defaultProjTags : null;

    for (let i = 0; i < segments.length; i++) {
        const seg = segments[i];
        if (!activeTags) {
            if (seg.mat.transparent) {
                seg.mat.transparent = false;
                seg.mat.needsUpdate = true;
            }
            seg.mat.depthWrite = true;
            seg.mat.opacity = 1.0;
            seg.mat.emissiveIntensity = 0.16;
        } else if (activeTags.includes(seg.chainTag)) {
            if (seg.mat.transparent) {
                seg.mat.transparent = false;
                seg.mat.needsUpdate = true;
            }
            seg.mat.depthWrite = true;
            seg.mat.opacity = 1.0;
            seg.mat.emissiveIntensity = chainInfo ? 0.62 : 0.24;
        } else {
            if (!seg.mat.transparent) {
                seg.mat.transparent = true;
                seg.mat.needsUpdate = true;
            }
            seg.mat.opacity = chainInfo ? 0.24 : 0.18;
            seg.mat.emissiveIntensity = 0.0;
        }
    }

    for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const bs = p.baseScale || 1.0;
        if (!activeTags) {
            p.mesh.scale.setScalar(bs);
        } else if (activeTags.includes(p.chainTag)) {
            p.mesh.scale.setScalar(bs * (chainInfo ? 1.28 : 1.04));
        } else {
            p.mesh.scale.setScalar(bs * (chainInfo ? 0.58 : 0.40));
        }
    }
}

function getFacilityOperatorInfo(facId) {
    if (!facId || !window.PARTNER_LOGOS) return null;
    const s2Ids = new Set([
        'pa-b', 'pa-a', 'uoug-north', 'lun-a', 'obtk', 'nks-2',
        'uoug-south', 'lng-plant', 'tanker-aniva', 'lng-carrier', 'supply-vessel'
    ]);
    if (s2Ids.has(facId)) {
        return {
            logo: window.PARTNER_LOGOS.sakhalinEnergy,
            nameRu: 'ООО «Сахалинская Энергия»',
            nameEn: 'Sakhalin Energy LLC',
            tall: true
        };
    }
    if (facId.startsWith('s3-') || facId === 's1-komsomolsk' || facId === 's1-khabarovsk' || facId === 's1-vladivostok') {
        return {
            logo: window.PARTNER_LOGOS.gazprom,
            nameRu: 'ПАО «Газпром»',
            nameEn: 'PJSC Gazprom',
            tall: false
        };
    }
    const s1RosneftIds = new Set([
        's1-odoptu', 's1-berkut', 's1-orlan', 's1-chayvo', 's1-dekastri', 's1-tanker-dekastri'
    ]);
    if (s1RosneftIds.has(facId) && window.PARTNER_LOGOS.rosneft) {
        return {
            logo: window.PARTNER_LOGOS.rosneft,
            nameRu: 'ПАО «НК «Роснефть» (ООО «Сахалин-1»)',
            nameEn: 'Rosneft (Sakhalin-1 LLC)',
            tall: false
        };
    }
    return null;
}

function renderFacilityCardContent(fac, subTabIndex = 0) {
    const projOverride = (fac.projectOverrides && typeof activeProject !== 'undefined')
        ? fac.projectOverrides[activeProject]
        : null;
    const effFac = projOverride ? Object.assign({}, fac, projOverride) : fac;
    const hasSubTabs = Array.isArray(effFac.subTabs) && effFac.subTabs.length > 0;
    const safeIdx = hasSubTabs ? Math.max(0, Math.min(subTabIndex, effFac.subTabs.length - 1)) : 0;
    const activeTab = hasSubTabs ? effFac.subTabs[safeIdx] : null;

    const badgeText = activeTab ? activeTab.badge : effFac.categoryLabel;
    const codeText = activeTab ? activeTab.code : effFac.code;
    const titleText = activeTab ? activeTab.name : effFac.name;
    const descText = activeTab ? activeTab.description : effFac.description;
    const locText = activeTab ? activeTab.location : effFac.location;
    const specsList = activeTab ? activeTab.specs : effFac.specs;

    const setElText = (elId, val) => { const el = document.getElementById(elId); if (el) el.textContent = val; };
    setElText('card-badge', badgeText);
    const codeEl = document.getElementById('card-code');
    if (codeEl) {
        const norm = (s) => String(s || '').toLowerCase().replace(/[«»"().,—–\-]/g, ' ').replace(/\s+/g, ' ').trim();
        const nCode = norm(codeText);
        const nTitle = norm(titleText);
        const nBadge = norm(badgeText);
        const codeTokens = nCode ? nCode.split(' ').filter(t => t.length >= 2) : [];
        const isDuplicate = !nCode
            || nTitle.includes(nCode)
            || nBadge.includes(nCode)
            || (codeTokens.length > 0 && codeTokens.every(t => nTitle.includes(t) || nBadge.includes(t)));
        if (isDuplicate) {
            codeEl.textContent = '';
            codeEl.classList.add('hidden');
        } else {
            codeEl.textContent = codeText;
            codeEl.classList.remove('hidden');
        }
    }
    setElText('card-title', titleText);
    setElText('card-desc', descText);
    setElText('card-location', locText);

    const opRow = document.getElementById('card-operator-row');
    const opLogo = document.getElementById('card-operator-logo');
    const opName = document.getElementById('card-operator-name');
    if (opRow && opLogo && opName) {
        const opInfo = getFacilityOperatorInfo(fac.id);
        if (opInfo && opInfo.logo) {
            opLogo.src = opInfo.logo;
            const isEn = (typeof currentLang !== 'undefined' && currentLang === 'en');
            opLogo.alt = isEn ? opInfo.nameEn : opInfo.nameRu;
            opLogo.className = opInfo.tall
                ? 'h-6 w-6 object-contain shrink-0'
                : 'h-5 w-auto object-contain shrink-0';
            opName.textContent = isEn ? opInfo.nameEn : opInfo.nameRu;
            opRow.classList.remove('hidden');
        } else {
            opRow.classList.add('hidden');
            opLogo.removeAttribute('src');
            opName.textContent = '';
        }
    }

    const specsGrid = document.getElementById('card-specs');
    const isEnLang = (typeof currentLang !== 'undefined' && currentLang === 'en');
    const enrichMap = (typeof window !== 'undefined' && window.FACILITY_ENRICHMENT) ? window.FACILITY_ENRICHMENT : null;
    const enrichKey = hasSubTabs ? `${fac.id}:${safeIdx}` : fac.id;
    const projEnrichKey = (typeof activeProject !== 'undefined') ? `${fac.id}@${activeProject}` : null;
    const enrich = enrichMap
        ? (enrichMap[enrichKey] || (projEnrichKey && enrichMap[projEnrichKey]) || enrichMap[fac.id] || null)
        : null;

    if (!isEnLang && enrich && enrich.longDesc) {
        setElText('card-desc', enrich.longDesc);
    }

    // Фото-баннер объекта из локальной библиотеки assets/dossier
    const photoWrap = document.getElementById('card-photo-wrap');
    const photoImg = document.getElementById('card-photo-img');
    const photoCap = document.getElementById('card-photo-caption');
    if (photoWrap && photoImg && photoCap) {
        if (enrich && enrich.photo && enrich.photo.src) {
            const localizedCaption = (typeof translateFacilityPhotoCaption === 'function')
                ? translateFacilityPhotoCaption(enrich.photo.caption)
                : (enrich.photo.caption || '');
            photoImg.src = enrich.photo.src;
            photoImg.alt = localizedCaption || titleText;
            photoCap.textContent = localizedCaption || titleText;
            photoWrap.classList.remove('hidden');
            photoWrap.onclick = () => {
                if (typeof openDossierLightbox === 'function') {
                    openDossierLightbox(
                        enrich.photo.src,
                        localizedCaption || titleText,
                        enrich.photo.sourceUrl || fac.url || '',
                        enrich.photo.sourceLabel || ''
                    );
                }
            };
        } else {
            photoWrap.classList.add('hidden');
            photoImg.removeAttribute('src');
            photoWrap.onclick = null;
        }
    }

    // Ключевые факты
    const factsWrap = document.getElementById('card-facts-wrap');
    const factsTitle = document.getElementById('card-facts-title');
    const factsList = document.getElementById('card-facts-list');
    if (factsWrap && factsList) {
        if (!isEnLang && enrich && Array.isArray(enrich.facts) && enrich.facts.length > 0) {
            if (factsTitle) factsTitle.textContent = 'Ключевые факты';
            factsList.innerHTML = enrich.facts.map(f => `<li>${escapeAttr(f)}</li>`).join('');
            factsWrap.classList.remove('hidden');
        } else {
            factsWrap.classList.add('hidden');
            factsList.innerHTML = '';
        }
    }

    // ТТХ (базовые + дополнительные из мини-досье)
    const combinedSpecs = (!isEnLang && enrich && Array.isArray(enrich.extraSpecs) && enrich.extraSpecs.length > 0)
        ? specsList.concat(enrich.extraSpecs)
        : specsList;
    specsGrid.innerHTML = combinedSpecs.map(s => `
        <div class="card-spec-tile">
            <div class="text-[10px] text-slate-400 leading-tight">${escapeAttr(s.label)}</div>
            <div class="text-xs font-semibold text-white mt-0.5 tabular-nums leading-snug">${escapeAttr(s.value)}</div>
        </div>
    `).join('');

    // Роль и связи в проекте
    const relWrap = document.getElementById('card-relations-wrap');
    const relTitle = document.getElementById('card-relations-title');
    const roleText = document.getElementById('card-role-text');
    const relChips = document.getElementById('card-related-chips');
    if (relWrap && roleText && relChips) {
        const hasRole = !isEnLang && enrich && Boolean(enrich.role);
        const hasRel = !isEnLang && enrich && Array.isArray(enrich.related) && enrich.related.length > 0;
        if (hasRole || hasRel) {
            if (relTitle) relTitle.textContent = 'Роль и связи в проекте';
            roleText.textContent = hasRole ? enrich.role : '';
            roleText.classList.toggle('hidden', !hasRole);
            relChips.innerHTML = hasRel
                ? enrich.related.map(r => `
                    <button type="button" class="card-related-chip" data-rel-id="${escapeAttr(r.id)}">
                        <span>${escapeAttr(r.label)}</span>
                        <span aria-hidden="true">→</span>
                    </button>
                `).join('')
                : '';
            relChips.classList.toggle('hidden', !hasRel);
            relChips.querySelectorAll('.card-related-chip').forEach(chip => {
                chip.addEventListener('click', () => {
                    const targetId = chip.dataset.relId;
                    if (!targetId) return;
                    const activeList = getActiveFacilitiesList();
                    if (activeList.some(item => item.id === targetId)) {
                        selectFacility(targetId, true);
                    } else if (typeof jumpFromDossierToFacility === 'function') {
                        jumpFromDossierToFacility(targetId);
                    }
                });
            });
            relWrap.classList.remove('hidden');
        } else {
            relWrap.classList.add('hidden');
            roleText.textContent = '';
            relChips.innerHTML = '';
        }
    }

    // Кнопка перехода прямо в нужную главу большой сводки
    const dossierBtn = document.getElementById('card-dossier-btn');
    const dossierBtnLabel = document.getElementById('card-dossier-btn-label');
    if (dossierBtn && dossierBtnLabel) {
        if (!isEnLang && enrich && enrich.dossier && enrich.dossier.project) {
            dossierBtnLabel.textContent = enrich.dossier.label || 'Читать главу в сводке проекта';
            dossierBtn.classList.remove('hidden');
            dossierBtn.onclick = () => {
                const targetProj = enrich.dossier.project;
                const targetTab = enrich.dossier.tab || 'overview';
                window._dossierReturnContext = null;
                if (typeof switchProjectTab === 'function' && activeProject !== targetProj) {
                    switchProjectTab(targetProj, { skipCameraFly: true, fromDossierJump: true });
                }
                dossierLastTabByProject[targetProj] = targetTab;
                dossierLastScrollByKey[targetProj + ':' + targetTab] = 0;
                openProjectInfoModal(true);
            };
        } else {
            dossierBtn.classList.add('hidden');
            dossierBtn.onclick = null;
        }
    }

    const subWrap = document.getElementById('card-subtabs-wrap');
    const subBox = document.getElementById('card-subtabs');
    if (subWrap && subBox) {
        if (!hasSubTabs) {
            subWrap.classList.add('hidden');
            subBox.innerHTML = '';
        } else {
            subWrap.classList.remove('hidden');
            subBox.innerHTML = fac.subTabs.map((tab, idx) => {
                const isActiveTab = idx === safeIdx;
                const activeCls = isActiveTab
                    ? 'is-active text-white'
                    : 'bg-transparent text-slate-400 border-transparent hover:text-slate-200 hover:bg-white/[0.05]';
                return `
                    <button type="button" data-subtab="${idx}" class="card-subtab-btn py-1.5 px-2.5 rounded-lg border text-[11px] font-bold transition flex items-center justify-center gap-1.5 ${activeCls}">
                        <span class="w-2 h-2 rounded-full shrink-0" style="background-color:${tab.dotColor};"></span>
                        <span class="truncate">${escapeAttr(tab.tabLabel)}</span>
                    </button>
                `;
            }).join('');
            subBox.querySelectorAll('.card-subtab-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    renderFacilityCardContent(fac, Number(btn.dataset.subtab));
                    if (document.body.classList.contains('gfx-high')) {
                        const bodyScroll = document.querySelector('#detail-card .detail-body-scroll');
                        if (bodyScroll) {
                            bodyScroll.classList.remove('ui-swap-anim');
                            void bodyScroll.offsetWidth;
                            bodyScroll.classList.add('ui-swap-anim');
                        }
                    }
                });
            });
        }
    }
}

function selectFacility(id, flyTo = true) {
    const isS1 = isFarEastProject();
    const list = getActiveFacilitiesList();
    const fac = list.find(f => f.id === id);
    if (!fac || !fac.position) return;

    activeFacilityId = id;
    window._shipFollowDetachedId = null;
    if (typeof closeSettingsModal === 'function') closeSettingsModal();
    const tbCardOpen = document.getElementById('three-brothers-card');
    if (tbCardOpen) tbCardOpen.classList.remove('open');

    const activeMarkers = isS1 ? s1MarkerDomMap : markerDomMap;
    const activeModels = isS1 ? s1FacilityModelsMap : facilityModelsMap;

    activeMarkers.forEach((entry, key) => {
        entry.el.classList.toggle('active', key === id);
    });

    activeModels.forEach((entry, key) => {
        const baseScale = (entry.selectionRing.userData && entry.selectionRing.userData.baseScale) ? entry.selectionRing.userData.baseScale : (key === 's1-chayvo' ? 1.65 : 1.0);
        entry.selectionRing.material.opacity = key === id ? 0.92 : 0.26;
        entry.selectionRing.scale.setScalar(key === id ? baseScale * 1.08 : baseScale);
    });

    highlightPipelineChain(id);
    updateShipRouteHighlight();
    renderSidebarList();

    renderFacilityCardContent(fac, 0);

    const websiteBtn = document.getElementById('card-website-btn');
    if (websiteBtn) websiteBtn.href = fac.url;
    const domainHintEl = document.getElementById('card-domain-hint');
    if (domainHintEl) {
        try {
            const domain = new URL(fac.url).hostname.replace(/^www\./, '');
            domainHintEl.textContent = domain;
        } catch (_) {
            domainHintEl.textContent = fac.url;
        }
    }

    const shipObj = getActiveMovingShips().find(s => s.facility.id === id) || null;
    updateShipStatusCard(shipObj);

    const urlEditorBox = document.getElementById('url-editor-box');
    if (urlEditorBox) urlEditorBox.classList.add('hidden');
    const customUrlInput = document.getElementById('custom-url-input');
    if (customUrlInput) customUrlInput.value = fac.url;

    if (typeof isMobileViewport === 'function' && !isMobileViewport()) {
        const setModal = document.getElementById('settings-modal');
        if (setModal && setModal.classList.contains('drawer-open') && typeof closeSettingsModal === 'function') {
            closeSettingsModal();
        }
    }

    const card = document.getElementById('detail-card');
    const wasHidden = card.classList.contains('hidden');
    card.classList.remove('hidden');
    card.classList.add('flex');
    if (typeof syncRightPanelLayoutState === 'function') syncRightPanelLayoutState();
    if (!wasHidden && document.body.classList.contains('gfx-high')) {
        const bodyScroll = card.querySelector('.detail-body-scroll');
        if (bodyScroll) {
            bodyScroll.classList.remove('ui-swap-anim');
            void bodyScroll.offsetWidth;
            bodyScroll.classList.add('ui-swap-anim');
        }
    }

    if (isMobileViewport()) {
        closeTelemetryPanel();
        setMobileDetailCollapsed(true);
        setMobileBackdrop(false);
    }

    // Если выбран полностью подводный объект (например, ПДК «Сахалин-3»), автоматически включаем подводный вид X-Ray,
    // чтобы пользователь сразу видел жёлто-оранжевые комплексы и трубы на морском дне!
    if (fac.isSubseaOnly && !isSubseaMode && typeof toggleSubseaMode === 'function') {
        toggleSubseaMode(true);
    }

    if (flyTo) {
        const baseDistMult = (isMobileViewport() ? 1.18 : 1.0) * (isS1 && !fac.isMovingShip ? 1.55 : 1.0);
        const distMult = fac.isSubseaOnly ? (baseDistMult * 0.72) : baseDistMult;
        const targetPos = new THREE.Vector3(
            fac.position.x + 10.5 * distMult,
            fac.position.y + (fac.isSubseaOnly ? 9.5 : 8.5) * distMult,
            fac.position.z + 10.5 * distMult
        );
        startCameraFly(targetPos, fac.position);
    }
}

function closeDetailCard() {
    const card = document.getElementById('detail-card');
    card.classList.add('hidden');
    card.classList.remove('flex');
    activeFacilityId = null;
    markerDomMap.forEach(entry => entry.el.classList.remove('active'));
    facilityModelsMap.forEach(entry => {
        const baseScale = (entry.selectionRing.userData && entry.selectionRing.userData.baseScale) ? entry.selectionRing.userData.baseScale : 1.0;
        entry.selectionRing.material.opacity = 0.34;
        entry.selectionRing.scale.setScalar(baseScale);
    });
    if (sakhalin1Built) {
        s1MarkerDomMap.forEach(entry => entry.el.classList.remove('active'));
        s1FacilityModelsMap.forEach((entry, key) => {
            const baseScale = (entry.selectionRing.userData && entry.selectionRing.userData.baseScale) ? entry.selectionRing.userData.baseScale : (key === 's1-chayvo' ? 1.65 : 1.0);
            entry.selectionRing.material.opacity = (entry.selectionRing.userData && entry.selectionRing.userData.baseOpacity) ? entry.selectionRing.userData.baseOpacity : 0.34;
            entry.selectionRing.scale.setScalar(baseScale);
        });
    }
    highlightPipelineChain(null);
    updateShipRouteHighlight();
    renderSidebarList();
    if (typeof syncRightPanelLayoutState === 'function') syncRightPanelLayoutState();
}

function cycleFacility(step) {
    const list = getFilteredFacilities();
    if (list.length === 0) return;
    const idx = list.findIndex(f => f.id === activeFacilityId);
    const nextIdx = idx < 0 ? 0 : (idx + step + list.length) % list.length;
    selectFacility(list[nextIdx].id, true);
}

function getAdaptiveCameraPose(isTopDown) {
    const isPortrait = viewportHeight > viewportWidth;
    if (activeProject === 'sakhalin1') {
        if (isTopDown) {
            return {
                pos: new THREE.Vector3(-12, isPortrait ? 195 : 155, -36),
                target: new THREE.Vector3(-12, 0, -40)
            };
        }
        return {
            pos: isPortrait ? new THREE.Vector3(38, 92, 34) : new THREE.Vector3(28, 72, 22),
            target: new THREE.Vector3(-12, 0, -40)
        };
    }
    if (activeProject === 'sakhalin3') {
        if (isTopDown) {
            return {
                pos: new THREE.Vector3(11.5, isPortrait ? 115 : 85, -18),
                target: new THREE.Vector3(11.5, 0, -20.5)
            };
        }
        return {
            pos: isPortrait ? new THREE.Vector3(46, 44, 14) : new THREE.Vector3(40, 34, 6),
            target: new THREE.Vector3(11.5, 0, -20.5)
        };
    }
    if (activeProject === 'shv') {
        if (isTopDown) {
            return {
                pos: new THREE.Vector3(-112, isPortrait ? 680 : 540, 22),
                target: new THREE.Vector3(-112, 0, 5)
            };
        }
        return {
            pos: isPortrait ? new THREE.Vector3(95, 325, 360) : new THREE.Vector3(75, 255, 295),
            target: new THREE.Vector3(-105, 0, 8)
        };
    }
    if (isTopDown) {
        return {
            pos: new THREE.Vector3(2, isPortrait ? 330 : 275, 14),
            target: new THREE.Vector3(2, 0, 5)
        };
    }
    return {
        pos: isPortrait ? new THREE.Vector3(82, 126, 132) : new THREE.Vector3(70, 96, 102),
        target: new THREE.Vector3(2, 0, 6)
    };
}

function resetCameraView() {
    if (tourState.active) stopAutoTour(false);
    closeDetailCard();
    closeMobileSidebar();
    const pose = getAdaptiveCameraPose(false);
    startCameraFly(pose.pos, pose.target);
}

function flyToTopView() {
    if (tourState.active) stopAutoTour(false);
    closeDetailCard();
    closeMobileSidebar();
    const pose = getAdaptiveCameraPose(true);
    startCameraFly(pose.pos, pose.target);
}

function orientCameraNorth() {
    const dx = camera.position.x - controls.target.x;
    const dy = camera.position.y - controls.target.y;
    const dz = camera.position.z - controls.target.z;
    const horizDist = Math.max(4, Math.hypot(dx, dz));
    const northPos = new THREE.Vector3(
        controls.target.x,
        controls.target.y + dy,
        controls.target.z + horizDist
    );
    startCameraFly(northPos, controls.target.clone());
    const en = (typeof isEn === 'function' && isEn());
    showToast(en ? 'Map aligned to North' : 'Карта ориентирована на Север');
}

function flyToRegionPreset(presetKey) {
    const presetSource =
        activeProject === 'sakhalin1' ? SAKHALIN1_PRESETS :
        activeProject === 'sakhalin3' ? SAKHALIN3_PRESETS :
        activeProject === 'shv' ? SHV_PRESETS :
        REGION_PRESETS;
    const preset = presetSource[presetKey];
    if (!preset) return;
    if (tourState.active) stopAutoTour(false);
    closeDetailCard();
    if (isMobileViewport()) closeTelemetryPanel();

    const target = lonLatToVec3(preset.targetLonLat[0], preset.targetLonLat[1], 0.5);
    const mult = isMobileViewport() ? 1.22 : 1.0;
    const endPos = new THREE.Vector3(
        target.x + preset.offset[0] * mult,
        target.y + preset.offset[1] * mult,
        target.z + preset.offset[2] * mult
    );
    startCameraFly(endPos, target);
    const en = (typeof isEn === 'function' && isEn());
    showToast(en ? ('Area: ' + (preset.labelEn || preset.label)) : ('Район: ' + preset.label));
}

function toggleTelemetryPanel() {
    const panel = document.getElementById('telemetry-panel');
    if (!panel) return;
    const willOpen = panel.classList.contains('hidden');
    panel.classList.toggle('hidden', !willOpen);
    const btn = document.getElementById('btn-open-telemetry');
    if (btn) {
        btn.classList.toggle('border-amber-400', willOpen);
        btn.classList.toggle('bg-amber-500/20', willOpen);
    }
}

function closeTelemetryPanel() {
    const panel = document.getElementById('telemetry-panel');
    const btn = document.getElementById('btn-open-telemetry');
    if (panel) panel.classList.add('hidden');
    if (btn) {
        btn.classList.remove('border-amber-400', 'bg-amber-500/20');
    }
}

function toggleSubseaMode(forceState) {
    isSubseaMode = (typeof forceState === 'boolean') ? forceState : !isSubseaMode;
    if (waterMesh && waterMesh.material) {
        waterMesh.material.transparent = isSubseaMode;
        waterMesh.material.depthWrite = !isSubseaMode;
        waterMesh.material.needsUpdate = true;
    }
    if (waterUniforms) {
        waterUniforms.uSubseaMix.value = isSubseaMode ? 1.0 : 0.0;
    }
    if (subseaGroup) {
        subseaGroup.visible = isSubseaMode;
    }
    if (s1SubseaGroup) {
        s1SubseaGroup.visible = isSubseaMode;
    }
    if (typeof applyFarEastProjectVisibility === 'function') {
        applyFarEastProjectVisibility();
    }

    const quickBtn = document.getElementById('btn-quick-subsea');
    const panelBtn = document.getElementById('btn-panel-subsea');

    if (quickBtn) {
        quickBtn.classList.toggle('text-cyan-300', isSubseaMode);
        quickBtn.classList.toggle('border-cyan-400/80', isSubseaMode);
        quickBtn.classList.toggle('bg-cyan-500/20', isSubseaMode);
        quickBtn.classList.toggle('text-slate-300', !isSubseaMode);
    }
    if (panelBtn) {
        panelBtn.classList.toggle('border-cyan-400/80', isSubseaMode);
        panelBtn.classList.toggle('bg-cyan-500/20', isSubseaMode);
        panelBtn.classList.toggle('text-white', isSubseaMode);
        panelBtn.classList.toggle('text-slate-300', !isSubseaMode);
    }
    const en = (typeof isEn === 'function' && isEn());
    showToast(isSubseaMode
        ? (en ? 'Subsea X-Ray view: GBS foundations & wells' : 'Подводный вид шельфа: основания ОГТ и скважины')
        : (en ? 'Standard ocean surface view' : 'Обычный режим поверхности океана'));
}

function toggleNauticalGrid() {
    isGridVisible = !isGridVisible;
    if (nauticalGridGroup) nauticalGridGroup.visible = isGridVisible && activeProject === 'sakhalin2';
    if (s1NauticalGridGroup) s1NauticalGridGroup.visible = isGridVisible && isFarEastProject();
    const panelBtn = document.getElementById('btn-panel-grid');
    if (panelBtn) {
        panelBtn.classList.toggle('border-sky-400/80', isGridVisible);
        panelBtn.classList.toggle('bg-sky-500/20', isGridVisible);
        panelBtn.classList.toggle('text-white', isGridVisible);
        panelBtn.classList.toggle('text-slate-300', !isGridVisible);
    }
    const en = (typeof isEn === 'function' && isEn());
    showToast(isGridVisible
        ? (en ? 'Nautical grid (°N / °E) enabled' : 'Навигационная сетка (°N / °E) включена')
        : (en ? 'Nautical grid hidden' : 'Навигационная сетка скрыта'));
}

function toggleNatureLayer() {
    isNatureVisible = !isNatureVisible;
    if (natureLandmarksGroup) natureLandmarksGroup.visible = isNatureVisible;
    const panelBtn = document.getElementById('btn-panel-nature');
    if (panelBtn) {
        panelBtn.classList.toggle('border-emerald-400/80', isNatureVisible);
        panelBtn.classList.toggle('bg-emerald-500/20', isNatureVisible);
        panelBtn.classList.toggle('text-white', isNatureVisible);
        panelBtn.classList.toggle('text-slate-300', !isNatureVisible);
        panelBtn.classList.toggle('bg-slate-900/85', !isNatureVisible);
        panelBtn.classList.toggle('border-slate-700/80', !isNatureVisible);
    }
    const en = (typeof isEn === 'function' && isEn());
    showToast(isNatureVisible
        ? (en ? 'Sakhalin Nature layer enabled' : 'Слой «Природа Сахалина» включён')
        : (en ? 'Sakhalin Nature layer hidden' : 'Слой «Природа Сахалина» скрыт'));
}

function flyToNatureLandmark(id) {
    const nl = NATURE_LANDMARKS_DATA.find(item => item.id === id);
    if (!nl) return;
    if (tourState.active) stopAutoTour(false);
    closeDetailCard();
    if (isMobileViewport()) closeTelemetryPanel();

    const [tx, tz] = lonLatToXZ(nl.geoLonLat[0], nl.geoLonLat[1]);
    const ty = Math.max(0.15, getSakhalinElevation(tx, tz)) + 0.35;
    const target = new THREE.Vector3(tx, ty, tz);
    const mult = isMobileViewport() ? 1.2 : 1.0;
    const endPos = new THREE.Vector3(
        tx + nl.camOffset[0] * mult,
        ty + nl.camOffset[1] * mult,
        tz + nl.camOffset[2] * mult
    );
    startCameraFly(endPos, target);
    showToast(nl.toast);
}

function updateProductionTelemetry(percentVal) {
    const pct = Math.max(50, Math.min(150, Number(percentVal) || 100));
    productionRate = pct / 100;

    const rateBadge = document.getElementById('telemetry-rate-badge');
    const kpiLng = document.getElementById('kpi-lng');
    const kpiOil = document.getElementById('kpi-oil');
    const kpiGas = document.getElementById('kpi-gas');

    if (rateBadge) rateBadge.textContent = `${pct}%`;
    if (kpiLng) kpiLng.textContent = `${(11.5 * productionRate).toFixed(1)} млн т/г`;
    if (kpiOil) kpiOil.textContent = `${(29.0 * productionRate).toFixed(1)} тыс. т/сут`;
    if (kpiGas) kpiGas.textContent = `${(51.0 * productionRate).toFixed(1)} млн м³/с`;
}

function playShipHornSound() {
    if (typeof playMarineVesselSfx === 'function') {
        playMarineVesselSfx();
    }
}

function syncAllSoundButtons() {
    const on = Boolean(isSoundEnabled);
    const offIcon = document.getElementById('sound-icon-off');
    const onIcon = document.getElementById('sound-icon-on');
    const quickBtn = document.getElementById('btn-quick-sound');
    const panelBtn = document.getElementById('btn-panel-sound');
    const globeOn = document.getElementById('globe-sound-on');
    const globeOff = document.getElementById('globe-sound-off');

    if (offIcon) offIcon.classList.toggle('hidden', on);
    if (onIcon) onIcon.classList.toggle('hidden', !on);
    if (globeOn) globeOn.classList.toggle('hidden', !on);
    if (globeOff) globeOff.classList.toggle('hidden', on);

    if (quickBtn) {
        quickBtn.classList.toggle('border-emerald-400/80', on);
        quickBtn.classList.toggle('bg-emerald-500/20', on);
    }
    if (panelBtn) {
        panelBtn.classList.toggle('border-emerald-400/80', on);
        panelBtn.classList.toggle('bg-emerald-500/20', on);
        panelBtn.classList.toggle('text-white', on);
        panelBtn.classList.toggle('text-slate-300', !on);
    }
}

async function toggleSoundMode(forceState) {
    // Если браузер ещё держал аудио на паузе до первого клика, первый клик по кнопке звука разблокирует его, а не выключит тишину
    const wasLockedByBrowser = (
        typeof forceState !== 'boolean' &&
        isSoundEnabled &&
        typeof soundV25 !== 'undefined' &&
        (!soundV25.ctx || soundV25.ctx.state === 'suspended')
    );

    const nextState = wasLockedByBrowser
        ? true
        : ((typeof forceState === 'boolean') ? forceState : !isSoundEnabled);

    isSoundEnabled = nextState;
    if (typeof soundV25 !== 'undefined') {
        soundV25.enabled = nextState;
    }
    syncAllSoundButtons();

    if (isSoundEnabled && typeof ensureSoundV25Graph === 'function') {
        ensureSoundV25Graph();
        if (soundV25.ctx && soundV25.ctx.state === 'suspended') {
            try { await soundV25.ctx.resume(); } catch (_) {}
        }
    }
    if (typeof updateSoundDesignV25 === 'function') {
        updateSoundDesignV25(0.016, clock ? clock.getElapsedTime() : 0);
    }
    if (typeof showToast === 'function') {
        const en = (typeof isEn === 'function' && isEn());
        showToast(isSoundEnabled
            ? (en ? 'Ambient sound enabled' : 'Атмосферный звук включён')
            : (en ? 'Ambient sound muted' : 'Звук отключён'));
    }
}

function getTourProjectDisplayName(projectKey, en) {
    const map = en
        ? { sakhalin1: 'Sakhalin-1', sakhalin2: 'Sakhalin-2', sakhalin3: 'Sakhalin-3', shv: 'SHV' }
        : { sakhalin1: 'Сахалин-1', sakhalin2: 'Сахалин-2', sakhalin3: 'Сахалин-3', shv: 'СХВ' };
    return map[projectKey] || map.sakhalin2;
}

function updateTourStepLabel() {
    const labelEl = document.getElementById('tour-step-label');
    if (!labelEl) return;
    const en = (typeof isEn === 'function' && isEn());
    if (tourState.phase === 'project_overview') {
        const projName = getTourProjectDisplayName(activeProject, en);
        labelEl.textContent = `${en ? 'Auto-tour' : 'Автотур'} • ${projName}`;
        return;
    }
    const stops = getActiveTourStops();
    const targetId = stops[tourState.index];
    const fac = getActiveFacilitiesList().find(f => f.id === targetId);
    if (fac) {
        const codeTxt = (en && typeof getFacEn === 'function' && getFacEn(fac.id) && getFacEn(fac.id).code)
            ? getFacEn(fac.id).code
            : fac.code;
        labelEl.textContent = `${en ? 'Auto-tour' : 'Автотур'} ${tourState.index + 1}/${stops.length} • ${codeTxt}`;
    }
}

function updateTourUiState() {
    const banner = document.getElementById('tour-banner');
    const dPlay = document.getElementById('desktop-tour-icon-play');
    const dStop = document.getElementById('desktop-tour-icon-stop');
    const dText = document.getElementById('desktop-tour-text');
    const mPlay = document.getElementById('mobile-tour-icon-play');
    const mStop = document.getElementById('mobile-tour-icon-stop');
    const mText = document.getElementById('mobile-tour-text');
    const mBtn = document.getElementById('btn-mobile-tour');

    const en = (typeof isEn === 'function' && isEn());
    document.body.classList.toggle('tour-active', Boolean(tourState.active));
    if (banner) banner.classList.toggle('hidden', !tourState.active);
    if (dPlay) dPlay.classList.toggle('hidden', tourState.active);
    if (dStop) dStop.classList.toggle('hidden', !tourState.active);
    if (dText) dText.textContent = tourState.active ? (en ? 'Stop tour' : 'Стоп тур') : (en ? 'Auto-tour' : 'Автотур');
    if (mPlay) mPlay.classList.toggle('hidden', tourState.active);
    if (mStop) mStop.classList.toggle('hidden', !tourState.active);
    if (mText) mText.textContent = tourState.active ? (en ? 'Stop' : 'Стоп') : (en ? 'Tour' : 'Тур');
    if (mBtn) {
        mBtn.classList.toggle('bg-rose-500/20', tourState.active);
        mBtn.classList.toggle('border', tourState.active);
        mBtn.classList.toggle('border-rose-400/50', tourState.active);
    }
    if (tourState.active) {
        updateTourStepLabel();
    }
}

function transitionTourToProject(nextProjectKey, targetStepIdx = 0) {
    if (typeof switchProjectTab !== 'function') {
        goToTourStep(0);
        return;
    }
    switchProjectTab(nextProjectKey, { fromTour: true });
    const nextStops = getActiveTourStops();
    const resolvedIdx = targetStepIdx < 0 ? Math.max(0, nextStops.length - 1) : Math.min(targetStepIdx, Math.max(0, nextStops.length - 1));

    tourState.phase = 'project_overview';
    tourState.pendingStepIndex = resolvedIdx;
    tourState.index = resolvedIdx;
    tourState.timer = 0;

    updateTourStepLabel();
    const barEl = document.getElementById('tour-progress-bar');
    if (barEl) barEl.style.width = '0%';
}

function goToTourStep(idx, options = {}) {
    const stops = getActiveTourStops();
    if (!stops || !stops.length) return;

    const order = (typeof TOUR_PROJECT_ORDER !== 'undefined' && Array.isArray(TOUR_PROJECT_ORDER))
        ? TOUR_PROJECT_ORDER
        : ['sakhalin1', 'sakhalin2', 'sakhalin3', 'shv'];
    const curProjIdx = order.indexOf(activeProject);

    if (idx >= stops.length) {
        const nextProj = order[(curProjIdx + 1) % order.length];
        transitionTourToProject(nextProj, 0);
        return;
    }
    if (idx < 0) {
        const prevProj = order[(curProjIdx - 1 + order.length) % order.length];
        transitionTourToProject(prevProj, -1);
        return;
    }

    tourState.phase = 'facility';
    tourState.index = idx;
    tourState.pendingStepIndex = idx;
    tourState.timer = 0;
    const targetId = stops[tourState.index];

    if (!options.preserveCurrentView) {
        selectFacility(targetId, true);
    }

    updateTourStepLabel();
    const barEl = document.getElementById('tour-progress-bar');
    if (barEl) barEl.style.width = '0%';
}

function stepAutoTour(delta) {
    if (!tourState.active) return;
    if (tourState.phase === 'project_overview') {
        if (delta > 0) {
            goToTourStep(tourState.pendingStepIndex);
        } else {
            goToTourStep(-1);
        }
        return;
    }
    goToTourStep(tourState.index + delta);
}

function startAutoTour() {
    closeMobileSidebar();
    if (currentFilter !== 'all') {
        currentFilter = 'all';
        document.querySelectorAll('.filter-tab').forEach(b => {
            const isAll = b.dataset.filter === 'all';
            b.classList.toggle('bg-amber-500', isAll);
            b.classList.toggle('text-slate-950', isAll);
            b.classList.toggle('shadow', isAll);
            b.classList.toggle('text-slate-300', !isAll);
        });
    }

    const stops = getActiveTourStops();
    const cardEl = document.getElementById('detail-card');
    const isCardOpen = Boolean(cardEl && !cardEl.classList.contains('hidden') && activeFacilityId);
    const currentIdx = isCardOpen ? stops.indexOf(activeFacilityId) : -1;

    tourState.active = true;
    tourState.phase = 'facility';
    updateTourUiState();

    if (currentIdx >= 0) {
        goToTourStep(currentIdx, { preserveCurrentView: true });
    } else {
        goToTourStep(0);
    }

    const en = (typeof isEn === 'function' && isEn());
    showToast(en ? 'Auto-tour started — touch the map to pause' : 'Автотур запущен — коснитесь карты для паузы');
}

function stopAutoTour(notify = true) {
    if (!tourState.active) return;
    tourState.active = false;
    tourState.phase = 'facility';
    tourState.timer = 0;
    updateTourUiState();
    const en = (typeof isEn === 'function' && isEn());
    if (notify) showToast(en ? 'Auto-tour finished' : 'Автотур завершён');
}

function toggleAutoTour() {
    if (tourState.active) stopAutoTour(true);
    else startAutoTour();
}

function toggleFlowState() {
    isFlowEnabled = !isFlowEnabled;
    const dDot = document.getElementById('flow-dot');
    const dLabel = document.getElementById('desktop-flow-text');
    const mDot = document.getElementById('mobile-flow-dot');
    const mLabel = document.getElementById('mobile-flow-text');

    const enFlow = (typeof isEn === 'function' && isEn());
    if (isFlowEnabled) {
        if (dDot) { dDot.classList.remove('bg-slate-500'); dDot.classList.add('bg-emerald-400', 'animate-pulse'); }
        if (mDot) { mDot.classList.remove('bg-slate-500'); mDot.classList.add('bg-emerald-400', 'animate-pulse'); }
        if (dLabel) dLabel.textContent = enFlow ? 'Flow: ON' : 'Поток сырья: ВКЛ';
        if (mLabel) mLabel.textContent = enFlow ? 'Flow' : 'Поток';
    } else {
        if (dDot) { dDot.classList.remove('bg-emerald-400', 'animate-pulse'); dDot.classList.add('bg-slate-500'); }
        if (mDot) { mDot.classList.remove('bg-emerald-400', 'animate-pulse'); mDot.classList.add('bg-slate-500'); }
        if (dLabel) dLabel.textContent = enFlow ? 'Flow: OFF' : 'Поток сырья: ВЫКЛ';
        if (mLabel) mLabel.textContent = enFlow ? 'Pause' : 'Пауза';
    }

    pipelineFlowParticles.forEach(p => {
        p.mesh.visible = isFlowEnabled;
    });
    if (sakhalin1Built) {
        const projPipes = (typeof PROJECT_DEFAULT_PIPES !== 'undefined' && PROJECT_DEFAULT_PIPES[activeProject]) || null;
        s1PipelineFlowParticles.forEach(p => {
            p.mesh.visible = isFlowEnabled && (!projPipes || projPipes.includes(p.chainTag));
        });
    }
    const en = (typeof isEn === 'function' && isEn());
    showToast(isFlowEnabled
        ? (en ? 'Pipeline flow animation enabled' : 'Поток сырья по трассе включён')
        : (en ? 'Pipeline flow animation paused' : 'Поток сырья приостановлен'));
    if (typeof syncSettingsModalUI === 'function') syncSettingsModalUI();
}

function toggleLabelsState() {
    areLabelsVisible = !areLabelsVisible;
    const en = (typeof isEn === 'function' && isEn());
    const dText = document.getElementById('desktop-labels-text');
    const mBtn = document.getElementById('btn-mobile-labels');
    if (dText) dText.textContent = areLabelsVisible ? (en ? 'Labels: ON' : 'Метки: ВКЛ') : (en ? 'Labels: OFF' : 'Метки: ВЫКЛ');
    if (mBtn) {
        mBtn.classList.toggle('text-amber-400', areLabelsVisible);
        mBtn.classList.toggle('text-slate-400', !areLabelsVisible);
    }
    showToast(areLabelsVisible ? (en ? 'Map labels shown' : 'Подписи и метки показаны') : (en ? 'Map labels hidden' : 'Подписи и метки скрыты'));
    if (typeof syncSettingsModalUI === 'function') syncSettingsModalUI();
}

let weatherModeIndex = 0; // 0: Лето днём, 1: Снег днём, 2: Снег ночью

function setWeatherMode(modeIdx, silent = false) {
    weatherModeIndex = ((modeIdx % 3) + 3) % 3;
    const en = (typeof isEn === 'function' && isEn());
    const nextWinter = (weatherModeIndex === 1 || weatherModeIndex === 2);
    const nextNight = (weatherModeIndex === 2);

    isWinterMode = nextWinter;
    isNightMode = nextNight;

    const dText = document.getElementById('desktop-weather-text');
    const dBtn = document.getElementById('btn-toggle-weather');
    const mBtn = document.getElementById('btn-mobile-weather');

    const icons = [
        { d: 'desktop-weather-icon-summer',     m: 'mobile-weather-icon-summer' },
        { d: 'desktop-weather-icon-snow-day',   m: 'mobile-weather-icon-snow-day' },
        { d: 'desktop-weather-icon-snow-night', m: 'mobile-weather-icon-snow-night' }
    ];
    for (let i = 0; i < icons.length; i++) {
        const dEl = document.getElementById(icons[i].d);
        const mEl = document.getElementById(icons[i].m);
        if (dEl) dEl.classList.toggle('hidden', i !== weatherModeIndex);
        if (mEl) mEl.classList.toggle('hidden', i !== weatherModeIndex);
    }

    const labels = en
        ? ['Summer • Day', 'Snow • Day', 'Snow • Night']
        : ['Лето • День', 'Снег • День', 'Снег • Ночь'];
    const toasts = en
        ? ['Weather: Summer, day', 'Weather: Snow, day', 'Weather: Snow, night']
        : ['Погода: Лето, день', 'Погода: Снег, день (льды и метель)', 'Погода: Снег, ночь (огни городов и маяков)'];
    if (dText) dText.textContent = labels[weatherModeIndex];

    if (dBtn) {
        dBtn.classList.toggle('border-sky-300/70', weatherModeIndex === 1);
        dBtn.classList.toggle('border-indigo-400/70', weatherModeIndex === 2);
    }
    if (mBtn) {
        mBtn.classList.toggle('border-sky-300/70', weatherModeIndex === 1);
        mBtn.classList.toggle('bg-sky-500/20', weatherModeIndex === 1);
        mBtn.classList.toggle('border-indigo-400/70', weatherModeIndex === 2);
        mBtn.classList.toggle('bg-indigo-500/20', weatherModeIndex === 2);
    }

    if (!silent) showToast(toasts[weatherModeIndex]);
    if (typeof syncSettingsModalUI === 'function') syncSettingsModalUI();
}

function cycleWeatherMode() {
    setWeatherMode((weatherModeIndex + 1) % 3, false);
}

function toggleThemeMode() {
    cycleWeatherMode();
}

function syncToastPosition() {
    const toast = document.getElementById('toast-box');
    if (!toast) return;
    if (typeof isMobileViewport === 'function' && isMobileViewport()) {
        toast.style.top = '';
        toast.style.right = '';
        return;
    }
    let topBarBottom = 64;
    const settingsBtn = document.getElementById('btn-open-settings') || document.getElementById('btn-desktop-tour');
    if (settingsBtn) {
        const sr = settingsBtn.getBoundingClientRect();
        if (sr.bottom > 0) topBarBottom = Math.max(topBarBottom, sr.bottom);
    }

    let anchorBottom = topBarBottom;
    let activePanelRect = null;
    const rightPanels = [
        document.getElementById('settings-modal'),
        document.getElementById('detail-card'),
        document.getElementById('three-brothers-card')
    ];
    for (const el of rightPanels) {
        if (!el) continue;
        let isOpen = false;
        if (el.id === 'settings-modal') {
            isOpen = el.classList.contains('drawer-open');
        } else if (el.id === 'three-brothers-card') {
            isOpen = el.classList.contains('open');
        } else {
            isOpen = !el.classList.contains('hidden');
        }
        if (!isOpen) continue;
        const targetEl = (el.id === 'settings-modal' && el.firstElementChild) ? el.firstElementChild : el;
        const r = targetEl.getBoundingClientRect();
        if (r.width > 0 && r.height > 0 && r.bottom > anchorBottom) {
            anchorBottom = r.bottom;
            activePanelRect = r;
        }
    }

    const toastH = toast.offsetHeight || 36;
    const desiredTop = Math.round(anchorBottom + 12);
    const fitsBelow = (desiredTop + toastH) <= (window.innerHeight - 16);

    if (activePanelRect && !fitsBelow) {
        // Правая шторка высокая — ставим тост слева от неё под верхней панелью, чтобы не наползал на край
        const rightOffset = Math.round(Math.max(16, (window.innerWidth - activePanelRect.left) + 12));
        toast.style.top = `${Math.round(topBarBottom + 12)}px`;
        toast.style.right = `${rightOffset}px`;
    } else {
        const maxTop = Math.max(72, window.innerHeight - toastH - 16);
        toast.style.top = `${Math.min(desiredTop, maxTop)}px`;
        toast.style.right = '';
    }
}

function showToast(msg) {
    const toast = document.getElementById('toast-box');
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.remove('hidden');
    syncToastPosition();
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => {
        toast.classList.add('hidden');
    }, 2400);
}

// =========================================================================
// УМНАЯ ПРОВЕРКА ССЫЛОК + БАННЕР-ЗАГЛУШКА, СНИМОК КАРТЫ И ОКНО «О ПРОЕКТЕ»
// =========================================================================
function resolveFallbackWikiUrl(url, queryName, en) {
    const raw = (String(url || '') + ' ' + String(queryName || '')).toLowerCase();
    if (/wikipedia\.org/i.test(url || '')) return url;

    if (/sakhalin3|shelf-dobycha|сахалин-3|сахалин 3|киринск|kirinsk/.test(raw)) {
        return en
            ? 'https://en.wikipedia.org/wiki/Sakhalin-III'
            : 'https://ru.wikipedia.org/wiki/%D0%A1%D0%B0%D1%85%D0%B0%D0%BB%D0%B8%D0%BD-3';
    }
    if (/\/shv\b|tomsk-tr|мгп|схв|хабаровск|владивосток|khabarovsk|vladivostok|shv/.test(raw)) {
        return en
            ? 'https://en.wikipedia.org/wiki/Sakhalin%E2%80%93Khabarovsk%E2%80%93Vladivostok_pipeline'
            : 'https://ru.wikipedia.org/wiki/%D0%93%D0%B0%D0%B7%D0%BE%D0%BF%D1%80%D0%BE%D0%B2%D0%BE%D0%B4_%D0%A1%D0%B0%D1%85%D0%B0%D0%BB%D0%B8%D0%BD_%E2%80%94_%D0%A5%D0%B0%D0%B1%D0%B0%D1%80%D0%BE%D0%B2%D1%81%D0%BA_%E2%80%94_%D0%92%D0%BB%D0%B0%D0%B4%D0%B8%D0%B2%D0%BE%D1%81%D1%82%D0%BE%D0%BA';
    }
    if (/rosneft|sakhalin_1|сахалин-1|сахалин 1|чайво|одопту|орлан|беркут|де-кастри|chayvo|odoptu|orlan|berkut|de-kastri/.test(raw)) {
        return en
            ? 'https://en.wikipedia.org/wiki/Sakhalin-I'
            : 'https://ru.wikipedia.org/wiki/%D0%A1%D0%B0%D1%85%D0%B0%D0%BB%D0%B8%D0%BD-1';
    }

    const proj = (typeof activeProject !== 'undefined') ? activeProject : 'sakhalin2';
    if (proj === 'sakhalin3') {
        return en
            ? 'https://en.wikipedia.org/wiki/Sakhalin-III'
            : 'https://ru.wikipedia.org/wiki/%D0%A1%D0%B0%D1%85%D0%B0%D0%BB%D0%B8%D0%BD-3';
    }
    if (proj === 'shv') {
        return en
            ? 'https://en.wikipedia.org/wiki/Sakhalin%E2%80%93Khabarovsk%E2%80%93Vladivostok_pipeline'
            : 'https://ru.wikipedia.org/wiki/%D0%93%D0%B0%D0%B7%D0%BE%D0%BF%D1%80%D0%BE%D0%B2%D0%BE%D0%B4_%D0%A1%D0%B0%D1%85%D0%B0%D0%BB%D0%B8%D0%BD_%E2%80%94_%D0%A5%D0%B0%D0%B1%D0%B0%D1%80%D0%BE%D0%B2%D1%81%D0%BA_%E2%80%94_%D0%92%D0%BB%D0%B0%D0%B4%D0%B8%D0%B2%D0%BE%D1%81%D1%82%D0%BE%D0%BA';
    }
    if (proj === 'sakhalin1') {
        return en
            ? 'https://en.wikipedia.org/wiki/Sakhalin-I'
            : 'https://ru.wikipedia.org/wiki/%D0%A1%D0%B0%D1%85%D0%B0%D0%BB%D0%B8%D0%BD-1';
    }
    return en
        ? 'https://en.wikipedia.org/wiki/Sakhalin-II'
        : 'https://ru.wikipedia.org/wiki/%D0%A1%D0%B0%D1%85%D0%B0%D0%BB%D0%B8%D0%BD-2';
}

function showLinkFallbackModal(url, queryName) {
    const modal = document.getElementById('link-fallback-modal');
    if (!modal) return;
    const en = (typeof isEn === 'function' && isEn());
    const safeUrl = (typeof url === 'string' && /^https?:\/\//i.test(url.trim())) ? url.trim() : '';
    const urlEl = document.getElementById('link-fb-url');
    const wikiBtn = document.getElementById('link-fb-wiki');
    const searchBtn = document.getElementById('link-fb-search');
    const openBtn = document.getElementById('link-fb-open');

    if (urlEl) urlEl.textContent = safeUrl;
    if (wikiBtn) wikiBtn.href = resolveFallbackWikiUrl(safeUrl, queryName, en);
    if (openBtn) openBtn.href = safeUrl || '#';
    if (searchBtn) {
        const q = encodeURIComponent(queryName || safeUrl || 'Sakhalin oil and gas');
        searchBtn.href = en
            ? `https://www.google.com/search?q=${q}`
            : `https://yandex.ru/search/?text=${q}`;
    }
    modal.classList.remove('hidden');
}

function closeLinkFallbackModal() {
    const modal = document.getElementById('link-fallback-modal');
    if (modal) modal.classList.add('hidden');
}

async function openVerifiedExternalLink(url, queryName) {
    if (!url || url === '#' || !/^https?:\/\//i.test(String(url).trim())) return;
    const safeUrl = String(url).trim();
    const en = (typeof isEn === 'function' && isEn());

    // 1. Быстрая проверка: есть ли вообще сеть
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        showLinkFallbackModal(safeUrl, queryName);
        return;
    }

    // 2. Быстрый тест доступности хоста (no-cors, таймаут 2.4 сек)
    showToast(en ? 'Checking link availability...' : 'Проверяем доступность ссылки...');
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), 2400) : null;
    try {
        await fetch(safeUrl, {
            method: 'GET',
            mode: 'no-cors',
            cache: 'no-store',
            signal: ctrl ? ctrl.signal : undefined
        });
        if (timer) clearTimeout(timer);
        const w = window.open(safeUrl, '_blank', 'noopener,noreferrer');
        if (!w) showLinkFallbackModal(safeUrl, queryName);
    } catch (_) {
        if (timer) clearTimeout(timer);
        showLinkFallbackModal(safeUrl, queryName);
    }
}

function captureMapScreenshot() {
    if (!renderer || !scene || !camera) return;
    const en = (typeof isEn === 'function' && isEn());
    try {
        renderer.render(scene, camera);
        const dataUrl = renderer.domElement.toDataURL('image/png');
        const link = document.createElement('a');
        link.href = dataUrl;
        link.download = `Sakhalin_3D_${activeProject || 'map'}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        showToast(en ? '3D map snapshot saved (PNG)' : 'Снимок 3D-карты сохранён (PNG)');
    } catch (_) {
        showToast(en ? 'Could not save snapshot' : 'Не удалось сохранить снимок');
    }
}

const PROJECT_OVERVIEW_INFO = {
    sakhalin2: {
        url: 'https://www.sakhalinenergy.ru/ru/company/assets/',
        ru: {
            badge: 'Проект «Сахалин-2»',
            status: 'Действующий • 365 дн/год',
            statusTone: 'emerald',
            title: 'Нефтегазовый комплекс о. Сахалин',
            subtitle: 'Добыча на шельфе • 800 км магистралей • Первый в России завод СПГ',
            paragraphs: [
                '«Сахалин-2» — один из крупнейших в мире комплексных нефтегазовых проектов, работающий на северо-восточном шельфе Сахалина и южном побережье острова. В его состав вошли первая в России ледостойкая морская платформа [[term:molikpaq|«Моликпак» (ПА-А)]], запущенная в 1999 году, и первый в стране завод по сжижению природного газа ([[term:spg|СПГ]]) в Пригородном (2009).',
                'Газ с платформы ЛУН-А и нефть с платформ ПА-А и ПА-Б поступают на береговой комплекс [[term:obtk|ОБТК]] (Ноглики), после чего по двум 800-километровым [[term:tsts|транссахалинским трубопроводам]] (через [[term:nks2|НКС № 2]] у с. Гастелло в Поронайском районе) доставляются на юг острова — для производства [[term:spg|СПГ]], газификации Сахалина и круглогодичного экспорта нефти сорта [[term:sakhalin_blend|Sakhalin Blend]].',
                'С августа 2022 года проект переведён в российскую юрисдикцию под управлением ООО «Сахалинская Энергия» (в 2024 году «Газпром» выкупил долю Shell и довёл участие до 77,5 %). В 2025–2026 гг. комплекс стабильно работает выше проектной мощности, оставаясь ключевым экспортёром [[term:spg|СПГ]] России в страны АТР.'
            ],
            metrics: [
                { l: 'Оператор', v: 'ООО «Сахалинская Энергия»' },
                { l: 'Запуск нефти / СПГ', v: '05.07.1999 / 18.02.2009' },
                { l: 'Выпуск СПГ (2025)', v: '10,3 млн т/год (проект 9,6)' },
                { l: 'Месторождения', v: 'Пильтун-Астохское, Лунское' },
                { l: 'Магистрали ТСТС', v: '~800 км (Ø 610 / 1220 мм)' },
                { l: 'Экспорт / Рынки', v: 'АТР (Япония, Китай, Корея)' }
            ],
            facts: [
                '3 морские ледостойкие платформы ([[term:molikpaq|ПА-А «Моликпак»]], ПА-Б и ЛУН-А) работают круглый год при толщине льда до 1,5 м и сейсмичности до 8–9 баллов (ПА-Б и ЛУН-А оснащены маятниковыми сейсмоопорами [[term:fpb|FPB]] до 9 баллов).',
                'Завод [[term:spg|СПГ]] в Пригородном (технология [[term:dmr|DMR]]) стабильно работает выше проекта: 10,2 млн т в 2024 г. и 10,3 млн т в 2025 г.',
                'Порт Пригородное в заливе Анива — незамерзающий экспортный хаб с двумя резервуарами СПГ по 100 000 м³, причалом 805 м и [[term:ton_vpu|ВПУ ТОН]] в 4,5 км от берега.',
                '[[term:tsts|Транссахалинские магистрали]] пересекают 19 тектонических разломов и >1 000 рек; через [[term:uoug|УОУГ «Северный» и «Южный»]] газ идёт в СХВ и на газификацию Сахалина.',
                'В контуре проекта действует флот специализированных [[term:lng_fleet|газовозов СПГ]] («Гранд Анива», «Гранд Елена», «Гранд Мерея») и программа содействия [[term:kmns|КМНС]] Сахалина.'
            ],
            siteLabel: 'Открыть раздел объектов на sakhalinenergy.ru',
            sources: 'Источники (актуальность 2025–2026 гг.): НПА РФ (kremlin.ru, publication.pravo.gov.ru), ООО «Сахалинская Энергия» (sakhalinenergy.ru, ESG-обзоры 2024–2025 гг.), ПАО «Совкомфлот» и спутниковые карты льдов (MODIS / Росгидромет).'
        },
        en: {
            badge: 'Sakhalin-2 Project',
            status: 'Active • 365 days/year',
            statusTone: 'emerald',
            title: 'Sakhalin Island Oil & LNG Complex',
            subtitle: 'Offshore Production • ~800 km Pipelines • Russia\'s First LNG Plant',
            paragraphs: [
                'Sakhalin-2 is one of the world\'s largest combined oil and gas projects. It operates off the northeast coast of Sakhalin Island and on its southern shore. The project built Russia\'s first ice-resistant offshore platform, [[term:molikpaq|Molikpaq (PA-A)]], launched in 1999, and Russia\'s first liquefied natural gas ([[term:spg|LNG]]) plant at Prigorodnoye in 2009.',
                'Gas from the LUN-A platform and oil from PA-A and PA-B go to the onshore processing facility ([[term:obtk|OPF]]) near Nogliki. From there, twin 800 km [[term:tsts|Trans-Sakhalin pipelines]] carry them south (via [[term:nks2|Booster Station No. 2]] near Gastello) for [[term:spg|LNG]] production, local gas supply, and year-round export of [[term:sakhalin_blend|Sakhalin Blend]] crude.',
                'Since August 2022, the project has operated under Russian jurisdiction as Sakhalin Energy LLC (in 2024, Gazprom bought Shell\'s stake, raising its share to 77.5%). In 2025–2026, the complex runs steadily above design capacity and remains a key supplier of Russian [[term:spg|LNG]] to Asia-Pacific.'
            ],
            metrics: [
                { l: 'Operator', v: 'Sakhalin Energy LLC' },
                { l: 'Oil / LNG Start', v: 'Jul 5, 1999 / Feb 18, 2009' },
                { l: 'LNG Output (2025)', v: '10.3 Mt/yr (design 9.6)' },
                { l: 'Fields', v: 'Piltun-Astokhskoye, Lunskoye' },
                { l: 'Pipelines (TSTS)', v: '~800 km (Ø 610 / 1,220 mm)' },
                { l: 'Export Markets', v: 'Asia-Pacific (Japan, China, Korea)' }
            ],
            facts: [
                'Three ice-resistant offshore platforms ([[term:molikpaq|PA-A Molikpaq]], PA-B, and LUN-A) work all year in sea ice up to 1.5 m thick and earthquakes up to magnitude 8–9 (PA-B and LUN-A use [[term:fpb|FPB]] seismic bearings rated to magnitude 9).',
                'The Prigorodnoye [[term:spg|LNG]] plant ([[term:dmr|DMR]] technology) runs steadily above design capacity: 10.2 Mt in 2024 and 10.3 Mt in 2025.',
                'Prigorodnoye port in Aniva Bay stays ice-free all year, with two 100,000 m³ LNG storage tanks, an 805 m jetty, and an offshore oil loading unit ([[term:ton_vpu|OET SPM]]) 4.5 km from shore.',
                'The [[term:tsts|Trans-Sakhalin pipelines]] cross 19 fault zones and over 1,000 rivers; through the [[term:uoug|Northern and Southern gas metering stations]], gas feeds the SHV line and Sakhalin\'s local grid.',
                'The project runs a dedicated fleet of [[term:lng_fleet|LNG carriers]] (Grand Aniva, Grand Elena, Grand Mereya) and supports Sakhalin\'s [[term:kmns|Indigenous Peoples]].'
            ],
            siteLabel: 'Open official assets page (sakhalinenergy.ru)',
            sources: 'Sources (2025–2026 data): Russian Federation legal acts (kremlin.ru, publication.pravo.gov.ru), Sakhalin Energy LLC (sakhalinenergy.ru, 2024–2025 ESG reviews), Sovcomflot, and MODIS / Roshydromet ice charts.'
        }
    },
    sakhalin1: {
        url: 'https://www.rosneft.ru/business/Upstream/Offshore/Sakhalin_1/',
        ru: {
            badge: 'Проект «Сахалин-1»',
            status: 'Действующий • Нефть и газ',
            statusTone: 'orange',
            title: 'Шельф Сахалина и экспорт через Де-Кастри',
            subtitle: 'Чайво • Одопту • Аркутун-Даги • Терминал Де-Кастри (Хабаровский край)',
            paragraphs: [
                '«Сахалин-1» — первый в современной России крупномасштабный шельфовый проект на условиях [[term:srp|СРП]], объединяющий три месторождения северо-восточного шельфа: Чайво, Одопту-море и Аркутун-Даги. Проект стал мировым центром сверхдальнего бурения ([[term:erd|ERD]]): береговая [[term:yastreb|БУ «Ястреб»]] и платформа «Орлан» к ноябрю 2017 г. пробурили 9 из 10 длиннейших скважин мира, включая мировой рекорд 2017 г. — скважину O-5RD длиной [[term:md_tvd|15 000 м]].',
                'Лёгкая малосернистая нефть сорта [[term:sokol|Sokol]] проходит подготовку на [[term:bkp|БКП «Чайво»]] и по 226-километровому нефтепроводу через остров и пролив Невельского поступает на материковый терминал «Де-Кастри» (залив Чихачёва), откуда круглогодично вывозится ледовыми танкерами [[term:aframax|«Афрамакс»]] в страны АТР.',
                'С октября 2022 года оператором выступает российское ООО «Сахалин-1» («Роснефть»), обеспечившее восстановление добычи и запуск Южного купола Одопту (2025 г., добыча ~190 тыс. барр./сут к марту 2026 г.). [[term:srp|Соглашение о разделе продукции]] действует до 2051 года, а совокупные поступления в бюджеты РФ превысили 1,2 трлн руб. (на июнь 2020 г.).'
            ],
            metrics: [
                { l: 'Оператор (с 10.2022)', v: 'ООО «Сахалин-1» («Роснефть»)' },
                { l: 'Запуск месторождений', v: '2005 Чайво • 2010 Одопту • 2015 Беркут' },
                { l: 'Сорт нефти (Platts)', v: 'Sokol (39,7° API • 0,17 % серы)' },
                { l: 'Начальные запасы', v: '307 млн т нефти • 485 млрд м³ газа' },
                { l: 'Нефтепровод', v: '226 км Чайво → Де-Кастри' },
                { l: 'Рекорд ERD (РФ / 2017)', v: '15 000 м (скв. O-5RD, «Орлан»)' }
            ],
            facts: [
                '[[term:mlsp|МЛСП]] «Беркут» на Аркутун-Даги — гигантская ледостойкая платформа массой >200 тыс. т и высотой 144 м с сейсмозащитой до 9 баллов (опоры [[term:fpb|FPB]]).',
                'Платформа «Орлан» (кессон [[term:caisson|CIDS]], 2005 г.) и береговая [[term:yastreb|БУ «Ястреб»]] (до 13 км с суши) осваивают Чайво и Одопту без лишних морских платформ у кормовых зон китов.',
                'Терминал «Де-Кастри» в заливе Чихачёва оснащён выносным причалом [[term:spm|ВПУ «Сокол»]] в 5,7 км от берега с ледоломным конусом для танкеров [[term:aframax|«Афрамакс» (ICE-1C)]].',
                'Газ с [[term:bkp|БКП «Чайво»]] закачивается в пласт и поставляется в Хабаровский край (контракт 3,0 млрд м³/год до осени 2028 г. с переключением сети со старого МГП 1987 г. на СХВ).',
                'На промыслах действует стандарт нулевого сброса буровых отходов (технология [[term:cri|CRI]]); мониторинг [[term:gray_whales|серых китов]] в 2006–2022 гг. вёлся в координации с группой МСОП ([[term:gray_whales|WGWAP]]) и продолжается российскими институтами.'
            ],
            siteLabel: 'Открыть страницу проекта на rosneft.ru',
            sources: 'Актуальность 2025–2026 гг.: Указ Президента РФ № 723 (в ред. указов 2023–2025 гг., вкл. № 959), ПАО «НК «Роснефть», ООО «Сахалин-1», ONGC Videsh, IUCN WGWAP, S&P Global Platts. Полный список из 25 проверенных источников — во вкладке «Глоссарий».'
        },
        en: {
            badge: 'Sakhalin-1 Project',
            status: 'Active • Oil & Gas',
            statusTone: 'orange',
            title: 'Sakhalin Offshore & De-Kastri Export',
            subtitle: 'Chayvo • Odoptu • Arkutun-Dagi • De-Kastri Terminal (Khabarovsk Krai)',
            paragraphs: [
                'Sakhalin-1 is modern Russia\'s first major offshore project built under a [[term:srp|PSA]]. It covers three fields off northeast Sakhalin: Chayvo, Odoptu, and Arkutun-Dagi. The project became a global center for extended-reach drilling ([[term:erd|ERD]]): by November 2017, the onshore [[term:yastreb|Yastreb rig]] and the Orlan platform had drilled 9 of the world\'s 10 longest wells, including the 2017 world-record well O-5RD at [[term:md_tvd|15,000 m]].',
                'Light, low-sulfur [[term:sokol|Sokol]] oil is cleaned at the [[term:bkp|Chayvo OPF]] and pumped through a 226 km pipeline across Sakhalin and under Nevelskoy Strait to the mainland De-Kastri terminal (Chikhachyov Bay). From there, ice-class [[term:aframax|Aframax]] tankers export it year-round to Asia-Pacific.',
                'Since October 2022, the Russian company Sakhalin-1 LLC (Rosneft) has operated the project. It restored production and launched the Odoptu South Dome in 2025 (reaching ~190k bbl/day by March 2026). The [[term:srp|Production Sharing Agreement]] runs until 2051, and total payments to Russian budgets passed 1.2 trillion RUB by June 2020.'
            ],
            metrics: [
                { l: 'Operator (since 10.2022)', v: 'Sakhalin-1 LLC (Rosneft)' },
                { l: 'Field Launches', v: '2005 Chayvo • 2010 Odoptu • 2015 Berkut' },
                { l: 'Oil Grade (Platts)', v: 'Sokol (39.7° API • 0.17% sulfur)' },
                { l: 'Initial Reserves', v: '307 Mt oil • 485 bcm gas' },
                { l: 'Oil Pipeline', v: '226 km Chayvo → De-Kastri' },
                { l: 'ERD Record (RF / 2017)', v: '15,000 m (well O-5RD, Orlan)' }
            ],
            facts: [
                'The [[term:mlsp|Berkut]] platform at Arkutun-Dagi is a giant ice-resistant platform weighing over 200,000 tons and standing 144 m tall, with [[term:fpb|FPB]] seismic protection up to magnitude 9.',
                'The Orlan platform ([[term:caisson|CIDS]] caisson, 2005) and onshore [[term:yastreb|Yastreb rig]] (drilling up to 13 km from land) develop Chayvo and Odoptu without putting extra platforms near whale feeding areas.',
                'De-Kastri terminal in Chikhachyov Bay uses the [[term:spm|Sokol SPM]] loading tower 5.7 km offshore, with an ice-breaking cone for [[term:aframax|Aframax (ICE-1C)]] tankers.',
                'Gas from [[term:bkp|Chayvo OPF]] is reinjected into the reservoir and supplied to Khabarovsk Krai (a 3.0 bcm/yr contract until autumn 2028, switching the grid from the old 1987 pipe to SHV).',
                'The fields follow a zero-discharge drilling waste rule ([[term:cri|CRI]] technology); [[term:gray_whales|gray whale]] monitoring in 2006–2022 was coordinated with the IUCN panel ([[term:gray_whales|WGWAP]]) and is now continued by Russian institutes.'
            ],
            siteLabel: 'Open project page on rosneft.ru',
            sources: '2025–2026 data: Presidential Decree No. 723 (as amended in 2023–2025, incl. No. 959), Rosneft, Sakhalin-1 LLC, ONGC Videsh, IUCN WGWAP, S&P Global Platts. Full list of 25 verified sources — in the Glossary tab.'
        }
    },
    sakhalin3: {
        url: 'https://sahalin-shelf-dobycha.gazprom.ru/',
        ru: {
            badge: 'Проект «Сахалин-3»',
            status: 'Киринское работает • Южно-Киринское в освоении',
            statusTone: 'sky',
            title: 'Киринский блок — подводная добыча газа',
            subtitle: 'Первые в России полностью подводные добычные комплексы (ПДК) • Без СРП',
            paragraphs: [
                'Проект «Сахалин-3» (Киринский, Венинский, Аяшский и Восточно-Одоптинский блоки) реализуется без [[term:srp|СРП]] — в общем налоговом режиме РФ ([[term:ndpi|гл. 26 НК РФ]]). Оператор ключевого Киринского блока — ООО «Газпром добыча шельф Южно-Сахалинск» (ПАО «Газпром»). Это первый в истории России проект, где добыча углеводородов ведётся полностью под водой — с помощью подводных добычных комплексов ([[term:pdk|ПДК]]) на морском дне без надводных платформ.',
                'Киринское [[term:gkm_ngkm|ГКМ]] (28 км от берега, глубина ~90 м, запасы до 162,5 млрд м³ C1) запущено 23 октября 2013 г. и подаёт газ на береговой комплекс [[term:btk|БТК]] (далее по 139-км отводу на [[term:gks|ГКС «Сахалин»]] в магистраль [[term:shv|СХВ]], а стабильный конденсат — в инфраструктуру «Сахалина-2» для сорта Sakhalin Blend). Гигантское Южно-Киринское [[term:gkm_ngkm|НГКМ]] (814,5 млрд м³ газа, 130 млн т конденсата, 3,8 млн т нефти; 110–320 м) обустраивается на базе отечественного [[term:pdk|ПДК]] с плановым вводом в 2027–2028 гг.',
                'После [[term:entity_list|санкций США 2015 года]] проект стал главным полигоном российского подводного машиностроения: более 60 предприятий во главе с концерном «Алмаз-Антей» и Обуховским заводом наладили серийный выпуск отечественных колонных головок ([[term:spkg|СПКГ]], с 2024 г.) и внедряют подводную фонтанную арматуру ([[term:pfa|ПФА]], этап 2026 г.).'
            ],
            metrics: [
                { l: 'Оператор', v: 'Газпром добыча шельф' },
                { l: 'Киринское ГКМ', v: 'Работает (с 23.10.2013)' },
                { l: 'Южно-Киринское', v: 'В освоении (2027–2028)' },
                { l: 'Глубина моря', v: '90 м (Кир.) / 110–320 м (ЮК)' },
                { l: 'Технология', v: '100 % подводные ПДК на дне' },
                { l: 'Приём газа', v: 'БТК → ГКС «Сахалин» → СХВ' }
            ],
            facts: [
                '[[term:pdk|Подводные комплексы]] не боятся дрейфующих льдов (до 1,5 м) и штормов — всё оборудование находится на дне Охотского моря.',
                'Управление [[term:pfa|подводной фонтанной арматурой]] ведётся дистанционно по [[term:umbilical|28-км шлангокабелю]] прямо с берегового пульта [[term:btk|БТК]].',
                'Южно-Киринское [[term:gkm_ngkm|НГКМ]] станет главной базой для газификации ДФО и поставок по [[term:far_east_route|«Дальневосточному маршруту»]] в Китай (до 12 млрд м³/год с января 2027 г.).',
                'На карте Южно-Киринское отмечено красным знаком ✕, так как оно ещё обустраивается на отечественном [[term:pdk|ПДК]] и не подаёт газ в трубу.',
                'На соседнем Аяшском блоке («Газпром нефть») открыты крупные нефтяные месторождения «Нептун» (2017) и «Тритон» (2018) с суммарными геологическими запасами >500 млн т н.э.'
            ],
            siteLabel: 'Открыть сайт «Газпром добыча шельф»',
            sources: 'Источники (актуальность 2025–2026 гг.): ПАО «Газпром», ООО «Газпром добыча шельф Южно-Сахалинск» (sahalin-shelf-dobycha.gazprom.ru), РП РФ № 787-р, Federal Register (80 FR 47402), отраслевые данные.'
        },
        en: {
            badge: 'Sakhalin-3 Project',
            status: 'Kirinskoye Active • South Kirinskoye In Development',
            statusTone: 'sky',
            title: 'Kirinsky Block — Subsea Gas Production',
            subtitle: 'Russia\'s First 100% Subsea Production Systems (SPS) • No PSA',
            paragraphs: [
                'Sakhalin-3 (Kirinsky, Veninsky, Ayashsky, and Vostochno-Odoptinsky blocks) works without a [[term:srp|PSA]] — it uses Russia\'s standard tax system ([[term:ndpi|Chapter 26 of the Tax Code]]). The main Kirinsky Block is operated by Gazprom Dobycha Shelf Yuzhno-Sakhalinsk (Gazprom). It is the first project in Russia where all gas is produced completely underwater using subsea production systems ([[term:pdk|SPS]]) on the seabed, with no surface platforms.',
                'The Kirinskoye [[term:gkm_ngkm|gas condensate field]] (28 km offshore, ~90 m deep, up to 162.5 bcm C1 gas) started up on October 23, 2013. It sends gas to the onshore [[term:btk|BTK]] plant (then via a 139 km line to [[term:gks|CS Sakhalin]] and the [[term:shv|SHV]] trunkline, while stable condensate goes to Sakhalin-2 for Sakhalin Blend). The giant South Kirinskoye [[term:gkm_ngkm|oil and gas condensate field]] (814.5 bcm gas, 130 Mt condensate, 3.8 Mt oil; 110–320 m deep) is being built with Russian [[term:pdk|SPS]] hardware for launch in 2027–2028.',
                'After the [[term:entity_list|2015 US sanctions]], Sakhalin-3 became the main test bed for Russian subsea engineering. Over 60 companies, led by Almaz-Antey and the Obukhov Plant, started serial production of Russian subsea wellhead systems ([[term:spkg|SPKG]], since 2024) and are introducing domestic subsea Christmas trees ([[term:pfa|subsea trees]], 2026 stage).'
            ],
            metrics: [
                { l: 'Operator', v: 'Gazprom Dobycha Shelf' },
                { l: 'Kirinskoye Field', v: 'Active (since Oct 23, 2013)' },
                { l: 'South Kirinskoye', v: 'In development (2027–2028)' },
                { l: 'Water Depth', v: '90 m (Kir.) / 110–320 m (SK)' },
                { l: 'Technology', v: '100% seabed SPS units' },
                { l: 'Gas Delivery', v: 'BTK → CS Sakhalin → SHV' }
            ],
            facts: [
                '[[term:pdk|Subsea systems]] are safe from drifting sea ice (up to 1.5 m) and storms because all equipment sits on the floor of the Sea of Okhotsk.',
                '[[term:pfa|Subsea Christmas trees]] are controlled remotely from the onshore [[term:btk|BTK]] control room through a [[term:umbilical|28 km umbilical cable]].',
                'South Kirinskoye [[term:gkm_ngkm|field]] will be the main supply base for Far East gas networks and the [[term:far_east_route|Far Eastern route]] to China (up to 12 bcm/yr from January 2027).',
                'On the map, South Kirinskoye is marked with a red ✕ because it is still being fitted with Russian [[term:pdk|SPS]] equipment and does not yet feed gas into the pipeline.',
                'On the nearby Ayashsky Block (Gazprom Neft), two large oil fields were discovered: Neptun (2017) and Triton (2018), with total geological resources over 500 Mt of oil equivalent.'
            ],
            siteLabel: 'Open Gazprom Dobycha Shelf website',
            sources: 'Sources (2025–2026 data): Gazprom, Gazprom Dobycha Shelf Yuzhno-Sakhalinsk (sahalin-shelf-dobycha.gazprom.ru), Gov. Order No. 787-r, Federal Register (80 FR 47402), industry data.'
        }
    },
    shv: {
        url: 'https://tomsk-tr.gazprom.ru/',
        ru: {
            badge: 'МГП СХВ',
            status: 'Действующий • Расширение мощности',
            statusTone: 'rose',
            title: 'Сахалин — Хабаровск — Владивосток',
            subtitle: 'Главная газотранспортная артерия Дальнего Востока (> 1 820 км)',
            paragraphs: [
                'Магистральный газопровод «Сахалин — Хабаровск — Владивосток» ([[term:shv|СХВ]]) — первая межрегиональная газотранспортная система на Востоке России, введённая в эксплуатацию 8 сентября 2011 года. Она берёт газ с шельфа Сахалина ([[term:gks|ГКС «Сахалин»]]), пересекает пролив Невельского по дну моря в две нитки Ø 1 020 мм и идёт через Комсомольск-на-Амуре и Хабаровск до [[term:grs|ГРС «Владивосток»]] и острова Русский.',
                'К 2026–2027 годам на базе СХВ завершается масштабное расширение: экспортный [[term:fe_route|«Дальневосточный маршрут»]] в Китай (10 → 12 млрд м³/год с января 2027 г. через [[term:gis|ГИС «Дальнереченск»]] и р. Уссури) и [[term:belogorsk|перемычка «Белогорск — Хабаровск»]] (828 км, готовность 98,5 % на конец 2026 г.), объединяющая СХВ с «Силой Сибири» в Восточную систему газоснабжения ([[term:vsg|ВСГ]]).',
                'Эксплуатацию трассы ведёт ООО «Газпром трансгаз Томск» силами четырёх дальневосточных [[term:lpumg|ЛПУМГ / ЛПУМТ]]. Основная магистраль из [[term:k60|стали класса К60]] (основной Ø 1 220 мм, 9,8 МПа) рассчитана на сейсмичность до 9 баллов и проходит регулярную [[term:vtd|внутритрубную диагностику]] без остановки транспорта газа.'
            ],
            metrics: [
                { l: 'Эксплуатация', v: 'Газпром трансгаз Томск (4 ЛПУМГ / ЛПУМТ)' },
                { l: 'Год запуска', v: '8 сентября 2011 (1-й пусковой)' },
                { l: 'Протяжённость', v: '> 1 820 км (~1 837 км, осн. Ø 1 220)' },
                { l: 'Давление / мощн.', v: '9,8 МПа • до 30 млрд м³/год' },
                { l: 'Экспорт в КНР', v: '12 млрд м³/год (с января 2027)' },
                { l: 'Связка с «Силой Сибири»', v: 'Перемычка 828 км (98,5 %, к. 2026)' }
            ],
            facts: [
                'Обеспечивает газом полностью переведённую с угля Владивостокскую ТЭЦ-2 (559 МВт в 2026 г., рост до 574 МВт к концу 2027 г.), строящуюся Артёмовскую ТЭЦ-2 (440 МВт), Хабаровские ТЭЦ и газохимический комплекс [[term:nzmu|НЗМУ]] (3,15 млрд м³/год).',
                'Перекачку в 1-м пусковом комплексе задаёт действующая [[term:gks|ГКС «Сахалин»]]; к 2027 г. возводятся линейные [[term:ks|КС-6 «Хабаровская»]] ([[term:gge|ГГЭ 03.2025]], 3×16 МВт) и КС-9 «Дальнереченская», далее — этапы КС-4 «Амурская» и КС-12 «Приморская».',
                'Переход через пролив Невельского (~21–24 км с береговыми примыканиями) выполнен в две обетонированные нитки Ø 1 020 мм (стенка до 27 мм), а отвод ~34 км на о. Русский под Босфором Восточным — рекордным встречным [[term:gnb|ГНБ]] (2 857 м / 2 773 м).',
                '[[term:belogorsk|Перемычка «Белогорск — Хабаровск»]] (828 км, стыковки выполнены) формирует Восточную систему газоснабжения ([[term:vsg|ВСГ]]), соединяя ресурсы Восточной Сибири и Сахалина и открывая газификацию ЕАО.',
                'Первый пусковой комплекс длиной ~1 350 км был построен за рекордные 25 месяцев (2009–2011) в таёжных, горных и сейсмоопасных условиях через более чем 400 водных преград.'
            ],
            siteLabel: 'Открыть сайт «Газпром трансгаз Томск»',
            sources: 'Источники (актуальность 2025–2026 гг.): ПАО «Газпром», ООО «Газпром трансгаз Томск» (tomsk-tr.gazprom.ru), ФАУ «Главгосэкспертиза России», ПАО «РусГидро» и материалы Восточной газовой программы.'
        },
        en: {
            badge: 'SHV Gas Pipeline',
            status: 'Active • Expanding Capacity',
            statusTone: 'rose',
            title: 'Sakhalin – Khabarovsk – Vladivostok',
            subtitle: 'Main Gas Artery of Russia\'s Far East (> 1,820 km)',
            paragraphs: [
                'The Sakhalin – Khabarovsk – Vladivostok ([[term:shv|SHV]]) trunkline is the first interregional gas transport system in Russia\'s Far East, opened on September 8, 2011. It takes gas from the Sakhalin shelf ([[term:gks|CS Sakhalin]]), crosses the seabed of Nevelskoy Strait in twin 1,020 mm pipes, and runs through Komsomolsk-on-Amur and Khabarovsk to [[term:grs|Vladivostok GDS]] and Russky Island.',
                'By 2026–2027, a major expansion is finishing along SHV: the [[term:fe_route|Far Eastern export route]] to China (10 → 12 bcm/yr from January 2027 via [[term:gis|Dalnerechensk GMS]] and the Ussuri River) and the 828 km [[term:belogorsk|Belogorsk – Khabarovsk link]] (98.5% ready by late 2026), joining SHV with Power of Siberia into the Eastern Gas Supply System ([[term:vsg|EGSS]]).',
                'Gazprom Transgaz Tomsk operates the route through four Far East [[term:lpumg|regional divisions]]. The main pipeline uses [[term:k60|K60-grade steel]] (main Ø 1,220 mm, 9.8 MPa), withstands earthquakes up to magnitude 9, and undergoes regular [[term:vtd|inline inspection]] without stopping gas flow.'
            ],
            metrics: [
                { l: 'Operator', v: 'Gazprom Transgaz Tomsk (4 branches)' },
                { l: 'Launch Date', v: 'Sept 8, 2011 (Phase 1)' },
                { l: 'Total Length', v: '> 1,820 km (~1,837 km, Ø 1,220)' },
                { l: 'Pressure / Cap.', v: '9.8 MPa • up to 30 bcm/yr' },
                { l: 'China Export', v: '12 bcm/yr (from Jan 2027)' },
                { l: 'Siberia Link', v: '828 km link (98.5%, late 2026)' }
            ],
            facts: [
                'Supplies gas to coal-free Vladivostok CHP-2 (559 MW in 2026, growing to 574 MW by late 2027), the new Artemovskaya CHP-2 (440 MW), Khabarovsk CHPs, and the [[term:nzmu|NFMU]] chemical plant (3.15 bcm/yr).',
                'Phase 1 flow is driven by [[term:gks|CS Sakhalin]]; by 2027, booster stations [[term:ks|CS-6 Khabarovskaya]] ([[term:gge|GGE 03.2025]], 3×16 MW) and CS-9 Dalnerechenskaya are being built, followed by CS-4 Amurskaya and CS-12 Primorskaya.',
                'The Nevelskoy Strait crossing (~21–24 km with shore approaches) uses twin concrete-coated 1,020 mm pipes (wall up to 27 mm), while the ~34 km branch to Russky Island crosses under the Eastern Bosphorus by record dual-rig [[term:gnb|HDD]] (2,857 m / 2,773 m).',
                'The [[term:belogorsk|Belogorsk – Khabarovsk link]] (828 km, welded through) forms the Eastern Gas Supply System ([[term:vsg|EGSS]]), connecting Eastern Siberia with Sakhalin and bringing gas to the Jewish Autonomous Oblast.',
                'Phase 1 (~1,350 km) was built in a record 25 months (2009–2011) across taiga, mountains, seismic zones, and more than 400 rivers and streams.'
            ],
            siteLabel: 'Open Gazprom Transgaz Tomsk website',
            sources: 'Sources (2025–2026 data): Gazprom, Gazprom Transgaz Tomsk (tomsk-tr.gazprom.ru), Glavgosexpertiza of Russia, RusHydro, and Eastern Gas Program materials.'
        }
    }
};

function syncProjectInfoGeometry() {
    const modal = document.getElementById('project-info-modal');
    if (!modal) return;
    if (typeof isMobileViewport === 'function' && isMobileViewport()) return;

    const gap = 12;
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    // 1) Верхняя граница: строго вровень с верхом левой панели и «Настроек» (без искажения от transform при скрытии)
    const sidebar = document.getElementById('sidebar-panel');
    const midRow = sidebar ? sidebar.parentElement : null;
    const header = document.querySelector('#hud-layout > header');
    let topPx = 82;
    if (midRow) {
        const mr = midRow.getBoundingClientRect();
        if (mr.top > 40) topPx = Math.round(mr.top);
    } else if (header) {
        const hr = header.getBoundingClientRect();
        if (hr.bottom > 40) topPx = Math.round(hr.bottom + gap);
    }

    // 2) Левая и правая границы: 100% зеркальная симметрия относительно колонок HUD
    const leftGroup = document.getElementById('brand-left-group');
    let colRightEdge = 384;
    if (leftGroup) {
        const lr = leftGroup.getBoundingClientRect();
        if (lr.right > 200) colRightEdge = Math.round(lr.right);
    } else if (sidebar && !document.body.classList.contains('sidebar-collapsed')) {
        const sr = sidebar.getBoundingClientRect();
        if (sr.right > 200) colRightEdge = Math.round(sr.right);
    }

    let leftPx, rightPx;
    if (vw >= 1200) {
        // Широкий экран: идеально симметрично слева и справа ровно на gap от обеих колонок
        leftPx = colRightEdge + gap;
        rightPx = colRightEdge + gap;
    } else {
        // Узкий ПК-экран: по центру с отступом 20px, но уступаем место правой панели если она открыта
        const hasRight = document.body.classList.contains('right-panel-open');
        leftPx = 20;
        rightPx = hasRight ? (colRightEdge + gap) : 20;
    }

    // 3) Нижняя граница: ровно на gap выше нижней подсказки (или вровень с низом HUD 20px)
    const toast = document.getElementById('controls-hint-toast');
    let bottomPx = 20;
    if (toast && toast.classList.contains('visible')) {
        const tr = toast.getBoundingClientRect();
        if (tr.height > 0 && tr.top < vh) {
            bottomPx = Math.max(20, Math.round(vh - tr.top + gap));
        }
    } else {
        // Резервируем симметричный отступ под нижнюю подсказку на ПК, если она появится
        const hintStyle = toast ? window.getComputedStyle(toast) : null;
        if (hintStyle && parseFloat(hintStyle.opacity) > 0.05) {
            const tr = toast.getBoundingClientRect();
            if (tr.height > 0 && tr.top < vh) {
                bottomPx = Math.max(20, Math.round(vh - tr.top + gap));
            }
        }
    }

    modal.style.setProperty('--proj-modal-top', topPx + 'px');
    modal.style.setProperty('--proj-modal-left', leftPx + 'px');
    modal.style.setProperty('--proj-modal-right', rightPx + 'px');
    modal.style.setProperty('--proj-modal-bottom', bottomPx + 'px');
}

function syncRightPanelLayoutState() {
    const detail = document.getElementById('detail-card');
    const settings = document.getElementById('settings-modal');
    const tbCard = document.getElementById('three-brothers-card');
    const hasDetail = !!(detail && !detail.classList.contains('hidden'));
    const hasSettings = !!(settings && settings.classList.contains('drawer-open'));
    const hasTb = !!(tbCard && tbCard.classList.contains('open'));
    document.body.classList.toggle('right-panel-open', hasDetail || hasSettings || hasTb);
    syncProjectInfoGeometry();
    syncToastPosition();
    if (typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(() => syncToastPosition());
    }
}

if (typeof window !== 'undefined' && !window._projInfoResizeBound) {
    window._projInfoResizeBound = true;
    window.addEventListener('resize', () => {
        const m = document.getElementById('project-info-modal');
        if (m && !m.classList.contains('hidden')) syncProjectInfoGeometry();
        syncToastPosition();
    });
}

let activeProjectDossierTab = 'overview';
let lastDossierProjectId = null;
const dossierLastTabByProject = {};
const dossierLastScrollByKey = {};

function escapeDossierHtml(str) {
    return String(str == null ? '' : str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function formatDossierRichText(text, glossary) {
    const safe = escapeDossierHtml(text);
    if (!glossary) return safe;
    const chipTitle = (typeof isEn === 'function' && isEn())
        ? 'Hover or click to see definition'
        : 'Наведите или нажмите, чтобы посмотреть определение';
    return safe.replace(/\[\[term:([a-z0-9_]+)\|([^\]]+)\]\]/gi, (_, key, label) => {
        if (!glossary[key]) return label;
        return `<button type="button" class="dossier-term-chip" data-term-key="${key}" title="${chipTitle}">${label}</button>`;
    });
}

let dossierTermHideTimer = null;

function cancelDossierTermHide() {
    if (dossierTermHideTimer) {
        clearTimeout(dossierTermHideTimer);
        dossierTermHideTimer = null;
    }
}

function scheduleHideDossierTermPopover(delayMs = 220) {
    cancelDossierTermHide();
    dossierTermHideTimer = setTimeout(() => {
        dossierTermHideTimer = null;
        hideDossierTermPopover();
    }, delayMs);
}

function hideDossierTermPopover() {
    cancelDossierTermHide();
    const pop = document.getElementById('proj-dossier-term-popover');
    if (pop) pop.classList.add('hidden');
}

function getActiveProjectDossier(projectKey = activeProject) {
    const en = (typeof isEn === 'function' && isEn());
    if (en && window.PROJECT_DOSSIERS_EN && window.PROJECT_DOSSIERS_EN[projectKey]) {
        return window.PROJECT_DOSSIERS_EN[projectKey];
    }
    return (window.PROJECT_DOSSIERS && window.PROJECT_DOSSIERS[projectKey]) || null;
}

function showDossierTermPopover(anchorEl, termKey) {
    const en = (typeof isEn === 'function' && isEn());
    const dossier = getActiveProjectDossier(activeProject);
    const item = dossier && dossier.glossary && dossier.glossary[termKey];
    if (!item || !anchorEl) return;
    cancelDossierTermHide();

    let pop = document.getElementById('proj-dossier-term-popover');
    if (!pop) {
        pop = document.createElement('div');
        pop.id = 'proj-dossier-term-popover';
        pop.className = 'dossier-term-popover hidden';
        pop.setAttribute('role', 'tooltip');
        pop.addEventListener('mouseenter', cancelDossierTermHide);
        pop.addEventListener('mouseleave', () => scheduleHideDossierTermPopover(200));
        document.body.appendChild(pop);
    }

    pop.innerHTML = `
        <div class="dossier-term-pop-head">
            <span class="dossier-term-pop-title">${escapeDossierHtml(item.term)}</span>
            <button type="button" class="dossier-term-pop-close" aria-label="${en ? 'Close' : 'Закрыть'}">&times;</button>
        </div>
        <div class="dossier-term-pop-body">${escapeDossierHtml(item.full || item.short)}</div>
        <button type="button" class="dossier-term-pop-more" data-dossier-tab="glossary">${en ? 'Open full glossary →' : 'Открыть весь глоссарий →'}</button>
    `;

    const closeBtn = pop.querySelector('.dossier-term-pop-close');
    if (closeBtn) closeBtn.onclick = hideDossierTermPopover;
    const moreBtn = pop.querySelector('.dossier-term-pop-more');
    if (moreBtn) {
        moreBtn.onclick = () => {
            hideDossierTermPopover();
            switchProjectDossierTab('glossary');
        };
    }

    pop.classList.remove('hidden');
    const r = anchorEl.getBoundingClientRect();
    const popRect = pop.getBoundingClientRect();
    const vw = window.innerWidth || 1280;
    const vh = window.innerHeight || 800;

    let left = r.left + r.width / 2 - popRect.width / 2;
    left = Math.max(12, Math.min(vw - popRect.width - 12, left));
    let top = r.bottom + 8;
    if (top + popRect.height > vh - 12) {
        top = Math.max(12, r.top - popRect.height - 8);
    }
    pop.style.left = Math.round(left) + 'px';
    pop.style.top = Math.round(top) + 'px';
}

function closeDossierLightbox() {
    const lb = document.getElementById('proj-dossier-lightbox');
    if (lb) lb.classList.add('hidden');
}

function openDossierLightbox(src, title, sourceUrl, sourceLabel) {
    let lb = document.getElementById('proj-dossier-lightbox');
    if (!lb) {
        lb = document.createElement('div');
        lb.id = 'proj-dossier-lightbox';
        lb.className = 'dossier-lightbox hidden';
        lb.innerHTML = `
            <div class="dossier-lightbox-backdrop"></div>
            <div class="dossier-lightbox-card glass-panel project-themed-panel">
                <button type="button" class="dossier-lightbox-close" aria-label="Закрыть">&times;</button>
                <div class="dossier-lightbox-img-wrap">
                    <img id="dossier-lb-img" src="" alt="">
                </div>
                <div class="dossier-lightbox-footer">
                    <div id="dossier-lb-title" class="dossier-lightbox-title"></div>
                    <a id="dossier-lb-link" href="#" target="_blank" rel="noopener noreferrer" class="dossier-photo-link">
                        <span id="dossier-lb-link-text">Источник</span>
                        <svg class="w-3 h-3 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                        </svg>
                    </a>
                </div>
            </div>
        `;
        document.body.appendChild(lb);
        lb.querySelector('.dossier-lightbox-backdrop').addEventListener('click', closeDossierLightbox);
        lb.querySelector('.dossier-lightbox-close').addEventListener('click', closeDossierLightbox);
    }
    const img = document.getElementById('dossier-lb-img');
    const ttl = document.getElementById('dossier-lb-title');
    const lnk = document.getElementById('dossier-lb-link');
    const lnkTxt = document.getElementById('dossier-lb-link-text');
    if (img) { img.src = src; img.alt = title || ''; }
    if (ttl) ttl.textContent = title || '';
    if (lnk) {
        if (sourceUrl) {
            lnk.href = sourceUrl;
            lnk.classList.remove('hidden');
        } else {
            lnk.classList.add('hidden');
        }
    }
    const en = (typeof isEn === 'function' && isEn());
    if (lnkTxt) lnkTxt.textContent = sourceLabel || (en ? 'Original photo' : 'Оригинал фото');
    lb.classList.remove('hidden');
}

function jumpFromDossierToFacility(facilityId) {
    if (!facilityId) return;
    const sourceProj = activeProject;
    const sourceTab = activeProjectDossierTab;
    hideDossierTermPopover();
    closeDossierLightbox();
    closeProjectInfoModal();

    // Если объект относится к другому проекту (например, Узел о. Русский из сводки «Сахалина-3»),
    // сначала мягко переключаемся на проект владельца объекта, но запоминаем откуда пришли,
    // чтобы повторное открытие сводки вернуло пользователя обратно в читаемый проект
    const activeList = (typeof getActiveFacilitiesList === 'function') ? getActiveFacilitiesList() : [];
    const inActiveProject = activeList.some(f => f && f.id === facilityId);
    if (!inActiveProject && typeof switchProjectTab === 'function') {
        let targetProj = null;
        if (typeof FACILITIES_DATA !== 'undefined' && Array.isArray(FACILITIES_DATA) && FACILITIES_DATA.some(f => f.id === facilityId)) {
            targetProj = 'sakhalin2';
        } else if (typeof getFacilityProjectKey === 'function') {
            targetProj = getFacilityProjectKey(facilityId);
        }
        if (targetProj && targetProj !== activeProject) {
            window._dossierReturnContext = {
                project: sourceProj,
                tab: sourceTab,
                jumpedProject: targetProj
            };
            switchProjectTab(targetProj, { skipCameraFly: true, fromDossierJump: true });
        }
    }

    if (typeof selectFacility === 'function') {
        selectFacility(facilityId);
    }
}

function renderDossierPhotoCard(photo, glossary) {
    const en = (typeof isEn === 'function' && isEn());
    const src = escapeDossierHtml(photo.src);
    const title = escapeDossierHtml(photo.title);
    const rawDesc = photo.desc || photo.caption || '';
    const descHtml = glossary ? formatDossierRichText(rawDesc, glossary) : escapeDossierHtml(rawDesc);
    const sourceLabel = escapeDossierHtml(photo.sourceLabel || (en ? 'Source' : 'Источник'));
    const sourceUrl = escapeDossierHtml(photo.sourceUrl || '#');
    return `
        <figure class="dossier-photo-card">
            <div class="dossier-photo-main">
                <button type="button" class="dossier-photo-thumb-btn"
                    data-dossier-zoom-src="${src}"
                    data-dossier-zoom-title="${title}"
                    data-dossier-zoom-url="${sourceUrl}"
                    data-dossier-zoom-label="${sourceLabel}"
                    title="${en ? 'Click to enlarge image' : 'Нажмите, чтобы увеличить изображение'}">
                    <img src="${src}" alt="${title}" loading="lazy" class="dossier-photo-thumb">
                    <span class="dossier-photo-zoom-badge" aria-hidden="true">
                        <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16zm0-11v6m-3-3h6" />
                        </svg>
                    </span>
                </button>
                <div class="dossier-photo-desc-wrap">
                    <p class="dossier-photo-desc">${descHtml}</p>
                </div>
            </div>
            <figcaption class="dossier-photo-footer">
                <span class="dossier-photo-title">${title}</span>
                <a href="${sourceUrl}" target="_blank" rel="noopener noreferrer" class="dossier-photo-link">
                    <span>${sourceLabel}</span>
                    <svg class="w-3 h-3 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                    </svg>
                </a>
            </figcaption>
        </figure>
    `;
}

function renderDossierTable(tbl) {
    if (!tbl || !Array.isArray(tbl.headers) || !Array.isArray(tbl.rows)) return '';
    const thead = tbl.headers.map(h => `<th>${escapeDossierHtml(h)}</th>`).join('');
    const tbody = tbl.rows.map(row => `<tr>${row.map(cell => `<td>${escapeDossierHtml(cell)}</td>`).join('')}</tr>`).join('');
    return `
        <div class="dossier-table-wrap">
            <table class="dossier-table">
                <thead><tr>${thead}</tr></thead>
                <tbody>${tbody}</tbody>
            </table>
        </div>
    `;
}

function renderProjectDossierSection(dossier, tabId) {
    const en = (typeof isEn === 'function' && isEn());
    const sec = dossier.sections && dossier.sections[tabId];
    if (!sec) return '';
    const glossary = dossier.glossary || {};

    const heroCols = (sec.heroMetrics && sec.heroMetrics.length) ? Math.min(4, sec.heroMetrics.length) : 3;
    const heroMetricsHtml = (sec.heroMetrics && sec.heroMetrics.length) ? `
        <div class="dossier-hero-metrics" style="--hero-cols:${heroCols}">
            ${sec.heroMetrics.map(m => `
                <div class="proj-metric-card">
                    <div class="text-[10px] font-semibold uppercase tracking-wider text-slate-400">${escapeDossierHtml(m.l)}</div>
                    <div class="text-xs sm:text-[13.5px] font-bold text-white mt-1 leading-snug tabular-nums">${escapeDossierHtml(m.v)}</div>
                </div>
            `).join('')}
        </div>
    ` : '';

    const takeawaysHtml = (sec.takeaways && sec.takeaways.length) ? `
        <ul class="dossier-bullets dossier-takeaways-list">
            ${sec.takeaways.map(t => `
                <li>
                    <span class="dossier-bullet-dot"></span>
                    <span>${formatDossierRichText(t, glossary)}</span>
                </li>
            `).join('')}
        </ul>
    ` : '';

    const mapLinksHtml = (sec.mapLinks && sec.mapLinks.length) ? `
        <div class="dossier-map-links">
            <span class="dossier-map-links-label">${en ? 'Show on 3D map:' : 'Показать на 3D-карте:'}</span>
            ${sec.mapLinks.map(ml => `
                <button type="button" class="dossier-map-btn" data-dossier-facility="${escapeDossierHtml(ml.facilityId)}">
                    <svg class="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a2 2 0 01-2.828 0l-4.243-4.243a8 8 0 1111.314 0z" />
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    <span>${escapeDossierHtml(ml.label)}</span>
                </button>
            `).join('')}
        </div>
    ` : '';

    const hasPhotos = Boolean(sec.photos && sec.photos.length);
    const photosHtml = hasPhotos ? `
        <div class="dossier-photos-block">
            <div class="proj-dossier-card-title">${en ? 'Section Photos & Diagrams — Click to Enlarge' : 'Иллюстрации и схемы раздела — нажмите на фото, чтобы увеличить'}</div>
            <div class="dossier-photos-grid">
                ${sec.photos.map(p => renderDossierPhotoCard(p, glossary)).join('')}
            </div>
        </div>
    ` : '';

    const cardsHtml = (sec.cards || []).map((card, cardIdx) => {
        const tableHtml = card.table ? renderDossierTable(card.table) : '';
        const bulletsHtml = (card.bullets && card.bullets.length) ? `
            <ul class="dossier-bullets">
                ${card.bullets.map(b => `
                    <li>
                        <span class="dossier-bullet-dot"></span>
                        <span>${formatDossierRichText(b, glossary)}</span>
                    </li>
                `).join('')}
            </ul>
        ` : '';

        const detailsHtml = (card.details && card.details.length) ? `
            <details class="dossier-details">
                <summary class="dossier-details-summary">
                    <span>${escapeDossierHtml(card.detailsTitle || (en ? 'More details…' : 'Подробнее для доклада…'))}</span>
                    <span class="dossier-details-meta">
                        <span class="dossier-details-pill">${en ? 'Details' : 'Разбор'} • ${card.details.length}</span>
                        <svg class="dossier-details-chevron w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
                        </svg>
                    </span>
                </summary>
                <div class="dossier-details-body">
                    ${card.details.map(d => typeof d === 'string'
                        ? `<p>${formatDossierRichText(d, glossary)}</p>`
                        : `<div class="dossier-detail-item">
                               <div class="dossier-detail-heading">${escapeDossierHtml(d.heading)}</div>
                               <p>${formatDossierRichText(d.text, glossary)}</p>
                           </div>`
                    ).join('')}
                </div>
            </details>
        ` : '';

        // Первая карточка (главная таблица/структура раздела) сразу открыта;
        // Вторая карточка (дополнительная таблица/разбор) компактно сворачивается, чтобы не перегружать новичка
        if (cardIdx === 0) {
            return `
                <section class="proj-dossier-card dossier-topic-card">
                    <div class="dossier-topic-head">
                        <h4 class="dossier-topic-title">${escapeDossierHtml(card.title)}</h4>
                        ${card.badge ? `<span class="dossier-topic-badge">${escapeDossierHtml(card.badge)}</span>` : ''}
                    </div>
                    ${bulletsHtml}
                    ${tableHtml}
                    ${detailsHtml}
                </section>
            `;
        }

        const rowsCount = (card.table && card.table.rows) ? card.table.rows.length : (card.bullets ? card.bullets.length : (card.details ? card.details.length : 0));
        const pillText = card.table
            ? `${en ? 'Table' : 'Таблица'} • ${rowsCount}`
            : (card.bullets ? `${en ? 'Items' : 'Пункты'} • ${rowsCount}` : (en ? 'More' : 'Подробно'));

        return `
            <details class="proj-dossier-card dossier-topic-accordion">
                <summary class="dossier-topic-acc-summary">
                    <div class="min-w-0">
                        <div class="dossier-topic-title">${escapeDossierHtml(card.title)}</div>
                        <div class="dossier-topic-acc-sub">${formatDossierRichText(card.summary, glossary)}</div>
                    </div>
                    <span class="dossier-details-meta shrink-0">
                        <span class="dossier-details-pill">${escapeDossierHtml(card.badge || pillText)}</span>
                        <svg class="dossier-details-chevron w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
                        </svg>
                    </span>
                </summary>
                <div class="dossier-topic-acc-body">
                    ${bulletsHtml}
                    ${tableHtml}
                    ${detailsHtml}
                </div>
            </details>
        `;
    }).join('');

    return `
        <div class="dossier-section-wrap">
            ${heroMetricsHtml}
            <div class="dossier-top-split${hasPhotos ? '' : ' dossier-top-split-single'}">
                <div class="dossier-lead-bar">
                    <div class="proj-dossier-card-title" style="margin-bottom:0;">${en ? 'Key Takeaways in 15 Seconds' : 'Главное за 15 секунд'}</div>
                    <p class="dossier-lead-text">${formatDossierRichText(sec.lead, glossary)}</p>
                    ${takeawaysHtml}
                    ${mapLinksHtml}
                </div>
                ${photosHtml}
            </div>
            <div class="dossier-cards-stack">
                ${cardsHtml}
            </div>
        </div>
    `;
}

const dossierDetailsAnims = new WeakMap();

function animateDossierDetailsToggle(details, summary) {
    if (!details || !summary || typeof details.animate !== 'function') return false;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;

    const prev = dossierDetailsAnims.get(details);
    const isCurrentlyClosing = prev && prev.state === 'closing';
    const shouldOpen = !details.open || isCurrentlyClosing;

    const currentHeight = details.getBoundingClientRect().height;
    if (prev) {
        try { if (prev.anim) prev.anim.cancel(); } catch (_) {}
        try { if (prev.contentAnim) prev.contentAnim.cancel(); } catch (_) {}
    }

    const contentEl = summary.nextElementSibling;
    const cs = getComputedStyle(details);
    const borderY = (parseFloat(cs.borderTopWidth) || 0) + (parseFloat(cs.borderBottomWidth) || 0);

    details.style.overflow = 'hidden';

    if (shouldOpen) {
        details.open = true;
        details.dataset.animState = 'opening';
        const endHeight = details.getBoundingClientRect().height;

        const anim = details.animate(
            [{ height: `${currentHeight}px` }, { height: `${endHeight}px` }],
            { duration: 300, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
        );
        const contentAnim = contentEl ? contentEl.animate(
            [
                { opacity: 0, transform: 'translateY(-6px)' },
                { opacity: 1, transform: 'translateY(0)' }
            ],
            { duration: 280, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
        ) : null;

        dossierDetailsAnims.set(details, { anim, contentAnim, state: 'opening' });
        anim.onfinish = () => {
            if (dossierDetailsAnims.get(details)?.anim !== anim) return;
            details.style.overflow = '';
            delete details.dataset.animState;
            dossierDetailsAnims.delete(details);
        };
    } else {
        details.dataset.animState = 'closing';
        const endHeight = summary.getBoundingClientRect().height + borderY;

        const anim = details.animate(
            [{ height: `${currentHeight}px` }, { height: `${endHeight}px` }],
            { duration: 240, easing: 'cubic-bezier(0.4, 0, 0.2, 1)' }
        );
        const contentAnim = contentEl ? contentEl.animate(
            [
                { opacity: 1, transform: 'translateY(0)' },
                { opacity: 0, transform: 'translateY(-4px)' }
            ],
            { duration: 180, easing: 'ease-out', fill: 'forwards' }
        ) : null;

        dossierDetailsAnims.set(details, { anim, contentAnim, state: 'closing' });
        anim.onfinish = () => {
            if (dossierDetailsAnims.get(details)?.anim !== anim) return;
            details.open = false;
            details.style.overflow = '';
            delete details.dataset.animState;
            if (contentAnim) { try { contentAnim.cancel(); } catch (_) {} }
            dossierDetailsAnims.delete(details);
        };
    }
    return true;
}

function packDossierIntoColumns(itemsHtml, colCount) {
    const safeCols = Math.max(1, Math.min(colCount, itemsHtml.length || 1));
    const buckets = Array.from({ length: safeCols }, () => []);
    itemsHtml.forEach((html, idx) => {
        buckets[idx % safeCols].push(html);
    });
    return buckets.map(col => `<div class="dossier-masonry-col">${col.join('')}</div>`).join('');
}

function renderProjectDossierGlossary(dossier) {
    const en = (typeof isEn === 'function' && isEn());
    const glossaryEntries = Object.values(dossier.glossary || {});
    const glossaryCards = glossaryEntries.map((g, idx) => `
        <details class="dossier-glossary-card">
            <summary class="dossier-glossary-summary">
                <span class="dossier-glossary-num">${String(idx + 1).padStart(2, '0')}</span>
                <div class="min-w-0 flex-1">
                    <div class="dossier-glossary-term">${escapeDossierHtml(g.term)}</div>
                    <div class="dossier-glossary-short">${escapeDossierHtml(g.short)}</div>
                </div>
                <svg class="dossier-details-chevron w-3.5 h-3.5 shrink-0 text-slate-400 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
                </svg>
            </summary>
            <p class="dossier-glossary-def">${escapeDossierHtml(g.full || g.short)}</p>
        </details>
    `);

    const sourceGroups = dossier.sourceGroups || [];
    const totalSourcesCount = sourceGroups.reduce((acc, grp) => acc + ((grp.items && grp.items.length) || 0), 0);
    const sourceCards = sourceGroups.map(grp => `
        <details class="dossier-source-accordion">
            <summary class="dossier-source-acc-summary">
                <span class="dossier-source-group-title">${escapeDossierHtml(grp.title)}</span>
                <span class="dossier-details-meta shrink-0">
                    <span class="dossier-details-pill">${grp.items.length} ${en ? 'items' : 'шт.'}</span>
                    <svg class="dossier-details-chevron w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
                    </svg>
                </span>
            </summary>
            <ol class="dossier-source-list">
                ${grp.items.map(s => `
                    <li class="dossier-source-item">
                        <span class="dossier-source-num">${s.num}.</span>
                        <div class="min-w-0">
                            <a href="${escapeDossierHtml(s.url)}" target="_blank" rel="noopener noreferrer" class="dossier-source-link">
                                ${escapeDossierHtml(s.title)}
                            </a>
                            <span class="dossier-source-note"> — ${escapeDossierHtml(s.note)}</span>
                        </div>
                    </li>
                `).join('')}
            </ol>
        </details>
    `);

    const panelEl = document.querySelector('#project-info-modal .glass-panel');
    const hostW = (panelEl && panelEl.clientWidth) ? panelEl.clientWidth : (window.innerWidth || 1280);
    const glossaryCols = hostW >= 1120 ? 4 : (hostW >= 780 ? 3 : (hostW >= 540 ? 2 : 1));
    const sourcesCols = (sourceCards.length > 1 && hostW >= 720) ? 2 : 1;

    return `
        <div class="dossier-section-wrap">
            <section class="proj-dossier-card">
                <div class="proj-dossier-card-title">${en ? `Oil & Gas Glossary (${glossaryEntries.length}) — Click a term for the full explanation` : `Словарик нефтегазовых терминов (${glossaryEntries.length}) — нажмите на термин для полного определения`}</div>
                <div class="dossier-glossary-grid" style="--dossier-cols:${glossaryCols}">
                    ${packDossierIntoColumns(glossaryCards, glossaryCols)}
                </div>
            </section>
            <section class="proj-dossier-card">
                <div class="proj-dossier-card-title">${en ? `Verified Sources (${totalSourcesCount}) — Choose a category` : `Список проверенных источников (${totalSourcesCount}) — выберите категорию`}</div>
                <div class="dossier-sources-grid" style="--dossier-cols:${sourcesCols}">
                    ${packDossierIntoColumns(sourceCards, sourcesCols)}
                </div>
            </section>
        </div>
    `;
}

function renderProjectDossierTabs(dossier) {
    const bar = document.getElementById('proj-dossier-tabs');
    if (!bar) return;
    if (!dossier || !Array.isArray(dossier.tabs) || !dossier.tabs.length) {
        bar.classList.add('hidden');
        bar.innerHTML = '';
        return;
    }
    bar.classList.remove('hidden');
    bar.innerHTML = dossier.tabs.map(t => `
        <button type="button"
            class="proj-dossier-tab-btn${activeProjectDossierTab === t.id ? ' active' : ''}"
            data-dossier-tab="${escapeDossierHtml(t.id)}"
            role="tab"
            aria-selected="${activeProjectDossierTab === t.id ? 'true' : 'false'}">
            ${escapeDossierHtml(t.label)}
        </button>
    `).join('');
    const activeBtn = bar.querySelector('.proj-dossier-tab-btn.active');
    if (activeBtn && typeof isMobileViewport === 'function' && isMobileViewport() && typeof activeBtn.scrollIntoView === 'function') {
        requestAnimationFrame(() => {
            try { activeBtn.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); } catch (_) {}
        });
    }
}

function switchProjectDossierTab(tabId, restoreScroll = false) {
    const dossier = getActiveProjectDossier(activeProject);
    const overviewEl = document.getElementById('proj-dossier-overview');
    const tabViewEl = document.getElementById('proj-dossier-tab-view');
    const bodyScroll = document.querySelector('#project-info-modal .proj-dossier-body');
    hideDossierTermPopover();

    // Сохраняем текущую позицию скролла перед уходом со старой вкладки
    if (bodyScroll && lastDossierProjectId && activeProjectDossierTab && !restoreScroll) {
        dossierLastScrollByKey[`${lastDossierProjectId}:${activeProjectDossierTab}`] = bodyScroll.scrollTop;
    }

    if (!dossier || !tabId || tabId === 'overview') {
        activeProjectDossierTab = 'overview';
        if (overviewEl) overviewEl.classList.remove('hidden');
        if (tabViewEl) {
            tabViewEl.classList.add('hidden');
            tabViewEl.innerHTML = '';
        }
    } else {
        activeProjectDossierTab = tabId;
        if (overviewEl) overviewEl.classList.add('hidden');
        if (tabViewEl) {
            tabViewEl.innerHTML = (tabId === 'glossary')
                ? renderProjectDossierGlossary(dossier)
                : renderProjectDossierSection(dossier, tabId);
            tabViewEl.classList.remove('hidden', 'proj-dossier-swap');
            void tabViewEl.offsetWidth;
            tabViewEl.classList.add('proj-dossier-swap');
        }
    }

    if (dossier) {
        dossierLastTabByProject[activeProject] = activeProjectDossierTab;
    }
    lastDossierProjectId = activeProject;

    renderProjectDossierTabs(dossier);
    if (bodyScroll) {
        const savedScroll = restoreScroll ? (dossierLastScrollByKey[`${activeProject}:${activeProjectDossierTab}`] || 0) : 0;
        bodyScroll.scrollTop = savedScroll;
    }
}

function ensureProjectDossierLayout(modal) {
    if (!modal || modal.dataset.dossierReady === '1') return;
    const panel = modal.querySelector('.glass-panel');
    const bodyScroll = modal.querySelector('.flex-1.overflow-y-auto');
    const descEl = document.getElementById('proj-info-desc');
    const metricsEl = document.getElementById('proj-info-metrics');
    const factsTitle = document.getElementById('proj-info-facts-title');
    const factsBox = factsTitle ? factsTitle.parentElement : null;
    const siteBtn = document.getElementById('proj-info-site-btn');
    const sourcesEl = document.getElementById('proj-info-sources');
    const footerBox = sourcesEl ? sourcesEl.parentElement : null;
    if (!panel || !bodyScroll || !descEl || !metricsEl || !factsBox || !siteBtn || !footerBox) return;

    // Закреплённая панель вкладок под шапкой сводки
    const tabsBar = document.createElement('div');
    tabsBar.id = 'proj-dossier-tabs';
    tabsBar.className = 'proj-dossier-tabs hidden';
    tabsBar.setAttribute('role', 'tablist');
    panel.insertBefore(tabsBar, bodyScroll);

    bodyScroll.classList.add('proj-dossier-body');
    bodyScroll.classList.remove('space-y-4');
    bodyScroll.style.padding = '18px 22px';

    const grid = document.createElement('div');
    grid.id = 'proj-dossier-overview';
    grid.className = 'proj-dossier-grid';

    const cols = document.createElement('div');
    cols.className = 'proj-dossier-columns';

    const colMain = document.createElement('div');
    colMain.className = 'proj-dossier-col-main';

    const descCard = document.createElement('div');
    descCard.className = 'proj-dossier-card';
    const descHeading = document.createElement('div');
    descHeading.id = 'proj-info-desc-title';
    descHeading.className = 'proj-dossier-card-title';
    descHeading.textContent = 'Описание проекта';
    descCard.appendChild(descHeading);
    descCard.appendChild(descEl);

    const mediaSlot = document.createElement('div');
    mediaSlot.id = 'proj-info-media-slot';
    mediaSlot.className = 'proj-dossier-media-slot';
    mediaSlot.innerHTML = `
        <div class="proj-dossier-media-icon">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"
                    d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
        </div>
        <div class="min-w-0">
            <div id="proj-info-media-title" class="text-xs font-semibold text-slate-200">Материалы и галерея доклада</div>
            <div id="proj-info-media-sub" class="text-[11px] text-slate-400 mt-0.5 leading-relaxed">Раздел подготовлен под расширенный учебный доклад, схемы и фотографии объекта.</div>
        </div>
    `;

    colMain.appendChild(descCard);
    colMain.appendChild(mediaSlot);

    const colSide = document.createElement('div');
    colSide.className = 'proj-dossier-col-side';
    factsBox.className = 'proj-dossier-card space-y-2.5';
    colSide.appendChild(factsBox);

    // Переносим кнопку внешнего сайта в шапку модалки рядом с крестиком для симметрии колонок
    const closeBtn = document.getElementById('btn-close-proj-info');
    if (closeBtn && closeBtn.parentElement) {
        const headerActions = document.createElement('div');
        headerActions.className = 'proj-dossier-header-actions';
        siteBtn.className = 'proj-header-site-btn';
        closeBtn.parentElement.insertBefore(headerActions, closeBtn);
        headerActions.appendChild(siteBtn);
        headerActions.appendChild(closeBtn);
    }

    // В футере добавляем кнопку «Начать чтение доклада →» справа от строки актуальности
    footerBox.classList.add('proj-dossier-footer-row');
    const footerMeta = document.createElement('div');
    footerMeta.className = 'proj-dossier-footer-meta';
    while (footerBox.firstChild) {
        footerMeta.appendChild(footerBox.firstChild);
    }
    const startReadBtn = document.createElement('button');
    startReadBtn.id = 'proj-dossier-start-btn';
    startReadBtn.type = 'button';
    startReadBtn.className = 'proj-dossier-start-btn hidden';
    startReadBtn.innerHTML = '<span>Начать чтение доклада</span><svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 7l5 5m0 0l-5 5m5-5H6"/></svg>';
    footerBox.appendChild(footerMeta);
    footerBox.appendChild(startReadBtn);

    cols.appendChild(colMain);
    cols.appendChild(colSide);

    grid.appendChild(metricsEl);
    grid.appendChild(cols);
    grid.appendChild(footerBox);

    const tabView = document.createElement('div');
    tabView.id = 'proj-dossier-tab-view';
    tabView.className = 'hidden';

    bodyScroll.innerHTML = '';
    bodyScroll.appendChild(grid);
    bodyScroll.appendChild(tabView);

    // Делегированные события внутри окна сводки
    modal.addEventListener('click', (e) => {
        const tabBtn = e.target.closest('[data-dossier-tab]');
        if (tabBtn) {
            e.preventDefault();
            switchProjectDossierTab(tabBtn.getAttribute('data-dossier-tab'));
            return;
        }
        const facBtn = e.target.closest('[data-dossier-facility]');
        if (facBtn) {
            e.preventDefault();
            jumpFromDossierToFacility(facBtn.getAttribute('data-dossier-facility'));
            return;
        }
        const termBtn = e.target.closest('[data-term-key]');
        if (termBtn) {
            e.preventDefault();
            e.stopPropagation();
            showDossierTermPopover(termBtn, termBtn.getAttribute('data-term-key'));
            return;
        }
        const zoomBtn = e.target.closest('[data-dossier-zoom-src]');
        if (zoomBtn) {
            e.preventDefault();
            openDossierLightbox(
                zoomBtn.getAttribute('data-dossier-zoom-src'),
                zoomBtn.getAttribute('data-dossier-zoom-title'),
                zoomBtn.getAttribute('data-dossier-zoom-url'),
                zoomBtn.getAttribute('data-dossier-zoom-label')
            );
            return;
        }
        const summaryEl = e.target.closest('details > summary');
        if (summaryEl && !e.target.closest('a')) {
            const detailsEl = summaryEl.parentElement;
            if (detailsEl && animateDossierDetailsToggle(detailsEl, summaryEl)) {
                e.preventDefault();
            }
            hideDossierTermPopover();
            return;
        }
        hideDossierTermPopover();
    });

    // Открытие подсказки термина при наведении мыши (для ПК) с плавной задержкой закрытия
    modal.addEventListener('mouseover', (e) => {
        const termBtn = e.target.closest('[data-term-key]');
        if (!termBtn) return;
        const from = e.relatedTarget;
        if (from && termBtn.contains(from)) return;
        cancelDossierTermHide();
        showDossierTermPopover(termBtn, termBtn.getAttribute('data-term-key'));
    });

    modal.addEventListener('mouseout', (e) => {
        const termBtn = e.target.closest('[data-term-key]');
        if (!termBtn) return;
        const to = e.relatedTarget;
        if (to && termBtn.contains(to)) return;
        const pop = document.getElementById('proj-dossier-term-popover');
        if (pop && to && pop.contains(to)) return;
        scheduleHideDossierTermPopover(220);
    });

    bodyScroll.addEventListener('scroll', hideDossierTermPopover, { passive: true });

    if (!window._dossierGlobalEscBound) {
        window._dossierGlobalEscBound = true;
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                const lb = document.getElementById('proj-dossier-lightbox');
                if (lb && !lb.classList.contains('hidden')) {
                    closeDossierLightbox();
                    e.stopPropagation();
                    return;
                }
                hideDossierTermPopover();
            }
        });
        document.addEventListener('click', (e) => {
            const pop = document.getElementById('proj-dossier-term-popover');
            if (pop && !pop.classList.contains('hidden') && !pop.contains(e.target) && !e.target.closest('[data-term-key]')) {
                hideDossierTermPopover();
            }
        });
    }

    modal.dataset.dossierReady = '1';
}

function openProjectInfoModal(keepOpen = false) {
    const _ht = document.getElementById('controls-hint-toast');
    if (_ht) _ht.classList.remove('visible');
    const modal = document.getElementById('project-info-modal');
    if (!modal) return;
    const wasVisible = !modal.classList.contains('hidden');
    if (!keepOpen && wasVisible) {
        closeProjectInfoModal();
        return;
    }

    // Если пользователь перешёл в 3D на объект соседнего проекта из сводки и снова нажал «Сводку» —
    // возвращаем его ровно в тот проект и ту вкладку, которые он читал
    if (!keepOpen && !wasVisible && window._dossierReturnContext && activeProject === window._dossierReturnContext.jumpedProject) {
        const ret = window._dossierReturnContext;
        window._dossierReturnContext = null;
        if (ret.project && ret.project !== activeProject && typeof switchProjectTab === 'function') {
            switchProjectTab(ret.project, { fromDossierJump: true });
        }
        if (ret.tab) {
            dossierLastTabByProject[ret.project] = ret.tab;
        }
    }
    ensureProjectDossierLayout(modal);

    const en = (typeof isEn === 'function' && isEn());
    const dataSet = PROJECT_OVERVIEW_INFO[activeProject] || PROJECT_OVERVIEW_INFO.sakhalin2;
    const info = en ? dataSet.en : dataSet.ru;

    const sub = document.getElementById('proj-info-sub');
    const statusEl = document.getElementById('proj-info-status');
    const title = document.getElementById('proj-info-title');
    const subtitle = document.getElementById('proj-info-subtitle');
    const descTitle = document.getElementById('proj-info-desc-title');
    const desc = document.getElementById('proj-info-desc');
    const grid = document.getElementById('proj-info-metrics');
    const factsTitle = document.getElementById('proj-info-facts-title');
    const factsList = document.getElementById('proj-info-facts');
    const mediaTitle = document.getElementById('proj-info-media-title');
    const mediaSub = document.getElementById('proj-info-media-sub');
    const siteBtn = document.getElementById('proj-info-site-btn');
    const siteText = document.getElementById('proj-info-site-text');

    if (sub) sub.textContent = info.badge;
    if (statusEl) {
        statusEl.textContent = info.status;
        const toneMap = {
            emerald: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
            orange:  'bg-orange-500/15 text-orange-300 border-orange-400/30',
            sky:     'bg-sky-500/15 text-sky-300 border-sky-400/30',
            rose:    'bg-rose-500/15 text-rose-300 border-rose-400/30'
        };
        statusEl.className = 'text-[10px] font-bold px-2 py-0.5 rounded-md border ' + (toneMap[info.statusTone] || toneMap.emerald);
    }
    if (title) title.textContent = info.title;
    if (subtitle) subtitle.textContent = info.subtitle || '';
    const dossier = getActiveProjectDossier(activeProject);
    const overviewGlossary = (dossier && dossier.glossary) ? dossier.glossary : null;

    if (descTitle) descTitle.textContent = en ? 'Project Overview' : 'Описание проекта';
    if (desc) {
        desc.innerHTML = (info.paragraphs || []).map(p => `<p>${formatDossierRichText(p, overviewGlossary)}</p>`).join('');
    }
    if (grid) {
        grid.innerHTML = (info.metrics || []).map(m => `
            <div class="proj-metric-card">
                <div class="text-[10px] font-semibold uppercase tracking-wider text-slate-400">${m.l}</div>
                <div class="text-xs sm:text-[13px] font-bold text-white mt-1 leading-snug tabular-nums">${m.v}</div>
            </div>
        `).join('');
    }
    if (factsTitle) factsTitle.textContent = en ? 'Key Project Highlights' : 'Ключевые особенности проекта';
    if (factsList) {
        factsList.innerHTML = (info.facts || []).map(f => `
            <li class="flex items-start gap-2.5">
                <span class="w-1.5 h-1.5 rounded-full mt-2 shrink-0" style="background: var(--proj-accent, #34d399);"></span>
                <span>${formatDossierRichText(f, overviewGlossary)}</span>
            </li>
        `).join('');
    }
    const mediaSlot = document.getElementById('proj-info-media-slot');
    const overviewGrid = document.getElementById('proj-dossier-overview');
    const colMain = overviewGrid ? overviewGrid.querySelector('.proj-dossier-col-main') : null;
    const sourcesEl = document.getElementById('proj-info-sources');
    const footerBox = sourcesEl ? (sourcesEl.closest('.proj-dossier-footer-row') || sourcesEl.parentElement) : null;
    if (mediaSlot) {
        if (dossier && Array.isArray(dossier.overviewGallery) && dossier.overviewGallery.length) {
            if (overviewGrid && footerBox && footerBox.parentElement === overviewGrid && mediaSlot.parentElement !== overviewGrid) {
                overviewGrid.insertBefore(mediaSlot, footerBox);
            }
            mediaSlot.className = 'proj-dossier-card dossier-chapters-box';
            mediaSlot.innerHTML = `
                <div class="proj-dossier-card-title">${en ? 'Key Project Photos — Click to Enlarge' : 'Ключевые кадры проекта — нажмите, чтобы увеличить'}</div>
                <div class="dossier-overview-gallery">
                    ${dossier.overviewGallery.map(img => `
                        <button type="button" class="dossier-ov-photo-tile"
                            data-dossier-zoom-src="${escapeDossierHtml(img.src)}"
                            data-dossier-zoom-title="${escapeDossierHtml(img.title)}"
                            data-dossier-zoom-url="${escapeDossierHtml(img.sourceUrl)}"
                            data-dossier-zoom-label="${escapeDossierHtml(img.sourceLabel)}">
                            <img src="${escapeDossierHtml(img.src)}" alt="${escapeDossierHtml(img.title)}" loading="lazy">
                            <div class="dossier-ov-photo-caption">
                                <span class="dossier-ov-photo-label">${escapeDossierHtml(img.label)}</span>
                                <span class="dossier-ov-photo-sub">${escapeDossierHtml(img.title)}</span>
                            </div>
                        </button>
                    `).join('')}
                </div>
            `;
        } else {
            if (colMain && mediaSlot.parentElement !== colMain) {
                colMain.appendChild(mediaSlot);
            }
            mediaSlot.className = 'proj-dossier-media-slot';
            mediaSlot.innerHTML = `
                <div class="proj-dossier-media-icon">
                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"
                            d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                </div>
                <div class="min-w-0">
                    <div id="proj-info-media-title" class="text-xs font-semibold text-slate-200">${en ? 'Project Dossier & Media Gallery' : 'Материалы и галерея доклада'}</div>
                    <div id="proj-info-media-sub" class="text-[11px] text-slate-400 mt-0.5 leading-relaxed">${en ? 'Ready for expanded technical reports, diagrams, and photos for this Far East project.' : 'Раздел подготовлен под расширенный учебный доклад, схемы и фотографии этого проекта Дальнего Востока.'}</div>
                </div>
            `;
        }
    }
    if (siteBtn && dataSet.url) siteBtn.href = dataSet.url;
    if (siteText) siteText.textContent = info.siteLabel || (en ? 'Open operator website' : 'Открыть сайт оператора');

    const scaleNoteEl = document.getElementById('proj-info-scale-note');
    const sharesNoteEl = document.getElementById('proj-info-shares-note');
    if (sourcesEl) sourcesEl.textContent = info.sources || '';
    if (scaleNoteEl) {
        scaleNoteEl.textContent = en
            ? 'Note: Geographic coordinates and pipeline corridors follow real geography; 3D facility models are enlarged for visual clarity.'
            : 'Примечание: географические координаты, ледовые границы и трассы соответствуют реальным, 3D-модели объектов увеличены для наглядности.';
    }
    if (sharesNoteEl) {
        sharesNoteEl.textContent = en
            ? 'Equity note: Facility cards display the project operator; detailed breakdown of shareholder and consortium equity stakes is in progress and will be added in a future update.'
            : 'Доли участников: в карточках объектов указан оператор эксплуатации; подробная структура долей акционеров и участников проектов находится в доработке и будет дополнена в следующем обновлении.';
    }

    const startReadBtn = document.getElementById('proj-dossier-start-btn');
    if (startReadBtn) {
        const firstTab = (dossier && Array.isArray(dossier.tabs)) ? dossier.tabs.find(t => t.id !== 'overview') : null;
        if (firstTab) {
            startReadBtn.setAttribute('data-dossier-tab', firstTab.id);
            const span = startReadBtn.querySelector('span');
            if (span) span.textContent = en ? `Start reading: ${firstTab.label}` : `Начать чтение: ${firstTab.label}`;
            startReadBtn.classList.remove('hidden');
        } else {
            startReadBtn.classList.add('hidden');
        }
    }

    const savedTab = dossierLastTabByProject[activeProject];
    const validSavedTab = (savedTab && dossier && Array.isArray(dossier.tabs) && dossier.tabs.some(t => t.id === savedTab))
        ? savedTab
        : 'overview';
    activeProjectDossierTab = dossier ? validSavedTab : 'overview';
    lastDossierProjectId = activeProject;
    switchProjectDossierTab(activeProjectDossierTab, true);

    syncRightPanelLayoutState();
    modal.classList.remove('hidden');
    document.body.classList.add('proj-info-open');
    syncProjectInfoGeometry();

    // Восстанавливаем сохранённую позицию скролла для активного проекта и вкладки (уже после показа модалки)
    const bodyScroll = modal.querySelector('.proj-dossier-body');
    const savedScroll = dossierLastScrollByKey[`${activeProject}:${activeProjectDossierTab}`] || 0;
    if (bodyScroll) {
        bodyScroll.scrollTop = savedScroll;
        requestAnimationFrame(() => {
            syncProjectInfoGeometry();
            bodyScroll.scrollTop = savedScroll;
        });
        if (wasVisible && keepOpen) {
            const innerGrid = bodyScroll.querySelector('.proj-dossier-grid');
            if (innerGrid) {
                innerGrid.classList.remove('proj-dossier-swap');
                void innerGrid.offsetWidth;
                innerGrid.classList.add('proj-dossier-swap');
            }
        }
    } else {
        requestAnimationFrame(syncProjectInfoGeometry);
    }

    const infoBtn = document.getElementById('btn-project-info');
    if (infoBtn) {
        infoBtn.classList.add('header-tool-active');
        infoBtn.setAttribute('aria-expanded', 'true');
    }
}

function closeProjectInfoModal() {
    const bodyScroll = document.querySelector('#project-info-modal .proj-dossier-body');
    if (bodyScroll && activeProject && activeProjectDossierTab) {
        dossierLastScrollByKey[`${activeProject}:${activeProjectDossierTab}`] = bodyScroll.scrollTop;
    }
    hideDossierTermPopover();
    closeDossierLightbox();
    const modal = document.getElementById('project-info-modal');
    if (modal) modal.classList.add('hidden');
    document.body.classList.remove('proj-info-open');
    const infoBtn = document.getElementById('btn-project-info');
    if (infoBtn) {
        infoBtn.classList.remove('header-tool-active');
        infoBtn.setAttribute('aria-expanded', 'false');
    }
}

// =========================================================================
// ОКНО «НАСТРОЙКИ КАРТЫ» (погода, отображение, камера, язык, качество 3D)
// =========================================================================
let graphicsQualityMode = 'auto'; // 'low' | 'auto' | 'high'
let showScaleBar = false; // Шкала масштаба (км) скрыта по умолчанию, включается в Настройках
let showCompass = false;  // Ориентир (компас) скрыт по умолчанию, включается в Настройках

function toggleDesktopSidebar() {
    if (typeof isMobileViewport === 'function' && isMobileViewport()) {
        const sb = document.getElementById('sidebar-panel');
        if (sb && !sb.classList.contains('hidden')) {
            closeMobileSidebar();
        } else {
            openMobileSidebar();
        }
        return;
    }
    const collapsed = document.body.classList.toggle('sidebar-collapsed');
    const trigger = document.getElementById('btn-brand-title-card');
    if (trigger) trigger.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
}

function toggleCompassMode() {
    showCompass = !showCompass;
    document.body.classList.toggle('show-compass', showCompass);
    syncSettingsModalUI();
    const en = (typeof isEn === 'function' && isEn());
    showToast(showCompass
        ? (en ? 'Compass enabled' : 'Ориентир (компас) включён')
        : (en ? 'Compass hidden' : 'Ориентир (компас) скрыт'));
}

function toggleScaleBarMode() {
    showScaleBar = !showScaleBar;
    document.body.classList.toggle('show-scale-bar', showScaleBar);
    syncSettingsModalUI();
    const en = (typeof isEn === 'function' && isEn());
    showToast(showScaleBar
        ? (en ? 'Scale bar enabled' : 'Шкала масштаба включена')
        : (en ? 'Scale bar hidden' : 'Шкала масштаба скрыта'));
}

let _weakGpuDetected = null;
window._autoSoftEco = false;
window._isSoftwareWebGL = false;
let _swWebglHintShown = false;

function detectWeakGpuForAuto() {
    if (_weakGpuDetected !== null) return _weakGpuDetected;
    let weak = false;
    try {
        if (typeof navigator !== 'undefined' && navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) {
            weak = true;
        }
        if (typeof renderer !== 'undefined' && renderer && typeof renderer.getContext === 'function') {
            const gl = renderer.getContext();
            const dbg = gl && gl.getExtension ? gl.getExtension('WEBGL_debug_renderer_info') : null;
            const gpuName = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '') : '';
            if (/swiftshader|llvmpipe|microsoft basic|software/i.test(gpuName)) {
                window._isSoftwareWebGL = true;
                weak = true;
            } else if (/intel.*(uhd|hd graphics|iris|gma)|mesa/i.test(gpuName)) {
                weak = true;
            }
        }
    } catch (_) {}
    _weakGpuDetected = weak;
    return weak;
}

function showSoftwareWebGLHintIfNeeded() {
    if (_swWebglHintShown || !window._isSoftwareWebGL) return;
    _swWebglHintShown = true;
    const en = (typeof isEn === 'function' && isEn());
    const box = document.createElement('div');
    box.id = 'sw-webgl-hint';
    box.style.cssText = [
        'position:fixed', 'left:50%', 'bottom:20px', 'transform:translateX(-50%)',
        'z-index:92', 'max-width:min(92vw,520px)', 'padding:10px 14px',
        'border-radius:14px', 'background:rgba(12,20,34,0.96)',
        'border:1px solid rgba(251,191,36,0.42)', 'color:#e2e8f0',
        'font-size:11.5px', 'line-height:1.45', 'display:flex', 'align-items:center',
        'gap:10px', 'box-shadow:0 12px 32px rgba(0,0,0,0.55)', 'pointer-events:auto'
    ].join(';');
    const txt = document.createElement('span');
    txt.textContent = en
        ? 'Hardware acceleration is off in your browser (3D runs on CPU). For smooth FPS: Browser Settings → System → Use hardware acceleration, then restart.'
        : 'В браузере выключено аппаратное ускорение (3D работает на процессоре). Для плавной работы: Настройки браузера → Система → Аппаратное ускорение и перезапустите браузер.';
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.textContent = '✕';
    closeBtn.setAttribute('aria-label', en ? 'Close' : 'Закрыть');
    closeBtn.style.cssText = 'flex:0 0 auto;width:26px;height:26px;border-radius:999px;border:1px solid rgba(255,255,255,0.14);background:rgba(255,255,255,0.08);color:#f8fafc;cursor:pointer;font-size:12px;';
    const removeBox = () => { if (box.parentNode) box.parentNode.removeChild(box); };
    closeBtn.addEventListener('click', removeBox);
    box.appendChild(txt);
    box.appendChild(closeBtn);
    document.body.appendChild(box);
    setTimeout(removeBox, 16000);
}

function applySceneDetailBudget() {
    const mode = graphicsQualityMode || 'auto';
    const softEco = (mode === 'auto' && Boolean(window._autoSoftEco));
    const treeRatio = mode === 'low' ? 0.45 : (softEco ? 0.72 : 1.0);

    const applyMeshRatio = (mesh, ratio) => {
        if (!mesh || typeof mesh.count !== 'number') return;
        if (typeof mesh.userData.fullCount !== 'number') {
            mesh.userData.fullCount = mesh.count;
        }
        const target = Math.max(1, Math.round(mesh.userData.fullCount * ratio));
        if (mesh.count !== target) {
            mesh.count = target;
        }
    };

    if (typeof taigaMesh !== 'undefined' && taigaMesh) applyMeshRatio(taigaMesh, treeRatio);
    if (typeof s1TaigaMesh !== 'undefined' && s1TaigaMesh) applyMeshRatio(s1TaigaMesh, treeRatio);
    // Облака (s1CloudMesh) — 1 draw call InstancedMesh; всегда держим 100%, чтобы не было дыр в ковре
    if (typeof s1CloudMesh !== 'undefined' && s1CloudMesh && typeof s1CloudMesh.userData.fullCount === 'number') {
        s1CloudMesh.count = s1CloudMesh.userData.fullCount;
    }
}

function activateAutoSoftEco() {
    if (graphicsQualityMode !== 'auto' || window._autoSoftEco) return;
    window._autoSoftEco = true;
    setGraphicsQuality('auto', true);
}

function setGraphicsQuality(mode, silent = false) {
    graphicsQualityMode = (mode === 'low' || mode === 'high') ? mode : 'auto';
    if (graphicsQualityMode === 'high') {
        window._autoSoftEco = false;
    } else if (graphicsQualityMode === 'auto' && !window._autoSoftEco && detectWeakGpuForAuto()) {
        window._autoSoftEco = true;
    }
    const isSoftEco = (graphicsQualityMode === 'auto' && Boolean(window._autoSoftEco));
    document.body.classList.toggle('gfx-high', graphicsQualityMode === 'high');
    document.body.classList.toggle('gfx-low', graphicsQualityMode === 'low');
    document.body.classList.toggle('gfx-eco-hud', graphicsQualityMode === 'low' || isSoftEco);
    try { localStorage.setItem('sakhalin_gfx_quality', graphicsQualityMode); } catch (_) {}
    if (typeof renderer !== 'undefined' && renderer) {
        const dpr = window.devicePixelRatio || 1;
        const isMob = typeof isMobileViewport === 'function' && isMobileViewport();
        let targetDpr = Math.min(dpr, isMob ? 1.35 : 1.75);
        if (graphicsQualityMode === 'low') {
            targetDpr = 0.75;
        } else if (isSoftEco) {
            targetDpr = Math.min(dpr, 0.92);
        } else if (graphicsQualityMode === 'high') {
            targetDpr = Math.min(dpr, isMob ? 1.65 : 2.25);
        }
        renderer.setPixelRatio(targetDpr);

        if (renderer.shadowMap) {
            if (graphicsQualityMode === 'low') {
                renderer.shadowMap.enabled = false;
                renderer.shadowMap.autoUpdate = false;
            } else if (graphicsQualityMode === 'high') {
                renderer.shadowMap.enabled = true;
                renderer.shadowMap.autoUpdate = true;
                renderer.shadowMap.needsUpdate = true;
            } else {
                // Авто: тени сохраняются, но кэшируются (перерисовываются периодически, а не каждый кадр)
                renderer.shadowMap.enabled = true;
                renderer.shadowMap.autoUpdate = false;
                renderer.shadowMap.needsUpdate = true;
            }
        }
    }
    // Быстрая ветка шейдера океана и упрощённый свет (1 солнце + hemi вместо 3 направленных светов)
    const useFastGpu = (graphicsQualityMode === 'low' || isSoftEco);
    if (typeof waterUniforms !== 'undefined' && waterUniforms && waterUniforms.uFastWater) {
        waterUniforms.uFastWater.value = useFastGpu ? 1.0 : 0.0;
    }
    if (typeof fillLight !== 'undefined' && fillLight) {
        fillLight.visible = !useFastGpu;
    }
    if (window._rimLight) {
        window._rimLight.visible = !useFastGpu;
    }
    applySceneDetailBudget();
    if (typeof updateTaigaLod === 'function') updateTaigaLod();
    syncSettingsModalUI();
    if (!silent) {
        const en = (typeof isEn === 'function' && isEn());
        const names = en
            ? { low: '3D quality: Eco (max FPS for office PCs)', auto: '3D quality: Auto (smart balance)', high: '3D quality: High (sharpness + live shadows + UI animations)' }
            : { low: 'Качество 3D: Эконом (макс. FPS для слабых ПК)', auto: 'Качество 3D: Авто (умный баланс)', high: 'Качество 3D: Высокое (чёткость + живые тени + анимации)' };
        showToast(names[graphicsQualityMode]);
    }
}

function initSavedGraphicsQuality() {
    let saved = 'auto';
    try { saved = localStorage.getItem('sakhalin_gfx_quality') || 'auto'; } catch (_) {}
    setGraphicsQuality(saved, true);
}

function syncSettingsModalUI() {
    const en = (typeof isEn === 'function' && isEn());
    const setTxt = (id, text) => { const el = document.getElementById(id); if (el) el.textContent = text; };

    setTxt('settings-title', en ? 'Map Settings' : 'Настройки карты');
    setTxt('settings-subtitle', en ? 'Atmosphere, map view & graphics' : 'Среда, отображение и графика');
    setTxt('set-sec-weather', en ? 'Atmosphere' : 'Среда');
    setTxt('set-weather-0-lbl', en ? 'Summer • Day' : 'Лето • День');
    setTxt('set-weather-1-lbl', en ? 'Snow • Day' : 'Снег • День');
    setTxt('set-weather-2-lbl', en ? 'Snow • Night' : 'Снег • Ночь');
    setTxt('set-sec-display', en ? 'Map View' : 'Вид карты');
    setTxt('set-lbl-labels', en ? 'Object labels & tags' : 'Метки и подписи');
    setTxt('set-lbl-sound', en ? 'Ocean & wind sound' : 'Звук океана и ветра');
    setTxt('set-lbl-flow', en ? 'Pipeline flow animation' : 'Анимация потока');
    setTxt('set-lbl-subsea', en ? 'Subsea X-Ray mode' : 'Подводный режим (X-Ray)');
    setTxt('set-lbl-bg-projects', en ? 'Neighbor projects' : 'Соседние проекты');
    setTxt('set-lbl-compass', en ? 'Compass (North)' : 'Компас (север)');
    setTxt('set-lbl-scale', en ? 'Scale bar (km)' : 'Шкала масштаба (км)');
    setTxt('set-lbl-top', en ? 'Top View' : 'Вид сверху');
    setTxt('set-lbl-cinema', en ? 'Cinema Mode' : 'Кино-режим');
    setTxt('set-lbl-globe', en ? '3D Planet' : '3D-планета');
    setTxt('set-lbl-screenshot', en ? 'Snapshot PNG' : 'Снимок PNG');
    setTxt('set-sec-gfx', en ? 'System • 3D Quality' : 'Система • Качество 3D');
    setTxt('set-gfx-low', en ? 'Eco' : 'Эконом');
    setTxt('set-gfx-auto', en ? 'Auto' : 'Авто');
    setTxt('set-gfx-high', en ? 'High' : 'Выс.');

    // Активная кнопка погоды
    [0, 1, 2].forEach(idx => {
        const b = document.getElementById('set-weather-' + idx);
        if (!b) return;
        const active = (weatherModeIndex === idx);
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    // Современные тумблеры (.settings-switch)
    const styleSwitch = (badgeId, isOn) => {
        const el = document.getElementById(badgeId);
        if (!el) return;
        el.classList.toggle('is-on', Boolean(isOn));
        const btn = el.closest('button');
        if (btn) btn.setAttribute('aria-pressed', isOn ? 'true' : 'false');
    };
    styleSwitch('set-badge-labels', Boolean(areLabelsVisible));
    styleSwitch('set-badge-sound', typeof isSoundEnabled !== 'undefined' ? Boolean(isSoundEnabled) : true);
    styleSwitch('set-badge-flow', Boolean(isFlowEnabled));
    styleSwitch('set-badge-subsea', Boolean(isSubseaMode));
    styleSwitch('set-badge-bg-projects', typeof showBackgroundProjects !== 'undefined' ? Boolean(showBackgroundProjects) : true);
    styleSwitch('set-badge-compass', Boolean(showCompass));
    styleSwitch('set-badge-scale', Boolean(showScaleBar));

    // Графика
    ['low', 'auto', 'high'].forEach(m => {
        const b = document.getElementById('set-gfx-' + m);
        if (!b) return;
        const active = (graphicsQualityMode === m);
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
}

function openSettingsModal(keepOpen = false) {
    const _ht = document.getElementById('controls-hint-toast');
    if (_ht) _ht.classList.remove('visible');
    const modal = document.getElementById('settings-modal');
    if (!modal) return;
    const isOpen = modal.classList.contains('drawer-open');
    if (!keepOpen && isOpen) {
        closeSettingsModal();
        return;
    }
    const isMob = (typeof isMobileViewport === 'function' && isMobileViewport());
    if (isMob) {
        closeProjectInfoModal();
    }
    // Взаимоисключение правых шторок: закрываем карточку объекта и «Три Брата»
    const detail = document.getElementById('detail-card');
    if (detail && !detail.classList.contains('hidden')) {
        closeDetailCard();
    }
    const tbCard = document.getElementById('three-brothers-card');
    if (tbCard && tbCard.classList.contains('open')) {
        tbCard.classList.remove('open');
    }
    syncSettingsModalUI();
    modal.classList.add('drawer-open');
    if (typeof syncRightPanelLayoutState === 'function') syncRightPanelLayoutState();
    const setBtn = document.getElementById('btn-open-settings');
    if (setBtn) setBtn.classList.add('header-tool-active');
}

function closeSettingsModal() {
    const modal = document.getElementById('settings-modal');
    if (modal) modal.classList.remove('drawer-open');
    if (typeof syncRightPanelLayoutState === 'function') syncRightPanelLayoutState();
    const setBtn = document.getElementById('btn-open-settings');
    if (setBtn) setBtn.classList.remove('header-tool-active');
}

function setupMobileSwipeGestures() {
    const sbDrag = document.getElementById('sidebar-drag-area');
    const sbPanel = document.getElementById('sidebar-panel');
    let sbStartY = 0;
    let sbStartH = 0;
    let sbDragging = false;
    if (sbDrag && sbPanel) {
        sbDrag.addEventListener('touchstart', e => {
            if (!isMobileViewport() || !e.touches || !e.touches.length) return;
            if (e.target && e.target.closest('button')) return;
            sbStartY = e.touches[0].clientY;
            sbStartH = sbPanel.getBoundingClientRect().height;
            sbDragging = true;
            sbPanel.classList.add('sheet-dragging');
        }, { passive: true });

        sbDrag.addEventListener('touchmove', e => {
            if (!sbDragging || !e.touches || !e.touches.length) return;
            const vh = window.innerHeight || 700;
            const dy = e.touches[0].clientY - sbStartY;
            const nextH = Math.max(120, Math.min(vh, sbStartH - dy));
            sbPanel.style.height = nextH + 'px';
            sbPanel.style.maxHeight = vh + 'px';
        }, { passive: true });

        const finishSbDrag = (endY) => {
            if (!sbDragging) return;
            sbDragging = false;
            sbPanel.classList.remove('sheet-dragging');
            const vh = window.innerHeight || 700;
            const dy = endY - sbStartY;
            const curH = sbPanel.getBoundingClientRect().height;
            const ratio = curH / vh;
            if (dy > 90 && ratio < 0.36) {
                closeMobileSidebar();
            } else if (dy < -40 && mobileSidebarStage === 'compact') {
                setMobileSidebarStage(ratio > 0.82 ? 'fullscreen' : 'normal');
            } else if (dy < -35 && mobileSidebarStage === 'normal') {
                setMobileSidebarStage('fullscreen');
            } else if (dy > 45 && mobileSidebarStage === 'fullscreen') {
                setMobileSidebarStage(ratio < 0.56 ? 'compact' : 'normal');
            } else if (dy > 45 && mobileSidebarStage === 'normal') {
                if (ratio < 0.32) closeMobileSidebar();
                else setMobileSidebarStage('compact');
            } else if (dy > 45 && mobileSidebarStage === 'compact') {
                closeMobileSidebar();
            } else if (ratio >= 0.84) {
                setMobileSidebarStage('fullscreen');
            } else if (ratio <= 0.54) {
                setMobileSidebarStage('compact');
            } else {
                setMobileSidebarStage('normal');
            }
        };

        sbDrag.addEventListener('touchend', e => {
            const endY = (e.changedTouches && e.changedTouches.length) ? e.changedTouches[0].clientY : sbStartY;
            finishSbDrag(endY);
        }, { passive: true });
        sbDrag.addEventListener('touchcancel', () => finishSbDrag(sbStartY), { passive: true });
    }

    const detailDrag = document.getElementById('detail-drag-area');
    let detailStartY = 0;
    if (detailDrag) {
        detailDrag.addEventListener('touchstart', e => {
            detailStartY = e.touches[0].clientY;
        }, { passive: true });
        detailDrag.addEventListener('touchend', e => {
            const dy = e.changedTouches[0].clientY - detailStartY;
            if (dy < -30) {
                if (mobileDetailStage === 'collapsed') setMobileDetailStage('normal');
                else setMobileDetailStage('fullscreen');
            } else if (dy > 40) {
                if (mobileDetailStage === 'fullscreen') setMobileDetailStage('normal');
                else if (mobileDetailStage === 'normal') setMobileDetailStage('collapsed');
                else closeDetailCard();
            }
        }, { passive: true });
    }
}

