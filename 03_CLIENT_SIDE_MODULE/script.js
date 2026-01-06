// script.js (perbaikan untuk fitur Find Route)
const mapContainer = document.getElementById("map-container");
const popup = document.getElementById("popup");
const pinNameInput = document.getElementById("pinName");
const addPinBtn = document.getElementById("addPin");
const closeBtn = document.getElementById("closePopup");

let connections = []; // array objek { from, to, line, text?, mode, distance? }
let pins = [];       // array elemen wrapper (.pin-wrapper)
let connectFrom = null;
let connectTo = null;

const transportModes = {
  train:   { color: "#33E339", speed: 120, cost: 500 },
  bus:     { color: "#A83BE8", speed: 80,  cost: 100 },
  airplane:{ color: "#000000", speed: 800, cost: 1000 },
};

const svgConnectLine = document.createElementNS("http://www.w3.org/2000/svg", "svg");
svgConnectLine.setAttribute("id", "svgConnectLine");
svgConnectLine.style.position = "absolute";
svgConnectLine.style.top = "0";
svgConnectLine.style.left = "0";
svgConnectLine.style.width = "100%";
svgConnectLine.style.height = "100%";
svgConnectLine.style.pointerEvents = "none";
mapContainer.appendChild(svgConnectLine);

let clickCoords = { x: 0, y: 0 };
let svgMap = null;
let originalViewBox = null;
let isZoomed = false;
window.currentViewBox = null;

let pinCounter = 0;
let connectingFrom = null;
const popupConnect = document.getElementById("popupConnect");

let routeSortBy = "duration"; // default sort



document.addEventListener("DOMContentLoaded", () => {
  const hamburger = document.getElementById("hamburgerBtn");
  const panel = document.getElementById("findRoutePanel");

  console.log(hamburger, panel); 

  hamburger.addEventListener("click", () => {
    panel.classList.toggle("show");
  });
});


  // awalnya sembunyikan panel
  findRoutePanel.classList.add("hidden");

  hamburgerBtn.addEventListener("click", () => {
    findRoutePanel.classList.toggle("hidden");

    hamburgerBtn.textContent =
      findRoutePanel.classList.contains("hidden") ? "☰" : "✕";
  }); 

  
//Load SVG Peta Indonesia 
fetch("CLIENT SIDE MODULE/indonesia.svg")
  .then(res => res.text())
  .then(data => {
    mapContainer.innerHTML += data;
    svgMap = mapContainer.querySelector("svg:last-of-type");

    // Adjust svg sizing
    svgMap.removeAttribute("width");
    svgMap.removeAttribute("height");
    svgMap.setAttribute("width", "100%");
    svgMap.setAttribute("height", "100%");
    svgMap.setAttribute("preserveAspectRatio", "xMidYMid slice");

    const vb = svgMap.getAttribute("viewBox");
    let viewBox;
    if (vb) {
      const [x, y, w, h] = vb.split(" ").map(Number);
      viewBox = { x, y, w, h };
    } else {
      const bbox = svgMap.getBBox();
      viewBox = { x: bbox.x, y: bbox.y, w: bbox.width, h: bbox.height };
    }
    svgMap.setAttribute("viewBox", `${viewBox.x} ${viewBox.y} ${viewBox.w} ${viewBox.h}`);
    window.currentViewBox = { ...viewBox };
    originalViewBox = { ...viewBox };

    // Klik peta → popup tambah pin
    svgMap.addEventListener("click", (e) => {
      const pt = svgMap.createSVGPoint();
      pt.x = e.clientX;
      pt.y = e.clientY;
      const svgPoint = pt.matrixTransform(svgMap.getScreenCTM().inverse());
      clickCoords = { x: svgPoint.x, y: svgPoint.y };

      const containerRect = mapContainer.getBoundingClientRect();
      let left = e.clientX - containerRect.left;
      let top = e.clientY - containerRect.top;

      popup.style.display = "block";
      const popupRect = popup.getBoundingClientRect();

      if (left + popupRect.width > containerRect.width) left = containerRect.width - popupRect.width - 5;
      if (top + popupRect.height > containerRect.height) top = containerRect.height - popupRect.height - 5;
      if (left < 0) left = 5;
      if (top < 0) top = 5;

      popup.style.left = left + "px";
      popup.style.top = top + "px";

      pinNameInput.value = "";
      pinNameInput.focus();
    });

    // Setelah peta dimuat -> load state & init fitur
    loadState();      // restore pins + koneksi bila ada
    initFindRoute();  // inisialisasi panel find route
  })
  .catch(err => {
    console.error("Gagal load SVG peta:", err);
  });

