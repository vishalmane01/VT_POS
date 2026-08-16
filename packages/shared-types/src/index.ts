export enum Role {
  OWNER = 'OWNER',
  MANAGER = 'MANAGER',
  CASHIER = 'CASHIER',
  INVENTORY_STAFF = 'INVENTORY_STAFF',
  ACCOUNTANT = 'ACCOUNTANT',
}

export enum CustomerType {
  WALK_IN = 'WALK_IN',
  INDIVIDUAL = 'INDIVIDUAL',
  CONTRACTOR = 'CONTRACTOR',
  BUILDER = 'BUILDER',
  ENGINEER = 'ENGINEER',
  ARCHITECT = 'ARCHITECT',
  COMPANY = 'COMPANY',
  DEALER = 'DEALER',
  GOVERNMENT = 'GOVERNMENT',
  OTHER = 'OTHER',
}

export enum StockMovementType {
  OPENING_STOCK = 'OPENING_STOCK',
  PURCHASE = 'PURCHASE',
  SALE = 'SALE',
  RETURN = 'RETURN',
  DAMAGE = 'DAMAGE',
  ADJUSTMENT = 'ADJUSTMENT',
  TRANSFER_IN = 'TRANSFER_IN',
  TRANSFER_OUT = 'TRANSFER_OUT',
  RESERVATION = 'RESERVATION',
}

export enum PaymentMethod {
  CASH = 'CASH',
  UPI = 'UPI',
  DEBIT_CARD = 'DEBIT_CARD',
  CREDIT_CARD = 'CREDIT_CARD',
  BANK_TRANSFER = 'BANK_TRANSFER',
  CREDIT_UDHAR = 'CREDIT_UDHAR',
  SPLIT = 'SPLIT',
}

export enum TransactionStatus {
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
  PENDING = 'PENDING',
  RETURNED = 'RETURNED',
  PARTIALLY_RETURNED = 'PARTIALLY_RETURNED',
}

export interface UserDTO {
  id: string;
  name: string;
  email: string;
  role: Role;
  active: boolean;
  createdAt: string;
}

export interface CategoryDTO {
  id: string;
  name: string;
  code: string;
  parentId?: string | null;
  subcategories?: CategoryDTO[];
  active: boolean;
}

export interface BrandDTO {
  id: string;
  name: string;
  code: string;
  description?: string;
  active: boolean;
}

export interface UnitDTO {
  id: string;
  name: string;
  symbol: string;
  allowDecimals: boolean;
}

export interface UnitConversionDTO {
  id: string;
  fromUnitId: string;
  fromUnitName: string;
  toUnitId: string;
  toUnitName: string;
  conversionFactor: number;
}

export interface ProductVariantDTO {
  id: string;
  productId: string;
  name: string;
  sku: string;
  size?: string;
  grade?: string;
  material?: string;
  color?: string;
  purchasePrice: number;
  mrp: number;
  sellingPrice: number;
  contractorPrice: number;
  wholesalePrice: number;
  dealerPrice: number;
  currentStock: number;
  active: boolean;
}

export interface ProductSpecificationDTO {
  id: string;
  productId: string;
  key: string;
  value: string;
}

export interface ProductDTO {
  id: string;
  name: string;
  productCode: string;
  sku: string;
  categoryId: string;
  categoryName?: string;
  subcategoryId?: string | null;
  subcategoryName?: string | null;
  brandId: string;
  brandName?: string;
  unitId: string;
  unitSymbol?: string;
  gstRate: number;
  hsnSac: string;
  mrp: number;
  sellingPrice: number;
  contractorPrice: number;
  wholesalePrice: number;
  dealerPrice: number;
  minStock: number;
  currentStock: number;
  description?: string;
  imageUrl?: string;
  active: boolean;
  variants?: ProductVariantDTO[];
  specifications?: ProductSpecificationDTO[];
}

export interface CustomerDTO {
  id: string;
  name: string;
  mobile: string;
  email?: string;
  address?: string;
  gstin?: string;
  customerType: CustomerType;
  creditLimit: number;
  openingBalance: number;
  currentBalance: number;
  notes?: string;
  active: boolean;
}

export interface SupplierDTO {
  id: string;
  name: string;
  company: string;
  mobile: string;
  email?: string;
  address?: string;
  gstin?: string;
  paymentTerms?: string;
  openingBalance: number;
  currentBalance: number;
  active: boolean;
}

export interface CartItemDTO {
  productId: string;
  variantId?: string;
  name: string;
  sku: string;
  unitSymbol: string;
  allowDecimals: boolean;
  quantity: number;
  unitPrice: number;
  mrp: number;
  discountPercentage: number;
  discountAmount: number;
  gstRate: number;
  hsnSac: string;
  taxableAmount: number;
  taxAmount: number;
  totalAmount: number;
}

export interface SaleTransactionDTO {
  id: string;
  invoiceNumber: string;
  invoiceDate: string;
  customerId?: string;
  customerName: string;
  customerMobile?: string;
  customerAddress?: string;
  customerType: CustomerType;
  subtotal: number;
  discountTotal: number;
  taxTotal: number;
  cgstTotal: number;
  sgstTotal: number;
  igstTotal: number;
  grandTotal: number;
  paidAmount: number;
  dueAmount: number;
  paymentMethod: PaymentMethod;
  status: TransactionStatus;
  notes?: string;
  cashierName: string;
  items: CartItemDTO[];
}

export interface DashboardStatsDTO {
  todaySales: number;
  todayOrdersCount: number;
  todayProfit: number;
  cashCollection: number;
  upiCollection: number;
  creditSalesTotal: number;
  customerOutstandingTotal: number;
  supplierPayableTotal: number;
  lowStockCount: number;
  topSellingProducts: { name: string; quantity: number; revenue: number }[];
  salesTrend: { date: string; sales: number }[];
}
