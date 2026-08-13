console.log("JavaScript is successfully connected to the application!");

// The API gateway is reverse-proxied by nginx. Keeping one relative URL makes
// this work on a laptop, Docker Compose, and Kubernetes without code changes.
const API_BASE_URL = "/api";
const LISTINGS_KEY = "marketplaceListings";
const ROLE_KEY = "marketplaceRole";
const ACCOUNTS_KEY = "marketplaceAccounts";
const FAVORITES_KEY = "marketplaceFavorites";
const REPORTS_KEY = "marketplaceReports";
const INQUIRIES_KEY = "marketplaceInquiries";

const fallbackProducts = [
    { id: "textbook", name: "Used Textbook", price: 20, category: "Books", description: "Great condition used textbook. Ready for the next semester.", imageUrl: "textbook.svg" },
    { id: "mountain-bike", name: "Mountain Bike", price: 300, category: "Sports & Outdoors", description: "Great condition mountain bike. 21-speed, lightweight frame, and plenty of tread left.", imageUrl: "bike.jpg" },
    { id: "gaming-laptop", name: "Gaming Laptop", price: 1200, category: "Electronics", description: "High-performance gaming laptop with an upgraded cooling system.", imageUrl: "laptop.svg" }
];

function validateEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim());
}

function isLoggedIn() {
    return localStorage.getItem("loggedIn") === "true";
}

function currentRole() {
    return localStorage.getItem(ROLE_KEY) || (isLoggedIn() ? "member" : "visitor");
}

function logout() {
    ["loggedIn", "isAdmin", "authToken", "userEmail", ROLE_KEY].forEach(key => localStorage.removeItem(key));
    window.location.href = "home.html";
}

function showMessage() {
    alert("Phone Number: 123-456-7890\nEmail: info@marketplace.com");
}

function setStatus(element, message, type = "info") {
    if (!element) return;
    element.textContent = message;
    element.className = `form-status ${type}`;
}

// A development server may answer /api requests with an HTML error page such
// as "Forbidden.". Read text first so that response can never crash JSON parsing.
async function requestJson(url, options = {}) {
    const response = await fetch(url, options);
    const text = await response.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch { /* non-JSON response */ }
    return { response, data, isJson: data !== null };
}

function getStoredAccounts() {
    try {
        const accounts = JSON.parse(localStorage.getItem(ACCOUNTS_KEY) || "[]");
        return Array.isArray(accounts) ? accounts : [];
    } catch { return []; }
}

function signInLocally(email, password) {
    const accounts = getStoredAccounts();
    const account = accounts.find(item => item.email === email.toLowerCase());
    if (account && account.password !== password) throw new Error("That email already has a different password.");
    if (!account) {
        accounts.push({ email: email.toLowerCase(), password });
        localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
    }
    return { token: "local-browser-session", isAdmin: false, local: true };
}

function getFavorites() {
    try {
        const favorites = JSON.parse(localStorage.getItem(FAVORITES_KEY) || "[]");
        return Array.isArray(favorites) ? favorites : [];
    } catch { return []; }
}

function saveFavorites(favorites) {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
}

function getReports() {
    try {
        const reports = JSON.parse(localStorage.getItem(REPORTS_KEY) || "[]");
        return Array.isArray(reports) ? reports : [];
    } catch { return []; }
}

function saveReports(reports) {
    localStorage.setItem(REPORTS_KEY, JSON.stringify(reports));
}

function getInquiries() {
    try {
        const inquiries = JSON.parse(localStorage.getItem(INQUIRIES_KEY) || "[]");
        return Array.isArray(inquiries) ? inquiries : [];
    } catch { return []; }
}

function saveInquiries(inquiries) {
    localStorage.setItem(INQUIRIES_KEY, JSON.stringify(inquiries));
}

function getUserListings() {
    try {
        const listings = JSON.parse(localStorage.getItem(LISTINGS_KEY) || "[]");
        return Array.isArray(listings) ? listings : [];
    } catch {
        return [];
    }
}

function saveUserListings(listings) {
    localStorage.setItem(LISTINGS_KEY, JSON.stringify(listings));
}