// ===== Tambah Pin =====
addPinBtn.addEventListener("click", () => {
  const name =  NameInput.value.trim();
  if (name === "") return;

  const wrapper = document.createElement("div");
  wrapper.classList.add("pin-wrapper");
  wrapper.dataset.svgx = clickCoords.x;
  wrapper.dataset.svgy = clickCoords.y;
  wrapper.dataset.id = "pin-" + (++pinCounter);
  wrapper.dataset.name = name;

  // fetch icon svg (marker)
  fetch("CLIENT SIDE MODULE/MaterialSymbolsLocationOn.svg")
    .then(res => res.text())
    .then(data => {
      wrapper.innerHTML = data;
      const svg = wrapper.querySelector("svg");
if (svg) {
  svg.classList.add("pin");

  svg.addEventListener("click", (e) => {
    e.stopPropagation();

    if (connectingFrom && connectingFrom !== wrapper) {
      handlePinClick(wrapper);
      return;
    }

    if (wrapper.querySelector(".pin-info")) return;

  });
}
      const path = wrapper.querySelector("path");
      if (path) path.setAttribute("fill", "green");

      // klik marker -> show info box
      
        if (connectingFrom && connectingFrom !== wrapper) {
          handlePinClick(wrapper);
          return;
        }

        if (wrapper.querySelector(".pin-info")) return;

        const infoBox = document.createElement("div");
        infoBox.classList.add("pin-info", "always-show");

        const nameEl = document.createElement("span");
        nameEl.textContent = name;

        const connectIcon = document.createElement("span");
        connectIcon.classList.add("connect-icon");
        connectIcon.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24"><path fill="blue" d="M18 11h-3.18C14.4 9.84 13.3 9 12 9s-2.4.84-2.82 2H6c-.33 0-2-.1-2-2V8c0-1.83 1.54-2 2-2h10.18C16.6 7.16 17.7 8 19 8a3 3 0 0 0 3-3a3 3 0 0 0-3-3c-1.3 0-2.4.84-2.82 2H6C4.39 4 2 5.06 2 8v1c0 2.94 2.39 4 4 4h3.18c.42 1.16 1.52 2 2.82 2s2.4-.84 2.82-2H18c.33 0 2 .1 2 2v1c0 1.83-1.54 2-2 2H7.82C7.4 16.84 6.3 16 5 16a3 3 0 0 0-3 3a3 3 0 0 0 3 3c1.3 0 2.4-.84 2.82-2H18c1.61 0 4-1.07 4-4v-1c0-2.93-2.39-4-4-4"/></svg>`;

        connectIcon.addEventListener("click", (ev) => {
          ev.stopPropagation();
          startConnect(wrapper);
        });

        const deleteIcon = document.createElement("span");
        deleteIcon.classList.add("delete-icon");
        deleteIcon.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24"><path fill="red" d="M9 3v1H4v2h1v13a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V6h1V4h-5V3zM7 6h10v13H7zm2 2v9h2V8zm4 0v9h2V8z"/></svg>`;

        deleteIcon.addEventListener("click", (ev) => {
          ev.stopPropagation();

          // hapus semua koneksi terkait
          const toRemove = connections.filter(c => c.from === wrapper || c.to === wrapper);
          toRemove.forEach(c => {
            if (c.line && c.line.parentNode) c.line.parentNode.removeChild(c.line);
            if (c.text && c.text.parentNode) c.text.parentNode.removeChild(c.text);
          });
          connections = connections.filter(c => c.from !== wrapper && c.to !== wrapper);

          if (wrapper.parentNode) wrapper.parentNode.removeChild(wrapper);
          pins = pins.filter(p => p !== wrapper);
          saveState();
        });

        infoBox.appendChild(nameEl);
        infoBox.appendChild(deleteIcon);
        infoBox.appendChild(connectIcon);
        wrapper.appendChild(infoBox);
      });

      mapContainer.appendChild(wrapper);
      updatePinsPosition();

      // simpan ke pins array (pastikan hanya sekali)
      if (!pins.includes(wrapper)) {
        pins.push(wrapper);
      }
      saveState();
    })
    .catch(err => console.error("Gagal load pin icon:", err));

  popup.style.display = "none";

