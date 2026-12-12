const dns = require("node:dns");
dns.setServers(["8.8.8.8", "1.1.1.1"]);
require("dotenv").config();
const path = require("path");
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const { Product, User, Order, Deposit } = require("./models");

const app = express();
const ADMIN_ACCOUNTS = ["admin", "shopdino"];

app.use(cors());
app.use(express.json({ limit: "15mb" }));
app.use(express.static(path.join(__dirname, "..")));

function isAdminName(name) {
  return ADMIN_ACCOUNTS.includes((name || "").trim().toLowerCase());
}

function formatMoney(num) {
  return Number(num || 0).toLocaleString("vi-VN") + "đ";
}

function nowText() {
  return new Date().toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });
}

function escapeRegex(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normalizeTransferContent(raw) {
  return String(raw || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .replace(/\s+/g, " ")
    .trim();
}

function verifySepayAuth(req) {
  const expectedKey = (process.env.SEPAY_API_KEY || "").trim();
  if (!expectedKey) return true;
  const authHeader = String(req.headers.authorization || "");
  const token = authHeader.replace(/^Bearer\s+/i, "").replace(/^Apikey\s+/i, "").trim();
  const xKey = String(req.headers["x-api-key"] || "").trim();
  return token === expectedKey || xKey === expectedKey;
}

// Kiểm tra sức khỏe server
app.get("/api/health", (req, res) => {
  res.json({ ok: true, dbState: mongoose.connection.readyState });
});

// Lấy danh sách sản phẩm đang còn bán (ẩn tk/mk nếu không phải admin)
app.get("/api/products", async (req, res) => {
  try {
    const { category, game, username } = req.query;
    const filter = { status: "available" };
    if (category) filter.category = category;
    if (game && game !== "Tất cả") filter.game = game;

    const items = await Product.find(filter).sort({ createdAt: -1 }).lean();
    const admin = isAdminName(username);

    const safeItems = items.map(item => {
      const base = { ...item, id: String(item._id) };
      if (!admin) {
        delete base.tk;
        delete base.mk;
      }
      return base;
    });

    res.json(safeItems);
  } catch (err) {
    res.status(500).json({ message: "Lỗi tải sản phẩm", error: err.message });
  }
});

// Thêm sản phẩm (Admin)
app.post("/api/products", async (req, res) => {
  try {
    const { adminUsername, ...data } = req.body;
    if (!isAdminName(adminUsername)) {
      return res.status(403).json({ message: "Chỉ Admin mới được thêm sản phẩm." });
    }
    const created = await Product.create({ ...data, status: "available" });
    res.status(201).json({ ...created.toObject(), id: String(created._id) });
  } catch (err) {
    res.status(400).json({ message: "Lỗi thêm sản phẩm", error: err.message });
  }
});

// Sửa sản phẩm (Admin)
app.put("/api/products/:id", async (req, res) => {
  try {
    const { adminUsername, ...data } = req.body;
    if (!isAdminName(adminUsername)) {
      return res.status(403).json({ message: "Chỉ Admin mới được sửa sản phẩm." });
    }
    const updated = await Product.findByIdAndUpdate(req.params.id, data, { new: true }).lean();
    if (!updated) return res.status(404).json({ message: "Không tìm thấy sản phẩm." });
    res.json({ ...updated, id: String(updated._id) });
  } catch (err) {
    res.status(400).json({ message: "Lỗi cập nhật sản phẩm", error: err.message });
  }
});

// Xóa sản phẩm (Admin)
app.delete("/api/products/:id", async (req, res) => {
  try {
    const { adminUsername } = req.query;
    if (!isAdminName(adminUsername)) {
      return res.status(403).json({ message: "Chỉ Admin mới được xóa sản phẩm." });
    }
    const deleted = await Product.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Không tìm thấy sản phẩm." });
    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({ message: "Lỗi xóa sản phẩm", error: err.message });
  }
});

// Đăng ký tài khoản
app.post("/api/auth/register", async (req, res) => {
  try {
    const username = (req.body.username || "").trim();
    const password = req.body.password || "";
    if (username.length < 3 || password.length < 4) {
      return res.status(400).json({ message: "Tên đăng nhập tối thiểu 3 ký tự, mật khẩu tối thiểu 4 ký tự." });
    }
    const existed = await User.findOne({ username: new RegExp(`^${escapeRegex(username)}$`, "i") });
    if (existed) {
      return res.status(409).json({ message: "Tên đăng nhập đã tồn tại." });
    }
    const user = await User.create({
      username,
      password,
      balance: 0,
      role: isAdminName(username) ? "admin" : "user"
    });
    res.status(201).json({ username: user.username, balance: user.balance, role: user.role });
  } catch (err) {
    res.status(500).json({ message: "Lỗi đăng ký", error: err.message });
  }
});

// Đăng nhập
app.post("/api/auth/login", async (req, res) => {
  try {
    const username = (req.body.username || "").trim();
    const password = req.body.password || "";
    const user = await User.findOne({
      username: new RegExp(`^${escapeRegex(username)}$`, "i"),
      password
    });
    if (!user) {
      return res.status(401).json({ message: "Sai tên đăng nhập hoặc mật khẩu." });
    }
    res.json({
      username: user.username,
      balance: user.balance,
      role: isAdminName(user.username) ? "admin" : user.role
    });
  } catch (err) {
    res.status(500).json({ message: "Lỗi đăng nhập", error: err.message });
  }
});

// Lấy thông tin user mới nhất (số dư)
app.get("/api/users/:username", async (req, res) => {
  try {
    const user = await User.findOne({
      username: new RegExp(`^${escapeRegex(req.params.username.trim())}$`, "i")
    }).lean();
    if (!user) return res.status(404).json({ message: "Không tìm thấy người dùng." });
    res.json({ username: user.username, balance: user.balance });
  } catch (err) {
    res.status(500).json({ message: "Lỗi tải thông tin ví", error: err.message });
  }
});

// Mua acc an toàn
app.post("/api/orders/buy", async (req, res) => {
  try {
    const { productId, username } = req.body;
    const customerName = (username || "").trim();
    if (!customerName) {
      return res.status(401).json({ message: "Vui lòng đăng nhập trước khi mua acc." });
    }

    const product = await Product.findOne({ _id: productId, status: "available" });
    if (!product) {
      return res.status(404).json({ message: "Acc không tồn tại hoặc đã có người mua." });
    }

    const updatedUser = await User.findOneAndUpdate(
      { username: new RegExp(`^${escapeRegex(customerName)}$`, "i"), balance: { $gte: product.price } },
      { $inc: { balance: -product.price } },
      { new: true }
    );
    if (!updatedUser) {
      return res.status(400).json({ message: "Số dư ví không đủ! Hãy bấm 'Nạp Tiền'." });
    }

    const soldProduct = await Product.findOneAndUpdate(
      { _id: product._id, status: "available" },
      { $set: { status: "sold", soldTo: updatedUser.username } },
      { new: true }
    );
    if (!soldProduct) {
      await User.updateOne({ _id: updatedUser._id }, { $inc: { balance: product.price } });
      return res.status(409).json({ message: "Acc vừa được người khác mua xong!" });
    }

    const order = await Order.create({
      orderCode: "#" + soldProduct.code,
      customer: updatedUser.username,
      role: isAdminName(updatedUser.username) ? "Admin" : "Khách hàng",
      productName: `[${soldProduct.category} • ${soldProduct.game}] ${soldProduct.name}`,
      price: formatMoney(soldProduct.price),
      priceValue: soldProduct.price,
      accInfo: `TK: ${soldProduct.tk} | MK: ${soldProduct.mk} | UID: ${soldProduct.uid} | Server: ${soldProduct.server}`,
      time: nowText()
    });

    res.json({
      balance: updatedUser.balance,
      order: {
        id: order.orderCode,
        customer: order.customer,
        role: order.role,
        productName: order.productName,
        price: order.price,
        accInfo: order.accInfo,
        time: order.time
      },
      acc: {
        code: soldProduct.code,
        tk: soldProduct.tk,
        mk: soldProduct.mk,
        uid: soldProduct.uid,
        server: soldProduct.server
      }
    });
  } catch (err) {
    res.status(500).json({ message: "Lỗi xử lý đơn hàng", error: err.message });
  }
});

// Lấy lịch sử mua theo tài khoản
app.get("/api/orders", async (req, res) => {
  try {
    const { username } = req.query;
    if (!username) return res.json([]);
    const list = await Order.find({
      customer: new RegExp(`^${escapeRegex(String(username).trim())}$`, "i")
    })
      .sort({ createdAt: -1 })
      .lean();
    res.json(
      list.map(o => ({
        id: o.orderCode,
        customer: o.customer,
        role: o.role,
        productName: o.productName,
        price: o.price,
        accInfo: o.accInfo,
        time: o.time
      }))
    );
  } catch (err) {
    res.status(500).json({ message: "Lỗi tải lịch sử mua", error: err.message });
  }
});

// Webhook SePay tự động cộng tiền theo cú pháp DINOSHOP <username> (chịu được chữ chèn thêm từ ngân hàng)
app.post("/api/sepay/webhook", async (req, res) => {
  try {
    if (!verifySepayAuth(req)) {
      return res.status(401).json({ success: false, message: "Unauthorized webhook" });
    }

    const body = req.body || {};
    if (body.transferType && String(body.transferType).toLowerCase() !== "in") {
      return res.json({ success: true, ignored: true });
    }

    const amount = Math.floor(Number(body.transferAmount ?? body.amount ?? 0));
    if (amount <= 0) {
      return res.status(400).json({ success: false, message: "Số tiền nạp không hợp lệ" });
    }

    const txCode = String(body.code || body.referenceCode || body.id || Date.now()).trim();
    const existed = await Deposit.findOne({ code: txCode });
    if (existed) {
      return res.json({ success: true, duplicated: true, code: txCode });
    }

    const rawContent = String(body.content || body.description || "").trim();
    const normalizedContent = normalizeTransferContent(rawContent);
    const match = normalizedContent.match(/DINOSHOP[\s_-]*([a-zA-Z0-9_.-]+)/i);

    if (!match) {
      return res.status(200).json({
        success: false,
        message: "Thiếu cú pháp DINOSHOP <username> trong nội dung chuyển khoản",
        content: rawContent
      });
    }

    const targetUsername = match[1].trim();
    const user = await User.findOneAndUpdate(
      { username: new RegExp(`^${escapeRegex(targetUsername)}$`, "i") },
      { $inc: { balance: amount } },
      { new: true }
    );
    if (!user) {
      return res.status(200).json({
        success: false,
        message: `Không tìm thấy tài khoản: ${targetUsername}`
      });
    }

    await Deposit.create({
      code: txCode,
      user: user.username,
      role: isAdminName(user.username) ? "Admin" : "Khách hàng",
      memo: rawContent || normalizedContent,
      amount,
      amountText: "+" + formatMoney(amount),
      time: nowText()
    });

    res.json({
      success: true,
      username: user.username,
      balance: user.balance
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "Lỗi xử lý webhook SePay", error: err.message });
  }
});

// Lấy lịch sử nạp tiền theo tài khoản
app.get("/api/deposits", async (req, res) => {
  try {
    const { username } = req.query;
    if (!username) return res.json([]);
    const list = await Deposit.find({
      user: new RegExp(`^${escapeRegex(String(username).trim())}$`, "i")
    })
      .sort({ createdAt: -1 })
      .lean();
    res.json(
      list.map(d => ({
        code: d.code,
        user: d.user,
        role: d.role,
        memo: d.memo,
        amount: d.amount,
        amountText: d.amountText,
        time: d.time
      }))
    );
  } catch (err) {
    res.status(500).json({ message: "Lỗi tải lịch sử nạp tiền", error: err.message });
  }
});

// Test cộng tiền ví (chỉ Admin dùng khi test)
app.post("/api/deposits/test", async (req, res) => {
  try {
    const { username, amount, code, memo } = req.body;
    const numAmount = Math.floor(Number(amount) || 0);
    if (!username) return res.status(401).json({ message: "Vui lòng đăng nhập để nạp tiền." });
    if (!isAdminName(username)) {
      return res.status(403).json({ message: "Chỉ Admin mới được dùng chức năng nạp test." });
    }
    if (numAmount <= 0) return res.status(400).json({ message: "Số tiền nạp không hợp lệ." });

    const user = await User.findOneAndUpdate(
      { username: new RegExp(`^${escapeRegex(username.trim())}$`, "i") },
      { $inc: { balance: numAmount } },
      { new: true }
    );
    if (!user) return res.status(404).json({ message: "Không tìm thấy người dùng." });

    await Deposit.create({
      code: code || String(Date.now()),
      user: user.username,
      role: isAdminName(user.username) ? "Admin" : "Khách hàng",
      memo: memo || "",
      amount: numAmount,
      amountText: formatMoney(numAmount),
      time: nowText()
    });

    res.json({ balance: user.balance });
  } catch (err) {
    res.status(500).json({ message: "Lỗi nạp tiền", error: err.message });
  }
});

// Reset số dư về 0 (chỉ Admin)
app.post("/api/wallet/reset", async (req, res) => {
  try {
    const { username } = req.body;
    if (!username) return res.status(401).json({ message: "Vui lòng đăng nhập." });
    if (!isAdminName(username)) {
      return res.status(403).json({ message: "Chỉ Admin mới có quyền reset số dư." });
    }
    const user = await User.findOneAndUpdate(
      { username: new RegExp(`^${escapeRegex(username.trim())}$`, "i") },
      { $set: { balance: 0 } },
      { new: true }
    );
    res.json({ balance: user ? user.balance : 0 });
  } catch (err) {
    res.status(500).json({ message: "Lỗi reset số dư", error: err.message });
  }
});

mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => {
    console.log("Đã kết nối MongoDB Atlas thành công!");
    const port = process.env.PORT || 3000;
    app.listen(port, () => console.log(`Server chạy tại http://localhost:${port}`));
  })
  .catch(err => {
    console.error("Kết nối MongoDB thất bại:", err.message);
    process.exit(1);
  });