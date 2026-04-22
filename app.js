// UPDATE THIS URL ONCE YOU DEPLOY TO RENDER
const API_BASE = 'http://localhost:3000/api'; 

const loginScreen = document.getElementById('login-screen');
const calcScreen = document.getElementById('calc-screen');
const resultsBox = document.getElementById('results-box');

// This tells the browser to include our secure cookie in all requests
const fetchOptions = {
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include' // Crucial for cross-domain cookies
};

// UI Toggle Function
function showCalculator() {
    loginScreen.classList.add('hidden');
    calcScreen.classList.remove('hidden');
}

function showLogin() {
    calcScreen.classList.add('hidden');
    loginScreen.classList.remove('hidden');
    resultsBox.classList.add('hidden');
}

// -- AUTHENTICATION --

document.getElementById('signup-btn').addEventListener('click', async () => {
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    
    const res = await fetch(`${API_BASE}/signup`, {
        method: 'POST',
        ...fetchOptions,
        body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    document.getElementById('auth-msg').innerText = data.message || data.error;
});

document.getElementById('login-btn').addEventListener('click', async () => {
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;

    const res = await fetch(`${API_BASE}/login`, {
        method: 'POST',
        ...fetchOptions,
        body: JSON.stringify({ email, password })
    });
    
    if (res.ok) {
        showCalculator();
    } else {
        const data = await res.json();
        document.getElementById('auth-msg').innerText = data.error;
    }
});

document.getElementById('logout-btn').addEventListener('click', async () => {
    await fetch(`${API_BASE}/logout`, { method: 'POST', ...fetchOptions });
    showLogin();
});

// -- CALCULATOR --

document.getElementById('calc-btn').addEventListener('click', async () => {
    const players = document.getElementById('calc-players').value;
    const length = document.getElementById('calc-length').value;
    const width = document.getElementById('calc-width').value;

    const res = await fetch(`${API_BASE}/calculate`, {
        method: 'POST',
        ...fetchOptions,
        body: JSON.stringify({ players, length, width })
    });

    const data = await res.json();

    if (res.ok) {
        document.getElementById('res-app').innerText = Math.round(data.results.areaPerPlayer) + " m²";
        document.getElementById('res-total').innerText = Math.round(data.results.totalArea) + " m²";
        resultsBox.classList.remove('hidden');
        document.getElementById('calc-msg').style.color = "green";
        document.getElementById('calc-msg').innerText = "Saved to Database!";
        setTimeout(() => document.getElementById('calc-msg').innerText = "", 3000);
    } else {
        // If the token expired or is invalid, the backend returns 401 Unauthorized
        if (res.status === 401) showLogin();
        document.getElementById('calc-msg').style.color = "red";
        document.getElementById('calc-msg').innerText = data.error;
    }
});