closeBtn.addEventListener("click", () => {
  popup.style.display = "none";
});
 

// Update posisi pin
function updatePinsPosition() {
  if (!svgMap) return;
  const wrappers = mapContainer.querySelectorAll(".pin-wrapper");
  wrappers.forEach(wrapper => {
    const x = parseFloat(wrapper.dataset.svgx);
    const y = parseFloat(wrapper.dataset.svgy);
    const pt = svgMap.createSVGPoint();
    pt.x = x; pt.y = y;
    const screenPoint = pt.matrixTransform(svgMap.getScreenCTM());
    wrapper.style.left = screenPoint.x + "px";
    wrapper.style.top = screenPoint.y + "px";
    wrapper.style.position = "absolute";
  });
}

// ===== Zoom & Drag Map =====
// (zoom with ctrl + wheel / ctrl + +/- to zoom)
let isDragging = false, startX, startY;
window.addEventListener("keydown", (e) => {
  if (!e.ctrlKey || !svgMap || !window.currentViewBox) return;
  const scaleFactor = 1.2;
  let viewBox = window.currentViewBox;
  if (e.key === "+" || e.key === "=") { viewBox.w /= scaleFactor; viewBox.h /= scaleFactor; isZoomed = true; }
  else if (e.key === "-") { viewBox.w *= scaleFactor; viewBox.h *= scaleFactor; if (viewBox.w >= originalViewBox.w) { viewBox = { ...originalViewBox }; isZoomed = false; } }
  svgMap.setAttribute("viewBox", `${viewBox.x} ${viewBox.y} ${viewBox.w} ${viewBox.h}`);
  window.currentViewBox = viewBox;
  updatePinsPosition();
  e.preventDefault();
});

mapContainer.addEventListener("wheel", function (e) {
  if (!svgMap || !window.currentViewBox || !e.ctrlKey) return;
  e.preventDefault();
  const zoomFactor = 1.1;
  const pt = svgMap.createSVGPoint();
  pt.x = e.clientX; pt.y = e.clientY;
  const cursor = pt.matrixTransform(svgMap.getScreenCTM().inverse());
  let vb = { ...window.currentViewBox };
  const scale = (e.deltaY < 0) ? (1 / zoomFactor) : zoomFactor;
  const newW = vb.w * scale;
  const newH = vb.h * scale;
  vb.x = cursor.x - (cursor.x - vb.x) * (newW / vb.w);
  vb.y = cursor.y - (cursor.y - vb.y) * (newH / vb.h);
  vb.w = newW; vb.h = newH;
  svgMap.setAttribute("viewBox", `${vb.x} ${vb.y} ${vb.w} ${vb.h}`);
  window.currentViewBox = vb;
  updatePinsPosition();
}, { passive: false });

