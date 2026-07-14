import { createClient } from '@supabase/supabase-js'
import * as crypto from 'crypto'
import * as fs from 'fs'
import * as path from 'path'

function loadEnv() {
  const envPath = path.resolve(import.meta.dirname, '..', '.env.local')
  const content = fs.readFileSync(envPath, 'utf-8')
  for (const line of content.split('\n')) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const eq = trimmed.indexOf('=')
    if (eq === -1) continue
    const key = trimmed.slice(0, eq).trim()
    const val = trimmed.slice(eq + 1).trim()
    process.env[key] = val
  }
}

loadEnv()

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!
const encryptionKey = process.env.PASSWORD_ENCRYPTION_KEY!

const adminClient = createClient(supabaseUrl, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
})

function encrypt(plaintext: string): string {
  const key = Buffer.from(encryptionKey, 'hex')
  const iv = crypto.randomBytes(16)
  const cipher = crypto.createCipheriv('aes-256-cbc', key, iv)
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf-8'), cipher.final()])
  return iv.toString('hex') + ':' + encrypted.toString('hex')
}

function generatePassword(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#'
  let pwd = ''
  for (let i = 0; i < 12; i++) {
    pwd += chars[Math.floor(Math.random() * chars.length)]
  }
  return pwd
}

type SeedUser = {
  email: string
  fullName: string
  role: 'mesero' | 'cocina' | 'cajero' | 'admin'
}

const SEED_USERS: SeedUser[] = [
  { email: 'mesero@casaagora.com.co', fullName: 'Mesero Prueba', role: 'mesero' },
  { email: 'cocina@casaagora.com.co', fullName: 'Cocina Prueba', role: 'cocina' },
  { email: 'cajero@casaagora.com.co', fullName: 'Cajero Prueba', role: 'cajero' },
  { email: 'admin2@casaagora.com.co', fullName: 'Admin Secundario', role: 'admin' },
]

async function seed() {
  const results: { email: string; password: string; role: string }[] = []

  for (const u of SEED_USERS) {
    const password = generatePassword()

    const { data: authUser, error } = await adminClient.auth.admin.createUser({
      email: u.email,
      password,
      email_confirm: true,
      user_metadata: { full_name: u.fullName },
    })
    if (error) {
      if (error.message.includes('already exists') || error.message.includes('duplicate')) {
        console.log(`  ↪ Ya existe: ${u.email} (saltando)`)
        results.push({ email: u.email, password: '[ya existe]', role: u.role })
      } else {
        console.error(`  ✗ Error creando ${u.email}:`, error.message)
      }
      continue
    }

    await (adminClient.from('profiles') as any)
      .update({ full_name: u.fullName, role: u.role })
      .eq('id', authUser.user.id)

    const encrypted = encrypt(password)
    await (adminClient.from('encrypted_passwords') as any).insert({
      user_id: authUser.user.id,
      encrypted_password: encrypted,
    })

    console.log(`  ✓ Creado: ${u.email} / ${password} (${u.role})`)
    results.push({ email: u.email, password, role: u.role })
  }

  console.log('\n═══════════════════════════════════════')
  console.log('  USUARIOS DE PRUEBA')
  console.log('═══════════════════════════════════════')
  for (const r of results) {
    console.log(`  ${r.role.padEnd(8)} → ${r.email}  /  ${r.password}`)
  }
  console.log('═══════════════════════════════════════\n')
}

seed().catch(console.error)
