import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { formatCurrency, formatQuantity } from '@hardware-pos/utilities';

export function exportProductsPDF(
  products: any[],
  title: string = 'Hardware Product Catalog & Price List',
  shopName: string = 'Vaibhav Traders, Kashil'
) {
  const doc = new jsPDF('p', 'mm', 'a4');
  const totalWidth = 210;
  const margin = 10;
  const printableWidth = totalWidth - margin * 2; // 190mm

  // Header Box
  doc.setFillColor(30, 41, 59); // Slate-900
  doc.rect(0, 0, totalWidth, 26, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text(shopName, margin, 11);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(226, 232, 240);
  doc.text(title, margin, 18);

  const formattedDate = new Date().toLocaleString('en-IN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  doc.text(`Generated: ${formattedDate}  |  Total Products: ${products.length}`, totalWidth - margin, 18, {
    align: 'right',
  });

  // Table Data
  const tableData = products.map((p: any, idx: number) => {
    const name = p.name || 'N/A';
    const category = p.category?.name || 'General';
    const unit = p.unit?.symbol || 'Pcs';
    const stock = formatQuantity(p.currentStock || 0, p.unit?.allowDecimals);
    const price = formatCurrency(p.sellingPrice || 0);

    return [
      (idx + 1).toString(),
      name,
      category,
      unit,
      stock,
      price,
    ];
  });

  // AutoTable Render
  autoTable(doc, {
    startY: 30,
    head: [['#', 'Product Name', 'Category', 'Unit', 'Stock', 'Selling Price']],
    body: tableData,
    margin: { left: margin, right: margin, bottom: 15 },
    styles: {
      fontSize: 8.5,
      cellPadding: 2.5,
      overflow: 'linebreak',
    },
    headStyles: {
      fillColor: [30, 41, 59],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      halign: 'left',
    },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },  // #
      1: { cellWidth: 80, fontStyle: 'bold' }, // Name
      2: { cellWidth: 35 },                    // Category
      3: { cellWidth: 15, halign: 'center' },  // Unit
      4: { cellWidth: 20, halign: 'right' },   // Stock
      5: { cellWidth: 30, halign: 'right', fontStyle: 'bold' }, // Price
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    didDrawPage: (data) => {
      // Footer page numbering
      const pageCount = (doc as any).internal.getNumberOfPages();
      doc.setFontSize(8);
      doc.setTextColor(148, 163, 184);
      doc.text(
        `Page ${data.pageNumber} of ${pageCount}`,
        totalWidth / 2,
        290,
        { align: 'center' }
      );
    },
  });

  const timestamp = new Date().toISOString().slice(0, 10);
  doc.save(`Hardware_Products_Catalog_${timestamp}.pdf`);
}
