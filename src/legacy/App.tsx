"use client"

import { useState } from "react"
import { LoginScreen } from "./LoginScreen"
import { AppShell } from "./AppShell"
import { CustomerShell } from "./CustomerShell"
import type { Product } from "./data/catalog"
import { hydrateProducts } from "./data/store"
import { logoutAction, type SessionUser } from "@/app/(frontend)/auth-actions"

export type UserInfo = SessionUser

export default function App({
  initialProducts,
  initialUser = null,
  portalMode = "staff",
}: {
  initialProducts: Product[]
  initialUser?: UserInfo | null
  portalMode?: "staff" | "customer"
}) {
  hydrateProducts(initialProducts)
  const [user, setUser] = useState<UserInfo | null>(initialUser)

  async function handleLogout() {
    await logoutAction()
    setUser(null)
  }

  if (!user) {
    return <LoginScreen portalMode={portalMode} onLogin={setUser} />
  }

  if (user.role === "Customer") {
    return <CustomerShell user={user} onLogout={handleLogout} />
  }

  return <AppShell user={user} onLogout={handleLogout} />
}