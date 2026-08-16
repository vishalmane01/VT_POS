import * as XLSX from 'xlsx';
import { fetchApi } from '../api/client';

export const exportDatabaseExcel = async () => {
  try {
    // Fetch products, customers, and sales data from backend
    const productsRes: any = await fetchApi('/products');
    const customersRes: any = await fetchApi('/customers');
    const salesRes: any = await fetchApi('/sales?limit=5000');

    const products = productsRes?.products || [];
    const customers = customersRes?.customers || [];
    const sales = salesRes?.sales || [];

    const workbook = XLSX.utils.book_new();

    // 1. Products Sheet
    const productRows = products.map((p: any) => ({
      'Product Name': p.name,
      'Category': p.category?.name || 'Uncategorized',
      'Unit': p.unit?.name || 'Pcs',
      'Selling Price (₹)': p.sellingPrice,
      'Purchase Price (₹)': p.purchasePrice,
      'MRP (₹)': p.mrp,
      'Current Stock': p.currentStock,
      'Min Stock Alert': p.minStock,
      'GST Rate (%)': p.gstRate,
      'HSN / SAC Code': p.hsnSac || '',
    }));
    const productsWorksheet = XLSX.utils.json_to_sheet(productRows);
    XLSX.utils.book_append_sheet(workbook, productsWorksheet, 'Products & Inventory');

    // 2. Customers Sheet
    const customerRows = customers.map((c: any) => ({
      'Customer Name': c.name,
      'Mobile Number': c.mobile,
      'Customer Type': c.customerType || 'INDIVIDUAL',
      'Address / Location': c.address || '',
      'GSTIN Number': c.gstin || '',
      'Credit Limit (₹)': c.creditLimit,
      'Opening Balance (₹)': c.openingBalance,
      'Current Due Balance (₹)': c.currentBalance,
    }));
    const customersWorksheet = XLSX.utils.json_to_sheet(customerRows);
    XLSX.utils.book_append_sheet(workbook, customersWorksheet, 'Customers & Ledgers');

    // 3. Sales & Invoices Sheet (Summary)
    const saleRows = sales.map((s: any) => ({
      'Invoice Number': s.invoiceNumber,
      'Date & Time': new Date(s.createdAt).toLocaleString('en-IN'),
      'Customer Name': s.customerName || 'Walk-in Customer',
      'Customer Mobile': s.customerMobile || '',
      'Total Items Count': s.items ? s.items.length : 0,
      'Payment Status': s.paymentStatus,
      'Payment Method': s.paymentMethod,
      'Subtotal (₹)': s.subtotal,
      'GST Tax (₹)': s.taxTotal,
      'Labour Charges (₹)': s.labourCharge || 0,
      'Transportation (₹)': s.transportationCharge || 0,
      'Grand Total (₹)': s.grandTotal,
      'Paid Amount (₹)': s.paidAmount,
      'Due Balance (₹)': s.dueAmount,
    }));
    const salesWorksheet = XLSX.utils.json_to_sheet(saleRows);
    XLSX.utils.book_append_sheet(workbook, salesWorksheet, 'Sales & Invoices');

    // 4. Detailed Bill Line Items Sheet (Every single item from every bill)
    const billItemRows: any[] = [];
    sales.forEach((s: any) => {
      const items = s.items || [];
      items.forEach((item: any) => {
        billItemRows.push({
          'Invoice Number': s.invoiceNumber,
          'Date & Time': new Date(s.createdAt).toLocaleString('en-IN'),
          'Customer Name': s.customerName || 'Walk-in Customer',
          'Customer Mobile': s.customerMobile || '',
          'Product Name': item.productName,
          'Quantity': item.quantity,
          'Unit': item.unitSymbol || 'Pcs',
          'Unit Price (₹)': item.unitPrice,
          'MRP (₹)': item.mrp || item.unitPrice,
          'Discount (%)': item.discountPercentage || 0,
          'Discount Amount (₹)': item.discountAmount || 0,
          'GST Rate (%)': item.gstRate || 0,
          'HSN / SAC Code': item.hsnSac || '',
          'Taxable Amount (₹)': item.taxableAmount,
          'GST Tax Amount (₹)': item.taxAmount,
          'Item Total Amount (₹)': item.totalAmount,
        });
      });
    });
    const billItemsWorksheet = XLSX.utils.json_to_sheet(billItemRows);
    XLSX.utils.book_append_sheet(workbook, billItemsWorksheet, 'All Bill Line Items');

    // Export Workbook to File
    const today = new Date().toISOString().slice(0, 10);
    XLSX.writeFile(workbook, `Vaibhav_Traders_POS_Backup_${today}.xlsx`);

    return true;
  } catch (err: any) {
    console.error('Failed to export Excel backup:', err);
    throw err;
  }
};
