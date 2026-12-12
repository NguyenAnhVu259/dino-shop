const API_BASE = window.location.port === "5500" ? "http://localhost:3000/api" : "/api";
const ADMIN_ACCOUNTS = ["admin", "shopdino"];

const ICON_PRIMO = `src="images/primogem.jpg" class="w-5 h-5 object-contain rounded-full mix-blend-lighten shrink-0" loading="lazy" decoding="async"`;
const ICON_PINK = `src="images/pink-fate.jpg" class="w-5 h-5 object-contain rounded-full mix-blend-lighten shrink-0" loading="lazy" decoding="async"`;
const ICON_BLUE = `src="images/blue-fate.jpg" class="w-5 h-5 object-contain rounded-full mix-blend-lighten shrink-0" loading="lazy" decoding="async"`;

const BANK_CONFIG = {
  bankId: "ICB",
  bankName: "VietinBank",
  accountNo: "101882763366",
  accountName: "NGUYEN ANH VU"
};

const GAMES = [
  { id: "genshin", name: "Genshin Impact", logo: "images/logogenshin.png" },
  { id: "hsr", name: "Honkai: Star Rail", logo: "images/logohonkai.png" },
  { id: "wuwa", name: "Wuthering Waves", logo: "images/logowuwa.png" }
];

function getGameLogo(gameName) {
  const found = GAMES.find(g => g.name === gameName);
  return found ? found.logo : "images/logo.png";
}

function getProductImages(item) {
  if (Array.isArray(item.images) && item.images.length > 0) {
    return item.images;
  }
  return [item.image || getGameLogo(item.game)];
}

let activeCategory = "Shop Acc";
let activeGame = "Genshin Impact";
let currentFormImages = [];
let lightboxImages = [];
let lightboxIndex = 0;

let products = [];
let balance = 0;
let orders = [];
let deposits = [];
let currentUser = localStorage.getItem("dino_current_user") || "";
let rememberedUser = localStorage.getItem("dino_remembered_user") || "";
let editingProductId = null;
let currentDepositCode = "";

function isAdminUser() {
  return ADMIN_ACCOUNTS.includes((currentUser || "").trim().toLowerCase());
}

function getUserRoleLabel() {
  if (!currentUser) return "Khách";
  return isAdminUser() ? "Admin" : "Khách hàng";
}

function formatMoney(num) {
  return Number(num || 0).toLocaleString("vi-VN") + "đ";
}

function formatNumber(num) {
  return Number(num || 0).toLocaleString("vi-VN");
}

function isModalOpen(id) {
  const el = document.getElementById(id);
  return el && !el.classList.contains("hidden");
}

function persistSession() {
  if (currentUser) {
    localStorage.setItem("dino_current_user", currentUser);
  } else {
    localStorage.removeItem("dino_current_user");
  }
  if (rememberedUser) {
    localStorage.setItem("dino_remembered_user", rememberedUser);
  } else {
    localStorage.removeItem("dino_remembered_user");
  }
}

async function apiRequest(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || `Lỗi kết nối server (${res.status})`);
  }
  return data;
}

async function loadProductsFromApi() {
  try {
    const query = currentUser ? `?username=${encodeURIComponent(currentUser)}` : "";
    const list = await apiRequest(`/products${query}`);
    products = Array.isArray(list)
      ? list.map(p => ({ ...p, id: p.id || String(p._id) }))
      : [];
  } catch (err) {
    console.error("Không tải được sản phẩm từ API:", err.message);
  }
}

async function loadUserWalletFromApi() {
  if (!currentUser) {
    balance = 0;
    return;
  }
  try {
    const user = await apiRequest(`/users/${encodeURIComponent(currentUser)}`);
    balance = Number(user.balance) || 0;
  } catch (err) {
    console.error("Không tải được ví từ API:", err.message);
  }
}

async function loadOrdersFromApi() {
  if (!currentUser) {
    orders = [];
    return;
  }
  try {
    const list = await apiRequest(`/orders?username=${encodeURIComponent(currentUser)}`);
    orders = Array.isArray(list) ? list : [];
  } catch (err) {
    console.error("Không tải được lịch sử đơn từ API:", err.message);
  }
}

async function loadDepositsFromApi() {
  if (!currentUser) {
    deposits = [];
    return;
  }
  try {
    const list = await apiRequest(`/deposits?username=${encodeURIComponent(currentUser)}`);
    deposits = Array.isArray(list) ? list : [];
  } catch (err) {
    console.error("Không tải được lịch sử nạp từ API:", err.message);
  }
}

async function refreshWalletAndDeposits() {
  if (!currentUser) return;
  await Promise.all([loadUserWalletFromApi(), loadDepositsFromApi()]);
  updateUI();
}

function syncAdminDepositControls() {
  const showForAdmin = isAdminUser();

  const resetBtn = document.querySelector('[onclick="resetBalance()"]');
  if (resetBtn) {
    resetBtn.classList.toggle("hidden", !showForAdmin);
  }

  const testDepositBtn = document.querySelector('[onclick="confirmTestDeposit()"]');
  if (testDepositBtn) {
    testDepositBtn.classList.toggle("hidden", !showForAdmin);
  }
}

