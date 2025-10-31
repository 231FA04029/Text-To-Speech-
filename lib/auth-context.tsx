"use client"

import { createContext, useContext, useState, useEffect, type ReactNode } from "react"
import { useRouter } from "next/navigation"

interface User {
  id: string
  email: string
}

interface AuthContextType {
  user: User | null
  loading: boolean
  isAuthenticated: boolean
  signIn: (email: string, password: string) => Promise<void>
  signUp: (email: string, password: string) => Promise<void>
  signOut: () => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter()
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  // Check if user is already authenticated on mount
  useEffect(() => {
    const token = localStorage.getItem("token")
    if (token) {
      // For demo mode, just set user from stored data
      const storedUser = localStorage.getItem("currentUser")
      if (storedUser) {
        setUser(JSON.parse(storedUser))
      }
    }
    setLoading(false)
  }, [])

  const signIn = async (email: string, password: string) => {
    try {
      // Demo mode: Check against stored users
      const users = JSON.parse(localStorage.getItem("users") || "[]")
      const user = users.find((u: { email: string; password: string }) => u.email === email && u.password === password)

      if (!user) {
        throw new Error("Invalid email or password")
      }

      const token = `demo_token_${Date.now()}`
      const userData = { id: email, email }

      localStorage.setItem("token", token)
      localStorage.setItem("currentUser", JSON.stringify(userData))
      setUser(userData)
    } catch (error) {
      throw error
    }
  }

  const signUp = async (email: string, password: string) => {
    try {
      // Signup is handled in the signup form, this is for consistency
      const existingUsers = JSON.parse(localStorage.getItem("users") || "[]")

      if (existingUsers.some((u: { email: string }) => u.email === email)) {
        throw new Error("Email already registered")
      }

      existingUsers.push({ email, password })
      localStorage.setItem("users", JSON.stringify(existingUsers))
    } catch (error) {
      throw error
    }
  }

  const signOut = () => {
    localStorage.removeItem("token")
    localStorage.removeItem("currentUser")
    setUser(null)
    router.push("/")
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: !!user,
        signIn,
        signUp,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}
