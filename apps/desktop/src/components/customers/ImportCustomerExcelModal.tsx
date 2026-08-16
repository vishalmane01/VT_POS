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
  Users,
} from 'lucide-react';

interface ImportCustomerExcelModalProps {
  onClose: () => void;
  onSuccess: () => void;
}

export const ImportCustomerExcelModal: React.FC<ImportCustomerExcelModalProps> = ({
  onClose,
  onSuccess,
}) => {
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
        'Customer Name': 'Ajay Deshmukh (Contractor)',
        'Mobile Number': '9822114455',
        'Customer Type': 'CONTRACTOR',
        'Address / Site Location': 'Plot 14, Highway Touch Site, Kashil',
        'GSTIN Number': '27ABCDE1234F1Z5',
        'Credit Limit (₹)': 100000,
        'Opening Due Balance (₹)': 12500,
        'Email': 'ajay.deshmukh@gmail.com',
      },
      {
        'Customer Name': 'Suresh Patil',
        'Mobile Number': '9970123456',
        'Customer Type': 'INDIVIDUAL',
        'Address / Site Location': 'Pal Road, Near Bus Stand, Kashil 415519',
        'GSTIN Number': '',
        'Credit Limit (₹)': 50000,
        'Opening Due Balance (₹)': 0,
        'Email': '',
      },
      {
        'Customer Name': 'Kashil Building Supplies (Wholesale)',
        'Mobile Number': '9423009988',
        'Customer Type': 'WHOLESALER',
        'Address / Site Location': 'Industrial Estate Road, Karad',
        'GSTIN Number': '27AAACK1234H1Z8',
        'Credit Limit (₹)': 250000,
        'Opening Due Balance (₹)': 45000,
        'Email': 'contact@kashilsupplies.com',
      },
    ];

    const worksheet = XLSX.utils.json_to_sheet(sampleData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Customer Import Template');
    XLSX.writeFile(workbook, 'Customer_Import_Template.xlsx');
  };

  // Process File Selection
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
        const workbook = XLSX.read(bstr, { type: 'binary' });
        const wsname = workbook.SheetNames[0];
        const ws = workbook.Sheets[wsname];
        const data: any[] = XLSX.utils.sheet_to_json(ws);

        if (data.length === 0) {
          setErrorMessage('The selected sheet contains no rows or data.');
          setParsedRows([]);
        } else {
          setParsedRows(data);
        }
      } catch (err: any) {
        setErrorMessage('Failed to parse Excel/CSV file. Please ensure valid formatting.');
        setParsedRows([]);
      } finally {
        setIsParsing(false);
      }
    };
    reader.readAsBinaryString(selectedFile);
  };

  // Perform Bulk Import API call
  const handleImportSubmit = async () => {
    if (parsedRows.length === 0) return;
    setIsUploading(true);
    setErrorMessage(null);

    try {
      const customersToImport = parsedRows.map((row) => {
        const name =
          row['Customer Name'] || row.name || row['Name'] || row['CUSTOMER NAME'] || 'Walk-in Customer';
        const mobile =
          row['Mobile Number'] || row.mobile || row['Mobile'] || row['MOBILE'] || row['Phone'] || '';
        const customerType = (
          row['Customer Type'] || row.customerType || row['Type'] || 'INDIVIDUAL'
        ).toString().toUpperCase();
        const address =
          row['Address / Site Location'] || row.address || row['Address'] || row['Location'] || '';
        const gstin = row['GSTIN Number'] || row.gstin || row['GSTIN'] || row['GST'] || '';
        const creditLimit = parseFloat(
          row['Credit Limit (₹)'] || row.creditLimit || row['Credit Limit'] || 50000
        );
        const openingBalance = parseFloat(
          row['Opening Due Balance (₹)'] || row.openingBalance || row['Opening Balance'] || row['Due'] || 0
        );
        const email = row['Email'] || row.email || '';

        return {
          name,
          mobile,
          customerType: ['INDIVIDUAL', 'CONTRACTOR', 'WHOLESALER', 'DEALER'].includes(customerType)
            ? customerType
            : 'INDIVIDUAL',
          address,
          gstin,
          creditLimit: isNaN(creditLimit) ? 50000 : creditLimit,
          openingBalance: isNaN(openingBalance) ? 0 : openingBalance,
          email,
        };
      });

      const res: any = await fetchApi('/customers/bulk-import', {
        method: 'POST',
        body: JSON.stringify({ customers: customersToImport }),
      });

      if (res.success) {
        setImportResult(res);
        onSuccess();
      } else {
        setErrorMessage(res.message || 'Bulk customer import failed');
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Error occurred while importing customers');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 select-none">
      <div className="bg-white border border-slate-200 rounded-3xl max-w-3xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-in fade-in zoom-in duration-200">
        {/* Header */}
        <div className="bg-slate-900 px-6 py-4 flex items-center justify-between text-white shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-amber-500 text-slate-950 shadow-md">
              <Users className="w-6 h-6 stroke-[2.5]" />
            </div>
            <div>
              <h3 className="font-extrabold text-lg tracking-tight text-white">
                Import Customers from Excel / CSV
              </h3>
              <p className="text-xs text-slate-400 font-medium mt-0.5">
                Bulk upload contractor accounts, phone numbers, site locations & opening balances
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1.5 rounded-xl hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {/* Download Sample Banner */}
          <div className="bg-amber-50/80 border border-amber-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <FileSpreadsheet className="w-8 h-8 text-amber-600 shrink-0" />
              <div>
                <h4 className="font-extrabold text-amber-950 text-sm">Download Model Excel Template</h4>
                <p className="text-xs text-amber-800 font-medium mt-0.5">
                  Use our formatted template supporting Customer Name, Mobile, Type, GSTIN & Opening Due.
                </p>
              </div>
            </div>
            <button
              onClick={handleDownloadSample}
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 active:scale-95 text-slate-950 font-extrabold text-xs shadow-sm transition flex items-center gap-2"
            >
              <Download className="w-4 h-4 stroke-[2.5]" /> Download Sample (.xlsx)
            </button>
          </div>

          {/* File Upload Dropzone */}
          <div className="border-2 border-dashed border-slate-300 rounded-2xl p-8 text-center hover:border-amber-500 transition bg-slate-50/50">
            <input
              type="file"
              id="excel-file-input"
              accept=".xlsx, .xls, .csv"
              onChange={handleFileChange}
              className="hidden"
            />
            <label
              htmlFor="excel-file-input"
              className="cursor-pointer flex flex-col items-center justify-center space-y-2"
            >
              <div className="p-3 bg-amber-100 rounded-full text-amber-700">
                <UploadCloud className="w-8 h-8" />
              </div>
              <div>
                <span className="font-extrabold text-sm text-slate-800 block">
                  {file ? file.name : 'Click to Browse or Drag & Drop Excel / CSV File'}
                </span>
                <span className="text-xs text-slate-400 font-medium block mt-1">
                  Supports .xlsx, .xls, .csv spreadsheets
                </span>
              </div>
            </label>
          </div>

          {/* Error Message */}
          {errorMessage && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex items-center gap-3 text-rose-700 text-xs font-semibold">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Import Success Result Box */}
          {importResult && (
            <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-300 space-y-2">
              <div className="flex items-center gap-2 text-emerald-950 font-extrabold text-sm">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                <span>Customer Bulk Import Completed Successfully!</span>
              </div>
              <p className="text-xs text-emerald-800 font-medium">
                Processed <span className="font-mono font-bold">{importResult.totalProcessed}</span> customers.{' '}
                Created: <span className="font-mono font-bold text-emerald-950">{importResult.createdCount}</span> new customers |{' '}
                Updated: <span className="font-mono font-bold text-emerald-950">{importResult.updatedCount}</span> existing records.
              </p>
            </div>
          )}

          {/* Parsed Data Preview Table */}
          {parsedRows.length > 0 && !importResult && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
                  <FileText className="w-4 h-4 text-amber-600" />
                  Preview Parsed Customers ({parsedRows.length} rows)
                </h4>
                <span className="text-[11px] font-mono text-slate-500 font-semibold">
                  Showing first 20 entries
                </span>
              </div>

              <div className="border border-slate-200 rounded-2xl overflow-hidden max-h-64 overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 text-slate-700 font-mono uppercase font-bold border-b border-slate-200 sticky top-0">
                    <tr>
                      <th className="py-2.5 px-3">#</th>
                      <th className="py-2.5 px-3">Customer Name</th>
                      <th className="py-2.5 px-3">Mobile</th>
                      <th className="py-2.5 px-3 text-center">Type</th>
                      <th className="py-2.5 px-3 text-right">Credit Limit</th>
                      <th className="py-2.5 px-3 text-right text-rose-700">Opening Due</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 font-medium">
                    {parsedRows.slice(0, 20).map((row: any, idx: number) => {
                      const name =
                        row['Customer Name'] || row.name || row['Name'] || row['CUSTOMER NAME'] || 'N/A';
                      const mobile = row['Mobile Number'] || row.mobile || row['Mobile'] || 'N/A';
                      const type = row['Customer Type'] || row.customerType || 'INDIVIDUAL';
                      const limit = parseFloat(row['Credit Limit (₹)'] || row.creditLimit || 50000);
                      const due = parseFloat(row['Opening Due Balance (₹)'] || row.openingBalance || 0);

                      return (
                        <tr key={idx} className="hover:bg-slate-50 transition">
                          <td className="py-2 px-3 font-mono text-slate-400 text-[10px]">{idx + 1}</td>
                          <td className="py-2 px-3 font-extrabold text-slate-900">{name}</td>
                          <td className="py-2 px-3 font-mono text-slate-600">{mobile}</td>
                          <td className="py-2 px-3 text-center">
                            <span className="px-2 py-0.5 bg-amber-100 text-amber-950 font-mono font-bold rounded text-[10px]">
                              {type}
                            </span>
                          </td>
                          <td className="py-2 px-3 text-right font-mono text-slate-700">
                            {formatCurrency(isNaN(limit) ? 50000 : limit)}
                          </td>
                          <td className="py-2 px-3 text-right font-mono font-extrabold text-rose-600">
                            {formatCurrency(isNaN(due) ? 0 : due)}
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

        {/* Modal Footer */}
        <div className="bg-slate-50 px-6 py-4 border-t border-slate-200 flex items-center justify-between shrink-0">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 font-extrabold text-xs transition"
          >
            {importResult ? 'Close' : 'Cancel'}
          </button>

          {!importResult && (
            <button
              onClick={handleImportSubmit}
              disabled={parsedRows.length === 0 || isUploading || isParsing}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-extrabold text-xs shadow-md transition disabled:opacity-40 flex items-center gap-2 active:scale-95"
            >
              {isUploading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Importing Customers...
                </>
              ) : (
                <>
                  <UploadCloud className="w-4 h-4 stroke-[2.5]" /> Import {parsedRows.length} Customers Now
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