function renderAuthArea() {
  const authArea = document.getElementById("auth-area");
  const roleBadge = isAdminUser()
    ? `<span class="bg-amber-400 text-slate-950 text-[10px] font-black px-1.5 py-0.5 rounded ml-1">ADMIN</span>`
    : `<span class="bg-sky-500/20 text-sky-300 text-[10px] font-bold px-1.5 py-0.5 rounded ml-1">KHÁCH</span>`;

  if (currentUser) {
    const initial = currentUser.slice(0, 2).toUpperCase();
    authArea.innerHTML = `
      <div class="flex items-center gap-1.5 sm:gap-2 bg-slate-800/80 px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-full border border-slate-700">
        <div class="w-6 h-6 sm:w-7 sm:h-7 rounded-full ${isAdminUser() ? "bg-amber-400" : "bg-lime-500"} text-slate-950 font-bold text-[11px] sm:text-xs flex items-center justify-center shrink-0">${initial}</div>
        <div class="text-[11px] sm:text-xs leading-tight">
          <div class="flex items-center">
            <p class="font-semibold text-white max-w-[68px] sm:max-w-[95px] truncate">${currentUser}</p>
            <span class="hidden sm:inline">${roleBadge}</span>
          </div>
          <p id="user-balance" class="text-lime-400 font-bold">${formatMoney(balance)}</p>
        </div>
      </div>
      <button onclick="handleLogout()" title="Đăng xuất"
        class="bg-slate-800 hover:bg-rose-500/20 text-slate-300 hover:text-rose-400 border border-slate-700 hover:border-rose-500/40 px-2 sm:px-2.5 py-1.5 sm:py-2 rounded-xl text-xs transition cursor-pointer">
        <i class="fa-solid fa-right-from-bracket"></i>
      </button>
    `;
  } else {
    authArea.innerHTML = `
      <div class="hidden md:flex items-center gap-2 bg-slate-800/70 px-3 py-1.5 rounded-full border border-slate-700 text-xs">
        <span class="text-slate-400">Ví:</span>
        <span id="user-balance" class="text-lime-400 font-bold">${formatMoney(balance)}</span>
      </div>
      <button onclick="openAuthModal('login')"
        class="bg-slate-800 hover:bg-slate-700 text-lime-400 font-bold text-xs sm:text-sm px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-xl border border-lime-500/40 transition cursor-pointer">
        <i class="fa-solid fa-right-to-bracket mr-1"></i> Đăng Nhập
      </button>
    `;
  }

  const hintEl = document.getElementById("role-hint");
  if (hintEl) {
    hintEl.innerHTML = isAdminUser()
      ? `<i class="fa-solid fa-shield-halved text-amber-400 mr-1"></i> Admin (${currentUser})`
      : `<i class="fa-solid fa-user text-sky-400 mr-1"></i> ${getUserRoleLabel()}`;
  }

  const addBtn = document.getElementById("admin-add-btn");
  if (addBtn) {
    addBtn.classList.toggle("hidden", !isAdminUser());
  }

  syncAdminDepositControls();
}

function renderGameCardsForCategory(containerId, categoryName) {
  const container = document.getElementById(containerId);
  if (!container) return;

  container.innerHTML = GAMES.map(game => {
    const count = products.filter(
      p => (p.category || "Reroll") === categoryName && (p.game || "Genshin Impact") === game.name
    ).length;

    return `
      <div onclick="openGameModal('${categoryName}', '${game.name}')"
           class="bg-[#121a21] hover:bg-[#17232d] border-2 border-lime-400/70 hover:border-lime-400 rounded-2xl p-4 sm:p-6 flex items-center justify-between gap-3 sm:gap-4 cursor-pointer transition group shadow-lg">
        <div class="flex items-center gap-3 sm:gap-4 min-w-0">
          <img src="${game.logo}" alt="${game.name}" loading="lazy" decoding="async" class="w-12 h-12 sm:w-14 sm:h-14 rounded-xl object-cover border border-lime-400/50 group-hover:scale-105 transition shrink-0" />
          <div class="min-w-0">
            <p class="text-lg sm:text-2xl font-black text-lime-400 neon-text tracking-wide truncate">${game.name}</p>
            <p class="text-xs text-lime-400 font-semibold mt-0.5">
              Còn lại: <strong class="text-lime-300">${count}</strong> acc
            </p>
          </div>
        </div>
        <i class="fa-solid fa-chevron-right text-lime-400 text-base sm:text-lg group-hover:translate-x-1 transition shrink-0"></i>
      </div>
    `;
  }).join("");
}

