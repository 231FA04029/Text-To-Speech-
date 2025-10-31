const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"
const DEMO_MODE = !process.env.NEXT_PUBLIC_API_URL // Enable demo mode if no backend is configured

interface ApiOptions extends RequestInit {
  headers?: Record<string, string>
}

interface ApiResponse<T = unknown> {
  data?: T
  message?: string
  error?: string
}

// Mock authentication handler
function mockSignIn(email: string, password: string) {
  if (!email || !password) {
    throw new Error("Email and password are required")
  }
  // Generate a mock token
  const mockToken = btoa(`${email}:${Date.now()}`)
  return { token: mockToken, user: { id: "user_" + Date.now(), email } }
}

function mockSignUp(email: string, password: string) {
  if (!email || !password) {
    throw new Error("Email and password are required")
  }
  const mockToken = btoa(`${email}:${Date.now()}`)
  return { token: mockToken, user: { id: "user_" + Date.now(), email } }
}

function mockSynthesize(text: string, voice: string, speed: number, pitch: number): Promise<Blob> {
  return new Promise((resolve) => {
    const synth = window.speechSynthesis
    const utterance = new SpeechSynthesisUtterance(text)

    // Map voice names to Web Speech API voices
    const voices = synth.getVoices()
    let selectedVoice = voices[0]

    if (voice.includes("UK")) {
      selectedVoice = voices.find((v) => v.lang.includes("en-GB")) || voices[0]
    } else if (voice.includes("Spanish")) {
      selectedVoice = voices.find((v) => v.lang.includes("es")) || voices[0]
    } else if (voice.includes("French")) {
      selectedVoice = voices.find((v) => v.lang.includes("fr")) || voices[0]
    } else if (voice.includes("German")) {
      selectedVoice = voices.find((v) => v.lang.includes("de")) || voices[0]
    } else if (voice.includes("Italian")) {
      selectedVoice = voices.find((v) => v.lang.includes("it")) || voices[0]
    } else if (voice.includes("Japanese")) {
      selectedVoice = voices.find((v) => v.lang.includes("ja")) || voices[0]
    } else if (voice.includes("Mandarin")) {
      selectedVoice = voices.find((v) => v.lang.includes("zh")) || voices[0]
    }

    utterance.voice = selectedVoice
    utterance.rate = speed
    utterance.pitch = pitch

    // Capture audio and create a mock blob
    const canvas = new OffscreenCanvas(1, 1)
    const ctx = canvas.getContext("2d")
    const blob = new Blob(["mock-audio-data"], { type: "audio/mp3" })

    synth.cancel()
    synth.speak(utterance)

    // Resolve after speech ends
    utterance.onend = () => resolve(blob)
  })
}

export async function apiCall<T = unknown>(endpoint: string, options: ApiOptions = {}): Promise<T> {
  if (DEMO_MODE && endpoint === "/auth/signin") {
    const body = JSON.parse(options.body as string)
    return mockSignIn(body.email, body.password) as T
  }

  if (DEMO_MODE && endpoint === "/auth/signup") {
    const body = JSON.parse(options.body as string)
    return mockSignUp(body.email, body.password) as T
  }

  if (DEMO_MODE && endpoint === "/tts/synthesize") {
    const body = JSON.parse(options.body as string)
    return mockSynthesize(body.text, body.voice, body.speed, body.pitch) as T
  }

  const token = typeof window !== "undefined" ? localStorage.getItem("token") : null

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...options.headers,
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
    credentials: "include",
  })

  if (response.status === 401) {
    if (typeof window !== "undefined") {
      localStorage.removeItem("token")
      window.location.href = "/"
    }
  }

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: "An error occurred" }))
    throw new Error(error.message || `API Error: ${response.status}`)
  }

  const contentType = response.headers.get("content-type")
  if (contentType && contentType.includes("audio")) {
    return (await response.blob()) as T
  }

  return response.json()
}

// Auth endpoints
export const authApi = {
  signIn: (email: string, password: string) =>
    apiCall<{ token: string; user: { id: string; email: string } }>("/auth/signin", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),

  signUp: (email: string, password: string) =>
    apiCall<{ token: string; user: { id: string; email: string } }>("/auth/signup", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),

  logout: () => {
    localStorage.removeItem("token")
  },
}

// TTS endpoints
export const ttsApi = {
  synthesize: async (text: string, voice: string, speed: number, pitch: number) => {
    if (DEMO_MODE) {
      return mockSynthesize(text, voice, speed, pitch)
    }

    return apiCall<Blob>("/tts/synthesize", {
      method: "POST",
      body: JSON.stringify({ text, voice, speed, pitch }),
    })
  },

  getHistory: () => apiCall<Array<{ id: string; text: string; voice: string; createdAt: string }>>("/tts/history"),

  deleteHistory: (id: string) =>
    apiCall(`/tts/history/${id}`, {
      method: "DELETE",
    }),
}
