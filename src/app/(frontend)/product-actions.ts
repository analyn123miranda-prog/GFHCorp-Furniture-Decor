'use server'

import { getSessionAction } from '@/app/(frontend)/auth-actions'
import type { Product, ProductStatus } from '@/legacy/data/catalog'
import { supabase } from '@/lib/supabase'

type ActionResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; message: string }

async function assertStaff() {
  const session = await getSessionAction()
  if (!session || session.role === 'Customer') {
    throw new Error('You are not authorized to manage products.')
  }
}

function productRowData(product: Product, legacyId: number) {
  return {
    name: product.name,
    description: product.description ?? '',
    sku: product.sku,
    collection: product.collection,
    category: product.category,
    fulfilment: product.fulfilment,
    material: product.material ?? '',
    dimensions: product.dimensions ?? '',
    weight_kg: product.weightKg ?? 0,
    assembly_required: product.assemblyRequired ?? false,
    retail_price: product.retailPrice ?? 0,
    status: product.status ?? 'Active',
    legacy_id: String(legacyId),
  }
}

function rowToProduct(row: Record<string, any>, fallback: Product): Product {
  return {
    ...fallback,
    id: Number(row.legacy_id ?? row.id ?? fallback.id),
    payloadId: row.id != null ? String(row.id) : undefined,
    name: row.name ?? fallback.name,
    sku: row.sku ?? fallback.sku,
    category: row.category ?? fallback.category,
    collection: row.collection ?? fallback.collection,
    status: row.status ?? fallback.status,
    description: row.description ?? fallback.description,
    material: row.material ?? fallback.material,
    dimensions: row.dimensions ?? fallback.dimensions,
    weightKg: Number(row.weight_kg ?? fallback.weightKg ?? 0),
    assemblyRequired: Boolean(row.assembly_required ?? fallback.assemblyRequired),
    fulfilment: row.fulfilment ?? fallback.fulfilment,
    retailPrice: Number(row.retail_price ?? fallback.retailPrice ?? 0),
    image: row.image ?? fallback.image,
  }
}

export async function saveProductAction(
  product: Product,
  actorEmail: string,
): Promise<ActionResult<Product>> {
  try {
    await assertStaff()

    let legacyId = product.id
    let rowId = product.payloadId

    if (!rowId && legacyId > 0) {
      const { data: existing } = await supabase
        .from('products')
        .select('id')
        .eq('legacy_id', String(legacyId))
        .limit(1)
        .maybeSingle()
      rowId = existing?.id
    }

    if (!rowId && product.sku) {
      const { data: existingBySku } = await supabase
        .from('products')
        .select('id, legacy_id')
        .eq('sku', product.sku)
        .limit(1)
        .maybeSingle()
      if (existingBySku) {
        rowId = existingBySku.id
        if (existingBySku.legacy_id) {
          legacyId = Number(existingBySku.legacy_id)
        }
      }
    }

    if (!rowId) {
      const { data: latest } = await supabase
        .from('products')
        .select('id, legacy_id')
        .order('id', { ascending: false })
        .limit(1)
        .maybeSingle()
      const maxLegacy = Number(latest?.legacy_id ?? latest?.id ?? 0)
      legacyId = (Number.isFinite(maxLegacy) ? maxLegacy : 0) + 1
    }

    const payload = productRowData(product, legacyId)

    let { data, error } = rowId
      ? await supabase.from('products').update(payload).eq('id', rowId).select().single()
      : await supabase.from('products').upsert(payload, { onConflict: 'sku' }).select().single()

    if (error && error.message.includes('products_sku_key')) {
      const retry = await supabase
        .from('products')
        .upsert(payload, { onConflict: 'sku' })
        .select()
        .single()
      if (retry.error) {
        return { ok: false, message: retry.error.message }
      }
      return { ok: true, data: rowToProduct(retry.data, product) }
    }

    if (error) {
      return { ok: false, message: error.message }
    }

    if (product.image && product.sku) {
      const bucket = process.env.SUPABASE_STORAGE_BUCKET || 'product-images'
      const mapPath = 'products/_image_map.json'
      let imageMap: Record<string, string> = {}
      const { data: existingMap } = await supabase.storage.from(bucket).download(mapPath)
      if (existingMap) {
        try {
          imageMap = JSON.parse(await existingMap.text())
        } catch {}
      }
      imageMap[product.sku] = product.image
      await supabase.storage
        .from(bucket)
        .upload(mapPath, Buffer.from(JSON.stringify(imageMap)), {
          contentType: 'application/json',
          upsert: true,
        })
    }

    return { ok: true, data: rowToProduct(data, product) }
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : 'Unable to save product.' }
  }
}

export async function setProductStatusAction(
  ids: number[],
  status: ProductStatus,
  actorEmail: string,
): Promise<ActionResult> {
  try {
    await assertStaff()
    const { error } = await supabase
      .from('products')
      .update({ status })
      .in('legacy_id', ids.map(String))

    if (error) return { ok: false, message: error.message }
    return { ok: true, data: undefined }
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : 'Unable to update products.' }
  }
}

export async function deleteProductAction(
  id: number,
  actorEmail: string,
): Promise<ActionResult> {
  try {
    await assertStaff()
    const { error } = await supabase
      .from('products')
      .delete()
      .eq('legacy_id', String(id))

    if (error) return { ok: false, message: error.message }
    return { ok: true, data: undefined }
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : 'Unable to delete product.' }
  }
}

export async function uploadProductImageAction(
  formData: FormData,
  actorEmail: string,
): Promise<ActionResult<{ id: string; url: string }>> {
  try {
    await assertStaff()
    const file = formData.get('file')
    if (!(file instanceof File) || file.size === 0) {
      return { ok: false, message: 'Choose an image to upload.' }
    }

    const bucket = process.env.SUPABASE_STORAGE_BUCKET || 'product-images'
    const ext = file.name.split('.').pop() || 'png'
    const filePath = `products/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`
    const buffer = Buffer.from(await file.arrayBuffer())

    let { error: uploadError } = await supabase.storage
      .from(bucket)
      .upload(filePath, buffer, {
        contentType: file.type || 'image/png',
        upsert: false,
      })

    if (uploadError && uploadError.message.toLowerCase().includes('not found')) {
      const { error: bucketError } = await supabase.storage.createBucket(bucket, {
        public: true,
      })
      if (!bucketError) {
        const retry = await supabase.storage
          .from(bucket)
          .upload(filePath, buffer, {
            contentType: file.type || 'image/png',
            upsert: false,
          })
        uploadError = retry.error
      }
    }

    if (uploadError) {
      return { ok: false, message: uploadError.message }
    }

    const { data: publicUrlData } = supabase.storage.from(bucket).getPublicUrl(filePath)
    return {
      ok: true,
      data: { id: filePath, url: publicUrlData.publicUrl },
    }
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : 'Unable to upload image.' }
  }
}