mapContainer.addEventListener("mousedown", (e) => { if (!svgMap || !window.currentViewBox || !isZoomed) return; isDragging = true; startX = e.clientX; startY = e.clientY; e.preventDefault(); });
window.addEventListener("mousemove", (e) => {
  if (!isDragging || !svgMap || !window.currentViewBox) return;
  const viewBox = window.currentViewBox;
  let dx = (e.clientX - startX) * (viewBox.w / svgMap.clientWidth);
  let dy = (e.clientY - startY) * (viewBox.h / svgMap.clientHeight);
  viewBox.x -= dx; viewBox.y -= dy;
  if (viewBox.x < 0) viewBox.x = 0; if (viewBox.y < 0) viewBox.y = 0;
  if (viewBox.x + viewBox.w > originalViewBox.w) viewBox.x = originalViewBox.w - viewBox.w;
  if (viewBox.y + viewBox.h > originalViewBox.h) viewBox.y = originalViewBox.h - viewBox.h;
  svgMap.setAttribute("viewBox", `${viewBox.x} ${viewBox.y} ${viewBox.w} ${viewBox.h}`);
  startX = e.clientX; startY = e.clientY; window.currentViewBox = viewBox;
  updatePinsPosition();
});
window.addEventListener("mouseup", () => { isDragging = false; });
pinNameInput.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); addPinBtn.click(); } });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") popup.style.display = "none"; });

// Tambah close X di popup
if (popup) {
  const closeX = document.createElement("span");
  closeX.textContent = "×";
  closeX.style.position = "absolute"; closeX.style.top = "5px"; closeX.style.right = "10px"; closeX.style.cursor = "pointer";
  closeX.style.color = "red"; closeX.style.fontSize = "20px"; closeX.style.fontWeight = "bold";
  closeX.addEventListener("click", () => { popup.style.display = "none"; });
  popup.appendChild(closeX);
}

// start connect mode
function startConnect(wrapper) {
  if (connectingFrom) {
    connectingFrom.classList.remove("connecting");
  }
  connectingFrom = wrapper;
  wrapper.classList.add("connecting");
}

function handlePinClick(targetWrapper) {
  if (!connectingFrom || connectingFrom === targetWrapper) return;
  showConnectPopup(connectingFrom, targetWrapper);
  connectingFrom.classList.remove("connecting");
  connectingFrom = null;
}

// draw line and always store connection object into connections[]
function drawConnectionLine(from, to, mode = "train", distance = "") {
  const x1 = parseFloat(from.dataset.svgx);
  const y1 = parseFloat(from.dataset.svgy);
  const x2 = parseFloat(to.dataset.svgx);
  const y2 = parseFloat(to.dataset.svgy);

  const existingCount = connections.filter(c =>
    (c.from === from && c.to === to) || (c.from === to && c.to === from)
  ).length;

  // offset for multiple parallel lines
  const offset = existingCount * 5;
  const dx = x2 - x1, dy = y2 - y1;
  const dist = Math.sqrt(dx * dx + dy * dy) || 1;
  const perpX = -dy / dist * offset;
  const perpY = dx / dist * offset;

  const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
  line.setAttribute("x1", x1 + perpX);
  line.setAttribute("y1", y1 + perpY);
  line.setAttribute("x2", x2 + perpX);
  line.setAttribute("y2", y2 + perpY);

  const modeData = transportModes[mode] || transportModes.train;
  line.setAttribute("stroke", modeData.color);
  line.setAttribute("stroke-width", "5");
  svgMap.appendChild(line);

  let textEl = null;
  const parsedDistance = distance ? parseFloat(distance) : null;

  if (parsedDistance) {
    const midX = (x1 + x2) / 2 + perpX;
    const midY = (y1 + y2) / 2 + perpY;
    const angleRad = Math.atan2(y2 - y1, x2 - x1);
    let angleDeg = angleRad * (180 / Math.PI);
    if (angleDeg > 90 || angleDeg < -90) angleDeg += 180;

    textEl = document.createElementNS("http://www.w3.org/2000/svg", "text");
    textEl.setAttribute("x", midX);
    textEl.setAttribute("y", midY - 8);
    textEl.setAttribute("text-anchor", "middle");
    textEl.setAttribute("dominant-baseline", "middle");
    textEl.setAttribute("font-size", "12");
    textEl.setAttribute("fill", modeData.color);
    textEl.setAttribute("transform", `rotate(${angleDeg}, ${midX}, ${midY - 8})`);
    textEl.textContent = parsedDistance + " km";
    svgMap.appendChild(textEl);
  }

  // Simpan koneksi secara konsisten
  const connObj = { from, to, line, text: textEl, mode, distance: parsedDistance };
  connections.push(connObj);
  saveState();

  return line;
}

