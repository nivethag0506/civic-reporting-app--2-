"use client"

import type React from "react"
import { createContext, useContext, useState, useEffect } from "react"

interface User {
  id: string
  fullName: string
  email: string
  mobileNumber: string
}

interface AuthContextType {
  user: User | null
  login: (userData: Omit<User, "id"> & { password: string }) => Promise<boolean>
  register: (userData: Omit<User, "id"> & { password: string }) => Promise<boolean>
  logout: () => void
  isAuthenticated: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isAuthenticated, setIsAuthenticated] = useState(false)

  useEffect(() => {
    // Check for existing session on mount
    const savedUser = localStorage.getItem("civicUser")
    if (savedUser) {
      setUser(JSON.parse(savedUser))
      setIsAuthenticated(true)
    }
  }, [])

  const login = async (userData: Omit<User, "id"> & { password: string }): Promise<boolean> => {
    // Simulate API call - in real app, this would validate against backend
    const savedUsers = JSON.parse(localStorage.getItem("civicUsers") || "[]")
    const existingUser = savedUsers.find((u: any) => u.email === userData.email && u.password === userData.password)

    if (existingUser) {
      const { password, ...userWithoutPassword } = existingUser
      setUser(userWithoutPassword)
      setIsAuthenticated(true)
      localStorage.setItem("civicUser", JSON.stringify(userWithoutPassword))
      return true
    }
    return false
  }

  const register = async (userData: Omit<User, "id"> & { password: string }): Promise<boolean> => {
    // Simulate API call - in real app, this would create user in backend
    const savedUsers = JSON.parse(localStorage.getItem("civicUsers") || "[]")
    const existingUser = savedUsers.find((u: any) => u.email === userData.email)

    if (existingUser) {
      return false // User already exists
    }

    const newUser = {
      id: Date.now().toString(),
      fullName: userData.fullName,
      email: userData.email,
      mobileNumber: userData.mobileNumber,
      password: userData.password,
    }

    savedUsers.push(newUser)
    localStorage.setItem("civicUsers", JSON.stringify(savedUsers))

    const { password, ...userWithoutPassword } = newUser
    setUser(userWithoutPassword)
    setIsAuthenticated(true)
    localStorage.setItem("civicUser", JSON.stringify(userWithoutPassword))
    return true
  }

  const logout = () => {
    setUser(null)
    setIsAuthenticated(false)
    localStorage.removeItem("civicUser")
  }

  return (
    <AuthContext.Provider value={{ user, login, register, logout, isAuthenticated }}>{children}</AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}
