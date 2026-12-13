$env:PATH += ";$env:USERPROFILE\.fly\bin"
(Get-Content .env.local -Raw).TrimStart([char]0xFEFF) -split "`r?`n" | Where-Object { $_ -and -not $_.StartsWith('#') } | fly secrets importimport type { CollectionConfig } from 'payload'

const categories = [
  'Living Room',
  'Bedroom',
  'Dining',
  'Office',
  'Lighting',
  'Decor & Accents',
]

const collections = [
  'Batanes Living',
  'Negros Bedroom',
  'Vigan Dining',
  'Capiz Lighting',
  'Burnay Edit',
  'Romblon Accents',
  'Iloilo Workspace',
  'Hablon Textiles',
]

export const Products: CollectionConfig = {
  slug: 'products',
  labels: {
    singular: 'Product',
    plural: 'Products',
  },
  admin: {
    useAsTitle: 'name',
    group: 'Furniture & Decor',
    defaultColumns: ['name', 'sku', 'category', 'status', 'retailPrice'],
    listSearchableFields: ['name', 'sku', 'material'],
    description: 'Durable furniture and decor catalogue used by the management system.',
  },
  access: {
    read: () => true,
  },
  defaultSort: 'name',
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Product',
          fields: [
            { name: 'name', type: 'text', required: true, index: true },
            { name: 'description', type: 'textarea' },
            {
              type: 'row',
              fields: [
                { name: 'sku', type: 'text', required: true, unique: true, index: true, admin: { width: '50%' } },
                { name: 'collection', type: 'select', required: true, options: collections, admin: { width: '50%' } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'category', type: 'select', required: true, options: categories, admin: { width: '50%' } },
                {
                  name: 'fulfilment',
                  type: 'select',
                  required: true,
                  options: ['In Stock', 'Made-to-Order'],
                  admin: { width: '50%' },
                },
              ],
            },
            {
              name: 'image',
              type: 'upload',
              relationTo: 'media',
              filterOptions: { mimeType: { contains: 'image' } },
            },
          ],
        },
        {
          label: 'Specification',
          fields: [
            { name: 'material', type: 'text' },
            {
              type: 'row',
              fields: [
                { name: 'dimensions', type: 'text', admin: { width: '50%' } },
                { name: 'weightKg', type: 'number', min: 0, admin: { width: '50%' } },
              ],
            },
            { name: 'assemblyRequired', type: 'checkbox', defaultValue: false },
            {
              name: 'finishes',
              type: 'array',
              admin: { initCollapsed: true },
              fields: [
                { name: 'name', type: 'text', required: true },
                { name: 'hex', type: 'text', required: true },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'leadMinWeeks',
                  type: 'number',
                  min: 1,
                  admin: {
                    width: '50%',
                    condition: (_, siblingData) => siblingData?.fulfilment === 'Made-to-Order',
                  },
                },
                {
                  name: 'leadMaxWeeks',
                  type: 'number',
                  min: 1,
                  admin: {
                    width: '50%',
                    condition: (_, siblingData) => siblingData?.fulfilment === 'Made-to-Order',
                  },
                },
              ],
            },
          ],
        },
        {
          label: 'Pricing & Supply',
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'costPrice', type: 'number', required: true, min: 0, admin: { width: '33.33%' } },
                { name: 'retailPrice', type: 'number', required: true, min: 0, admin: { width: '33.33%' } },
                { name: 'tradePrice', type: 'number', required: true, min: 0, admin: { width: '33.33%' } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'reorderLevel', type: 'number', required: true, min: 0, defaultValue: 0, admin: { width: '50%' } },
                { name: 'supplierId', type: 'number', required: true, admin: { width: '50%' } },
              ],
            },
            {
              name: 'priceHistory',
              type: 'array',
              admin: { initCollapsed: true },
              fields: [
                { name: 'date', type: 'text', required: true },
                { name: 'cost', type: 'number', required: true, min: 0 },
                { name: 'retail', type: 'number', required: true, min: 0 },
                { name: 'trade', type: 'number', required: true, min: 0 },
              ],
            },
          ],
        },
      ],
    },
    {
      name: 'legacyId',
      type: 'number',
      required: true,
      unique: true,
      index: true,
      admin: { position: 'sidebar', readOnly: true },
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'Active',
      options: ['Active', 'Draft', 'Discontinued'],
      admin: { position: 'sidebar' },
    },
    { name: 'discontinuedOn', type: 'date', admin: { position: 'sidebar' } },
    { name: 'hue', type: 'text', defaultValue: '#EFF3FF', admin: { position: 'sidebar' } },
  ],
  timestamps: true,
}