function renderProductSpecs(item) {
  if ((item.category || "Reroll") === "Shop Acc") {
    return `
      <div class="bg-slate-950/90 border border-slate-800 rounded-xl p-2 sm:p-2.5 grid grid-cols-3 gap-1.5 sm:gap-2 text-center text-xs font-extrabold">
        <div class="bg-slate-900/90 border border-slate-800 rounded-lg py-1.5 px-1">
          <p class="text-[10px] text-slate-400 font-semibold">AR</p>
          <p class="text-amber-300 mt-0.5 truncate">${item.ar || "AR 50"}</p>
        </div>
        <div class="bg-slate-900/90 border border-slate-800 rounded-lg py-1.5 px-1">
          <p class="text-[10px] text-slate-400 font-semibold">Nhân vật</p>
          <p class="text-lime-300 mt-0.5 truncate">${item.chars || "0"}</p>
        </div>
        <div class="bg-slate-900/90 border border-slate-800 rounded-lg py-1.5 px-1">
          <p class="text-[10px] text-slate-400 font-semibold">Vũ khí</p>
          <p class="text-sky-300 mt-0.5 truncate">${item.weapons || "0"}</p>
        </div>
      </div>
    `;
  }

  return `
    <div class="bg-slate-950/90 border border-slate-800 rounded-xl p-2.5 space-y-1.5 text-xs font-extrabold">
      <div class="flex items-center gap-2 text-amber-300">
        <img ${ICON_PRIMO} alt="Nguyên thạch / Đá" />
        <span>${item.primogems || "~16.000"}</span>
      </div>
      <div class="flex items-center gap-2 text-pink-300">
        <img ${ICON_PINK} alt="Roll hồng / Vé" />
        <span>${item.pink ?? 0}</span>
      </div>
      <div class="flex items-center gap-2 text-sky-300">
        <img ${ICON_BLUE} alt="Roll xanh / Vé" />
        <span>${item.blue ?? 0}</span>
      </div>
    </div>
  `;
}

function renderProducts(categoryName = activeCategory, gameName = activeGame) {
  const grid = document.getElementById("products-grid");
  if (!grid) return;

  const filtered = products.filter(
    p => (p.category || "Reroll") === categoryName && (p.game || "Genshin Impact") === gameName
  );

  if (filtered.length === 0) {
    grid.innerHTML = `<p class="col-span-full text-center text-slate-400 py-10">Chưa có sản phẩm nào cho ${gameName} (${categoryName}).</p>`;
    return;
  }

  const adminMode = isAdminUser();
  const isShopAcc = categoryName === "Shop Acc";

  grid.innerHTML = filtered.map((item, idx) => {
    const imgs = getProductImages(item);
    const imgSrc = imgs[0];
    const badgeTag = idx === 0
      ? `<span class="badge-hot-anim bg-rose-500/20 text-rose-300 border border-rose-500/40 text-[10px] font-black px-1.5 py-0.5 rounded">🔥 HOT</span>`
      : `<span class="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold px-1.5 py-0.5 rounded">NEW</span>`;

    return `
      <div class="bg-[#151f28] border border-slate-700 hover:border-lime-400/60 rounded-2xl p-3.5 sm:p-4 flex flex-col justify-between space-y-3">
        <div class="space-y-2.5">
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-1.5">
              <span class="text-[11px] font-bold bg-lime-500/20 text-lime-400 px-2 py-0.5 rounded">Mã số: ${item.code}</span>
              ${badgeTag}
            </div>
            <span class="text-[11px] font-bold text-sky-400 bg-sky-500/10 border border-sky-500/30 px-2 py-0.5 rounded">${item.server || "Asia"}</span>
          </div>

          ${isShopAcc ? `
            <div onclick="openImageLightbox('${item.id}')" title="Bấm để xem và phóng to ảnh"
              class="relative rounded-xl overflow-hidden border border-slate-800 hover:border-lime-400/70 bg-slate-950 aspect-video cursor-zoom-in group">
              <img src="${imgSrc}" alt="${item.name}" loading="lazy" decoding="async" class="w-full h-full object-cover group-hover:scale-105 transition duration-200" />
              ${imgs.length > 1 ? `
                <span class="absolute top-2 right-2 bg-slate-950/85 text-white border border-slate-700 text-[10px] font-extrabold px-2 py-0.5 rounded-md">
                  <i class="fa-regular fa-images text-lime-400 mr-1"></i> ${imgs.length} ảnh
                </span>
              ` : ""}
              <span class="absolute bottom-2 right-2 bg-black/75 text-lime-300 border border-lime-400/40 text-[10px] font-bold px-2 py-0.5 rounded-md">
                <i class="fa-solid fa-magnifying-glass-plus mr-1"></i> Phóng to
              </span>
            </div>
          ` : ""}

          <h4 class="font-extrabold text-sm sm:text-base text-white truncate">${item.name}</h4>

          ${renderProductSpecs(item)}

          <p class="text-rose-500 font-black text-base sm:text-lg pt-0.5">${formatNumber(item.price)} đ</p>
        </div>

        <div class="space-y-1.5">
          <div class="grid ${adminMode ? "grid-cols-2" : "grid-cols-1"} gap-1.5">
            <button onclick="buyProduct('${item.id}')"
              class="btn-shimmer bg-lime-500 hover:bg-lime-400 text-slate-950 font-extrabold text-xs py-2 sm:py-2.5 rounded-xl transition cursor-pointer">
              Mua Ngay
            </button>
            ${adminMode ? `
              <button onclick="openAccDetail('${item.id}')"
                class="bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 border border-sky-500/40 font-extrabold text-xs py-2 sm:py-2.5 rounded-xl transition cursor-pointer">
                <i class="fa-solid fa-eye mr-1"></i> Xem Thông Tin
              </button>
            ` : ""}
          </div>

          ${adminMode ? `
            <div class="grid grid-cols-2 gap-1.5">
              <button onclick="openProductForm('${item.id}')"
                class="bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 font-bold text-xs py-1.5 rounded-lg transition cursor-pointer">
                <i class="fa-solid fa-pen mr-1"></i> Sửa
              </button>
              <button onclick="deleteProduct('${item.id}')"
                class="bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/40 font-bold text-xs py-1.5 rounded-lg transition cursor-pointer">
                <i class="fa-solid fa-trash mr-1"></i> Xóa
              </button>
            </div>
          ` : ""}
        </div>
      </div>
    `;
  }).join("");
}

