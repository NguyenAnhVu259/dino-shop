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

const defaultProducts = [
  {
    id: "p1",
    category: "Shop Acc",
    game: "Genshin Impact",
    code: "101",
    name: "Acc Genshin Main Nam #01",
    price: 250000,
    image: "images/logogenshin.png",
    ar: "AR 55",
    chars: "18",
    weapons: "12",
    tk: "dino_gi01",
    mk: "dino12345",
    uid: "800112233",
    server: "Asia"
  },
  {
    id: "p2",
    category: "Shop Acc",
    game: "Honkai: Star Rail",
    code: "201",
    name: "Acc HSR Starter 5* #01",
    price: 220000,
    image: "images/logohonkai.png",
    ar: "TL 50",
    chars: "14",
    weapons: "8",
    tk: "dino_hsr01",
    mk: "dino12345",
    uid: "801223344",
    server: "Asia"
  },
  {
    id: "p3",
    category: "Shop Acc",
    game: "Wuthering Waves",
    code: "301",
    name: "Acc WuWa Union Lv.30 #01",
    price: 240000,
    image: "images/logowuwa.png",
    ar: "UL 30",
    chars: "11",
    weapons: "9",
    tk: "dino_wuwa01",
    mk: "dino12345",
    uid: "900112233",
    server: "SEA"
  },
  { id: "p4", category: "Reroll", game: "Genshin Impact", code: "102", name: "Acc Reroll 100 Roll #01", price: 200000, primogems: "~16.000", pink: 20, blue: 40, tk: "dino_rr_gi01", mk: "dino12345", uid: "800445566", server: "Asia" },
  { id: "p5", category: "Reroll", game: "Honkai: Star Rail", code: "202", name: "Acc Reroll HSR 100 Vé #01", price: 180000, primogems: "~14.000", pink: 24, blue: 35, tk: "dino_rr_hsr01", mk: "dino12345", uid: "801556677", server: "Asia" },
  { id: "p6", category: "Reroll", game: "Wuthering Waves", code: "302", name: "Acc Reroll WuWa 90 Pull #01", price: 190000, primogems: "~11.000", pink: 20, blue: 30, tk: "dino_rr_wuwa01", mk: "dino12345", uid: "900445566", server: "SEA" }
];

let activeCategory = "Shop Acc";
let activeGame = "Genshin Impact";
let currentFormImageData = "";

let products = (JSON.parse(localStorage.getItem("dino_100roll_products")) || defaultProducts).map(p => ({
  ...p,
  category: p.category || "Reroll",
  game: p.game || "Genshin Impact"
}));
let balance = Number(localStorage.getItem("dino_balance")) || 0;
let orders = JSON.parse(localStorage.getItem("dino_orders")) || [];
let users = JSON.parse(localStorage.getItem("dino_users")) || [];
let currentUser = localStorage.getItem("dino_current_user") || "";
let rememberedUser = localStorage.getItem("dino_remembered_user") || "";
let editingProductId = null;

function isAdminUser() {
  return ADMIN_ACCOUNTS.includes((currentUser || "").trim().toLowerCase());
}

function getUserRoleLabel() {
  if (!currentUser) return "Khách";
  return isAdminUser() ? "Admin" : "Khách hàng";
}

function formatMoney(num) {
  return Number(num).toLocaleString("vi-VN") + "đ";
}

function formatNumber(num) {
  return Number(num).toLocaleString("vi-VN");
}

