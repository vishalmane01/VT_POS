import { create } from 'zustand';
import { CartItemDTO, PaymentMethod, CustomerDTO, CustomerType } from '@hardware-pos/shared-types';
import { calculateTax } from '@hardware-pos/utilities';

interface CartState {
  items: CartItemDTO[];
  selectedCustomer: CustomerDTO | null;
  walkInName: string;
  walkInMobile: string;
  walkInAddress: string;
  paymentMethod: PaymentMethod;
  paidAmount: number;
  labourCharge: number;
  transportationCharge: number;
  notes: string;
  priceLevel: 'sellingPrice' | 'contractorPrice' | 'wholesalePrice' | 'dealerPrice';
  editingSaleId: string | null;
  editingInvoiceNumber: string | null;

  addItem: (item: any, quantity?: number) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  updateUnitPrice: (productId: string, unitPrice: number) => void;
  updateDiscount: (productId: string, discountPercentage: number) => void;
  removeItem: (productId: string) => void;
  clearCart: () => void;
  loadSaleForEdit: (sale: any) => void;
  cancelEditSale: () => void;
  setCustomer: (customer: CustomerDTO | null) => void;
  setWalkInName: (name: string) => void;
  setWalkInMobile: (mobile: string) => void;
  setWalkInAddress: (address: string) => void;
  setPaymentMethod: (method: PaymentMethod) => void;
  setPaidAmount: (amount: number) => void;
  setLabourCharge: (charge: number) => void;
  setTransportationCharge: (charge: number) => void;
  setPriceLevel: (level: 'sellingPrice' | 'contractorPrice' | 'wholesalePrice' | 'dealerPrice') => void;

  getSubtotal: () => number;
  getTaxTotal: () => number;
  getGrandTotal: () => number;
}