function showConnectPopup(from, to) {
  // dapatkan koordinat tengah dalam screen coords
  const x1 = parseFloat(from.dataset.svgx);
  const y1 = parseFloat(from.dataset.svgy);
  const x2 = parseFloat(to.dataset.svgx);
  const y2 = parseFloat(to.dataset.svgy);
  const midX = (x1 + x2) / 2;
  const midY = (y1 + y2) / 2;

  // transform ke screen untuk posisi popup
  const pt = svgMap.createSVGPoint();
  pt.x = midX; pt.y = midY;
  const screenPoint = pt.matrixTransform(svgMap.getScreenCTM());

  popupConnect.style.display = "block";
  popupConnect.style.position = "absolute";
  popupConnect.style.left = (screenPoint.x - popupConnect.offsetWidth / 2) + "px";
  popupConnect.style.top = (screenPoint.y - popupConnect.offsetHeight / 2) + "px";

  const closeBtn = popupConnect.querySelector(".close-popup");
  if (closeBtn) closeBtn.onclick = () => { popupConnect.style.display = "none"; };

  const submitBtn = popupConnect.querySelector("button[type='submit']");
  if (submitBtn) {
    submitBtn.onclick = (e) => {
      e.preventDefault();
      const distance = popupConnect.querySelector("input").value;
      const mode = popupConnect.querySelector("select").value || "train";

      // validasi sederhana
      if (!distance || isNaN(parseFloat(distance))) {
        alert("Masukkan jarak (angka) terlebih dahulu.");
        return;
      }

      drawConnectionLine(from, to, mode, distance);
      popupConnect.style.display = "none";
    };
  }
}

// save/load state
function saveState() {
  try {
    const state = {
      pins: pins.map(p => ({
        id: p.dataset.id,
        name: p.dataset.name,
        svgx: p.dataset.svgx,
        svgy: p.dataset.svgy
      })),
      connections: connections.map(c => ({
        from: c.from.dataset.id,
        to: c.to.dataset.id,
        mode: c.mode,
        distance: c.distance || ""
      }))
    };
    localStorage.setItem("mapState", JSON.stringify(state));
  } catch (err) {
    console.warn("saveState error:", err);
  }
}

function loadState() {
  try {
    const data = localStorage.getItem("mapState");
    if (!data) return;
    const state = JSON.parse(data);

    // restore pins (simulate clicking on map at saved coords)
    state.pins.forEach(pin => {
      clickCoords = { x: parseFloat(pin.svgx), y: parseFloat(pin.svgy) };
      pinNameInput.value = pin.name;
      addPinBtn.click();
    });

    // restore connections after pins restored
    setTimeout(() => {
      state.connections.forEach(conn => {
        const from = pins.find(p => p.dataset.id === conn.from);
        const to = pins.find(p => p.dataset.id === conn.to);
        if (from && to) drawConnectionLine(from, to, conn.mode, conn.distance);
      });
    }, 120);
  } catch (err) {
    console.warn("loadState error:", err);
  }
}

function autoSave() { saveState(); }

// line selection + deletion
let selectedLine = null;
document.addEventListener("click", (e) => {
  if (!svgMap) return;
  if (e.target.tagName && e.target.tagName.toLowerCase() === "line") {
    if (selectedLine) selectedLine.setAttribute("stroke-width", "2");
    selectedLine = e.target;
    selectedLine.setAttribute("stroke-width", "6");
  }
});
window.addEventListener("keydown", (e) => {
  if ((e.key === "Delete" || e.key === "Backspace") && selectedLine) {
    connections = connections.filter(c => {
      if (c.line === selectedLine) {
        c.line.remove();
        if (c.text) c.text.remove();
        return false;
      }
      return true;
    });
    selectedLine = null;
    autoSave();
  }
});

