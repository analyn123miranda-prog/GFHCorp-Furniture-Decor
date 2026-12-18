// Role-aware login (§2.3, §4.6). Same screen as the other two systems: only
// the division name, the descriptive copy and the summary figures change.
import { useState, type FormEvent } from "react"
import { CreateCustomerAccount } from "./CreateCustomerAccount"
import { color, font, radius } from "./design-system/tokens"
import { IconDashboard, IconEye, IconEyeOff } from "./design-system/icons"
import { Button } from "./design-system/primitives"
import { TextInput, Label } from "./design-system/inputs"
import { useStore } from "./data/store"
import { loginCustomerAction, loginStaffAction, type SessionUser } from "@/app/(frontend)/auth-actions"
import { LOCATIONS } from "./data/inventory"
import { CUSTOMERS } from "./data/sales"

export function LoginScreen({
  onLogin,
  portalMode = "staff",
}: {
  onLogin: (user: SessionUser) => void;
  portalMode?: "staff" | "customer";
}) {
  const { products } = useStore()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!email || !password) {
      setError("Please enter your email and password.")
      return
    }
    setError("")
    setLoading(true)
    setTimeout(() => {
      setLoading(false)
      onLogin(email)
    }, 700)
  }

  const [activePortal, setActivePortal] = useState<"staff" | "customer">(portalMode);
  const [showRegister, setShowRegister] = useState(false);
  const [accountCreatedNotice, setAccountCreatedNotice] = useState(false);

  if (showRegister) {
    return (
      <CreateCustomerAccount
        onBackToSignIn={() => setShowRegister(false)}
        onSuccess={() => {
          setShowRegister(false);
          setAccountCreatedNotice(true);
        }}
      />
    );
  }

  return (
    <div style={{ height: "100%", display: "flex", background: color.gfa50 }}>
      {/* Left panel — decorative, division-specific copy */}
      <div
        style={{
          width: 480,
          flexShrink: 0,
          background: color.gfa800,
          position: "relative",
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 40,
        }}
      >
        <div
          aria-hidden="true"
          style={{ position: "absolute", inset: 0, overflow: "hidden" }}
        >
          {Array.from({ length: 24 }).map((_, i) => (
            <div
              key={i}
              style={{
                position: "absolute",
                width: 80,
                height: 80,
                borderRadius: 12,
                left: `${(i % 4) * 120 - 20}px`,
                top: `${Math.floor(i / 4) * 110 - 10}px`,
                background:
                  i % 5 === 0
                    ? "rgba(107,174,214,0.18)"
                    : i % 3 === 0
                      ? "rgba(158,202,225,0.10)"
                      : "rgba(255,255,255,0.04)",
                border: "1px solid rgba(255,255,255,0.06)",
              }}
            />
          ))}
        </div>

        <div style={{ position: "relative", zIndex: 1 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              marginBottom: 44,
            }}
          >
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 12,
                background: "rgba(255,255,255,0.12)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: color.gfa200,
              }}
            >
              <IconDashboard size={20} />
            </div>
            <div>
              <div
                style={{
                  fontFamily: font.serif,
                  fontWeight: 700,
                  fontSize: 20,
                  color: color.white,
                }}
              >
                GFH Corp
              </div>
              <div
                style={{
                  fontFamily: font.sans,
                  fontSize: 10,
                  color: color.gfa200,
                  letterSpacing: "0.1em",
                  textTransform: "uppercase",
                }}
              >
                Goods, Furniture &amp; Home Aesthetic
              </div>
            </div>
          </div>

          <h1
            style={{
              fontFamily: font.serif,
              fontWeight: 600,
              fontSize: 32,
              color: color.white,
              lineHeight: 1.2,
              letterSpacing: "-0.02em",
              maxWidth: 340,
              margin: 0,
            }}
          >
            Furniture &amp; Decor
            <br />
            Management System
          </h1>
          <p
            style={{
              fontFamily: font.sans,
              fontSize: 14.5,
              color: color.gfa200,
              marginTop: 14,
              lineHeight: 1.6,
              maxWidth: 320,
            }}
          >
            Back-office suite for stock across showrooms and warehouses,
            made-to-order production, procurement, delivery and design
            consultations.
          </p>
        </div>

        <div style={{ position: "relative", zIndex: 1 }}>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, 1fr)",
              gap: 16,
              marginBottom: 20,
            }}
          >
            {[
              {
                value: String(
                  products.filter((p) => p.status === "Active").length,
                ),
                label: "Active SKUs",
              },
              { value: String(CUSTOMERS.length), label: "Customer Accounts" },
              {
                value: String(LOCATIONS.length),
                label: "Showrooms & Warehouses",
              },
            ].map((s) => (
              <div key={s.label}>
                <div
                  style={{
                    fontFamily: font.serif,
                    fontWeight: 600,
                    fontSize: 22,
                    color: color.white,
                  }}
                >
                  {s.value}
                </div>
                <div
                  style={{
                    fontFamily: font.sans,
                    fontSize: 11,
                    color: color.gfa200,
                    marginTop: 2,
                  }}
                >
                  {s.label}
                </div>
              </div>
            ))}
          </div>
          <p
            style={{
              fontFamily: font.sans,
              fontSize: 11,
              color: "rgba(158,202,225,0.5)",
              margin: 0,
            }}
          >
            GFA Furniture & Decor · Back-office Suite · © 2026 GFH Corp
          </p>
        </div>
      </div>

      {/* Right panel — form */}
      <div
        style={{
          flex: 1,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: 32,
        }}
      >
        <div style={{ width: "100%", maxWidth: 380 }}>
          <h2
            style={{
              fontFamily: font.serif,
              fontWeight: 600,
              fontSize: 27,
              color: color.gfa800,
              letterSpacing: "-0.02em",
              margin: "0 0 6px",
            }}
          >
            Welcome back
          </h2>
          <p
            style={{
              fontFamily: font.sans,
              fontSize: 13.5,
              color: color.gfa300,
              margin: "0 0 18px",
            }}
          >
            {activePortal === "customer"
              ? "Sign in to your GFH customer account to shop."
              : "Sign in to your GFH staff account to continue."}
          </p>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              padding: 4,
              borderRadius: radius.control,
              border: `1px solid ${color.gfa100}`,
              background: color.white,
              marginBottom: 20,
            }}
          >
            <button
              type="button"
              onClick={() => { setActivePortal("staff"); setError(""); setAccountCreatedNotice(false); }}
              style={{
                padding: "8px 12px",
                borderRadius: 6,
                border: "none",
                background: activePortal === "staff" ? color.gfa500 : "transparent",
                color: activePortal === "staff" ? color.white : color.gfa500,
                fontFamily: font.sans,
                fontSize: 13,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Staff
            </button>
            <button
              type="button"
              onClick={() => { setActivePortal("customer"); setError(""); setAccountCreatedNotice(false); }}
              style={{
                padding: "8px 12px",
                borderRadius: 6,
                border: "none",
                background: activePortal === "customer" ? color.gfa500 : "transparent",
                color: activePortal === "customer" ? color.white : color.gfa500,
                fontFamily: font.sans,
                fontSize: 13,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Customer
            </button>
          </div>

          {accountCreatedNotice && (
            <div
              style={{
                padding: "10px 12px",
                borderRadius: radius.control,
                background: "#dcfce7",
                color: "#166534",
                fontFamily: font.sans,
                fontSize: 13,
                fontWeight: 600,
                marginBottom: 16,
              }}
            >
              Account created. Please sign in.
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div style={{ marginBottom: 16 }}>
              <Label htmlFor="login-email">Email address</Label>
              <TextInput
                id="login-email"
                type="email"
                value={email}
                onChange={setEmail}
                placeholder="you@gfa.com.ph"
              />
            </div>

            <div style={{ marginBottom: 8 }}>
              <Label htmlFor="login-password">Password</Label>
              <div style={{ position: "relative" }}>
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  style={{
                    width: "100%",
                    padding: "9px 44px 9px 12px",
                    fontFamily: font.sans,
                    fontSize: 13,
                    border: `1.5px solid ${color.gfa100}`,
                    borderRadius: radius.control,
                    outline: "none",
                    color: color.ink,
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  style={{
                    position: "absolute",
                    right: 12,
                    top: "50%",
                    transform: "translateY(-50%)",
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    color: color.gfa300,
                    display: "flex",
                  }}
                >
                  {showPassword ? <IconEyeOff /> : <IconEye />}
                </button>
              </div>
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                marginBottom: 18,
              }}
            >
              <button type="button" onClick={() => setError("Contact your GFH administrator to reset your password.")} style={{ fontFamily: font.sans, fontSize: 12,
                  color: color.gfa500,
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  padding: 0,
                }}
              >
                Forgot password?
              </button>
            </div>

            {error && (
              <div
                style={{
                  marginBottom: 16,
                  padding: "11px 14px",
                  borderRadius: radius.control,
                  background: "#FEF2F2",
                  border: "1px solid #FECACA",
                  fontFamily: font.sans,
                  fontSize: 12.5,
                  color: color.statusRed,
                }}
              >
                {error}
              </div>
            )}

            <Button type="submit" disabled={loading}>
              {loading ? "Signing in…" : "Sign in"}
            </Button>
            <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", marginTop: 14 }}>
              {activePortal === "customer" ? (
                <button
                  type="button"
                  onClick={() => {
                    setAccountCreatedNotice(false);
                    setShowRegister(true);
                  }}
                  style={{
                    background: "none",
                    border: "none",
                    padding: 0,
                    fontFamily: font.sans,
                    fontSize: 12,
                    color: color.gfa500,
                    cursor: "pointer",
                  }}
                >
                  Create customer account
                </button>
              ) : (
                <a
                  href="/customer"
                  style={{
                    fontFamily: font.sans,
                    fontSize: 12,
                    color: color.gfa500,
                    textDecoration: "none",
                  }}
                >
                  Customer portal →
                </a>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
