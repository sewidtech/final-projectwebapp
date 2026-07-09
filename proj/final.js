console.log("JavaScript is successfully connected to the application!");

// ==========================================
// CONFIGURATION & CONFIG CONSTANTS
// ==========================================
// Replace this URL with your hosted backend API gateway service string
const API_BASE_URL = "https://your-backend-api.com/api";

// ==========================================
// UTILITY FUNCTIONS & STATE
// ==========================================
function validateEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isLoggedIn() {
    return localStorage.getItem("loggedIn") === "true";
}

function logout() {
    localStorage.removeItem("loggedIn");
    localStorage.removeItem("isAdmin");
    localStorage.removeItem("authToken");
    alert("You have been logged out.");
    window.location.href = "home.html";
}

function showMessage() {
    alert("Phone Number : 123-456-7890\nEmail: info@marketplace.com");
    console.log("Contact information displayed to the user.");
}

// ==========================================
// DYNAMIC MICROSERVICE API CALLS
// ==========================================

// 1. Dynamic Stock Checking via REST API
async function checkProductStock() {
    const params = new URLSearchParams(window.location.search);
    const productId = params.get("product") || "mountain-bike";

    try {
        const response = await fetch(`${API_BASE_URL}/products/${productId}/stock`);
        const data = await response.json();

        if (response.ok && data.stockQuantity > 0) {
            console.log("Stock available via database verification.");
            alert("Success! Item has been added into your bag.");
        } else {
            console.warn("Stock is fully depleted.");
            alert("Sorry, this item is out of stock.");
        }
    } catch (error) {
        console.error("Failed to connect to the product inventory microservice:", error);
    }
}

// 2. Fetch and Load Product Details dynamically
async function loadProductDetailsPage() {
    const params = new URLSearchParams(window.location.search);
    const productId = params.get("product") || "mountain-bike";

    // Structural DOM checks
    const nameElement = document.getElementById("product-name");
    if (!nameElement) return; // Exit if not running on details page

    try {
        const response = await fetch(`${API_BASE_URL}/products/${productId}`);
        const product = await response.json();

        if (!product) return;

        // Populate elements dynamically with backend data
        nameElement.textContent = product.name;
        
        document.getElementById("product-price").innerHTML = "<strong>Price:</strong> " + product.price;
        document.getElementById("product-category").innerHTML = "<strong>Category:</strong> " + product.category;
        document.getElementById("product-description").textContent = product.description;

        const imageElement = document.getElementById("product-image");
        if (imageElement) {
            if (product.imageUrl) {
                // Pointing directly to your cloud storage container account image URL
                imageElement.src = product.imageUrl;
                imageElement.alt = product.name;
                imageElement.style.display = "block";
            } else {
                imageElement.style.display = "none";
            }
        }
    } catch (error) {
        console.error("Error communicating with product catalog microservice:", error);
    }
}


function showDetails(productId) {
    if (isLoggedIn()) {
        window.location.href = "detail.html?product=" + productId;
    } else {
        alert("Please register or log in to view premium dynamic product configurations.");
    }
}

function usedTextbooks() { showDetails("textbook"); }
function mountainBike() { showDetails("mountain-bike"); }
function gamingLaptop() { showDetails("gaming-laptop"); }



// Register & Login Form Handler
const registerForm = document.getElementById("register-form");
if (registerForm) {
    registerForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        const userEmail = document.getElementById("reg-email").value;
        const userPassword = document.getElementById("reg-password").value;

        if (userPassword.length < 6) {
            alert("Password must be at least 6 characters long.");
            return;
        }

        try {
            // Hand off credential validation securely to the Microservice Auth API endpoint
            const response = await fetch(`${API_BASE_URL}/auth/login`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email: userEmail, password: userPassword })
            });

            const result = await response.ok ? await response.json() : null;

            if (result) {
                localStorage.setItem("loggedIn", "true");
                localStorage.setItem("authToken", result.token); // Store JWT securely
                
                if (result.isAdmin) {
                    localStorage.setItem("isAdmin", "true");
                    alert("Admin login successful!");
                    window.location.href = "admin.html";
                } else {
                    localStorage.removeItem("isAdmin");
                    alert("Account successfully authenticated! Welcome to The Market Place.");
                    const regSection = document.querySelector(".registration-section");
                    if (regSection) regSection.style.display = "none";
                }
            } else {
                alert("Authentication failed. Invalid username or security credentials.");
            }
        } catch (error) {
            console.error("Authentication system interface failure:", error);
        }
    });
}

// Form Inquiry Handler
const inquiryForm = document.getElementById("inquiry-form");
if (inquiryForm) {
    inquiryForm.addEventListener("submit", async function(event) {
        event.preventDefault();
        
        const name = document.getElementById("user-name").value;
        const email = document.getElementById("user-email").value;
        const message = document.getElementById("user-message").value;

        if (!name || !email || !message) {
            alert("Please fill in all fields.");
            return;
        }

        if (!validateEmail(email)) {
            alert("Please enter a valid email address.");
            return;
        }

        if (message.length < 10) {
            alert("Message must be at least 10 characters long.");
            return;
        }

        try {
            // Sends inquiry to backend, which can trigger your serverless function
            const response = await fetch(`${API_BASE_URL}/inquiries`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name, email, message })
            });

            if (response.ok) {
                alert("Thank you for your inquiry! We will get back to you soon.");
                inquiryForm.style.display = "none";
            }
        } catch (error) {
            console.error("Error submitting dynamic service message requests:", error);
        }
    });
}


async function loadAdminAnalytics() {
    const adminCountElement = document.getElementById('active-user-count');
    if (!adminCountElement) return; // Exit gracefully if not on the admin panel page

    try {
        const response = await fetch(`${API_BASE_URL}/admin/analytics-stats`, {
            headers: { "Authorization": "Bearer " + localStorage.getItem("authToken") }
        });
        const data = await response.json();

        if (response.ok) {
            // Populate metric fields directly from the central database counts
            adminCountElement.textContent = data.activeUsersCount;
        }
    } catch (error) {
        console.error("Could not pull live tracking state variables from cluster database:", error);
        // Fallback placeholder visually if API fails during evaluation setup
        adminCountElement.textContent = "Error Loading Metrics";
    }
}

// ==========================================
// DOCUMENT LIFE CYCLE EVENT INITIALIZATION
// ==========================================
document.addEventListener("DOMContentLoaded", () => {
    loadProductDetailsPage();
    loadAdminAnalytics();
});