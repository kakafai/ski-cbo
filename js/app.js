(() => {
  const CAT_META = {
    restaurant: { label: '餐廳', icon: '🍜' },
    onsen: { label: '溫泉', icon: '♨️' },
    viewspot: { label: '觀光景點', icon: '📸' },
    supermarket: { label: '超級市場', icon: '🛒' },
    sportshop: { label: '運動用品店', icon: '🎿' }
  };

  const CUISINE_ZH = {
    ramen: '拉麵',
    japanese: '日本料理',
    sushi: '壽司',
    izakaya: '居酒屋',
    cafe: '咖啡廳',
    coffee_shop: '咖啡廳',
    soba: '蕎麥麵',
    udon: '烏冬',
    curry: '咖哩',
    yakiniku: '燒肉',
    burger: '漢堡',
    pizza: '薄餅',
    italian: '意大利菜',
    french: '法國菜',
    steak_house: '扒房',
    steak: '牛排',
    seafood: '海鮮',
    bakery: '麵包烘焙',
    noodles: '麵食',
    barbecue: '燒烤',
    chinese: '中華料理',
    korean: '韓國料理',
    asian: '亞洲料理',
    international: '多國料理',
    regional: '鄉土料理',
    tapas: '小食拼盤',
    dessert: '甜品',
    ice_cream: '雪糕',
    cake: '蛋糕',
    teppanyaki: '鐵板燒',
    tempura: '天婦羅',
    tonkatsu: '炸豬扒',
    okonomiyaki: '大阪燒',
    shabu_shabu: '涮涮鍋',
    soup: '湯品',
    western: '西餐',
    bar: '酒吧',
    pub: '酒吧'
  };

  const state = {
    resortId: localStorage.getItem('ski_cbo_resort') || 'niseko',
    category: 'all',
    radiusKm: 12,
    query: '',
    curatedOnly: false,
    allPois: [],
    filteredPois: [],
    selectedPoiId: null
  };

  let map;
  let markersLayer;
  let resortMarker;
  let radiusCircle;
  let userMarker;
  const markerById = new Map();

  // DOM 元素
  const el = {
    resortPickerBtn: document.getElementById('resortPickerBtn'),
    resortPickerLabel: document.getElementById('resortPickerLabel'),
    resortPickerBase: document.getElementById('resortPickerBase'),
    searchInput: document.getElementById('searchInput'),
    clearSearchBtn: document.getElementById('clearSearchBtn'),
    categoryRow: document.getElementById('categoryRow'),
    poiList: document.getElementById('poiList'),
    panelTitle: document.getElementById('panelTitle'),
    panelSub: document.getElementById('panelSub'),
    curatedOnlyToggle: document.getElementById('curatedOnlyToggle'),
    resortModal: document.getElementById('resortModal'),
    closeModalBtn: document.getElementById('closeModalBtn'),
    resortSearchInput: document.getElementById('resortSearchInput'),
    resortGroups: document.getElementById('resortGroups'),
    locateBtn: document.getElementById('locateBtn'),
    resetViewBtn: document.getElementById('resetViewBtn'),
    listPanel: document.getElementById('listPanel'),
    sheetHandle: document.getElementById('sheetHandle')
  };

  function getResort(id = state.resortId) {
    return JP_RESORTS.find(r => r.id === id) || JP_RESORTS[0];
  }

  function haversineKm(lat1, lon1, lat2, lon2) {
    const R = 6371;
    const toRad = d => (d * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
    return R * 2 * Math.asin(Math.sqrt(a));
  }

  // 估算雪地/山區駕車分鐘數（平均時速約 38-42 km/h）
  function estimateDriveMinutes(km) {
    return Math.max(2, Math.round((km / 38) * 60));
  }

  function formatCuisine(raw) {
    if (!raw) return '';
    return raw
      .split(/[;,]/)
      .map(s => s.trim().toLowerCase())
      .filter(k => k && k !== 'feature' && k !== 'yes')
      .map(k => CUISINE_ZH[k] || k)
      .slice(0, 2)
      .join(' · ');
  }

  function formatHours(raw) {
    if (!raw) return '';
    return raw
      .replace(/Mo-Su/g, '每日')
      .replace(/Mo-Fr/g, '平日')
      .replace(/Sa-Su/g, '週末')
      .replace(/Sa,Su/g, '週末')
      .replace(/\bMo\b/g, '一')
      .replace(/\bTu\b/g, '二')
      .replace(/\bWe\b/g, '三')
      .replace(/\bTh\b/g, '四')
      .replace(/\bFr\b/g, '五')
      .replace(/\bSa\b/g, '六')
      .replace(/\bSu\b/g, '日')
      .replace(/\bPH\b/g, '公眾假期')
      .replace(/off/gi, '休息');
  }

  function esc(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function googleMapsUrl(poi) {
    const q = `${poi.nameJa || poi.name}${poi.area ? ' ' + poi.area : ''}`;
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
  }

  function initMap() {
    const resort = getResort();
    map = L.map('map', {
      center: [resort.baseLat || resort.lat, resort.baseLon || resort.lon],
      zoom: 12,
      zoomControl: true
    });

    // 使用 OpenStreetMap 地圖圖磚，搭配 CSS 柔和濾鏡呈現簡潔視覺
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 19
    }).addTo(map);

    markersLayer = L.layerGroup().addTo(map);
  }

  function updateResortHeader() {
    const r = getResort();
    el.resortPickerLabel.textContent = r.name;
    el.resortPickerBase.textContent = `${r.base}周邊`;
    el.panelTitle.textContent = `${r.name.split(' ')[0]}周邊推薦`;
    const mins = state.radiusKm <= 8 ? 10 : 15;
    el.panelSub.textContent = `車程約 ${mins} 分鐘內（含${r.base}）`;
  }

  function computeNearbyPois() {
    const r = getResort();
    const radius = state.radiusKm;

    // 同時計算距離雪場及周邊城鎮中心的距離，取較近或雪場距離作參考
    const nearby = [];
    for (const poi of state.allPois) {
      const dResort = haversineKm(r.lat, r.lon, poi.lat, poi.lon);
      const dBase = haversineKm(r.baseLat || r.lat, r.baseLon || r.lon, poi.lat, poi.lon);
      const minDist = Math.min(dResort, dBase);

      if (minDist <= radius) {
        nearby.push({
          ...poi,
          distKm: dResort,
          driveMin: estimateDriveMinutes(dResort)
        });
      }
    }

    // 精選推薦優先，再按距離排序
    nearby.sort((a, b) => {
      const aCur = a.source === 'curated' ? 0 : 1;
      const bCur = b.source === 'curated' ? 0 : 1;
      if (aCur !== bCur) return aCur - bCur;
      return a.distKm - b.distKm;
    });

    return nearby;
  }

  function updateCategoryCounts(nearby) {
    const counts = {
      all: nearby.length,
      restaurant: 0,
      onsen: 0,
      viewspot: 0,
      supermarket: 0,
      sportshop: 0
    };
    for (const p of nearby) {
      if (counts[p.category] !== undefined) counts[p.category]++;
    }
    for (const [k, v] of Object.entries(counts)) {
      const node = document.getElementById(`cnt-${k}`);
      if (node) node.textContent = v;
    }
  }

  function applyFilters() {
    const nearby = computeNearbyPois();
    updateCategoryCounts(nearby);

    const q = state.query.trim().toLowerCase();
    state.filteredPois = nearby.filter(p => {
      if (state.category !== 'all' && p.category !== state.category) return false;
      if (state.curatedOnly && p.source !== 'curated') return false;
      if (q) {
        const hay = `${p.name} ${p.nameJa || ''} ${p.area || ''} ${p.note || ''} ${p.cuisine || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    renderMap();
    renderList();
  }

  function renderMap() {
    const r = getResort();
    markersLayer.clearLayers();
    markerById.clear();

    if (resortMarker) map.removeLayer(resortMarker);
    if (radiusCircle) map.removeLayer(radiusCircle);

    // 繪製車程範圍圓圈
    radiusCircle = L.circle([r.lat, r.lon], {
      radius: state.radiusKm * 1000,
      color: '#0284c7',
      weight: 1.5,
      opacity: 0.35,
      fillColor: '#38bdf8',
      fillOpacity: 0.05,
      dashArray: '6 6'
    }).addTo(map);

    // 雪場中心標記
    const resortIcon = L.divIcon({
      className: '',
      html: `<div class="resort-pin" title="${esc(r.name)}">⛷️</div>`,
      iconSize: [36, 36],
      iconAnchor: [18, 18]
    });
    resortMarker = L.marker([r.lat, r.lon], { icon: resortIcon, zIndexOffset: 900 })
      .bindPopup(`<div class="popup-box"><h4>⛷️ ${esc(r.name)}</h4><p>出發起點 · 周邊城鎮：${esc(r.base)}</p></div>`)
      .addTo(map);

    // 為避免地圖過於擠迫，地圖最多渲染 180 個（精選優先 + 最近距離）
    const toPlot = state.filteredPois.slice(0, 180);

    for (const poi of toPlot) {
      const meta = CAT_META[poi.category] || { label: '地點', icon: '📍' };
      const isCurated = poi.source === 'curated';
      const icon = L.divIcon({
        className: '',
        html: `<div class="cbo-pin ${poi.category} ${isCurated ? 'curated' : ''}">${meta.icon}</div>`,
        iconSize: [30, 30],
        iconAnchor: [15, 15],
        popupAnchor: [0, -14]
      });

      const recHtml =
        poi.recommendedDish || poi.priceRange
          ? `<div class="poi-rec-box">
              ${poi.recommendedDish ? `<div>🍽️ <strong>必食推介：</strong>${esc(poi.recommendedDish)}</div>` : ''}
              ${poi.priceRange ? `<div>💴 <strong>價位：</strong>${esc(poi.priceRange)}</div>` : ''}
            </div>`
          : '';

      const popupHtml = `
        <div class="popup-box">
          <div class="poi-badges">
            <span class="cat-tag ${poi.category}">${meta.icon} ${meta.label}</span>
            ${isCurated ? `<span class="curated-tag">${esc(poi.badge || '精選推薦')}</span>` : ''}
          </div>
          <h4>${esc(poi.name)}</h4>
          <p>${poi.note ? esc(poi.note) : `${esc(poi.area || r.base)} · 距離雪場約 ${poi.distKm.toFixed(1)} km（車程約 ${poi.driveMin} 分鐘）`}</p>
          ${recHtml}
          <div class="poi-actions">
            <a class="nav-btn gmap" href="${googleMapsUrl(poi)}" target="_blank" rel="noopener">📍 Google 地圖</a>
          </div>
        </div>
      `;

      const marker = L.marker([poi.lat, poi.lon], {
        icon,
        zIndexOffset: isCurated ? 500 : 100
      }).bindPopup(popupHtml);

      marker.on('click', () => {
        highlightCard(poi.id, true);
      });

      marker.addTo(markersLayer);
      markerById.set(poi.id, marker);
    }
  }

  function fitResortView() {
    const r = getResort();
    const centerLat = (r.lat + (r.baseLat || r.lat)) / 2;
    const centerLon = (r.lon + (r.baseLon || r.lon)) / 2;
    const zoom = state.radiusKm <= 8 ? 13 : 12;
    map.setView([centerLat, centerLon], zoom, { animate: true });
  }

  function highlightCard(poiId, scrollIntoView = false) {
    state.selectedPoiId = poiId;
    document.querySelectorAll('.poi-card.selected').forEach(n => n.classList.remove('selected'));
    const card = document.querySelector(`.poi-card[data-id="${CSS.escape(poiId)}"]`);
    if (card) {
      card.classList.add('selected');
      if (scrollIntoView) {
        card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }
  }

  function renderList() {
    if (!state.filteredPois.length) {
      el.poiList.innerHTML = `
        <div class="empty-state">
          找不到符合條件的地點 ❄️<br/>
          試試放寬至「15 分鐘內」或切換其他分類。
        </div>`;
      return;
    }

    const listSlice = state.filteredPois.slice(0, 120);
    el.poiList.innerHTML = listSlice
      .map(poi => {
        const meta = CAT_META[poi.category] || { label: '地點', icon: '📍' };
        const isCurated = poi.source === 'curated';
        const cuisine = formatCuisine(poi.cuisine);
        const subName = poi.nameJa && poi.nameJa !== poi.name ? poi.nameJa : '';
        const recHtml =
          poi.recommendedDish || poi.priceRange
            ? `<div class="poi-rec-box">
                ${poi.recommendedDish ? `<div>🍽️ <strong>必食推介：</strong>${esc(poi.recommendedDish)}</div>` : ''}
                ${poi.priceRange ? `<div>💴 <strong>價位：</strong>${esc(poi.priceRange)}</div>` : ''}
              </div>`
            : '';

        return `
          <article class="poi-card ${state.selectedPoiId === poi.id ? 'selected' : ''}" data-id="${esc(poi.id)}">
            <div class="poi-top">
              <div class="poi-badges">
                <span class="cat-tag ${poi.category}">${meta.icon} ${meta.label}</span>
                ${isCurated ? `<span class="curated-tag">★ ${esc(poi.badge || '精選推薦')}</span>` : ''}
              </div>
              <span class="poi-dist">🚗 約 ${poi.driveMin} 分鐘 · ${poi.distKm.toFixed(1)} km</span>
            </div>
            <h3 class="poi-title">${esc(poi.name)}</h3>
            ${subName ? `<div class="poi-subname">${esc(subName)}</div>` : ''}
            ${poi.note ? `<p class="poi-note">${esc(poi.note)}</p>` : ''}
            ${recHtml}
            <div class="poi-meta">
              ${cuisine ? `<span>🍽️ ${esc(cuisine)}</span>` : ''}
              ${poi.hours ? `<span>🕒 ${esc(formatHours(poi.hours))}</span>` : ''}
              ${poi.area ? `<span>📍 ${esc(poi.area)}</span>` : ''}
            </div>
            <div class="poi-actions">
              <a class="nav-btn gmap" href="${googleMapsUrl(poi)}" target="_blank" rel="noopener" onclick="event.stopPropagation()">📍 Google 地圖</a>
            </div>
          </article>
        `;
      })
      .join('');

    el.poiList.querySelectorAll('.poi-card').forEach(card => {
      card.addEventListener('click', () => {
        const id = card.dataset.id;
        highlightCard(id, false);
        const marker = markerById.get(id);
        if (marker) {
          map.setView(marker.getLatLng(), Math.max(map.getZoom(), 13), { animate: true });
          marker.openPopup();
        }
      });
    });
  }

  function renderResortModal(filterText = '') {
    const q = filterText.trim().toLowerCase();
    const groups = new Map();
    for (const r of JP_RESORTS) {
      if (q) {
        const hay = `${r.name} ${r.base} ${r.group}`.toLowerCase();
        if (!hay.includes(q)) continue;
      }
      if (!groups.has(r.group)) groups.set(r.group, []);
      groups.get(r.group).push(r);
    }

    if (!groups.size) {
      el.resortGroups.innerHTML = `<div class="empty-state">找不到相符的日本雪場</div>`;
      return;
    }

    el.resortGroups.innerHTML = Array.from(groups.entries())
      .map(
        ([groupName, items]) => `
        <div>
          <div class="group-title">${esc(groupName)}（${items.length}）</div>
          <div class="resort-grid">
            ${items
              .map(
                r => `
              <button type="button" class="resort-item ${r.id === state.resortId ? 'active' : ''}" data-resort-id="${esc(r.id)}">
                <div class="resort-item-name">${esc(r.name)}</div>
                <div class="resort-item-base">周邊城鎮：${esc(r.base)}</div>
              </button>
            `
              )
              .join('')}
          </div>
        </div>
      `
      )
      .join('');

    el.resortGroups.querySelectorAll('.resort-item').forEach(btn => {
      btn.addEventListener('click', () => {
        selectResort(btn.dataset.resortId);
        closeModal();
      });
    });
  }

  function selectResort(id) {
    state.resortId = id;
    localStorage.setItem('ski_cbo_resort', id);
    updateResortHeader();
    applyFilters();
    fitResortView();
  }

  function openModal() {
    el.resortSearchInput.value = '';
    renderResortModal('');
    el.resortModal.hidden = false;
    el.resortSearchInput.focus();
  }

  function closeModal() {
    el.resortModal.hidden = true;
  }

  function bindEvents() {
    el.resortPickerBtn.addEventListener('click', openModal);
    el.closeModalBtn.addEventListener('click', closeModal);
    el.resortModal.addEventListener('click', e => {
      if (e.target === el.resortModal) closeModal();
    });
    el.resortSearchInput.addEventListener('input', e => renderResortModal(e.target.value));

    el.searchInput.addEventListener('input', e => {
      state.query = e.target.value;
      el.clearSearchBtn.hidden = !state.query;
      applyFilters();
    });

    el.clearSearchBtn.addEventListener('click', () => {
      state.query = '';
      el.searchInput.value = '';
      el.clearSearchBtn.hidden = true;
      applyFilters();
    });

    el.categoryRow.querySelectorAll('.cat-pill').forEach(pill => {
      pill.addEventListener('click', () => {
        el.categoryRow.querySelectorAll('.cat-pill').forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
        state.category = pill.dataset.cat;
        applyFilters();
      });
    });

    el.curatedOnlyToggle.addEventListener('change', e => {
      state.curatedOnly = e.target.checked;
      applyFilters();
    });

    el.resetViewBtn.addEventListener('click', fitResortView);

    el.locateBtn.addEventListener('click', () => {
      if (!navigator.geolocation) {
        alert('你的瀏覽器不支援定位功能');
        return;
      }
      navigator.geolocation.getCurrentPosition(
        pos => {
          const { latitude, longitude } = pos.coords;
          if (userMarker) map.removeLayer(userMarker);
          userMarker = L.circleMarker([latitude, longitude], {
            radius: 8,
            color: '#ffffff',
            weight: 3,
            fillColor: '#2563eb',
            fillOpacity: 1
          })
            .bindPopup('📍 你的目前位置')
            .addTo(map)
            .openPopup();
          map.setView([latitude, longitude], 13, { animate: true });
        },
        () => alert('無法取得你的目前位置，請確認已開啟定位權限。')
      );
    });

    const toggleSheetBtn = document.getElementById('toggleSheetBtn');
    const panelHeader = el.listPanel.querySelector('.panel-header');

    const setSheetState = mode => {
      el.listPanel.style.height = '';
      el.listPanel.classList.remove('collapsed', 'expanded', 'dragging');
      if (mode === 'collapsed') {
        el.listPanel.classList.add('collapsed');
        if (toggleSheetBtn) toggleSheetBtn.textContent = '⌃ 展開';
      } else if (mode === 'expanded') {
        el.listPanel.classList.add('expanded');
        if (toggleSheetBtn) toggleSheetBtn.textContent = '⌄ 收起';
      } else {
        if (toggleSheetBtn) toggleSheetBtn.textContent = '⌄ 收起';
      }
      setTimeout(() => map.invalidateSize(), 220);
    };

    const toggleSheet = () => {
      if (el.listPanel.classList.contains('collapsed')) {
        setSheetState('default');
      } else {
        setSheetState('collapsed');
      }
    };

    el.sheetHandle.addEventListener('click', () => {
      if (el.listPanel.dataset.justDragged === '1') return;
      if (el.listPanel.classList.contains('collapsed')) {
        setSheetState('default');
      } else if (el.listPanel.classList.contains('expanded')) {
        setSheetState('default');
      } else {
        setSheetState('expanded');
      }
    });

    if (toggleSheetBtn) {
      toggleSheetBtn.addEventListener('click', toggleSheet);
    }

    // 支援手機手勢上下拉動列表抽屜
    let dragStartY = 0;
    let dragStartH = 0;
    let dragging = false;

    const onDragStart = clientY => {
      if (window.innerWidth > 820) return;
      dragging = true;
      dragStartY = clientY;
      dragStartH = el.listPanel.getBoundingClientRect().height;
      el.listPanel.classList.add('dragging');
      el.listPanel.classList.remove('collapsed', 'expanded');
    };

    const onDragMove = clientY => {
      if (!dragging) return;
      const dy = dragStartY - clientY;
      const maxH = window.innerHeight * 0.78;
      const minH = 62;
      const nextH = Math.max(minH, Math.min(maxH, dragStartH + dy));
      el.listPanel.style.height = `${nextH}px`;
    };

    const onDragEnd = clientY => {
      if (!dragging) return;
      dragging = false;
      const dy = dragStartY - clientY;
      const finalH = el.listPanel.getBoundingClientRect().height;
      const vh = window.innerHeight;

      if (Math.abs(dy) > 8) {
        el.listPanel.dataset.justDragged = '1';
        setTimeout(() => delete el.listPanel.dataset.justDragged, 120);
      }

      if (finalH < vh * 0.2 || (dy < -60 && finalH < vh * 0.42)) {
        setSheetState('collapsed');
      } else if (finalH > vh * 0.48 || dy > 60) {
        setSheetState('expanded');
      } else {
        setSheetState('default');
      }
    };

    [el.sheetHandle, panelHeader].forEach(target => {
      if (!target) return;
      target.addEventListener(
        'touchstart',
        e => {
          if (e.target.closest('button, label, input')) return;
          if (e.touches.length === 1) onDragStart(e.touches[0].clientY);
        },
        { passive: true }
      );
      target.addEventListener(
        'touchmove',
        e => {
          if (!dragging) return;
          e.preventDefault();
          if (e.touches.length === 1) onDragMove(e.touches[0].clientY);
        },
        { passive: false }
      );
      target.addEventListener('touchend', e => {
        if (!dragging) return;
        const y = e.changedTouches[0] ? e.changedTouches[0].clientY : dragStartY;
        onDragEnd(y);
      });
    });
  }

  async function loadData() {
    try {
      const [curatedRes, osmRes] = await Promise.all([
        fetch('./data/curated_pois.json').then(r => (r.ok ? r.json() : [])).catch(() => []),
        fetch('./data/osm_pois.json').then(r => (r.ok ? r.json() : [])).catch(() => [])
      ]);

      // 合併精選與 OSM 地點（精選優先）
      state.allPois = [...curatedRes, ...osmRes];
      updateResortHeader();
      applyFilters();
      fitResortView();
      setTimeout(() => map.invalidateSize(), 150);
    } catch (err) {
      el.poiList.innerHTML = `<div class="empty-state">載入資料失敗，請重新整理頁面。</div>`;
    }
  }

  initMap();
  bindEvents();
  loadData();
})();