function renderLightboxSlide() {
  const imgEl = document.getElementById("lightbox-image");
  const prevBtn = document.getElementById("lightbox-prev-btn");
  const nextBtn = document.getElementById("lightbox-next-btn");
  const counterEl = document.getElementById("lightbox-counter");

  imgEl.src = lightboxImages[lightboxIndex] || getGameLogo(activeGame);

  const hasMultiple = lightboxImages.length > 1;
  prevBtn.classList.toggle("hidden", !hasMultiple);
  prevBtn.classList.toggle("flex", hasMultiple);
  nextBtn.classList.toggle("hidden", !hasMultiple);
  nextBtn.classList.toggle("flex", hasMultiple);
  counterEl.classList.toggle("hidden", !hasMultiple);

  if (hasMultiple) {
    counterEl.innerText = `${lightboxIndex + 1} / ${lightboxImages.length}`;
  }
}

function stepLightboxImage(delta) {
  if (lightboxImages.length <= 1) return;
  lightboxIndex = (lightboxIndex + delta + lightboxImages.length) % lightboxImages.length;
  renderLightboxSlide();
}

function openImageLightbox(prodId) {
  const item = products.find(p => p.id === prodId);
  if (!item) return;

  lightboxImages = getProductImages(item);
  lightboxIndex = 0;

  document.getElementById("lightbox-code").innerText = "Mã số: " + item.code;
  document.getElementById("lightbox-title").innerText = item.name;
  document.getElementById("lightbox-image").alt = item.name;
  renderLightboxSlide();
  openModal("image-lightbox-modal");
}

function handleLightboxBackdropClick(e) {
  if (e.target && e.target.id === "image-lightbox-modal") {
    closeModal("image-lightbox-modal");
  }
}

document.addEventListener("keydown", e => {
  const lightbox = document.getElementById("image-lightbox-modal");
  if (!lightbox || lightbox.classList.contains("hidden")) return;

  if (e.key === "Escape") {
    closeModal("image-lightbox-modal");
  } else if (e.key === "ArrowLeft") {
    stepLightboxImage(-1);
  } else if (e.key === "ArrowRight") {
    stepLightboxImage(1);
  }
});

function updateUI() {
  persistSession();
  renderAuthArea();
  renderGameCardsForCategory("shop-acc-games-grid", "Shop Acc");
  renderGameCardsForCategory("reroll-games-grid", "Reroll");
  if (isModalOpen("roll100-modal")) {
    renderProducts(activeCategory, activeGame);
  }
  const orderCountEl = document.getElementById("order-count");
  if (orderCountEl) {
    orderCountEl.innerText = orders.length;
  }
}

async function refreshAllData() {
  await Promise.all([
    loadProductsFromApi(),
    loadUserWalletFromApi(),
    loadOrdersFromApi(),
    loadDepositsFromApi()
  ]);
  updateUI();
}

function openGameModal(categoryName = "Shop Acc", gameName = "Genshin Impact") {
  activeCategory = categoryName;
  activeGame = gameName;
  const catBadge = document.getElementById("modal-category-badge");
  const gameBadge = document.getElementById("modal-game-badge");
  const logoEl = document.getElementById("modal-game-logo");
  if (catBadge) catBadge.innerText = activeCategory;
  if (gameBadge) gameBadge.innerText = activeGame;
  if (logoEl) {
    logoEl.src = getGameLogo(activeGame);
    logoEl.alt = activeGame;
  }
  renderProducts(activeCategory, activeGame);
  openModal("roll100-modal");
}

