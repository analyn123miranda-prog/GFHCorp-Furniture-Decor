'use server'

import crypto from 'crypto'
import { cookies } from 'next/headers'
import { ADMIN_USERS } from '@/legacy/data/admin'
import { supabase } from '@/lib/supabase'

export type SessionUser = {
  name: string
  email: string
  initials: string
  role: string
}

const SESSION_COOKIE = 'gfh_fd_session'
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7 // 7 days

function getSessionSecret(): string {
  return process.env.SESSION_SECRET || process.env.PAYLOAD_SECRET || 'local-dev-session-secret'
}

function initialsOf(name: string): string {
  return (
    name
      .split(' ')
      .filter(Boolean)
      .map((w) => w[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || 'GF'
  )
}

function signSession(user: SessionUser): string {
  const payload = Buffer.from(
    JSON.stringify({
      user,
      exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
    }),
  ).toString('base64url')
  const sig = crypto.createHmac('sha256', getSessionSecret()).update(payload).digest('base64url')
  return `${payload}.${sig}`
}

function verifySession(token: string | undefined): SessionUser | null {
  if (!token) return null
  const [payload, sig] = token.split('.')
  if (!payload || !sig) return null

  const expected = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payload)
    .digest('base64url')
  const sigBuf = Buffer.from(sig)
  const expectedBuf = Buffer.from(expected)
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null
  }

  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      user?: SessionUser
      exp?: number
    }
    if (!parsed.user || !parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null
    }
    return parsed.user
  } catch {
    return null
  }
}

async function setSessionCookie(user: SessionUser) {
  const store = await cookies()
  store.set(SESSION_COOKIE, signSession(user), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  })
}

export async function getSessionAction(): Promise<SessionUser | null> {
  const store = await cookies()
  return verifySession(store.get(SESSION_COOKIE)?.value)
}

export async function logoutAction(): Promise<void> {
  const store = await cookies()
  store.delete(SESSION_COOKIE)
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex')
  const derived = crypto.scryptSync(password, salt, 64).toString('hex')
  return `${salt}:${derived}`
}

function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, key] = storedHash.split(':')
  if (!salt || !key) return false
  const derived = crypto.scryptSync(password, salt, 64)
  const keyBuf = Buffer.from(key, 'hex')
  if (derived.length !== keyBuf.length) return false
  return crypto.timingSafeEqual(derived, keyBuf)
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a)
  const bufB = Buffer.from(b)
  if (bufA.length !== bufB.length) return false
  return crypto.timingSafeEqual(bufA, bufB)
}

const STORAGE_BUCKET = process.env.SUPABASE_STORAGE_BUCKET || 'product-images'
const ACCOUNTS_PATH = 'products/_customer_accounts.json'

type StoredAccount = {
  full_name: string
  email: string
  mobile: string
  password_hash: string
  role: 'customer'
}

async function readStorageAccounts(): Promise<StoredAccount[]> {
  const { data } = await supabase.storage.from(STORAGE_BUCKET).download(ACCOUNTS_PATH)
  if (!data) return []
  try {
    return JSON.parse(await data.text()) as StoredAccount[]
  } catch {
    return []
  }
}

async function writeStorageAccounts(accounts: StoredAccount[]) {
  await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(ACCOUNTS_PATH, Buffer.from(JSON.stringify(accounts)), {
      contentType: 'application/json',
      upsert: true,
    })
}

export async function registerCustomerAction(input: {
  fullName: string
  email: string
  mobile: string
  password: string
}): Promise<{ ok: true } | { ok: false; field?: string; message: string }> {
  const fullName = input.fullName.trim()
  const email = input.email.trim().toLowerCase()
  const mobile = input.mobile.trim()
  const password = input.password

  if (!fullName) return { ok: false, field: 'fullName', message: 'Full name is required.' }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, field: 'email', message: 'Enter a valid email address.' }
  }
  if (!/^09\d{9}$/.test(mobile)) {
    return { ok: false, field: 'mobile', message: 'Enter a valid Philippine mobile number (09XXXXXXXXX).' }
  }
  if (password.length < 8) {
    return { ok: false, field: 'password', message: 'Password must be at least 8 characters.' }
  }

  const { data: existing } = await supabase
    .from('customer_accounts')
    .select('id')
    .eq('email', email)
    .limit(1)
    .maybeSingle()

  if (existing) {
    return { ok: false, field: 'email', message: 'This email is already registered.' }
  }

  const passwordHash = hashPassword(password)
  const { error } = await supabase.from('customer_accounts').insert({
    full_name: fullName,
    email,
    mobile,
    password_hash: passwordHash,
    role: 'customer',
  })

  if (error) {
    if (error.message.includes('customer_accounts')) {
      const accounts = await readStorageAccounts()
      if (accounts.some((a) => a.email === email)) {
        return { ok: false, field: 'email', message: 'This email is already registered.' }
      }
      accounts.push({
        full_name: fullName,
        email,
        mobile,
        password_hash: passwordHash,
        role: 'customer',
      })
      await writeStorageAccounts(accounts)
      return { ok: true }
    }
    return { ok: false, message: error.message }
  }

  return { ok: true }
}

export async function loginCustomerAction(input: {
  email: string
  password: string
}): Promise<{ ok: true; user: SessionUser } | { ok: false; message: string }> {
  const email = input.email.trim().toLowerCase()
  const { data, error } = await supabase
    .from('customer_accounts')
    .select('full_name, email, password_hash, role')
    .eq('email', email)
    .limit(1)
    .maybeSingle()

  let account: StoredAccount | null = data as StoredAccount | null
  if (error && error.message.includes('customer_accounts')) {
    const accounts = await readStorageAccounts()
    account = accounts.find((a) => a.email === email) ?? null
  }

  if (!account) {
    return { ok: false, message: 'Invalid email or password.' }
  }
  if (account.role !== 'customer') {
    return { ok: false, message: 'Invalid account role.' }
  }
  if (!verifyPassword(input.password, account.password_hash)) {
    return { ok: false, message: 'Invalid email or password.' }
  }

  const user: SessionUser = {
    name: account.full_name,
    email: account.email,
    initials: initialsOf(account.full_name),
    role: 'Customer',
  }
  await setSessionCookie(user)
  return { ok: true, user }
}

export async function loginStaffAction(input: {
  email: string
  password: string
}): Promise<{ ok: true; user: SessionUser } | { ok: false; message: string }> {
  const email = input.email.trim().toLowerCase()
  const password = input.password

  if (!email || !password) {
    return { ok: false, message: 'Please enter your email and password.' }
  }

  const staff = ADMIN_USERS.find(
    (u) => u.status === 'Active' && u.email.toLowerCase() === email,
  )
  if (!staff) {
    return { ok: false, message: 'Invalid staff email or inactive account.' }
  }

  // Enforce shared staff password when configured in environment / Fly.io secrets
  const configuredPassword = process.env.STAFF_ACCESS_PASSWORD?.trim()
  if (configuredPassword && !safeEqual(password, configuredPassword)) {
    return { ok: false, message: 'Invalid email or password.' }
  }

  const user: SessionUser = {
    name: staff.name,
    email: staff.email,
    initials: initialsOf(staff.name),
    role: staff.role,
  }
  await setSessionCookie(user)
  return { ok: true, user }
}