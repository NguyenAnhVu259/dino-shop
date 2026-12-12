const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
  {
    category: { type: String, default: "Shop Acc" }, // "Shop Acc" | "Reroll"
    game: { type: String, default: "Genshin Impact" }, // "Genshin Impact" | "Honkai: Star Rail" | "Wuthering Waves"
    code: { type: String, required: true },
    name: { type: String, required: true },
    price: { type: Number, required: true, min: 0 },
    image: { type: String, default: "" },
    images: { type: [String], default: [] },
    ar: { type: String, default: "AR 50" },
    chars: { type: String, default: "0" },
    weapons: { type: String, default: "0" },
    primogems: { type: String, default: "~16.000" },
    pink: { type: Number, default: 0 },
    blue: { type: Number, default: 0 },
    tk: { type: String, required: true },
    mk: { type: String, required: true },
    uid: { type: String, required: true },
    server: { type: String, default: "Asia" },
    status: { type: String, enum: ["available", "sold"], default: "available" },
    soldTo: { type: String, default: "" }
  },
  { timestamps: true }
);

const userSchema = new mongoose.Schema(
  {
    username: { type: String, required: true, unique: true, trim: true },
    password: { type: String, required: true },
    balance: { type: Number, default: 0, min: 0 },
    role: { type: String, enum: ["user", "admin"], default: "user" }
  },
  { timestamps: true }
);

const orderSchema = new mongoose.Schema(
  {
    orderCode: { type: String, required: true },
    customer: { type: String, required: true },
    role: { type: String, default: "Khách hàng" },
    productName: { type: String, required: true },
    price: { type: String, required: true },
    priceValue: { type: Number, required: true },
    accInfo: { type: String, required: true },
    time: { type: String, required: true }
  },
  { timestamps: true }
);

const depositSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, trim: true },
    user: { type: String, required: true },
    role: { type: String, default: "Khách hàng" },
    memo: { type: String, required: true },
    amount: { type: Number, required: true },
    amountText: { type: String, required: true },
    time: { type: String, required: true }
  },
  { timestamps: true }
);

module.exports = {
  Product: mongoose.model("Product", productSchema),
  User: mongoose.model("User", userSchema),
  Order: mongoose.model("Order", orderSchema),
  Deposit: mongoose.model("Deposit", depositSchema)
};