function toggleCategoryFormFields(categoryName = activeCategory) {
  const isShopAcc = categoryName === "Shop Acc";
  const shopFields = document.getElementById("shop-acc-fields");
  const rerollFields = document.getElementById("reroll-fields");

  shopFields.classList.toggle("hidden", !isShopAcc);
  shopFields.classList.toggle("space-y-3", isShopAcc);

  rerollFields.classList.toggle("hidden", isShopAcc);
  rerollFields.classList.toggle("grid", !isShopAcc);
}

function renderFormImagesGallery(gameName = activeGame) {
  const gallery = document.getElementById("prod-images-gallery");
  if (!gallery) return;

  const list = currentFormImages.length > 0 ? currentFormImages : [getGameLogo(gameName)];
  const hasRealItems = currentFormImages.length > 0;

  gallery.innerHTML = list.map((src, idx) => `
    <div class="relative rounded-lg overflow-hidden border ${idx === 0 ? "border-lime-400" : "border-slate-700"} bg-slate-950 aspect-video">
      <img src="${src}" onclick="promoteFormImage(${idx})" title="Bấm để đặt làm ảnh chính"
        class="w-full h-full object-cover cursor-pointer" />
      ${idx === 0 ? `<span class="absolute bottom-1 left-1 bg-lime-500 text-slate-950 text-[9px] font-black px-1.5 rounded">Chính</span>` : ""}
      ${hasRealItems ? `
        <button type="button" onclick="removeFormImage(${idx})" title="Xóa ảnh này"
          class="absolute top-1 right-1 bg-rose-600/90 hover:bg-rose-500 text-white w-5 h-5 rounded-full text-[10px] flex items-center justify-center cursor-pointer">
          <i class="fa-solid fa-xmark"></i>
        </button>
      ` : ""}
    </div>
  `).join("");
}

function promoteFormImage(index) {
  if (index <= 0 || index >= currentFormImages.length) return;
  const [picked] = currentFormImages.splice(index, 1);
  currentFormImages.unshift(picked);
  renderFormImagesGallery(activeGame);
}

function removeFormImage(index) {
  currentFormImages.splice(index, 1);
  const urlInput = document.getElementById("prod-image-url");
  if (currentFormImages.length === 0) {
    urlInput.value = "";
  } else if (currentFormImages.some(s => s.startsWith("data:image"))) {
    urlInput.value = `${currentFormImages.length} ảnh đã chọn`;
  } else {
    urlInput.value = currentFormImages.join(", ");
  }
  renderFormImagesGallery(activeGame);
}

function onProductImageUrlInput() {
  const urlVal = document.getElementById("prod-image-url").value.trim();
  if (!urlVal) {
    currentFormImages = [];
    renderFormImagesGallery(activeGame);
    return;
  }
  currentFormImages = urlVal.split(/[\n,]+/).map(s => s.trim()).filter(Boolean);
  renderFormImagesGallery(activeGame);
}