async function getCatalogProducts() {
    try {
        const { response, data, isJson } = await requestJson(`${API_BASE_URL}/products`);
        if (!response.ok || !isJson || !Array.isArray(data)) throw new Error("Catalog service unavailable");
        return data;
    } catch (error) {
        console.warn("Using local catalogue fallback:", error.message);
        return fallbackProducts;
    }
}

function formatPrice(price) {
    return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(Number(price));
}

function productCard(product) {
    const card = document.createElement("article");
    card.className = "product-card";
    const title = document.createElement("h3");
    title.textContent = product.name;
    const price = document.createElement("p");
    price.textContent = `Price: ${formatPrice(product.price)}`;
    const category = document.createElement("p");
    category.className = "product-category-label";
    category.textContent = product.category;
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = "View Details";
    button.addEventListener("click", () => {
        window.location.href = `detail.html?product=${encodeURIComponent(product.id)}`;
    });
    const favorite = document.createElement("button");
    favorite.type = "button";
    favorite.className = "secondary-button";
    const updateFavoriteLabel = () => { favorite.textContent = getFavorites().includes(product.id) ? "Saved" : "Save favorite"; };
    updateFavoriteLabel();
    favorite.addEventListener("click", () => {
        const favorites = getFavorites();
        saveFavorites(favorites.includes(product.id) ? favorites.filter(id => id !== product.id) : [...favorites, product.id]);
        updateFavoriteLabel();
    });
    card.append(title, price, category, button, favorite);
    return card;
}

async function renderCatalogue() {
    const grid = document.querySelector("[data-product-grid]");
    if (!grid) return;
    const catalog = await getCatalogProducts();
    const pageIsHome = document.body.dataset.page === "home";
    const products = pageIsHome ? catalog.slice(0, 3) : [...catalog, ...getUserListings()];
    const search = document.getElementById("product-search")?.value.trim().toLowerCase() || "";
    const category = document.getElementById("category-filter")?.value || "";
    const filtered = products.filter(product =>
        (!search || `${product.name} ${product.description}`.toLowerCase().includes(search)) &&
        (!category || product.category === category)
    );
    grid.replaceChildren(...filtered.map(productCard));
    const resultCount = document.getElementById("result-count");
    if (resultCount) resultCount.textContent = `${filtered.length} listing${filtered.length === 1 ? "" : "s"} found`;
}

async function loadProductDetailsPage() {
    const nameElement = document.getElementById("product-name");
    if (!nameElement) return;
    const productId = new URLSearchParams(window.location.search).get("product") || "mountain-bike";
    let product = getUserListings().find(item => item.id === productId);
    if (!product) {
        try {
            const { response, data, isJson } = await requestJson(`${API_BASE_URL}/products/${encodeURIComponent(productId)}`);
            if (response.ok && isJson) product = data;
        } catch (error) {
            console.warn("Product service unavailable:", error.message);
        }
    }
    product ||= fallbackProducts.find(item => item.id === productId) || fallbackProducts[1];
    nameElement.textContent = product.name;
    document.getElementById("product-price").textContent = `Price: ${formatPrice(product.price)}`;
    document.getElementById("product-category").textContent = `Category: ${product.category}`;
    document.getElementById("product-description").textContent = product.description;
    const image = document.getElementById("product-image");
    if (image) {
        image.src = product.imageUrl || "listing-placeholder.svg";
        image.alt = product.name;
        image.onerror = () => { image.hidden = true; };
    }
}

async function checkProductStock() {
    const productId = new URLSearchParams(window.location.search).get("product") || "mountain-bike";
    try {
        const { response, data, isJson } = await requestJson(`${API_BASE_URL}/products/${encodeURIComponent(productId)}/stock`);
        alert(response.ok && isJson && data.stockQuantity > 0 ? "Success! This item is available." : "Sorry, this item is out of stock.");
    } catch {
        alert("Stock could not be checked right now. Please try again later.");
    }
}