// ===== Find Route UI & Logic =====
function initFindRoute() {
  const fromInput = document.getElementById("routeFrom");
  const toInput = document.getElementById("routeTo");
  const searchBtn = document.getElementById("searchRoute");
  const sortSelect = document.getElementById("sortBy");
  const resultsDiv = document.getElementById("routeResults");

  // initial disabled
  if (searchBtn) searchBtn.disabled = true;

  function validateInputs() {
    const fromName = fromInput.value.trim();
    const toName = toInput.value.trim();

    const fromValid = pins.some(p => p.dataset.name === fromName);
    const toValid = pins.some(p => p.dataset.name === toName);

    if (searchBtn) searchBtn.disabled = !(fromValid && toValid && fromName !== toName);
  }

  fromInput && fromInput.addEventListener("input", validateInputs);
  toInput && toInput.addEventListener("input", validateInputs);

  sortSelect && sortSelect.addEventListener("change", (e) => {
    routeSortBy = e.target.value;
  });

  searchBtn && searchBtn.addEventListener("click", () => {
    const fromName = fromInput.value.trim();
    const toName = toInput.value.trim();

    const fromPin = pins.find(p => p.dataset.name === fromName);
    const toPin = pins.find(p => p.dataset.name === toName);

    if (fromPin && toPin) {
      const routes = findAllRoutes(fromPin, toPin);
      displayRoutes(routes, resultsDiv);
    }
  });
}

// DFS-based all-paths finder (avoid reusing same connection)
function findAllRoutes(startPin, endPin, maxRoutes = 10) {
  const allRoutes = [];

  function dfs(currentPin, targetPin, path, usedConnections) {
    if (allRoutes.length >= maxRoutes) return;

    if (currentPin === targetPin) {
      allRoutes.push([...path]);
      return;
    }

    // neighbors: connections that touch currentPin and have distance defined
    const neighbors = connections.filter(c =>
      (c.from === currentPin || c.to === currentPin) && (c.distance !== null && c.distance !== undefined)
    );

    for (const conn of neighbors) {
      if (usedConnections.has(conn)) continue;

      const nextPin = conn.from === currentPin ? conn.to : conn.from;
      usedConnections.add(conn);
      path.push({ connection: conn, pin: nextPin });
      dfs(nextPin, targetPin, path, usedConnections);
      path.pop();
      usedConnections.delete(conn);
    }
  }

  dfs(startPin, endPin, [], new Set());

  // convert to routes with stats
  const routesWithStats = allRoutes.map(route => {
    let totalDuration = 0;
    let totalCost = 0;
    const steps = [];

    route.forEach(step => {
      const conn = step.connection;
      const modeData = transportModes[conn.mode] || transportModes.train;
      const distance = parseFloat(conn.distance);
      const duration = distance / modeData.speed;
      const cost = distance * modeData.cost;

      totalDuration += duration;
      totalCost += cost;

      steps.push({
        from: conn.from.dataset.name,
        to: conn.to.dataset.name,
        mode: conn.mode,
        distance,
        duration,
        cost
      });
    });

    return {
      steps,
      totalDuration,
      totalCost,
      routeName: `${startPin.dataset.name} → ${endPin.dataset.name}`
    };
  });

  routesWithStats.sort((a, b) => {
    if (routeSortBy === "duration") return a.totalDuration - b.totalDuration;
    return a.totalCost - b.totalCost;
  });

  return routesWithStats.slice(0, maxRoutes);
}