function compressImageFile(file, maxW = 800, quality = 0.72) {
  return new Promise(resolve => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = img.width > maxW ? maxW / img.width : 1;
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

async function handleProductImageFile(e) {
  const files = Array.from(e.target.files || []);
  if (files.length === 0) return;

  for (const file of files) {
    const compressed = await compressImageFile(file, 800, 0.72);
    currentFormImages.push(compressed);
  }

  document.getElementById("prod-image-url").value = `${currentFormImages.length} ảnh đã chọn`;
  renderFormImagesGallery(activeGame);
  e.target.value = "";
}

function openAccDetail(prodId) {
  if (!isAdminUser()) return;
  const item = products.find(p => p.id === prodId);
  if (!item) return;

  document.getElementById("detail-code").innerText = "Mã số: " + item.code;
  document.getElementById("detail-name").innerText = item.name;
  document.getElementById("detail-tk").innerText = item.tk || "Chưa cập nhật";
  document.getElementById("detail-mk").innerText = item.mk || "Chưa cập nhật";
  document.getElementById("detail-uid").innerText = item.uid || "Chưa cập nhật";
  document.getElementById("detail-server").innerText = item.server || "Asia";

  const buyBtn = document.getElementById("detail-buy-btn");
  buyBtn.onclick = () => {
    closeModal("acc-detail-modal");
    buyProduct(item.id);
  };

  openModal("acc-detail-modal");
}

function openProductForm(prodId = null) {
  if (!isAdminUser()) return;
  editingProductId = prodId;
  currentFormImages = [];
  document.getElementById("prod-image-file").value = "";

  if (prodId) {
    const item = products.find(p => p.id === prodId);
    if (!item) return;
    activeCategory = item.category || activeCategory || "Shop Acc";
    activeGame = item.game || activeGame || "Genshin Impact";

    document.getElementById("product-form-title").innerText = "Sửa Sản Phẩm";
    document.getElementById("prod-code").value = item.code;
    document.getElementById("prod-name").value = item.name;
    document.getElementById("prod-price").value = item.price;

    document.getElementById("prod-primo").value = item.primogems || "~16.000";
    document.getElementById("prod-pink").value = item.pink ?? 20;
    document.getElementById("prod-blue").value = item.blue ?? 40;

    const existingImgs = Array.isArray(item.images) && item.images.length > 0
      ? [...item.images]
      : (item.image ? [item.image] : []);

    currentFormImages = existingImgs;
    const hasBase64 = existingImgs.some(s => s.startsWith("data:image"));
    document.getElementById("prod-image-url").value = hasBase64
      ? `${existingImgs.length} ảnh đã tải lên`
      : existingImgs.join(", ");

    document.getElementById("prod-ar").value = item.ar || "";
    document.getElementById("prod-chars").value = item.chars || "";
    document.getElementById("prod-weapons").value = item.weapons || "";

    document.getElementById("prod-tk").value = item.tk || "";
    document.getElementById("prod-mk").value = item.mk || "";
    document.getElementById("prod-uid").value = item.uid || "";
    document.getElementById("prod-server").value = item.server || "Asia";
  } else {
    document.getElementById("product-form-title").innerText = "Thêm Sản Phẩm";
    document.getElementById("prod-code").value = String(products.length + 1);
    document.getElementById("prod-name").value = "";
    document.getElementById("prod-price").value = 200000;

    document.getElementById("prod-primo").value = "~16.000";
    document.getElementById("prod-pink").value = 20;
    document.getElementById("prod-blue").value = 40;

    currentFormImages = [];
    document.getElementById("prod-image-url").value = "";
    document.getElementById("prod-ar").value = "";
    document.getElementById("prod-chars").value = "";
    document.getElementById("prod-weapons").value = "";

    document.getElementById("prod-tk").value = "";
    document.getElementById("prod-mk").value = "";
    document.getElementById("prod-uid").value = "";
    document.getElementById("prod-server").value = activeGame === "Wuthering Waves" ? "SEA" : "Asia";
  }

  document.getElementById("form-fixed-category").innerText = activeCategory;
  document.getElementById("form-fixed-game").innerText = activeGame;
  toggleCategoryFormFields(activeCategory);
  renderFormImagesGallery(activeGame);
  openModal("product-form-modal");
}

async function handleSaveProduct(e) {
  e.preventDefault();
  if (!isAdminUser()) return;

  const category = activeCategory || "Shop Acc";
  const game = activeGame || "Genshin Impact";
  const code = document.getElementById("prod-code").value.trim();
  const name = document.getElementById("prod-name").value.trim();
  const price = Number(document.getElementById("prod-price").value);
  const tk = document.getElementById("prod-tk").value.trim();
  const mk = document.getElementById("prod-mk").value.trim();
  const uid = document.getElementById("prod-uid").value.trim();
  const server = document.getElementById("prod-server").value;

  const finalImages = currentFormImages.length > 0 ? [...currentFormImages] : [getGameLogo(game)];
  const image = finalImages[0];

  const ar = document.getElementById("prod-ar").value.trim() || "AR 50";
  const chars = document.getElementById("prod-chars").value.trim() || "0";
  const weapons = document.getElementById("prod-weapons").value.trim() || "0";

  const primogems = document.getElementById("prod-primo").value.trim() || "~16.000";
  const pink = Math.max(0, Math.floor(Number(document.getElementById("prod-pink").value) || 0));
  const blue = Math.max(0, Math.floor(Number(document.getElementById("prod-blue").value) || 0));

  if (!code || !name || !tk || !mk || !uid) return;

  const payload = {
    adminUsername: currentUser,
    category,
    game,
    code,
    name,
    price,
    image,
    images: finalImages,
    ar,
    chars,
    weapons,
    primogems,
    pink,
    blue,
    tk,
    mk,
    uid,
    server
  };

  try {
    if (editingProductId) {
      await apiRequest(`/products/${encodeURIComponent(editingProductId)}`, {
        method: "PUT",
        body: JSON.stringify(payload)
      });
    } else {
      await apiRequest("/products", {
        method: "POST",
        body: JSON.stringify(payload)
      });
    }

    closeModal("product-form-modal");
    await loadProductsFromApi();
    updateUI();
  } catch (err) {
    alert(err.message);
  }
}

async function deleteProduct(prodId) {
  if (!isAdminUser()) return;
  if (!confirm("Xóa sản phẩm này?")) return;
  try {
    await apiRequest(`/products/${encodeURIComponent(prodId)}?adminUsername=${encodeURIComponent(currentUser)}`, {
      method: "DELETE"
    });
    await loadProductsFromApi();
    updateUI();
  } catch (err) {
    alert(err.message);
  }
}

async function buyProduct(prodId) {
  if (!currentUser) {
    alert("Vui lòng đăng nhập trước khi mua acc.");
    openAuthModal("login");
    return;
  }

  try {
    const result = await apiRequest("/orders/buy", {
      method: "POST",
      body: JSON.stringify({ productId: prodId, username: currentUser })
    });

    balance = Number(result.balance) || 0;
    if (result.order) {
      orders.unshift(result.order);
    }
    await loadProductsFromApi();
    updateUI();

    const acc = result.acc || {};
    alert(
      `Mua thành công Mã số acc: ${acc.code || ""}\n` +
      `TK: ${acc.tk || ""}\n` +
      `MK: ${acc.mk || ""}\n` +
      `UID: ${acc.uid || ""}\n` +
      `Server: ${acc.server || ""}\n\n` +
      `Thông tin đã lưu trong mục "Đã Mua".`
    );
  } catch (err) {
    alert(err.message);
  }
}

function openModal(id) {
  const el = document.getElementById(id);
  el.classList.remove("hidden");
  el.classList.add("flex");
}

function closeModal(id) {
  const el = document.getElementById(id);
  el.classList.add("hidden");
  el.classList.remove("flex");
}

function togglePassword(inputId, iconId) {
  const input = document.getElementById(inputId);
  const icon = document.getElementById(iconId);
  const isHidden = input.type === "password";
  input.type = isHidden ? "text" : "password";
  icon.classList.toggle("fa-eye", !isHidden);
  icon.classList.toggle("fa-eye-slash", isHidden);
}

function openAuthModal(tab = "login") {
  document.getElementById("auth-error").classList.add("hidden");
  document.getElementById("reg-error").classList.add("hidden");

  const passInput = document.getElementById("login-password");
  const eyeIcon = document.getElementById("eye-login");
  passInput.type = "password";
  eyeIcon.classList.add("fa-eye");
  eyeIcon.classList.remove("fa-eye-slash");

  const userInput = document.getElementById("login-username");
  const checkRemember = document.getElementById("remember-account");
  if (rememberedUser) {
    userInput.value = rememberedUser;
    checkRemember.checked = true;
  } else {
    userInput.value = "";
    checkRemember.checked = false;
  }

  switchAuthTab(tab);
  openModal("auth-modal");
}

function switchAuthTab(tab) {
  const isLogin = tab === "login";
  document.getElementById("auth-modal-title").innerText = isLogin ? "Đăng Nhập" : "Đăng Ký";
  document.getElementById("login-form").classList.toggle("hidden", !isLogin);
  document.getElementById("register-form").classList.toggle("hidden", isLogin);

  document.getElementById("tab-login").className = isLogin
    ? "py-2 rounded-lg bg-lime-500 text-slate-950 transition cursor-pointer"
    : "py-2 rounded-lg text-slate-400 hover:text-white transition cursor-pointer";

  document.getElementById("tab-register").className = !isLogin
    ? "py-2 rounded-lg bg-lime-500 text-slate-950 transition cursor-pointer"
    : "py-2 rounded-lg text-slate-400 hover:text-white transition cursor-pointer";
}

async function handleLogin(e) {
  e.preventDefault();
  const username = document.getElementById("login-username").value.trim();
  const password = document.getElementById("login-password").value;
  const remember = document.getElementById("remember-account").checked;
  const errEl = document.getElementById("auth-error");

  try {
    const user = await apiRequest("/auth/login", {
      method: "POST",
      body: JSON.stringify({ username, password })
    });
    currentUser = user.username;
    rememberedUser = remember ? user.username : "";
    errEl.classList.add("hidden");
    document.getElementById("login-form").reset();
    closeModal("auth-modal");
    await refreshAllData();
  } catch (err) {
    errEl.innerText = err.message;
    errEl.classList.remove("hidden");
  }
}

async function handleRegister(e) {
  e.preventDefault();
  const username = document.getElementById("reg-username").value.trim();
  const password = document.getElementById("reg-password").value;
  const confirm = document.getElementById("reg-confirm").value;
  const errEl = document.getElementById("reg-error");

  if (password !== confirm) {
    errEl.innerText = "Mật khẩu nhập lại không khớp.";
    errEl.classList.remove("hidden");
    return;
  }

  try {
    const user = await apiRequest("/auth/register", {
      method: "POST",
      body: JSON.stringify({ username, password })
    });
    currentUser = user.username;
    rememberedUser = user.username;
    errEl.classList.add("hidden");
    document.getElementById("register-form").reset();
    closeModal("auth-modal");
    await refreshAllData();
  } catch (err) {
    errEl.innerText = err.message;
    errEl.classList.remove("hidden");
  }
}

async function handleLogout() {
  currentUser = "";
  balance = 0;
  orders = [];
  deposits = [];
  await loadProductsFromApi();
  updateUI();
}

function generateDepositCode() {
  return String(Math.floor(10000 + Math.random() * 89999));
}

// Khớp chuẩn webhook SePay: DINOSHOP <username>
function getDepositMemo() {
  const cleanUser = (currentUser || "KHACH")
    .trim()
    .replace(/[^a-zA-Z0-9_.-]/g, "");
  return `DINOSHOP ${cleanUser || "KHACH"}`;
}

function updateQrPreview() {
  const amount = Math.max(0, Number(document.getElementById("deposit-amount-input").value) || 0);
  const memo = getDepositMemo();
  document.getElementById("bank-display-name").innerText = BANK_CONFIG.bankName;
  document.getElementById("bank-owner-name").innerText = BANK_CONFIG.accountName;
  document.getElementById("bank-account-number").innerText = BANK_CONFIG.accountNo;

  const memoEl = document.getElementById("bank-memo-text");
  memoEl.value = memo;
  memoEl.readOnly = true;

  const qrImg = document.getElementById("vietqr-image");
  const baseUrl = `https://img.vietqr.io/image/${BANK_CONFIG.bankId}-${BANK_CONFIG.accountNo}-compact2.png`;
  const params = new URLSearchParams({
    addInfo: memo,
    accountName: BANK_CONFIG.accountName
  });
  if (amount > 0) {
    params.set("amount", String(Math.floor(amount)));
  }
  qrImg.src = `${baseUrl}?${params.toString()}`;
}

function selectDepositPreset(amount) {
  document.getElementById("deposit-amount-input").value = amount;
  updateQrPreview();
}

function onDepositAmountChange() {
  updateQrPreview();
}

function copyText(elementId) {
  const text = document.getElementById(elementId).innerText.trim();
  navigator.clipboard?.writeText(text);
  alert("Đã sao chép: " + text);
}

function copyMemo() {
  const memo = document.getElementById("bank-memo-text").value.trim();
  navigator.clipboard?.writeText(memo);
  alert("Đã sao chép nội dung chuyển khoản: " + memo);
}

async function resetBalance() {
  if (!isAdminUser()) {
    alert("Chỉ Admin mới có quyền reset số dư.");
    return;
  }
  if (!currentUser) {
    alert("Vui lòng đăng nhập trước.");
    return;
  }
  if (!confirm("Đặt số dư ví hiện tại về 0đ?")) return;
  try {
    const res = await apiRequest("/wallet/reset", {
      method: "POST",
      body: JSON.stringify({ username: currentUser })
    });
    balance = Number(res.balance) || 0;
    updateUI();
  } catch (err) {
    alert(err.message);
  }
}

async function confirmTestDeposit() {
  if (!currentUser) {
    alert("Vui lòng đăng nhập để nạp tiền vào tài khoản.");
    openAuthModal("login");
    return;
  }
  if (!isAdminUser()) {
    alert("Chỉ Admin mới được dùng nút nạp test.");
    return;
  }

  const amount = Math.floor(Number(document.getElementById("deposit-amount-input").value) || 0);
  if (amount <= 0) {
    alert("Vui lòng nhập hoặc chọn số tiền muốn nạp trước!");
    return;
  }

  const memo = document.getElementById("bank-memo-text").value.trim() || getDepositMemo();
  const txCode = `TEST_${currentDepositCode || generateDepositCode()}_${Date.now()}`;

  try {
    const res = await apiRequest("/deposits/test", {
      method: "POST",
      body: JSON.stringify({
        username: currentUser,
        amount,
        code: txCode,
        memo
      })
    });
    balance = Number(res.balance) || 0;
    await loadDepositsFromApi();
    updateUI();
    alert(`Đã cộng +${formatMoney(amount)} cho nick "${currentUser}"!\nNội dung: ${memo}`);
    closeModal("deposit-modal");
  } catch (err) {
    alert(err.message);
  }
}

function openDepositModal() {
  currentDepositCode = generateDepositCode();
  document.getElementById("deposit-amount-input").value = "";
  updateQrPreview();
  syncAdminDepositControls();
  if (currentUser) {
    loadUserWalletFromApi().then(() => updateUI());
  }
  openModal("deposit-modal");
}

async function openHistoryModal() {
  await Promise.all([loadOrdersFromApi(), loadDepositsFromApi()]);
  updateUI();

  const listEl = document.getElementById("history-list");
  if (!currentUser) {
    listEl.innerHTML = `<p class="text-center text-slate-400 py-8">Hãy đăng nhập để xem lịch sử mua hàng.</p>`;
  } else if (orders.length === 0) {
    listEl.innerHTML = `<p class="text-center text-slate-400 py-8">Chưa có đơn mua nào.</p>`;
  } else {
    listEl.innerHTML = orders.map(o => `
      <div class="bg-slate-900/90 border border-slate-800 rounded-xl p-3.5 space-y-1">
        <div class="flex justify-between items-center">
          <span class="font-bold text-lime-400">${o.id} - ${o.productName}</span>
          <span class="text-xs text-amber-400 font-bold">${o.price}</span>
        </div>
        <p class="text-xs text-amber-300 font-mono bg-slate-950 px-2.5 py-1.5 rounded-lg border border-slate-800">${o.accInfo}</p>
        <p class="text-[11px] text-slate-500">${o.customer} (${o.role}) • ${o.time}</p>
      </div>
    `).join("");
  }
  openModal("history-modal");
}

function clearHistory() {
  orders = [];
  updateUI();
  openHistoryModal();
}

refreshAllData();