function isModalOpen(id) {
  const el = document.getElementById(id);
  return el && !el.classList.contains("hidden");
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

  grid.innerHTML = filtered.map(item => {
    const imgSrc = item.image || getGameLogo(item.game);
    return `
      <div class="bg-[#151f28] border border-slate-700 hover:border-lime-400/60 rounded-2xl p-3.5 sm:p-4 flex flex-col justify-between space-y-3">
        <div class="space-y-2.5">
          <div class="flex items-center justify-between gap-2">
            <span class="text-[11px] font-bold bg-lime-500/20 text-lime-400 px-2 py-0.5 rounded">Mã số: ${item.code}</span>
            <span class="text-[11px] font-bold text-sky-400 bg-sky-500/10 border border-sky-500/30 px-2 py-0.5 rounded">${item.server || "Asia"}</span>
          </div>

          ${isShopAcc ? `
            <div onclick="openImageLightbox('${item.id}')" title="Bấm để phóng to ảnh"
              class="relative rounded-xl overflow-hidden border border-slate-800 hover:border-lime-400/70 bg-slate-950 aspect-video cursor-zoom-in group">
              <img src="${imgSrc}" alt="${item.name}" loading="lazy" decoding="async" class="w-full h-full object-cover group-hover:scale-105 transition duration-200" />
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
          <div class="grid grid-cols-2 gap-1.5">
            <button onclick="buyProduct('${item.id}')"
              class="bg-lime-500 hover:bg-lime-400 text-slate-950 font-extrabold text-xs py-2 sm:py-2.5 rounded-xl transition cursor-pointer">
              Mua Ngay
            </button>
            <button onclick="openAccDetail('${item.id}')"
              class="bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 border border-sky-500/40 font-extrabold text-xs py-2 sm:py-2.5 rounded-xl transition cursor-pointer">
              <i class="fa-solid fa-eye mr-1"></i> Xem Thông Tin
            </button>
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

function openImageLightbox(prodId) {
  const item = products.find(p => p.id === prodId);
  if (!item) return;

  document.getElementById("lightbox-code").innerText = "Mã số: " + item.code;
  document.getElementById("lightbox-title").innerText = item.name;
  document.getElementById("lightbox-image").src = item.image || getGameLogo(item.game);
  document.getElementById("lightbox-image").alt = item.name;
  openModal("image-lightbox-modal");
}

function handleLightboxBackdropClick(e) {
  if (e.target && e.target.id === "image-lightbox-modal") {
    closeModal("image-lightbox-modal");
  }
}

document.addEventListener("keydown", e => {
  if (e.key === "Escape") {
    const lightbox = document.getElementById("image-lightbox-modal");
    if (lightbox && !lightbox.classList.contains("hidden")) {
      closeModal("image-lightbox-modal");
    }
  }
});

function updateUI() {
  renderAuthArea();
  renderGameCardsForCategory("shop-acc-games-grid", "Shop Acc");
  renderGameCardsForCategory("reroll-games-grid", "Reroll");
  if (isModalOpen("roll100-modal")) {
    renderProducts(activeCategory, activeGame);
  }
  document.getElementById("order-count").innerText = orders.length;
  try {
    localStorage.setItem("dino_100roll_products", JSON.stringify(products));
    localStorage.setItem("dino_balance", balance);
    localStorage.setItem("dino_orders", JSON.stringify(orders));
    localStorage.setItem("dino_users", JSON.stringify(users));
    localStorage.setItem("dino_current_user", currentUser);
    if (rememberedUser) {
      localStorage.setItem("dino_remembered_user", rememberedUser);
    } else {
      localStorage.removeItem("dino_remembered_user");
    }
  } catch (err) {
    // Tránh treo giao diện nếu dung lượng localStorage đầy
  }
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

function updateProductImagePreview(gameName = activeGame) {
  const preview = document.getElementById("prod-image-preview");
  const urlInput = document.getElementById("prod-image-url").value.trim();
  preview.src = currentFormImageData || urlInput || getGameLogo(gameName);
}

function onProductImageUrlInput() {
  currentFormImageData = "";
  updateProductImagePreview(activeGame);
}

function handleProductImageFile(e) {
  const file = e.target.files?.[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      const maxW = 640;
      const scale = img.width > maxW ? maxW / img.width : 1;
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const compressed = canvas.toDataURL("image/jpeg", 0.72);
      currentFormImageData = compressed;
      document.getElementById("prod-image-url").value = file.name;
      document.getElementById("prod-image-preview").src = compressed;
    };
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
}

function openAccDetail(prodId) {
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
  currentFormImageData = "";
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

    const existingImg = item.image || "";
    if (existingImg.startsWith("data:image")) {
      currentFormImageData = existingImg;
      document.getElementById("prod-image-url").value = "Ảnh đã tải lên";
    } else {
      document.getElementById("prod-image-url").value = existingImg;
    }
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

    document.getElementById("prod-image-url").value = getGameLogo(activeGame);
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
  updateProductImagePreview(activeGame);
  openModal("product-form-modal");
}

function handleSaveProduct(e) {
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

  const urlVal = document.getElementById("prod-image-url").value.trim();
  const image = currentFormImageData || (urlVal && urlVal !== "Ảnh đã tải lên" ? urlVal : getGameLogo(game));
  const ar = document.getElementById("prod-ar").value.trim() || "AR 50";
  const chars = document.getElementById("prod-chars").value.trim() || "0";
  const weapons = document.getElementById("prod-weapons").value.trim() || "0";

  const primogems = document.getElementById("prod-primo").value.trim() || "~16.000";
  const pink = Math.max(0, Math.floor(Number(document.getElementById("prod-pink").value) || 0));
  const blue = Math.max(0, Math.floor(Number(document.getElementById("prod-blue").value) || 0));

  if (!code || !name || !tk || !mk || !uid) return;

  if (editingProductId) {
    const item = products.find(p => p.id === editingProductId);
    if (item) {
      item.category = category;
      item.game = game;
      item.code = code;
      item.name = name;
      item.price = price;
      item.image = image;
      item.ar = ar;
      item.chars = chars;
      item.weapons = weapons;
      item.primogems = primogems;
      item.pink = pink;
      item.blue = blue;
      item.tk = tk;
      item.mk = mk;
      item.uid = uid;
      item.server = server;
    }
  } else {
    products.push({
      id: "p_" + Date.now(),
      category,
      game,
      code,
      name,
      price,
      image,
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
    });
  }

  const catBadge = document.getElementById("modal-category-badge");
  const gameBadge = document.getElementById("modal-game-badge");
  const logoEl = document.getElementById("modal-game-logo");
  if (catBadge) catBadge.innerText = activeCategory;
  if (gameBadge) gameBadge.innerText = activeGame;
  if (logoEl) {
    logoEl.src = getGameLogo(activeGame);
    logoEl.alt = activeGame;
  }
  closeModal("product-form-modal");
  updateUI();
}

function deleteProduct(prodId) {
  if (!isAdminUser()) return;
  if (!confirm("Xóa sản phẩm này?")) return;
  products = products.filter(p => p.id !== prodId);
  updateUI();
}

function buyProduct(prodId) {
  const index = products.findIndex(p => p.id === prodId);
  if (index === -1) return;

  const item = products[index];
  if (balance < item.price) {
    alert("Số dư ví không đủ! Hãy bấm 'Nạp Tiền'.");
    return;
  }

  balance -= item.price;
  products.splice(index, 1);

  orders.unshift({
    id: "#" + item.code,
    customer: currentUser || "Khách",
    role: getUserRoleLabel(),
    productName: `[${item.category || "Reroll"} • ${item.game || "Genshin Impact"}] ${item.name}`,
    price: formatMoney(item.price),
    accInfo: `TK: ${item.tk || ""} | MK: ${item.mk || ""} | UID: ${item.uid || ""} | Server: ${item.server || "Asia"}`,
    time: new Date().toLocaleString("vi-VN")
  });

  updateUI();
  alert(`Mua thành công Mã số acc: ${item.code}\nTK: ${item.tk}\nMK: ${item.mk}\nUID: ${item.uid}\nServer: ${item.server}`);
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

function handleLogin(e) {
  e.preventDefault();
  const username = document.getElementById("login-username").value.trim();
  const password = document.getElementById("login-password").value;
  const remember = document.getElementById("remember-account").checked;
  const errEl = document.getElementById("auth-error");

  const found = users.find(u => u.username.toLowerCase() === username.toLowerCase() && u.password === password);
  if (!found) {
    errEl.innerText = "Sai tên đăng nhập hoặc mật khẩu.";
    errEl.classList.remove("hidden");
    return;
  }

  currentUser = found.username;
  rememberedUser = remember ? found.username : "";
  errEl.classList.add("hidden");
  document.getElementById("login-form").reset();
  updateUI();
  closeModal("auth-modal");
}

function handleRegister(e) {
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

  if (users.some(u => u.username.toLowerCase() === username.toLowerCase())) {
    errEl.innerText = "Tên đăng nhập đã tồn tại.";
    errEl.classList.remove("hidden");
    return;
  }

  users.push({ username, password });
  currentUser = username;
  rememberedUser = username;
  errEl.classList.add("hidden");
  document.getElementById("register-form").reset();
  updateUI();
  closeModal("auth-modal");
}

function handleLogout() {
  currentUser = "";
  updateUI();
}

let depositLogs = JSON.parse(localStorage.getItem("dino_deposit_logs")) || [];
let currentDepositCode = "";

function generateDepositCode() {
  return String(Math.floor(10000 + Math.random() * 89999));
}

function getDepositMemo() {
  const userTag = (currentUser || "KHACH")
    .replace(/[^a-zA-Z0-9]/g, "")
    .toUpperCase()
    .slice(0, 10);
  return `DINO ${userTag} ${currentDepositCode}`;
}

function updateQrPreview() {
  const amount = Math.max(0, Number(document.getElementById("deposit-amount-input").value) || 0);
  const memo = getDepositMemo();
  document.getElementById("bank-display-name").innerText = BANK_CONFIG.bankName;
  document.getElementById("bank-owner-name").innerText = BANK_CONFIG.accountName;
  document.getElementById("bank-account-number").innerText = BANK_CONFIG.accountNo;
  document.getElementById("bank-memo-text").value = memo;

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

function resetBalance() {
  if (!confirm("Đặt số dư ví hiện tại về 0đ?")) return;
  balance = 0;
  updateUI();
}

function confirmTestDeposit() {
  const amount = Math.floor(Number(document.getElementById("deposit-amount-input").value) || 0);
  if (amount <= 0) {
    alert("Vui lòng nhập hoặc chọn số tiền muốn nạp trước!");
    return;
  }

  const memo = document.getElementById("bank-memo-text").value.trim();
  balance += amount;

  depositLogs.unshift({
    code: currentDepositCode,
    user: currentUser || "Khách",
    role: getUserRoleLabel(),
    memo,
    amount: formatMoney(amount),
    time: new Date().toLocaleString("vi-VN")
  });
  localStorage.setItem("dino_deposit_logs", JSON.stringify(depositLogs));

  updateUI();
  alert(`Đã cộng +${formatMoney(amount)} cho nick "${currentUser || "Khách"}"!\nMã giao dịch: ${memo}`);
  closeModal("deposit-modal");
}

function openDepositModal() {
  currentDepositCode = generateDepositCode();
  document.getElementById("deposit-amount-input").value = "";
  updateQrPreview();
  openModal("deposit-modal");
}

function openHistoryModal() {
  const listEl = document.getElementById("history-list");
  if (orders.length === 0) {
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

updateUI();