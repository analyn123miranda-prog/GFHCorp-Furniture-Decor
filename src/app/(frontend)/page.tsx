import { connection } from 'next/server'
import App from '@/legacy/App'
import { getSessionAction } from '@/app/(frontend)/auth-actions'
import type { Product } from '@/legacy/data/catalog'
import { supabase } from '@/lib/supabase'

function supabaseRowToLegacy(row: Record<string, any>): Product {
  const numericId = Number(row.id ?? row.legacy_id ?? 0)
  return {
    id: Number.isFinite(numericId) ? numericId : 0,
    payloadId: row.id != null ? String(row.id) : undefined,
    name: row.name ?? '',
    sku: row.sku ?? '',
    category: row.category ?? 'Living Room',
    collection: row.collection ?? 'Batanes Living',
    status: row.status ?? 'Active',
    description: row.description ?? '',
    material: row.material ?? '',
    finishes: Array.isArray(row.finishes) ? row.finishes : [],
    dimensions: row.dimensions ?? '',
    weightKg: Number(row.weight_kg ?? 0),
    assemblyRequired: Boolean(row.assembly_required ?? false),
    fulfilment: row.fulfilment ?? 'In Stock',
    leadTimeWeeks: null,
    costPrice: Number(row.cost_price || Math.round(Number(row.retail_price ?? 0) * 0.45)),
    retailPrice: Number(row.retail_price ?? 0),
    tradePrice: Number(row.trade_price || Math.round(Number(row.retail_price ?? 0) * 0.75)),
    reorderLevel: Number(row.reorder_level ?? 10),
    supplierId: Number(row.supplier_id ?? 1),
    discontinuedOn: row.discontinued_on ?? undefined,
    priceHistory: Array.isArray(row.price_history) ? row.price_history : [],
    hue: row.hue ?? '#EFF3FF',
    image: row.image ?? undefined,
    imageId: undefined,
  }
}

export default async function HomePage() {
  await connection()
  const session = await getSessionAction()
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .order('legacy_id', { ascending: true })

  if (error) {
    console.error('Failed to fetch products from Supabase:', error.message)
  }

  let imageMap: Record<string, string> = {}
  const bucket = process.env.SUPABASE_STORAGE_BUCKET || 'product-images'
  const { data: mapFile } = await supabase.storage.from(bucket).download('products/_image_map.json')
  if (mapFile) {
    try {
      imageMap = JSON.parse(await mapFile.text())
    } catch {}
  }

  const initialProducts = (data ?? []).map((row) => {
    const p = supabaseRowToLegacy(row)
    return { ...p, image: p.image ?? imageMap[p.sku] }
  })

  return <App initialProducts={initialProducts} initialUser={session} />
}
