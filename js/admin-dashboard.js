(function () {
  "use strict";
  const content = document.getElementById("admin-content");
  const login = document.getElementById("admin-login");
  const message = document.getElementById("admin-message");
  const resendVerification = document.getElementById("admin-resend-verification");
  const currency = new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP" });
  let api;
  let cachedOrders = [];

  function localDate(date) {
    const value = new Date(date);
    return [value.getFullYear(), String(value.getMonth() + 1).padStart(2, "0"), String(value.getDate()).padStart(2, "0")].join("-");
  }

  resendVerification.addEventListener("click", async () => {
    resendVerification.disabled = true;
    try {
      await api.sendVerificationEmail();
      document.getElementById("admin-login-message").textContent =
        "A fresh verification email was requested for order@intern7zsa.net. Open the newest message, then sign out and back in.";
    } catch (error) {
      document.getElementById("admin-login-message").textContent =
        error.message || "Could not send the verification email.";
    } finally {
      resendVerification.disabled = false;
    }
  });

  function appendRow(body, values) {
    const row = document.createElement("tr");
    values.forEach((value) => {
      const cell = document.createElement("td");
      if (value instanceof Node) cell.appendChild(value);
      else cell.textContent = String(value ?? "");
      row.appendChild(cell);
    });
    body.appendChild(row);
  }

  function statusSelector(order) {
    const select = document.createElement("select");
    select.setAttribute("aria-label", "Order " + order.dbOrderId + " status");
    ["pending", "processing", "completed", "cancelled"].forEach((status) => {
      const option = document.createElement("option");
      option.value = status;
      option.textContent = status;
      option.selected = status === order.orderStatus;
      select.appendChild(option);
    });
    select.addEventListener("change", async () => {
      select.disabled = true;
      try {
        await api.updateOrderStatus(order.id, select.value);
        message.textContent = "Order #" + order.dbOrderId + " status updated.";
        await loadOverview();
      } catch (error) {
        message.textContent = error.message || "Could not update order status.";
        select.disabled = false;
      }
    });
    return select;
  }

  function inRange(order, from, to) {
    const date = localDate(order.date);
    return date >= from && date <= to;
  }

  async function loadOverview() {
    const from = document.getElementById("admin-date-from").value;
    const to = document.getElementById("admin-date-to").value;
    cachedOrders = await api.listOrders(true);
    const orders = cachedOrders.filter((order) => inRange(order, from, to));
    const sales = orders.filter((order) => order.orderStatus !== "cancelled");
    document.getElementById("admin-order-count").textContent = orders.length.toLocaleString("en-PH");
    document.getElementById("admin-sales-total").textContent = currency.format(sales.reduce((sum, order) => sum + order.total, 0));
    document.getElementById("admin-paid-total").textContent = currency.format(sales.filter((order) => order.paymentStatus === "paid").reduce((sum, order) => sum + order.total, 0));
    document.getElementById("admin-customer-count").textContent = (await api.listCustomers()).length.toLocaleString("en-PH");
    document.getElementById("admin-overview-order-range").textContent = from + " to " + to;
    document.getElementById("admin-order-range").textContent = from + " to " + to;
    renderOrders(orders, "admin-overview-orders-body", true);
    renderOrders(orders, "admin-orders-body", false);
  }

  function preparePrintReport(orders) {
    const sales = orders.filter((order) => order.orderStatus !== "cancelled");
    const printBody = document.getElementById("admin-print-orders-body");
    printBody.replaceChildren();
    orders.forEach((order) => {
      appendRow(printBody, [
        "#" + order.dbOrderId,
        order.name + " · " + order.email,
        new Date(order.date).toLocaleString("en-PH"),
        order.paymentStatus + " (" + String(order.method || "").toUpperCase() + ")",
        order.orderStatus,
        currency.format(order.total)
      ]);
    });
    document.getElementById("admin-print-range").textContent = "All dates · " + orders.length.toLocaleString("en-PH") + " orders";
    document.getElementById("admin-print-order-count").textContent = orders.length.toLocaleString("en-PH");
    document.getElementById("admin-print-sales-total").textContent =
      currency.format(sales.reduce((sum, order) => sum + order.total, 0));
    document.getElementById("admin-print-paid-total").textContent =
      currency.format(sales.filter((order) => order.paymentStatus === "paid").reduce((sum, order) => sum + order.total, 0));
  }

  function renderOrders(orders, bodyId, overview) {
    const body = document.getElementById(bodyId);
    body.replaceChildren();
    orders.slice(0, 250).forEach((order) => {
      const values = overview
        ? ["#" + order.dbOrderId, order.name, new Date(order.date).toLocaleString("en-PH"), order.paymentStatus + " (" + order.method.toUpperCase() + ")", currency.format(order.total), statusSelector(order)]
        : ["#" + order.dbOrderId, order.name + " · " + order.email, new Date(order.date).toLocaleString("en-PH"), order.paymentStatus + " (" + order.method.toUpperCase() + ")", currency.format(order.total), statusSelector(order)];
      appendRow(body, values);
    });
    const emptyId = overview ? "admin-overview-orders-empty" : "admin-orders-empty";
    document.getElementById(emptyId).hidden = orders.length !== 0;
    const limitId = overview ? "admin-overview-order-limit" : "admin-order-limit";
    document.getElementById(limitId).hidden = orders.length < 250;
  }

  async function renderProducts() {
    const body = document.getElementById("admin-products-body");
    const products = await api.listProducts();
    body.replaceChildren();
    products.forEach((product) => {
      const image = document.createElement("span");
      image.textContent = product.image && product.image.startsWith("data:") ? "Uploaded image" : (product.image || "—");
      appendRow(body, [product.name, product.category, currency.format(product.price), product.status || "—", image]);
    });
    document.getElementById("admin-products-empty").hidden = products.length !== 0;
  }

  async function renderCustomers(queryText) {
    const body = document.getElementById("admin-customers-body");
    const [customers, orders] = await Promise.all([api.listCustomers(), api.listOrders(true)]);
    const needle = (queryText || "").trim().toLowerCase();
    const visible = customers.filter((user) => !needle || user.name.toLowerCase().includes(needle) || user.email.toLowerCase().includes(needle));
    body.replaceChildren();
    visible.slice(0, 200).forEach((user) => {
      const userOrders = orders.filter((order) => order.userId === user.id);
      const sales = userOrders.filter((order) => order.orderStatus !== "cancelled");
      const lastOrder = userOrders.length ? new Date(userOrders[0].date).toLocaleDateString("en-PH") : "—";
      const created = user.createdAt && typeof user.createdAt.toDate === "function"
        ? user.createdAt.toDate()
        : new Date(user.createdAt || Date.now());
      appendRow(body, [user.name, user.email, created.toLocaleDateString("en-PH"), userOrders.length.toLocaleString("en-PH"), currency.format(sales.reduce((sum, order) => sum + order.total, 0)), lastOrder]);
    });
    document.getElementById("admin-customers-empty").hidden = visible.length !== 0;
    document.getElementById("admin-customer-limit").hidden = visible.length <= 200;
  }

  function compressImage(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("Could not read the selected product image."));
      reader.onload = () => {
        const image = new Image();
        image.onerror = () => reject(new Error("The selected file is not a supported image."));
        image.onload = () => {
          const scale = Math.min(1, 1000 / Math.max(image.width, image.height));
          const canvas = document.createElement("canvas");
          canvas.width = Math.round(image.width * scale);
          canvas.height = Math.round(image.height * scale);
          canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
          let quality = 0.8;
          let data = canvas.toDataURL("image/jpeg", quality);
          while (data.length > 650000 && quality > 0.3) {
            quality -= 0.1;
            data = canvas.toDataURL("image/jpeg", quality);
          }
          if (data.length > 650000) reject(new Error("Image is too large after compression. Choose a smaller image."));
          else resolve(data);
        };
        image.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  document.querySelectorAll("[data-admin-nav]").forEach((button) => {
    button.addEventListener("click", () => {
      document.querySelectorAll("[data-admin-nav]").forEach((item) => item.classList.toggle("active", item === button));
      document.querySelectorAll("[data-admin-panel]").forEach((panel) => panel.classList.toggle("active", panel.dataset.adminPanel === button.dataset.adminNav));
      document.getElementById("admin-page-title").textContent = button.textContent.trim();
    });
  });
  document.getElementById("admin-filter").addEventListener("submit", (event) => {
    event.preventDefault();
    loadOverview().catch((error) => { message.textContent = error.message || "Could not load orders."; });
  });
  document.getElementById("admin-export").addEventListener("click", () => {
    preparePrintReport(cachedOrders);
    document.body.classList.add("admin-printing");
    window.print();
  });
  window.addEventListener("afterprint", () => document.body.classList.remove("admin-printing"));
  document.getElementById("customer-search").addEventListener("submit", (event) => {
    event.preventDefault();
    renderCustomers(document.getElementById("customer-query").value).catch((error) => { message.textContent = error.message || "Could not search customers."; });
  });
  document.getElementById("add-product-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = document.getElementById("add-product-button");
    button.disabled = true;
    try {
      const image = document.getElementById("product-image-file").files[0];
      if (!image) throw new Error("Choose a product image.");
      const product = {
        name: document.getElementById("product-name").value.trim(),
        price: Number(document.getElementById("product-price").value),
        category: document.getElementById("product-category").value,
        status: document.getElementById("product-status").value,
        description: document.getElementById("product-description").value.trim(),
        image: await compressImage(image)
      };
      await api.saveProduct(product);
      event.target.reset();
      await renderProducts();
      message.textContent = "Product added to the shared catalog.";
    } catch (error) {
      message.textContent = error.message || "Could not add product.";
    } finally {
      button.disabled = false;
    }
  });

  const today = new Date();
  document.getElementById("admin-date-from").value = localDate(new Date(today.getFullYear(), today.getMonth(), 1));
  document.getElementById("admin-date-to").value = localDate(today);
  function onReady(callback) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", callback, { once: true });
    else callback();
  }

  onReady(() => {
    api = window.shopFirebase;
    if (!api) {
      login.hidden = false;
      document.getElementById("admin-login-message").textContent = "Firebase did not initialize. Check your Firebase project configuration.";
      return;
    }
    api.onAuthStateChanged(async (user) => {
      if (!user || !api.isAdmin(user)) {
        content.hidden = true;
        login.hidden = false;
        document.getElementById("admin-login-message").textContent = "Sign in with the verified administrator account to continue.";
        return;
      }
      try {
        user = await api.refreshCurrentUser();
      } catch (error) {
        content.hidden = true;
        login.hidden = false;
        document.getElementById("admin-login-message").textContent =
          "Could not refresh your Firebase sign-in. Reload this page and try again: " +
          (error.message || "Firebase user refresh failed.");
        return;
      }
      if (!user.emailVerified) {
        content.hidden = true;
        login.hidden = false;
        resendVerification.hidden = false;
        document.getElementById("admin-login-message").textContent = "Firebase still reports this email as unverified. Confirm the verification link was opened for order@intern7zsa.net, then sign out and sign in again. You can resend the verification email from Account.";
        return;
      }
      login.hidden = true;
      resendVerification.hidden = true;
      content.hidden = false;
      try {
        await Promise.all([loadOverview(), renderProducts(), renderCustomers("")]);
      } catch (error) {
        message.textContent = error.message || "Could not load admin data. Check Firestore setup and rules.";
      }
    });
  });
})();
