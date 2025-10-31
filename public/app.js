// API Configuration
const API_BASE_URL = "http://localhost:5000/api"

// State Management
let currentUser = null
let authToken = localStorage.getItem("authToken")
const currentPage = authToken ? "main" : "login"
const audioContext = null
const audioBuffer = null
const isPlaying = false

// Initialize App
document.addEventListener("DOMContentLoaded", () => {
  if (authToken) {
    currentUser = JSON.parse(localStorage.getItem("currentUser"))
    renderMainApp()
  } else {
    renderAuthPage()
  }
})

// ========================
// AUTH PAGES
// ========================

function renderAuthPage() {
  const app = document.getElementById("app")
  app.innerHTML = `
        <div class="auth-container">
            <div class="auth-card">
                <div id="auth-form-container">
                    ${renderLoginForm()}
                </div>
            </div>
        </div>
    `
}

function renderLoginForm() {
  return `
        <h1>Login</h1>
        <p>Sign in to your account</p>
        <div id="error-message"></div>
        <form id="login-form">
            <div class="form-group">
                <label for="login-email">Email</label>
                <input type="email" id="login-email" placeholder="your@email.com" required>
            </div>
            <div class="form-group">
                <label for="login-password">Password</label>
                <input type="password" id="login-password" placeholder="••••••••" required>
            </div>
            <button type="submit" class="btn btn-primary">Login</button>
        </form>
        <div class="auth-toggle">
            Don't have an account? <a onclick="switchToRegister()">Sign Up</a>
        </div>
    `
}

function renderRegisterForm() {
  return `
        <h1>Create Account</h1>
        <p>Join us to get started</p>
        <div id="error-message"></div>
        <form id="register-form">
            <div class="form-group">
                <label for="register-name">Full Name</label>
                <input type="text" id="register-name" placeholder="John Doe" required>
            </div>
            <div class="form-group">
                <label for="register-email">Email</label>
                <input type="email" id="register-email" placeholder="your@email.com" required>
            </div>
            <div class="form-group">
                <label for="register-password">Password</label>
                <input type="password" id="register-password" placeholder="••••••••" required>
            </div>
            <button type="submit" class="btn btn-primary">Sign Up</button>
        </form>
        <div class="auth-toggle">
            Already have an account? <a onclick="switchToLogin()">Login</a>
        </div>
    `
}

function switchToRegister() {
  const container = document.getElementById("auth-form-container")
  container.innerHTML = renderRegisterForm()
  setupRegisterForm()
}

function switchToLogin() {
  const container = document.getElementById("auth-form-container")
  container.innerHTML = renderLoginForm()
  setupLoginForm()
}

function setupLoginForm() {
  const form = document.getElementById("login-form")
  form.addEventListener("submit", async (e) => {
    e.preventDefault()

    const email = document.getElementById("login-email").value
    const password = document.getElementById("login-password").value
    const errorDiv = document.getElementById("error-message")

    try {
      errorDiv.innerHTML = ""
      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error)
      }

      authToken = data.token
      currentUser = data.user

      localStorage.setItem("authToken", authToken)
      localStorage.setItem("currentUser", JSON.stringify(currentUser))

      renderMainApp()
    } catch (error) {
      errorDiv.innerHTML = `<div class="error-message">${error.message}</div>`
    }
  })

  setupLoginForm.setupForm = true
}