async function handleLogin(event) {
    event.preventDefault();
    const email = document.getElementById("reg-email").value.trim();
    const password = document.getElementById("reg-password").value;
    const status = document.getElementById("register-status");
    if (!validateEmail(email)) return setStatus(status, "Enter a valid email address.", "error");
    if (password.length < 6) return setStatus(status, "Password must be at least 6 characters.", "error");
    try {
        // Docker uses the API service; Live Server uses the browser-only
        // localStorage fallback, so either course workflow works.
        let result;
        try {
            let apiResult = await requestJson(`${API_BASE_URL}/auth/login`, {
                method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password })
            });
            if (apiResult.response.status === 401 && apiResult.isJson) {
                apiResult = await requestJson(`${API_BASE_URL}/auth/register`, {
                    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password })
                });
            }
            result = apiResult.response.ok && apiResult.isJson ? apiResult.data : signInLocally(email, password);
        } catch {
            result = signInLocally(email, password);
        }
        if (!result) throw new Error("Login failed. Please check your credentials and try again.");
        localStorage.setItem("loggedIn", "true");
        localStorage.setItem("authToken", result.token);
        localStorage.setItem(ROLE_KEY, result.isAdmin ? "moderator" : "member");
        localStorage.setItem("userEmail", email);
        if (result.isAdmin) localStorage.setItem("isAdmin", "true");
        else localStorage.removeItem("isAdmin");
        if (result.isAdmin) window.location.href = "admin.html";
        else {
            setStatus(status, "You are logged in. You can now sell and manage listings.", "success");
            document.getElementById("register-form").reset();
            updateRoleInterface();
        }
    } catch (error) {
        setStatus(status, error.message, "error");
    }
}

function handleInquiry(event) {
    event.preventDefault();
    const name = document.getElementById("user-name").value.trim();
    const email = document.getElementById("user-email").value.trim();
    const message = document.getElementById("user-message").value.trim();
    const status = document.getElementById("inquiry-status");
    if (name.length < 2 || !validateEmail(email) || message.length < 10) return setStatus(status, "Please provide your name, a valid email, and a message of at least 10 characters.", "error");
    const productId = new URLSearchParams(window.location.search).get("product") || "mountain-bike";
    const inquiries = getInquiries();
    inquiries.push({ id: `inquiry-${Date.now()}`, productId, name, email, message, createdAt: new Date().toISOString() });
    saveInquiries(inquiries);
    requestJson(`${API_BASE_URL}/inquiries`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, email, message }) })
        .then(({ response }) => { if (!response.ok) throw new Error(); setStatus(status, "Inquiry sent successfully. Thank you!", "success"); event.target.reset(); })
        .catch(() => { setStatus(status, "Inquiry saved locally for this browser. The cloud inquiry service is unavailable.", "success"); event.target.reset(); });
}

function listingFromForm(form) {
    return {
        id: form.elements.listingId.value || `listing-${Date.now()}`,
        name: form.elements.title.value.trim(),
        price: Number(form.elements.price.value),
        category: form.elements.category.value,
        description: form.elements.description.value.trim(),
        owner: localStorage.getItem("userEmail") || "member"
    };
}

function handleListingSubmit(event) {
    event.preventDefault();
    if (!isLoggedIn()) return window.location.assign("home.html");
    const form = event.currentTarget;
    const status = document.getElementById("listing-status");
    const listing = listingFromForm(form);
    if (listing.name.length < 3 || !listing.category || !Number.isFinite(listing.price) || listing.price < 0 || listing.description.length < 10) {
        return setStatus(status, "Add a title, category, valid price, and a description of at least 10 characters.", "error");
    }
    const listings = getUserListings();
    const index = listings.findIndex(item => item.id === listing.id);
    if (index >= 0) listings[index] = listing;
    else listings.push(listing);
    saveUserListings(listings);
    form.reset();
    form.elements.listingId.value = "";
    setStatus(status, index >= 0 ? "Listing updated." : "Listing published. It is saved in this browser.", "success");
    renderMyListings();
}

