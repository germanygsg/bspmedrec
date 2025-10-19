"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Printer } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { updateInvoiceStatus } from "@/app/actions/invoices";

type InvoiceDetailProps = {
  invoice: {
    id: number;
    invoiceNumber: string;
    totalAmount: string;
    invoiceDate: Date | string;
    status: "unpaid" | "paid" | "void" | null;
  };
  patient: {
    id: number;
    name: string;
    recordNumber: string;
    address: string | null;
  } | null;
  appointment: {
    id: number;
    appointmentDate: Date | string;
  } | null;
  operator: {
    id: string;
    name: string;
    specialization: string | null;
  } | null;
  treatments: Array<{
    treatment: {
      id: number;
      name: string;
      description: string | null;
    } | null;
    priceAtTime: string;
    notes: string | null;
  }>;
};

export function InvoiceDetail({
  invoice,
  patient,
  operator,
  treatments,
}: InvoiceDetailProps) {
  const router = useRouter();
  const [isUpdating, setIsUpdating] = useState(false);

  const handlePrint = () => {
    window.print();
  };

  const handleStatusChange = async (
    newStatus: "unpaid" | "paid" | "void"
  ) => {
    setIsUpdating(true);
    try {
      const result = await updateInvoiceStatus(invoice.id, newStatus);
      if (result.success) {
        toast.success("Invoice status updated");
        router.refresh();
      } else {
        toast.error(result.error || "Failed to update status");
      }
    } catch {
      toast.error("Failed to update status");
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div>
      {/* Actions - Hidden on print */}
      <div className="mb-4 flex items-center justify-between print:hidden">
        <div className="flex items-center gap-4">
          <span className="text-sm font-medium">Status:</span>
          <Select
            value={invoice.status || "unpaid"}
            onValueChange={handleStatusChange}
            disabled={isUpdating}
          >
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="unpaid">Unpaid</SelectItem>
              <SelectItem value="paid">Paid</SelectItem>
              <SelectItem value="void">Void</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button onClick={handlePrint}>
          <Printer className="mr-2 h-4 w-4" />
          Print Invoice
        </Button>
      </div>

      {/* Invoice Content - Printable */}
      <Card className="print:border-0 print:shadow-none" id="invoice-content">
        <CardContent className="p-8 print:py-0 print:px-4 print:m-0">
          {/* Print Header */}
          <div className="text-center mb-3 print:text-left print:mb-0 print:leading-none">
            <h1 className="text-xl font-bold print:text-base print:font-normal print:m-0 print:p-0 print:leading-none">BSP CENTER PHYSIOTHERAPY CLINIC</h1>
            <p className="text-sm print:text-xs print:m-0 print:p-0 print:leading-none">Ruko Rose Garden 7 No.11, JakaSetia, Bekasi Selatan 17148</p>
            <h2 className="text-lg font-bold mt-3 print:mt-1 print:text-sm print:font-normal print:m-0 print:p-0 print:leading-none">TREATMENT RECEIPT</h2>
          </div>

          {/* Divider */}
          <div className="border-t-2 border-dashed my-3 print:my-2 print:border-t print:border-gray-600"></div>

          {/* Break */}
          <div className="h-4 print:h-6"></div>

          {/* Invoice Details - Top Section */}
          <div className="space-y-0.5 text-sm mb-3 print:space-y-0 print:text-xs print:mb-0 print:leading-none">
            <div className="flex justify-between print:flex print:justify-start print:py-0 print:leading-none">
              <span className="print:inline">DATE: {new Date(invoice.invoiceDate).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })}</span>
            </div>
            <div className="flex justify-between print:flex print:justify-start print:py-0 print:leading-none">
              <span className="print:inline">RECORD NUMBER: {patient?.recordNumber || "—"}</span>
            </div>
            <div className="flex justify-between print:flex print:justify-start print:py-0 print:leading-none">
              <span className="print:inline">Patient Name: {patient?.name || "—"}</span>
            </div>
            <div className="flex justify-between print:flex print:justify-start print:py-0 print:leading-none">
              <span className="print:inline">Address: {patient?.address || "—"}</span>
            </div>
          </div>

          {/* Divider */}
          <div className="border-t-2 border-dashed my-3 print:my-2 print:border-t print:border-gray-600"></div>

          {/* Break */}
          <div className="h-4 print:h-6"></div>

          {/* Treatments */}
          <div className="mb-3 print:mb-0">
            <div className="space-y-1 text-sm print:space-y-0 print:text-xs print:leading-none">
              {treatments.map((t, idx) => (
                <div key={idx} className="space-y-0 print:space-y-0 print:leading-none">
                  {idx === 0 && (
                    <p className="font-bold text-sm print:text-xs print:font-normal print:m-0 print:p-0 print:leading-none">TREATMENTS:</p>
                  )}
                  <div className="flex justify-between print:block print:py-0 print:leading-none">
                    <span className="print:inline">Visit {idx + 1}</span>
                  </div>
                  {t.notes && (
                    <div className="text-xs text-gray-600 italic pl-2 print:text-[10px] print:leading-none print:pl-0 print:not-italic print:text-gray-700">
                      notes: {t.notes}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Divider */}
          <div className="border-t-2 border-dashed my-3 print:my-2 print:border-t print:border-gray-600"></div>

          {/* Break */}
          <div className="h-4 print:h-6"></div>

          {/* Total */}
          <div className="mb-3 print:mb-0">
            <div className="flex justify-between text-lg font-bold print:text-sm print:font-normal print:py-0 print:leading-none">
              <span className="print:inline">TOTAL RP {parseFloat(invoice.totalAmount).toLocaleString('id-ID')}</span>
            </div>
          </div>

          {/* Break */}
          <div className="h-4 print:h-6"></div>

          {/* Invoice Footer Information */}
          <div className="space-y-0.5 text-sm mb-3 print:space-y-0 print:text-xs print:mb-0 print:leading-none">
            <div className="flex justify-between print:flex print:justify-start print:py-0 print:leading-none">
              <span className="print:inline">INVOICE NUMBER: {invoice.invoiceNumber}</span>
            </div>
            <div className="flex justify-between print:flex print:justify-start print:py-0 print:leading-none">
              <span className="print:inline">OPERATOR: {operator?.name || "—"}</span>
            </div>
            <div className="flex justify-between print:flex print:justify-start print:py-0 print:leading-none">
              <span className="print:inline">STATUS: {(invoice.status || "unpaid").toUpperCase()}</span>
            </div>
          </div>

          {/* Divider */}
          <div className="border-t-2 border-dashed my-3 print:my-2 print:border-t print:border-gray-600"></div>

          {/* Footer */}
          <div className="text-center text-sm space-y-1 print:text-left print:text-xs print:space-y-0 print:leading-none">
            <p className="font-medium print:font-normal print:m-0 print:p-0 print:leading-none">Thank you for your visit!</p>
            <p className="italic print:not-italic print:m-0 print:p-0 print:leading-none">Semoga kesehatan selalu menyertai anda</p>
          </div>

          {/* Status Badge - Hidden on print */}
          <div className="mt-6 flex items-center justify-center print:hidden">
            <Badge
              variant={
                invoice.status === "paid"
                  ? "default"
                  : invoice.status === "unpaid"
                  ? "secondary"
                  : "destructive"
              }
              className="text-sm"
            >
              Status: {(invoice.status || "unpaid").toUpperCase()}
            </Badge>
          </div>
        </CardContent>
      </Card>

      {/* Print Styles */}
      <style jsx global>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #invoice-content,
          #invoice-content * {
            visibility: visible;
          }
          #invoice-content {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            padding: 0 !important;
            margin: 0 !important;
            font-family: 'Open Sans', sans-serif !important;
            font-size: 10pt !important;
            line-height: 1.1 !important;
            color: black !important;
            background: white !important;
            max-width: none !important;
          }
          #invoice-content * {
            font-family: 'Open Sans', sans-serif !important;
            font-size: inherit !important;
            color: inherit !important;
          }
          .print\\:hidden {
            display: none !important;
          }
          nav,
          aside,
          header,
          [data-sidebar],
          [role="navigation"] {
            display: none !important;
          }
          /* Remove all margins and padding for print, except borders */
          #invoice-content * {
            margin: 0 !important;
            padding: 0 !important;
          }
          /* Preserve borders for separators */
          #invoice-content .border-dashed,
          #invoice-content .border-t {
            border: inherit !important;
          }
          /* Ensure proper spacing for dot matrix */
          #invoice-content .border-t {
            border-top-width: 1px !important;
            border-top-style: dashed !important;
            border-color: black !important;
            margin: 4px 0 !important;
            padding: 0 !important;
          }
          /* Force dashed lines to be visible in print */
          #invoice-content .border-dashed,
          #invoice-content div[class*="border-"] {
            border-top-style: dashed !important;
            border-top-width: 2px !important;
            border-color: black !important;
            display: block !important;
            height: 2px !important;
            margin: 8px 0 !important;
            padding: 0 !important;
            background: transparent !important;
          }
          /* Specific override for all divider elements */
          #invoice-content div[style*="border"] {
            border-top: 2px dashed black !important;
            margin: 8px 0 !important;
          }
          #invoice-content .leading-none {
            line-height: 1.2 !important;
          }
          /* Prevent character cutting */
          #invoice-content {
            overflow: visible !important;
            clip: auto !important;
          }
          /* Ensure breaks are visible in print */
          #invoice-content div[class*="h-"] {
            display: block !important;
            height: auto !important;
          }
          #invoice-content div[class*="print:h-6"] {
            height: 6px !important;
            margin: 6px 0 !important;
          }
        }
      `}</style>
    </div>
  );
}