export const useCartStore = create<CartState>((set, get) => ({
  items: [],
  selectedCustomer: null,
  walkInName: 'Walk-in Cash Customer',
  walkInMobile: '',
  walkInAddress: '',
  paymentMethod: PaymentMethod.CASH,
  paidAmount: 0,
  labourCharge: 0,
  transportationCharge: 0,
  notes: '',
  priceLevel: 'sellingPrice',
  editingSaleId: null,
  editingInvoiceNumber: null,

  addItem: (product, quantity = 1) => {
    const { items, priceLevel } = get();
    const existingIndex = items.findIndex((i) => i.productId === product.id);

    const activePrice = product[priceLevel] || product.sellingPrice || 0;

    if (existingIndex >= 0) {
      const updated = [...items];
      updated[existingIndex].quantity += quantity;

      const tax = calculateTax({
        unitPrice: updated[existingIndex].unitPrice,
        quantity: updated[existingIndex].quantity,
        discountPercentage: updated[existingIndex].discountPercentage,
        gstRate: updated[existingIndex].gstRate,
        taxInclusive: true, // Product selling price is inclusive of GST
      });

      updated[existingIndex].taxableAmount = tax.taxableAmount;
      updated[existingIndex].taxAmount = tax.totalTax;
      updated[existingIndex].totalAmount = tax.grandTotal;

      set({ items: updated });
    } else {
      const tax = calculateTax({
        unitPrice: activePrice,
        quantity,
        gstRate: product.gstRate || 18,
        taxInclusive: true, // Product selling price is inclusive of GST
      });

      const newItem: CartItemDTO = {
        productId: product.id,
        name: product.name,
        sku: product.sku,
        unitSymbol: product.unit?.symbol || 'Pcs',
        allowDecimals: product.unit?.allowDecimals ?? true,
        quantity,
        unitPrice: activePrice,
        mrp: product.mrp || activePrice,
        discountPercentage: 0,
        discountAmount: 0,
        gstRate: product.gstRate || 18,
        hsnSac: product.hsnSac || '7318',
        taxableAmount: tax.taxableAmount,
        taxAmount: tax.totalTax,
        totalAmount: tax.grandTotal,
      };

      set({ items: [...items, newItem] });
    }
  },

  updateQuantity: (productId, quantity) => {
    const validQty = Math.max(0, isNaN(quantity) ? 0 : quantity);
    const updated = get().items.map((item) => {
      if (item.productId === productId) {
        const tax = calculateTax({
          unitPrice: item.unitPrice,
          quantity: validQty,
          discountPercentage: item.discountPercentage,
          gstRate: item.gstRate,
          taxInclusive: true,
        });
        return {
          ...item,
          quantity: validQty,
          taxableAmount: tax.taxableAmount,
          taxAmount: tax.totalTax,
          totalAmount: tax.grandTotal,
        };
      }
      return item;
    });
    set({ items: updated });
  },

  updateUnitPrice: (productId, unitPrice) => {
    const updated = get().items.map((item) => {
      if (item.productId === productId) {
        const tax = calculateTax({
          unitPrice,
          quantity: item.quantity,
          discountPercentage: item.discountPercentage,
          gstRate: item.gstRate,
          taxInclusive: true,
        });
        return {
          ...item,
          unitPrice,
          taxableAmount: tax.taxableAmount,
          taxAmount: tax.totalTax,
          totalAmount: tax.grandTotal,
        };
      }
      return item;
    });
    set({ items: updated });
  },

  updateDiscount: (productId, discountPercentage) => {
    const updated = get().items.map((item) => {
      if (item.productId === productId) {
        const tax = calculateTax({
          unitPrice: item.unitPrice,
          quantity: item.quantity,
          discountPercentage,
          gstRate: item.gstRate,
          taxInclusive: true,
        });
        return {
          ...item,
          discountPercentage,
          discountAmount: tax.discountAmount,
          taxableAmount: tax.taxableAmount,
          taxAmount: tax.totalTax,
          totalAmount: tax.grandTotal,
        };
      }
      return item;
    });
    set({ items: updated });
  },

  removeItem: (productId) => {
    set({ items: get().items.filter((i) => i.productId !== productId) });
  },

  clearCart: () => {
    set({
      editingSaleId: null,
      editingInvoiceNumber: null,
      items: [],
      selectedCustomer: null,
      walkInName: 'Walk-in Cash Customer',
      walkInMobile: '',
      walkInAddress: '',
      paymentMethod: PaymentMethod.CASH,
      paidAmount: 0,
      labourCharge: 0,
      transportationCharge: 0,
      notes: '',
    });
  },

  loadSaleForEdit: (sale: any) => {
    const formattedItems: CartItemDTO[] = (sale.items || []).map((item: any) => {
      const tax = calculateTax({
        unitPrice: item.unitPrice,
        quantity: item.quantity,
        discountPercentage: item.discountPercentage || 0,
        gstRate: item.gstRate || 18,
        taxInclusive: true,
      });

      return {
        productId: item.productId,
        variantId: item.variantId || undefined,
        name: item.productName || item.product?.name || 'Product',
        sku: item.sku || 'SKU',
        unitSymbol: item.unitSymbol || 'Pcs',
        allowDecimals: true,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        mrp: item.mrp || item.unitPrice,
        discountPercentage: item.discountPercentage || 0,
        discountAmount: item.discountAmount || tax.discountAmount,
        gstRate: item.gstRate || 18,
        hsnSac: item.hsnSac || '7318',
        taxableAmount: item.taxableAmount || tax.taxableAmount,
        taxAmount: item.taxAmount || tax.totalTax,
        totalAmount: item.totalAmount || tax.grandTotal,
      };
    });

    set({
      editingSaleId: sale.id,
      editingInvoiceNumber: sale.invoiceNumber,
      items: formattedItems,
      selectedCustomer: sale.customer || null,
      walkInName: sale.customerName || sale.customer?.name || 'Walk-in Customer',
      walkInMobile: sale.customerMobile || sale.customer?.mobile || '',
      walkInAddress: sale.customerAddress || sale.customer?.address || '',
      paymentMethod: (sale.paymentMethod as PaymentMethod) || PaymentMethod.CASH,
      paidAmount: sale.paidAmount || 0,
      labourCharge: sale.labourCharge || 0,
      transportationCharge: sale.transportationCharge || 0,
      notes: sale.notes || '',
    });
  },

  cancelEditSale: () => {
    set({
      editingSaleId: null,
      editingInvoiceNumber: null,
      items: [],
      selectedCustomer: null,
      walkInName: 'Walk-in Cash Customer',
      walkInMobile: '',
      walkInAddress: '',
      paymentMethod: PaymentMethod.CASH,
      paidAmount: 0,
      labourCharge: 0,
      transportationCharge: 0,
      notes: '',
    });
  },

  setCustomer: (customer) => {
    set({ selectedCustomer: customer });
    if (customer) {
      set({
        walkInName: customer.name,
        walkInMobile: customer.mobile || '',
        walkInAddress: customer.address || '',
      });
      if (customer.customerType === CustomerType.CONTRACTOR) {
        set({ priceLevel: 'contractorPrice' });
      }
    } else {
      set({
        walkInName: 'Walk-in Cash Customer',
        walkInMobile: '',
        walkInAddress: '',
      });
    }
  },

  setWalkInName: (name) => set({ walkInName: name }),
  setWalkInMobile: (mobile) => set({ walkInMobile: mobile }),
  setWalkInAddress: (address) => set({ walkInAddress: address }),

  setPaymentMethod: (method) => set({ paymentMethod: method }),
  setPaidAmount: (amount) => set({ paidAmount: amount }),
  setLabourCharge: (charge) => set({ labourCharge: charge }),
  setTransportationCharge: (charge) => set({ transportationCharge: charge }),
  setPriceLevel: (level) => set({ priceLevel: level }),

  getSubtotal: () => get().items.reduce((sum, item) => sum + item.totalAmount, 0),
  getTaxTotal: () => get().items.reduce((sum, item) => sum + item.taxAmount, 0),
  getGrandTotal: () => {
    const { labourCharge, transportationCharge } = get();
    return get().getSubtotal() + (labourCharge || 0) + (transportationCharge || 0);
  },
}));
