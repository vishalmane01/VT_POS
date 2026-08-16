import React, { useState } from 'react';
import * as XLSX from 'xlsx';
import { fetchApi } from '../../api/client';
import { formatCurrency } from '@hardware-pos/utilities';
import {
  FileSpreadsheet,
  UploadCloud,
  Download,
  X,
  CheckCircle2,
  AlertTriangle,
  FileText,
  Loader2,
} from 'lucide-react';

interface ImportExcelModalProps {
  onClose: () => void;
  onSuccess: () => void;
}

export const ImportExcelModal: React.FC<ImportExcelModalProps> = ({ onClose, onSuccess }) => {
  const [file, setFile] = useState<File | null>(null);
  const [parsedRows, setParsedRows] = useState<any[]>([]);
  const [isParsing, setIsParsing] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [importResult, setImportResult] = useState<any | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Download Sample Excel Template
  const handleDownloadSample = () => {
    const sampleData = [
      {
        'Product Name': 'Ultratech Cement (50kg)',
        'Code/SKU': 'CEM-ULTRA-50',
        'Category': 'Cement',
        'Unit': 'Bag',
        'Selling Price (₹)': 380,
        'Purchase Price (₹)': 340,
        'MRP (₹)': 390,
        'Initial Stock': 500,
        'Min Stock Alert': 50,
        'GST Rate (%)': 28,
        'HSN Code': '2523',
      },
      {
        'Product Name': '12mm Supreme CPVC Pipe (10ft)',
        'Code/SKU': 'PIPE-SUP-12MM',
        'Category': 'Plumbing Pipes',
        'Unit': 'Ft',
        'Selling Price (₹)': 145,
        'Purchase Price (₹)': 115,
        'MRP (₹)': 160,
        'Initial Stock': 200,
        'Min Stock Alert': 20,
        'GST Rate (%)': 18,
        'HSN Code': '3917',
      },
      {
        'Product Name': 'Rajuri Steel TMT Bar 8mm',
        'Code/SKU': 'STEEL-RAJ-8MM',
        'Category': 'Steel TMT',
        'Unit': 'Kg',
        'Selling Price (₹)': 51.5,
        'Purchase Price (₹)': 46.0,
        'MRP (₹)': 55.0,
        'Initial Stock': 2500,
        'Min Stock Alert': 500,
        'GST Rate (%)': 18,
        'HSN Code': '7214',
      },
    ];

    const worksheet = XLSX.utils.json_to_sheet(sampleData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Inventory Import');
    XLSX.writeFile(workbook, 'Hardware_Inventory_Import_Template.xlsx');
  };

  // Process Excel File Selection
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    setFile(selectedFile);
    setErrorMessage(null);
    setImportResult(null);
    setIsParsing(true);

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        const wsName = wb.SheetNames[0];
        const ws = wb.Sheets[wsName];
        const data: any[] = XLSX.utils.sheet_to_json(ws);

        if (data.length === 0) {
          setErrorMessage('The selected Excel sheet contains no data rows.');
          setParsedRows([]);
        } else {
          setParsedRows(data);
        }
      } catch (err: any) {
        setErrorMessage('Failed to read Excel file. Please ensure it is a valid .xlsx or .csv document.');
        setParsedRows([]);
      } finally {
        setIsParsing(false);
      }
    };
    reader.readAsBinaryString(selectedFile);
  };

  // Submit Bulk Import to Backend
  const handleImportSubmit = async () => {
    if (parsedRows.length === 0) {
      alert('No data rows available to import.');
      return;
    }

    setIsUploading(true);
    setErrorMessage(null);

    try {
      const res: any = await fetchApi('/inventory/bulk-import', {
        method: 'POST',
        body: JSON.stringify({ products: parsedRows }),
      });

      setImportResult(res);
      onSuccess();
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to import products from Excel file');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-md flex items-center justify-center p-4 select-none">
      <div className="bg-white border border-slate-200 rounded-3xl max-w-4xl w-full max-h-[92vh] p-6 shadow-2xl flex flex-col my-auto overflow-hidden">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 pb-4 shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-emerald-600 text-white shadow-sm">
              <FileSpreadsheet className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-extrabold text-slate-900 text-lg">
                Import Inventory from Excel / CSV Sheet
              </h3>
              <p className="text-xs text-slate-500 font-medium">
                Bulk add or update hardware items, pricing tiers & stock quantities
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Scrollable Content */}
        <div className="flex-1 overflow-y-auto py-4 pr-1 space-y-5">
          
          {/* Download Sample Template Banner */}
          <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-2xl flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-emerald-100 rounded-xl text-emerald-800">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-extrabold text-xs text-emerald-950">Need a Sample Excel Format?</h4>
                <p className="text-[11px] text-emerald-700 font-medium">
                  Download our pre-formatted Excel template with sample hardware products.
                </p>
              </div>
            </div>

            <button
              onClick={handleDownloadSample}
              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs shadow-xs transition flex items-center gap-1.5 active:scale-95"
            >
              <Download className="w-4 h-4" /> Download Sample Template (.xlsx)
            </button>
          </div>

          {/* File Upload Dropzone */}
          <div className="border-2 border-dashed border-slate-300 hover:border-emerald-500 bg-slate-50 hover:bg-slate-100/70 p-6 rounded-2xl text-center transition cursor-pointer relative">
            <input
              type="file"
              accept=".xlsx, .xls, .csv"
              onChange={handleFileChange}
              className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
            />
            <div className="flex flex-col items-center justify-center gap-2">
              <div className="p-3 bg-white border border-slate-200 rounded-2xl text-emerald-600 shadow-xs">
                <UploadCloud className="w-8 h-8" />
              </div>
              <div>
                <span className="text-xs font-extrabold text-slate-900 block">
                  {file ? file.name : 'Click or Drag & Drop Excel Sheet Here'}
                </span>
                <span className="text-[11px] text-slate-400 font-mono block mt-0.5">
                  Supports .xlsx, .xls, and .csv files
                </span>
              </div>
            </div>
          </div>

          {/* Parsing Loading State */}
          {isParsing && (
            <div className="py-8 text-center text-slate-500 text-xs font-bold flex items-center justify-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
              Parsing Excel sheet data...
            </div>
          )}

          {/* Error Alert */}
          {errorMessage && (
            <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl text-xs font-medium flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Success Import Result Banner */}
          {importResult && (
            <div className="p-4 bg-emerald-100 border border-emerald-300 text-emerald-950 rounded-2xl text-xs font-semibold space-y-1">
              <div className="flex items-center gap-2 text-emerald-900 font-extrabold text-sm">
                <CheckCircle2 className="w-5 h-5 text-emerald-700" />
                <span>Bulk Inventory Import Completed Successfully!</span>
              </div>
              <div className="pl-7 font-mono text-[11px] space-x-3 text-emerald-800">
                <span>Created: <strong>{importResult.createdCount}</strong></span>
                <span>Updated: <strong>{importResult.updatedCount}</strong></span>
                <span>Skipped: <strong>{importResult.skippedCount}</strong></span>
                <span>Total Processed: <strong>{importResult.totalProcessed}</strong></span>
              </div>
            </div>
          )}

          {/* Live Data Preview Table */}
          {parsedRows.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-slate-900">
                  Data Preview ({parsedRows.length} Rows Found in Sheet)
                </span>
                <span className="text-[11px] text-slate-400 font-mono">
                  Showing first 20 rows
                </span>
              </div>

              <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-xs max-h-64 overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 text-slate-700 font-mono uppercase font-bold border-b border-slate-200 sticky top-0">
                    <tr>
                      <th className="py-2.5 px-3">#</th>
                      <th className="py-2.5 px-3">Product Name</th>
                      <th className="py-2.5 px-3">Category</th>
                      <th className="py-2.5 px-3 text-center">Unit</th>
                      <th className="py-2.5 px-3 text-right">Selling Price</th>
                      <th className="py-2.5 px-3 text-right">Stock</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 font-medium">
                    {parsedRows.slice(0, 20).map((row: any, idx: number) => {
                      const name = row.name || row['Product Name'] || row['NAME'] || row['Product'] || row['product_name'] || 'N/A';
                      const category = row.category || row['Category'] || row['category_name'] || 'General';
                      const unit = row.unit || row['Unit'] || row['Unit Name'] || 'Pcs';
                      const price = row.sellingPrice || row['Selling Price (₹)'] || row['Selling Price'] || 0;
                      const stock = row.currentStock || row['Initial Stock'] || row['Current Stock'] || 0;

                      return (
                        <tr key={idx} className="hover:bg-slate-50 transition">
                          <td className="py-2 px-3 font-mono text-slate-400 text-[10px]">{idx + 1}</td>
                          <td className="py-2 px-3 font-extrabold text-slate-900">{name}</td>
                          <td className="py-2 px-3 text-slate-600 font-semibold">{category}</td>
                          <td className="py-2 px-3 text-center">
                            <span className="px-2 py-0.5 bg-amber-100 text-amber-950 font-mono font-bold rounded text-[10px]">
                              {unit}
                            </span>
                          </td>
                          <td className="py-2 px-3 text-right font-mono font-bold text-slate-900">
                            {formatCurrency(Number(price))}
                          </td>
                          <td className="py-2 px-3 text-right font-mono font-bold text-emerald-700">
                            {stock}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

        </div>

        {/* Footer Actions */}
        <div className="border-t border-slate-200 pt-4 flex items-center justify-between shrink-0">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-xs transition"
          >
            Cancel
          </button>

          <button
            onClick={handleImportSubmit}
            disabled={parsedRows.length === 0 || isUploading}
            className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-extrabold text-xs shadow-md transition flex items-center gap-2 active:scale-95"
          >
            {isUploading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Importing Products...
              </>
            ) : (
              <>
                <FileSpreadsheet className="w-4 h-4" /> Import {parsedRows.length} Products into Inventory
              </>
            )}
          </button>
        </div>

      </div>
    </div>
  );
};