function displayRoutes(routes, container) {
  if (!container) return;
  container.innerHTML = "";

  if (!routes || routes.length === 0) {
    container.innerHTML = "<p style='color: #666; padding: 10px;'>No routes found</p>";
    return;
  }

  routes.forEach((route, index) => {
    const routeDiv = document.createElement("div");
    routeDiv.style.cssText = "background: white; border: 1px solid #ddd; border-radius: 8px; padding: 12px; margin-bottom: 10px;";

    const header = document.createElement("div");
    header.style.cssText = "font-weight: bold; margin-bottom: 8px; color: #333;";
    header.textContent = `Route ${index + 1}: ${route.routeName}`;

    const stats = document.createElement("div");
    stats.style.cssText = "font-size: 12px; color: #666; margin-bottom: 8px;";
    const hours = Math.floor(route.totalDuration);
    const minutes = Math.round((route.totalDuration - hours) * 60);
    stats.innerHTML = `<strong>Duration:</strong> ${hours}h ${minutes}m | <strong>Cost:</strong> Rp${Math.round(route.totalCost).toLocaleString()}`;

    const stepsDiv = document.createElement("div");
    stepsDiv.style.cssText = "font-size: 11px; color: #555;";

    route.steps.forEach((step, i) => {
      const stepEl = document.createElement("div");
      const color = (transportModes[step.mode] || transportModes.train).color;
      stepEl.style.cssText = `padding: 4px 0; border-left: 4px solid ${color}; padding-left: 8px; margin-left: 4px;`;
      const stepHours = Math.floor(step.duration);
      const stepMinutes = Math.round((step.duration - stepHours) * 60);
      stepEl.innerHTML = `${i + 1}. <strong>${step.from}</strong> → <strong>${step.to}</strong><br/>
        &nbsp;&nbsp;&nbsp;${(step.mode || "").charAt(0).toUpperCase() + (step.mode || "").slice(1)} • ${step.distance} km • ${stepHours}h ${stepMinutes}m • Rp${Math.round(step.cost).toLocaleString()}`;
      stepsDiv.appendChild(stepEl);
    });

    routeDiv.appendChild(header);
    routeDiv.appendChild(stats);
    routeDiv.appendChild(stepsDiv);
    container.appendChild(routeDiv);
  });
}

// popupConnect drag helper (biar bisa geser)
(function enableDragPopup() {
  const popup = document.getElementById("popupConnect");
  if (!popup) return;
  let isDragging = false, offsetX = 0, offsetY = 0;
  popup.addEventListener("mousedown", function (e) {
    if (e.target.closest("input, select, button")) return;
    isDragging = true;
    offsetX = e.clientX - popup.offsetLeft;
    offsetY = e.clientY - popup.offsetTop;
    popup.style.cursor = "grabbing";
    e.preventDefault();
  });
  document.addEventListener("mousemove", function (e) {
    if (!isDragging) return;
    popup.style.left = e.clientX - offsetX + "px";
    popup.style.top = e.clientY - offsetY + "px";
  });
  document.addEventListener("mouseup", function () {
    isDragging = false;
    popup.style.cursor = "default";
  });
})();

// findRoutePanel drag helper (biar bisa geser)
(function enableDragPopup() {
  const popup = document.getElementById("findRoutePanel");
  if (!popup) return;
  let isDragging = false, offsetX = 0, offsetY = 0;
  popup.addEventListener("mousedown", function (e) {
    if (e.target.closest("input, select, button")) return;
    isDragging = true;
    offsetX = e.clientX - popup.offsetLeft;
    offsetY = e.clientY - popup.offsetTop;
    popup.style.cursor = "grabbing";
    e.preventDefault();
  });
  document.addEventListener("mousemove", function (e) {
    if (!isDragging) return;
    popup.style.left = e.clientX - offsetX + "px";
    popup.style.top = e.clientY - offsetY + "px";
  });
  document.addEventListener("mouseup", function () {
    isDragging = false;
    popup.style.cursor = "default";
  });
})();

// jalankan init jika DOM sudah siap (initFindRoute juga dipanggil setelah svg dimuat)
window.addEventListener("DOMContentLoaded", () => {
  // nothing required here; initFindRoute already called once SVG loaded
});