function setupRegisterForm() {
  const form = document.getElementById("register-form")
  form.addEventListener("submit", async (e) => {
    e.preventDefault()

    const name = document.getElementById("register-name").value
    const email = document.getElementById("register-email").value
    const password = document.getElementById("register-password").value
    const errorDiv = document.getElementById("error-message")

    try {
      errorDiv.innerHTML = ""
      const response = await fetch(`${API_BASE_URL}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error)
      }

      authToken = data.token
      currentUser = data.user

      localStorage.setItem("authToken", authToken)
      localStorage.setItem("currentUser", JSON.stringify(currentUser))

      renderMainApp()
    } catch (error) {
      errorDiv.innerHTML = `<div class="error-message">${error.message}</div>`
    }
  })
}

// Trigger form setup when page loads
window.addEventListener("load", () => {
  if (!document.getElementById("login-form")) return
  setupLoginForm()
})

// ========================
// MAIN APP PAGE
// ========================

function renderMainApp() {
  const app = document.getElementById("app")
  app.innerHTML = `
        <div class="app-header">
            <h1>Text to Speech</h1>
            <div class="user-info">
                <p>Welcome, ${currentUser.name}</p>
                <button class="logout-btn" onclick="logout()">Logout</button>
            </div>
        </div>
        <div class="main-content">
            <div class="container">
                <div class="tts-grid">
                    <div class="tts-card">
                        <h2>🎤 Text to Speech Converter</h2>
                        <form id="tts-form">
                            <div class="form-group">
                                <label for="text-input">Enter Text</label>
                                <textarea id="text-input" placeholder="Type text you want to convert to speech..." required></textarea>
                            </div>
                            
                            <div class="form-group">
                                <label for="voice-select">Select Voice</label>
                                <select id="voice-select">
                                    <option value="default">Default</option>
                                    <option value="male">Male</option>
                                    <option value="female">Female</option>
                                </select>
                            </div>
                            
                            <div class="form-group">
                                <label for="rate-input">Speech Rate</label>
                                <input type="range" id="rate-input" min="0.5" max="2" step="0.1" value="1">
                                <p style="color: var(--text-secondary); margin-top: 0.5rem; font-size: 0.9rem;">
                                    Speed: <span id="rate-value">1</span>x
                                </p>
                            </div>
                            
                            <div class="form-group">
                                <label for="pitch-input">Pitch</label>
                                <input type="range" id="pitch-input" min="0.5" max="2" step="0.1" value="1">
                                <p style="color: var(--text-secondary); margin-top: 0.5rem; font-size: 0.9rem;">
                                    Pitch: <span id="pitch-value">1</span>
                                </p>
                            </div>
                            
                            <div style="display: flex; gap: 1rem;">
                                <button type="submit" class="btn btn-primary" style="flex: 1;">
                                    🔊 Speak
                                </button>
                                <button type="button" class="btn btn-secondary" onclick="stopSpeech()">
                                    Stop
                                </button>
                            </div>
                        </form>
                    </div>
                    
                    <div class="tts-card">
                        <h2>📚 Recent Texts</h2>
                        <div id="history-container">
                            <div class="empty-state">
                                <p>No saved texts yet</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `

  setupMainApp()
}

function setupMainApp() {
  // Rate slider
  const rateInput = document.getElementById("rate-input")
  rateInput.addEventListener("input", (e) => {
    document.getElementById("rate-value").textContent = e.target.value
  })

  // Pitch slider
  const pitchInput = document.getElementById("pitch-input")
  pitchInput.addEventListener("input", (e) => {
    document.getElementById("pitch-value").textContent = e.target.value
  })

  // TTS Form
  const ttsForm = document.getElementById("tts-form")
  ttsForm.addEventListener("submit", handleTextToSpeech)

  // Load history
  loadTextHistory()
}

async function handleTextToSpeech(e) {
  e.preventDefault()

  const text = document.getElementById("text-input").value
  const voice = document.getElementById("voice-select").value
  const rate = Number.parseFloat(document.getElementById("rate-input").value)
  const pitch = Number.parseFloat(document.getElementById("pitch-input").value)

  // Use Web Speech API
  const utterance = new SpeechSynthesisUtterance(text)

  utterance.rate = rate
  utterance.pitch = pitch

  // Select voice based on selection
  const voices = speechSynthesis.getVoices()
  if (voice !== "default" && voices.length > 0) {
    if (voice === "male" && voices.length > 0) {
      utterance.voice = voices[0]
    } else if (voice === "female" && voices.length > 1) {
      utterance.voice = voices[1]
    }
  }

  speechSynthesis.cancel()
  speechSynthesis.speak(utterance)

  // Save to history
  try {
    await fetch(`${API_BASE_URL}/texts/save`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({
        text,
        voiceSettings: { voice, rate, pitch },
      }),
    })

    loadTextHistory()
  } catch (error) {
    console.error("Error saving text:", error)
  }
}

function stopSpeech() {
  speechSynthesis.cancel()
}

async function loadTextHistory() {
  try {
    const response = await fetch(`${API_BASE_URL}/texts/history`, {
      headers: {
        Authorization: `Bearer ${authToken}`,
      },
    })

    const texts = await response.json()
    const historyContainer = document.getElementById("history-container")

    if (texts.length === 0) {
      historyContainer.innerHTML = `
                <div class="empty-state">
                    <p>No saved texts yet</p>
                </div>
            `
      return
    }

    historyContainer.innerHTML = `
            <div class="history-list">
                ${texts
                  .map(
                    (text) => `
                    <div class="history-item">
                        <div class="history-text">
                            <p>${text.text.substring(0, 100)}${text.text.length > 100 ? "..." : ""}</p>
                            <p style="font-size: 0.8rem; color: var(--text-secondary);">
                                ${new Date(text.createdAt).toLocaleDateString()}
                            </p>
                        </div>
                        <div class="history-actions">
                            <button class="icon-btn" onclick="replayText('${text.text.replace(/'/g, "\\'")}')">
                                ▶️
                            </button>
                            <button class="icon-btn" onclick="deleteText('${text._id}')">
                                🗑️
                            </button>
                        </div>
                    </div>
                `,
                  )
                  .join("")}
            </div>
        `
  } catch (error) {
    console.error("Error loading history:", error)
  }
}

function replayText(text) {
  const utterance = new SpeechSynthesisUtterance(text)
  const rate = Number.parseFloat(document.getElementById("rate-input").value)
  const pitch = Number.parseFloat(document.getElementById("pitch-input").value)

  utterance.rate = rate
  utterance.pitch = pitch

  speechSynthesis.cancel()
  speechSynthesis.speak(utterance)
}

async function deleteText(id) {
  if (!confirm("Are you sure you want to delete this text?")) return

  try {
    const response = await fetch(`${API_BASE_URL}/texts/${id}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${authToken}`,
      },
    })

    if (response.ok) {
      loadTextHistory()
    }
  } catch (error) {
    console.error("Error deleting text:", error)
  }
}

function logout() {
  localStorage.removeItem("authToken")
  localStorage.removeItem("currentUser")
  authToken = null
  currentUser = null
  speechSynthesis.cancel()
  renderAuthPage()
}

// Load voices when they're available
window.addEventListener("load", () => {
  speechSynthesis.onvoiceschanged = () => {
    const voices = speechSynthesis.getVoices()
  }
})