function renderMyListings() {
    const grid = document.getElementById("my-listings-grid");
    if (!grid) return;
    const listings = getUserListings();
    grid.replaceChildren();
    if (!listings.length) {
        const empty = document.createElement("p");
        empty.textContent = "You have not created a listing yet.";
        grid.append(empty);
        return;
    }
    listings.forEach(listing => {
        const card = productCard(listing);
        const edit = document.createElement("button");
        edit.type = "button"; edit.className = "secondary-button"; edit.textContent = "Edit";
        edit.addEventListener("click", () => populateEditForm(listing));
        const remove = document.createElement("button");
        remove.type = "button"; remove.className = "danger-button"; remove.textContent = "Delete";
        remove.addEventListener("click", () => {
            if (!confirm(`Delete “${listing.name}”?`)) return;
            saveUserListings(getUserListings().filter(item => item.id !== listing.id));
            renderMyListings();
        });
        card.append(edit, remove);
        grid.append(card);
    });
}

function renderInquiryInbox() {
    const inbox = document.getElementById("inquiry-inbox");
    if (!inbox) return;
    const ownedIds = new Set(getUserListings().map(listing => listing.id));
    const messages = getInquiries().filter(inquiry => ownedIds.has(inquiry.productId));
    inbox.replaceChildren();
    if (!messages.length) {
        const empty = document.createElement("p");
        empty.textContent = "You have no inquiries for your listings.";
        inbox.append(empty);
        return;
    }
    messages.forEach(inquiry => {
        const message = document.createElement("article");
        message.className = "product-card";
        const sender = document.createElement("h3");
        sender.textContent = inquiry.name;
        const email = document.createElement("p");
        email.textContent = inquiry.email;
        const body = document.createElement("p");
        body.textContent = inquiry.message;
        const dismiss = document.createElement("button");
        dismiss.type = "button";
        dismiss.className = "secondary-button";
        dismiss.textContent = "Dismiss inquiry";
        dismiss.addEventListener("click", () => {
            saveInquiries(getInquiries().filter(item => item.id !== inquiry.id));
            renderInquiryInbox();
        });
        message.append(sender, email, body, dismiss);
        inbox.append(message);
    });
}

function populateEditForm(listing) {
    const form = document.getElementById("listing-form");
    if (!form) return;
    form.elements.listingId.value = listing.id;
    form.elements.title.value = listing.name;
    form.elements.price.value = listing.price;
    form.elements.category.value = listing.category;
    form.elements.description.value = listing.description;
    document.getElementById("listing-form-title").textContent = "Edit your listing";
    form.scrollIntoView({ behavior: "smooth" });
}

async function renderFavorites() {
    const grid = document.getElementById("favorites-grid");
    if (!grid) return;
    const allProducts = [...await getCatalogProducts(), ...getUserListings()];
    const favorites = new Set(getFavorites());
    const products = allProducts.filter(product => favorites.has(product.id));
    grid.replaceChildren();
    if (!products.length) {
        const empty = document.createElement("p");
        empty.textContent = "You have not saved any favorites yet.";
        grid.append(empty);
        return;
    }
    grid.append(...products.map(productCard));
}

function reportCurrentListing() {
    const productId = new URLSearchParams(window.location.search).get("product") || "mountain-bike";
    const reports = getReports();
    if (!reports.some(report => report.productId === productId)) {
        reports.push({ productId, reportedAt: new Date().toISOString(), reportedBy: localStorage.getItem("userEmail") || "visitor" });
        saveReports(reports);
    }
    setStatus(document.getElementById("report-status"), "Thank you. This listing has been reported for moderator review.", "success");
}

