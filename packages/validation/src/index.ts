import { z } from 'zod';
import { Role, CustomerType, PaymentMethod, StockMovementType } from '@hardware-pos/shared-types';

export const LoginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const ProductSchema = z.object({
  name: z.string().min(2, 'Product name is required'),
  productCode: z.string().min(1, 'Product code is required'),
  sku: z.string().optional().nullable(),
  categoryId: z.string().min(1, 'Category is required'),
  subcategoryId: z.string().optional().nullable(),
  brandId: z.string().optional().nullable(),
  unitId: z.string().min(1, 'Unit is required'),
  mrp: z.number().min(0).optional(),
  sellingPrice: z.number().min(0, 'Selling price cannot be negative'),
  contractorPrice: z.number().min(0).optional(),
  wholesalePrice: z.number().min(0).optional(),
  dealerPrice: z.number().min(0).optional(),
  purchasePrice: z.number().min(0).optional(),
  gstRate: z.number().min(0).max(100).optional().default(18),
  hsnSac: z.string().optional().default('7318'),
  minStock: z.number().min(0).optional().default(5),
  currentStock: z.number().min(0).optional().default(0),
  description: z.string().optional(),
});

export const CustomerSchema = z.object({
  name: z.string().min(2, 'Customer name is required'),
  mobile: z.string().min(10, 'Mobile number must be at least 10 digits'),
  email: z.string().email().optional().or(z.literal('')),
  address: z.string().optional(),
  gstin: z.string().optional(),
  customerType: z.nativeEnum(CustomerType).default(CustomerType.WALK_IN),
  creditLimit: z.number().min(0).default(50000),
  openingBalance: z.number().default(0),
});

export const CartItemSchema = z.object({
  productId: z.string().min(1),
  variantId: z.string().optional(),
  quantity: z.number().positive('Quantity must be greater than 0'),
  unitPrice: z.number().min(0),
  discountPercentage: z.number().min(0).max(100).default(0),
});

export const CheckoutSchema = z.object({
  customerId: z.string().optional().nullable(),
  customerName: z.string().min(1, 'Customer name is required'),
  customerMobile: z.string().optional().nullable(),
  customerAddress: z.string().optional().nullable(),
  items: z.array(CartItemSchema).min(1, 'Cart cannot be empty'),
  paymentMethod: z.nativeEnum(PaymentMethod),
  paidAmount: z.number().min(0),
  labourCharge: z.number().min(0).optional().default(0),
  transportationCharge: z.number().min(0).optional().default(0),
  notes: z.string().optional(),
});

export const StockAdjustSchema = z.object({
  productId: z.string().min(1, 'Product ID is required'),
  quantityDelta: z.number(), // positive to add stock, negative to decrease
  movementType: z.nativeEnum(StockMovementType).default(StockMovementType.ADJUSTMENT),
  notes: z.string().optional(),
});

export type LoginInput = z.infer<typeof LoginSchema>;
export type ProductInput = z.infer<typeof ProductSchema>;
export type CustomerInput = z.infer<typeof CustomerSchema>;
export type CartItemInput = z.infer<typeof CartItemSchema>;
export type CheckoutInput = z.infer<typeof CheckoutSchema>;
export type StockAdjustInput = z.infer<typeof StockAdjustSchema>;
