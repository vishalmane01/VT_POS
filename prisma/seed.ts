import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting Hardware & Construction POS database seeding...');

  // 1. Create Default Settings
  await prisma.systemSettings.upsert({
    where: { id: 'default' },
    update: {},
    create: {
      id: 'default',
      shopName: 'Shree Samarth Hardware & Building Materials',
      shopAddress: 'Plot 42, Industrial Estate, Kolhapur-Sangli Road, MH 416005',
      shopMobile: '+91 98765 43210',
      shopEmail: 'contact@samarthhardware.com',
      gstin: '27ABCDE1234F1Z5',
      currency: 'INR',
      thermalPaperSize: '80mm',
      termsAndConditions: '1. Goods once sold are non-refundable without valid invoice. 2. Price includes applicable GST.',
    },
  });

  // 2. Create Users
  const hashedPassword = await bcrypt.hash('admin123', 10);
  const cashierPassword = await bcrypt.hash('cashier123', 10);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@hardwarepos.com' },
    update: {},
    create: {
      name: 'Vikram Patil (Owner)',
      email: 'admin@hardwarepos.com',
      password: hashedPassword,
      role: 'OWNER',
      active: true,
    },
  });

  const cashier = await prisma.user.upsert({
    where: { email: 'cashier@hardwarepos.com' },
    update: {},
    create: {
      name: 'Ramesh Pawar (Cashier)',
      email: 'cashier@hardwarepos.com',
      password: cashierPassword,
      role: 'CASHIER',
      active: true,
    },
  });

  // 3. Create Warehouse Locations
  const mainShop = await prisma.warehouseLocation.upsert({
    where: { code: 'MAIN_SHOP' },
    update: {},
    create: { name: 'Main Shop Counter', code: 'MAIN_SHOP', isDefault: true },
  });

  const godown1 = await prisma.warehouseLocation.upsert({
    where: { code: 'GODOWN_1' },
    update: {},
    create: { name: 'Godown 1 (Cement & Steel)', code: 'GODOWN_1', isDefault: false },
  });

  // 4. Create Hardware & Construction Units (Complete Set)
  const defaultUnits = [
    { name: 'Piece', symbol: 'Pcs', allowDecimals: false },
    { name: 'Bag', symbol: 'Bag', allowDecimals: false },
    { name: 'Kilogram', symbol: 'Kg', allowDecimals: true },
    { name: 'Gram', symbol: 'gm', allowDecimals: true },
    { name: 'Quintal', symbol: 'Qtl', allowDecimals: true },
    { name: 'Ton', symbol: 'Ton', allowDecimals: true },
    { name: 'Meter', symbol: 'Mtr', allowDecimals: true },
    { name: 'Feet', symbol: 'Ft', allowDecimals: true },
    { name: 'Square Feet', symbol: 'Sq.Ft', allowDecimals: true },
    { name: 'Square Meter', symbol: 'Sq.Mtr', allowDecimals: true },
    { name: 'Litre', symbol: 'Ltr', allowDecimals: true },
    { name: 'Box', symbol: 'Box', allowDecimals: false },
    { name: 'Packet', symbol: 'Pkt', allowDecimals: false },
    { name: 'Bundle', symbol: 'Bdl', allowDecimals: false },
    { name: 'Roll', symbol: 'Roll', allowDecimals: true },
    { name: 'Set', symbol: 'Set', allowDecimals: false },
    { name: 'Pair', symbol: 'Pair', allowDecimals: false },
    { name: 'Dozen', symbol: 'Dzn', allowDecimals: false },
  ];

  const seededUnits: Record<string, any> = {};
  for (const u of defaultUnits) {
    const unitObj = await prisma.unit.upsert({
      where: { symbol: u.symbol },
      update: { allowDecimals: u.allowDecimals },
      create: u,
    });
    seededUnits[u.symbol] = unitObj;
  }

  // Unit Conversions
  if (seededUnits['Ton'] && seededUnits['Kg']) {
    await prisma.unitConversion.deleteMany();
    await prisma.unitConversion.createMany({
      data: [
        { fromUnitId: seededUnits['Ton'].id, toUnitId: seededUnits['Kg'].id, conversionFactor: 1000 },
        { fromUnitId: seededUnits['Box'].id, toUnitId: seededUnits['Pcs'].id, conversionFactor: 20 },
        { fromUnitId: seededUnits['Bdl'].id, toUnitId: seededUnits['Pcs'].id, conversionFactor: 10 },
      ],
    });
  }

  // 5. Create Categories & Subcategories
  const catCement = await prisma.category.upsert({
    where: { code: 'CAT_CEMENT' },
    update: {},
    create: { name: 'Cement & Building Materials', code: 'CAT_CEMENT' },
  });

  const catSteel = await prisma.category.upsert({
    where: { code: 'CAT_STEEL' },
    update: {},
    create: { name: 'Steel & TMT Bars', code: 'CAT_STEEL' },
  });

  const catPlumbing = await prisma.category.upsert({
    where: { code: 'CAT_PLUMBING' },
    update: {},
    create: { name: 'Plumbing & Pipes', code: 'CAT_PLUMBING' },
  });

  const subPvcPipes = await prisma.category.upsert({
    where: { code: 'SUB_PVC_PIPES' },
    update: {},
    create: { name: 'PVC Pipes', code: 'SUB_PVC_PIPES', parentId: catPlumbing.id },
  });

  const catTools = await prisma.category.upsert({
    where: { code: 'CAT_TOOLS' },
    update: {},
    create: { name: 'Power Tools & Equipment', code: 'CAT_TOOLS' },
  });

  const catFasteners = await prisma.category.upsert({
    where: { code: 'CAT_FASTENERS' },
    update: {},
    create: { name: 'Fasteners & Bolts', code: 'CAT_FASTENERS' },
  });

  const catPaint = await prisma.category.upsert({
    where: { code: 'CAT_PAINT' },
    update: {},
    create: { name: 'Paint & Chemicals', code: 'CAT_PAINT' },
  });

  // 6. Create Brands
  const brandUltraTech = await prisma.brand.upsert({
    where: { code: 'ULTRA' },
    update: {},
    create: { name: 'UltraTech Cement', code: 'ULTRA', description: 'The Engineer’s Choice' },
  });

  const brandTata = await prisma.brand.upsert({
    where: { code: 'TATA' },
    update: {},
    create: { name: 'Tata Tiscon', code: 'TATA', description: 'Premium TMT Rebars' },
  });

  const brandSupreme = await prisma.brand.upsert({
    where: { code: 'SUPREME' },
    update: {},
    create: { name: 'Supreme Industries', code: 'SUPREME', description: 'Pipes & Fittings' },
  });

  const brandBosch = await prisma.brand.upsert({
    where: { code: 'BOSCH' },
    update: {},
    create: { name: 'Bosch Power Tools', code: 'BOSCH', description: 'German Precision Tools' },
  });

  const brandAsian = await prisma.brand.upsert({
    where: { code: 'ASIAN' },
    update: {},
    create: { name: 'Asian Paints', code: 'ASIAN', description: 'Apex Waterproofing' },
  });

  // 7. Create Products
  // Product 1: UltraTech Cement 53 Grade (Bag)
  const pCement = await prisma.product.upsert({
    where: { productCode: 'CEM-ULTRA-53' },
    update: {},
    create: {
      name: 'UltraTech Cement 53 Grade (50kg Bag)',
      productCode: 'CEM-ULTRA-53',
      sku: 'SKU-CEM-001',
      categoryId: catCement.id,
      brandId: brandUltraTech.id,
      unitId: seededUnits['Bag'].id,
      purchasePrice: 340,
      costPrice: 345,
      mrp: 420,
      sellingPrice: 390,
      contractorPrice: 380,
      wholesalePrice: 375,
      dealerPrice: 370,
      gstRate: 28,
      hsnSac: '2523',
      minStock: 50,
      currentStock: 440,
      description: 'Ordinary Portland Cement 53 Grade 50kg bag for high-strength RCC construction.',
    },
  });

  // Product 2: Tata Tiscon TMT Bars (Ton / Kg)
  const pTmt = await prisma.product.upsert({
    where: { productCode: 'STEEL-TATA-TMT' },
    update: {},
    create: {
      name: 'Tata Tiscon TMT Bar Fe500D',
      productCode: 'STEEL-TATA-TMT',
      sku: 'SKU-TMT-001',
      categoryId: catSteel.id,
      brandId: brandTata.id,
      unitId: seededUnits['Ton'].id,
      purchasePrice: 58000,
      costPrice: 58500,
      mrp: 68000,
      sellingPrice: 64000,
      contractorPrice: 63000,
      wholesalePrice: 62000,
      dealerPrice: 61500,
      gstRate: 18,
      hsnSac: '7214',
      minStock: 5,
      currentStock: 18.5,
      description: 'High strength earthquake resistant TMT rebars.',
    },
  });

  // Product 3: Supreme PVC Pipe 2 inch (Pcs)
  const pPvc = await prisma.product.upsert({
    where: { productCode: 'PVC-SUP-2INCH' },
    update: {},
    create: {
      name: 'Supreme PVC Pipe 2 inch Schedule 40 (6m Pipe)',
      productCode: 'PVC-SUP-2INCH',
      sku: 'SKU-PVC-2INCH',
      categoryId: catPlumbing.id,
      subcategoryId: subPvcPipes.id,
      brandId: brandSupreme.id,
      unitId: seededUnits['Pcs'].id,
      purchasePrice: 280,
      costPrice: 290,
      mrp: 450,
      sellingPrice: 395,
      contractorPrice: 380,
      gstRate: 18,
      hsnSac: '3917',
      minStock: 20,
      currentStock: 120,
      description: '6 Meter Rigid PVC Pipe 6Kg/cm2 pressure class.',
    },
  });

  // Product 4: Bosch Impact Drill (Pcs)
  const pDrill = await prisma.product.upsert({
    where: { productCode: 'TOOL-BOSCH-GSB13RE' },
    update: {},
    create: {
      name: 'Bosch GSB 13 RE Professional Impact Drill 600W',
      productCode: 'TOOL-BOSCH-GSB13RE',
      sku: 'SKU-BOSCH-DRILL',
      categoryId: catTools.id,
      brandId: brandBosch.id,
      unitId: seededUnits['Pcs'].id,
      purchasePrice: 2850,
      costPrice: 2900,
      mrp: 4200,
      sellingPrice: 3590,
      contractorPrice: 3450,
      gstRate: 18,
      hsnSac: '8467',
      minStock: 2,
      currentStock: 5,
      description: 'Heavy duty 600W impact drill with reverse gear & variable speed control.',
    },
  });

  // Product 5: Asian Paints Apex Exterior Paint (Litre)
  await prisma.product.upsert({
    where: { productCode: 'PAINT-ASIAN-APEX20L' },
    update: {},
    create: {
      name: 'Asian Paints Apex Weatherproof Emulsion 20L',
      productCode: 'PAINT-ASIAN-APEX20L',
      sku: 'SKU-PAINT-APEX-20L',
      categoryId: catPaint.id,
      brandId: brandAsian.id,
      unitId: seededUnits['Ltr'].id,
      purchasePrice: 3100,
      costPrice: 3150,
      mrp: 4500,
      sellingPrice: 3850,
      contractorPrice: 3750,
      gstRate: 18,
      hsnSac: '3209',
      minStock: 5,
      currentStock: 35,
      description: 'Smooth exterior emulsion with 7 year weather proof warranty.',
    },
  });

  // 8. Create Customers
  await prisma.customer.upsert({
    where: { mobile: '9999999999' },
    update: {},
    create: {
      name: 'Walk-in Cash Customer',
      mobile: '9999999999',
      customerType: 'WALK_IN',
      creditLimit: 0,
      openingBalance: 0,
      currentBalance: 0,
    },
  });

  await prisma.customer.upsert({
    where: { mobile: '9822012345' },
    update: {},
    create: {
      name: 'Raj Builders & Developers',
      mobile: '9822012345',
      email: 'rajconstructions@gmail.com',
      address: 'Near New Bus Stand, Kolhapur',
      gstin: '27AAACR1234K1Z2',
      customerType: 'CONTRACTOR',
      creditLimit: 200000,
      openingBalance: 45000,
      currentBalance: 45000,
      notes: 'Trusted contractor. 30-day payment term.',
    },
  });

  // 9. Create Suppliers
  await prisma.supplier.upsert({
    where: { mobile: '9422011111' },
    update: {},
    create: {
      name: 'Sanjay Shah',
      company: 'UltraTech Cement Regional Depot',
      mobile: '9422011111',
      email: 'sales@ultratechdepot.com',
      address: 'MIDC Shiroli, Kolhapur',
      gstin: '27AAACU5678J1Z9',
      paymentTerms: '15 Days',
      openingBalance: 120000,
      currentBalance: 120000,
    },
  });

  console.log('✅ Seeding completed successfully!');
  console.log('📦 Units Seeded: Pcs, Bag, Kg, gm, Qtl, Ton, Mtr, Ft, Sq.Ft, Sq.Mtr, Ltr, Box, Pkt, Bdl, Roll, Set, Pair, Dzn');
}

main()
  .catch((e) => {
    console.error('❌ Seeding error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
