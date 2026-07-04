console.log("JavaScript is successfully connected!");
console.log("this is connected to the internet");

function showMessage() {
            alert("Phone Number : 123-456-7890\nEmail: info@marketplace.com");
            console.log("Contact information displayed to the user.");
}
let textBookStock = 5;
let mountainBikeStock = 3;
let gamingLaptopStock = 2;

function checkTextBookStock() {
    if (textBookStock > 0) {
        console.log("Stock is available.");
        alert("success item is added into bag");
    } else {
        console.warn("Stock is not available.");
        alert("sorry this item is out of stock");
    }
}

function checkMountainBikeStock() {
    if (mountainBikeStock > 0) {
        console.log("Stock is available.");
        alert("success item is added into bag");
    }
    else {
        console.warn("Stock is not available.");
        alert("sorry this item is out of stock");
    }
}

function checkGamingLaptopStock() {
    if (gamingLaptopStock > 0) {
        console.log("Stock is available.");
        alert("success item is added into bag");
    }
    else {
        console.warn("Stock is not available.");
        alert("sorry this item is out of stock");
    }
}

function checkStock() {
    const params = new URLSearchParams(window.location.search);
    const productId = params.get("product") || "mountain-bike";

    if (productId === "textbook") {
        checkTextBookStock();
    } else if (productId === "mountain-bike") {
        checkMountainBikeStock();
    } else if (productId === "gaming-laptop") {
        checkGamingLaptopStock();
    }
}

let users = [];
const adminEmail = "admin@marketplace.com";
const adminPassword = "admin123";

const registerForm = document.getElementById("register-form");

if (registerForm) {
    registerForm.addEventListener("submit", function(event) {
        event.preventDefault();

        const userEmail = document.getElementById("reg-email").value;
        const userPassword = document.getElementById("reg-password").value;

        if (userEmail === adminEmail && userPassword === adminPassword) {
            localStorage.setItem("loggedIn", "true");
            localStorage.setItem("isAdmin", "true");
            alert("Admin login successful!");
            window.location.href = "admin.html";
        } else if (userPassword.length < 6) {
            alert("Password must be at least 6 characters long.");
        } else {
            users.push(userEmail);
            console.log("Account created for:", userEmail);

            if (users.length > 100) {
                console.assert(false, "User count too many!");
            } else {
                console.log("User count is within limits. Total users:", users.length);
            }

            localStorage.setItem("loggedIn", "true");
            localStorage.removeItem("isAdmin");
            alert("Account successfully created! Welcome to The Market Place.");
            document.querySelector(".registration-section").style.display = "none";
        }
    });
}

const inquiryForm = document.getElementById("inquiry-form");

if (inquiryForm) {
    inquiryForm.addEventListener("submit", function(event) {
        event.preventDefault();
        sendInquiry();
    });
}

const products = {
    textbook: {
        name: "Used Textbook",
        price: "$20",
        category: "Books",
        description: "A collection of used textbooks in good condition.",
        image: ""
    },
    "mountain-bike": {
        name: "Mountain Bike",
        price: "$300",
        category: "Sports & Outdoors",
        description: "A high-quality mountain bike for all terrains.",
        image: "bike.jpg"
    },
    "gaming-laptop": {
        name: "Gaming Laptop",
        price: "$1200",
        category: "Electronics",
        description: "A powerful gaming laptop with the latest graphics card.",
        image: ""
    }
};

function showDetails(productId, outputId) {
    const product = products[productId];

    if (!product) {
        return;
    }

    if (isLoggedIn()) {
        window.location.href = "detail.html?product=" + productId;
    } else {
        const outputElement = document.getElementById(outputId);
        if (outputElement) {
            outputElement.innerHTML = "<h2>" + product.name + "</h2><p>Price: " + product.price + "</p><p>Description: " + product.description + "</p>";
        }
    }
}

function usedTextbooks() {
    showDetails("textbook", "output");
}

function mountainBike() {
    showDetails("mountain-bike", "output2");
}

function gamingLaptop() {
    showDetails("gaming-laptop", "output3");
}

function isLoggedIn() {
    return localStorage.getItem("loggedIn") === "true";
}

function loadProductDetailsPage() {
    const params = new URLSearchParams(window.location.search);
    const productId = params.get("product") || "mountain-bike";
    const product = products[productId];

    if (!product) {
        return;
    }

    const nameElement = document.getElementById("product-name");
    const imageElement = document.getElementById("product-image");
    const priceElement = document.getElementById("product-price");
    const categoryElement = document.getElementById("product-category");
    const descriptionElement = document.getElementById("product-description");

    if (nameElement) {
        nameElement.textContent = product.name;
    }

    if (priceElement) {
        priceElement.innerHTML = "<strong>Price:</strong> " + product.price;
    }

    if (categoryElement) {
        categoryElement.innerHTML = "<strong>Category:</strong> " + product.category;
    }

    if (descriptionElement) {
        descriptionElement.textContent = product.description;
    }

    if (imageElement) {
        if (product.image) {
            imageElement.src = product.image;
            imageElement.alt = product.name;
            imageElement.style.display = "block";
        } else {
            imageElement.style.display = "none";
        }
    }
}

loadProductDetailsPage();


function validateEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function sendInquiry() {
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

    alert("Thank you for your inquiry! We will get back to you soon.");
    document.querySelector("#inquiry-form").style.display = "none";
}



function adminLogin() {
    const userEmail = document.getElementById("reg-email").value;
    const userPassword = document.getElementById("reg-password").value;

    if (userEmail === adminEmail && userPassword === adminPassword) {
        localStorage.setItem("loggedIn", "true");
        localStorage.setItem("isAdmin", "true");
        alert("Admin login successful!");
        window.location.href = "admin.html";
    } else {
        alert("Invalid admin credentials. Please try again.");
    }
}

function logout() {
    localStorage.removeItem("loggedIn");
    localStorage.removeItem("isAdmin");
    alert("You have been logged out.");
    window.location.href = "home.html";
}