async function renderModeratorReports() {
    const container = document.getElementById("reported-listings");
    if (!container) return;
    const reports = getReports();
    const allProducts = [...await getCatalogProducts(), ...getUserListings()];
    container.replaceChildren();
    if (!reports.length) {
        const empty = document.createElement("p");
        empty.textContent = "No reported listings need review.";
        container.append(empty);
        return;
    }
    reports.forEach(report => {
        const product = allProducts.find(item => item.id === report.productId);
        const card = document.createElement("article");
        card.className = "product-card";
        const title = document.createElement("h3");
        title.textContent = product?.name || "Listing no longer available";
        const detail = document.createElement("p");
        detail.textContent = `Reported by ${report.reportedBy}`;
        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "danger-button";
        remove.textContent = "Remove listing";
        remove.addEventListener("click", () => {
            saveUserListings(getUserListings().filter(item => item.id !== report.productId));
            saveReports(getReports().filter(item => item.productId !== report.productId));
            renderModeratorReports();
        });
        const dismiss = document.createElement("button");
        dismiss.type = "button";
        dismiss.className = "secondary-button";
        dismiss.textContent = "Dismiss report";
        dismiss.addEventListener("click", () => {
            saveReports(getReports().filter(item => item.productId !== report.productId));
            renderModeratorReports();
        });
        card.append(title, detail, remove, dismiss);
        container.append(card);
    });
}

async function loadAdminAnalytics() {
    const count = document.getElementById("active-user-count");
    if (!count || !localStorage.getItem("authToken")) return;
    try {
        const { response, data, isJson } = await requestJson(`${API_BASE_URL}/admin/analytics-stats`, { headers: { Authorization: `Bearer ${localStorage.getItem("authToken")}` } });
        if (response.ok && isJson) count.textContent = data.activeUsersCount;
        else count.textContent = "Local demo";
    } catch { count.textContent = "Unavailable"; }
}

function updateRoleInterface() {
    document.querySelectorAll("[data-member-only]").forEach(element => { element.hidden = !isLoggedIn(); });
    document.querySelectorAll("[data-visitor-only]").forEach(element => { element.hidden = isLoggedIn(); });
    document.querySelectorAll("[data-moderator-only]").forEach(element => { element.hidden = localStorage.getItem("isAdmin") !== "true"; });
    document.querySelectorAll('a[href="sell.html"], a[href="my-listings.html"], a[href="favorites.html"]').forEach(link => {
        link.closest("li")?.toggleAttribute("hidden", !isLoggedIn());
    });
    document.querySelectorAll('a[href="admin.html"]').forEach(link => {
        link.closest("li")?.toggleAttribute("hidden", localStorage.getItem("isAdmin") !== "true");
    });
    const role = document.getElementById("current-role");
    if (role) role.textContent = currentRole();
}

function setDemoRole(event) {
    const role = event.target.value;
    if (role === "visitor") {
        logout();
        return;
    }
    localStorage.setItem("loggedIn", "true");
    localStorage.setItem(ROLE_KEY, role);
    localStorage.setItem("userEmail", `demo-${role}@marketplace.local`);
    if (role === "moderator") localStorage.setItem("isAdmin", "true");
    else localStorage.removeItem("isAdmin");
    updateRoleInterface();
    if (role === "moderator") window.location.href = "admin.html";
}

document.addEventListener("DOMContentLoaded", () => {
    if (document.body.dataset.requiresMember && !isLoggedIn()) {
        window.location.href = "home.html";
        return;
    }
    if (document.body.dataset.requiresAdmin && localStorage.getItem("isAdmin") !== "true") {
        window.location.href = "home.html";
        return;
    }
    document.getElementById("register-form")?.addEventListener("submit", handleLogin);
    document.getElementById("inquiry-form")?.addEventListener("submit", handleInquiry);
    document.getElementById("listing-form")?.addEventListener("submit", handleListingSubmit);
    document.getElementById("product-search")?.addEventListener("input", renderCatalogue);
    document.getElementById("category-filter")?.addEventListener("change", renderCatalogue);
    document.getElementById("logout-button")?.addEventListener("click", logout);
    document.getElementById("buy-now")?.addEventListener("click", checkProductStock);
    document.getElementById("report-listing")?.addEventListener("click", reportCurrentListing);
    document.getElementById("role-switch")?.addEventListener("change", setDemoRole);
    document.getElementById("contact-button")?.addEventListener("click", showMessage);
    updateRoleInterface();
    renderCatalogue();
    renderMyListings();
    renderInquiryInbox();
    renderFavorites();
    renderModeratorReports();
    loadProductDetailsPage();
    loadAdminAnalytics();
    if (window.jQuery) window.jQuery("main").hide().fadeIn(250);
});
