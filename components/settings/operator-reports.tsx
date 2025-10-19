"use client";

import * as React from "react";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Download, BarChart3, Calendar, Users, DollarSign, FileText, Eye } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import { format } from "date-fns";

type OperatorReportData = {
  operator: {
    id: string;
    name: string;
    specialization: string | null;
  } | null;
  patientCount: number;
  appointmentCount: number;
  invoiceCount: number;
  totalRevenue: number;
  paidRevenue: number;
  averageRevenuePerInvoice: number;
};

type MonthlyReportData = {
  month: string;
  operatorId: string | null;
  operatorName: string | null;
  operatorSpecialization: string | null;
  patientCount: number;
  appointmentCount: number;
  invoiceCount: number;
  totalRevenue: number;
  paidRevenue: number;
};

type DetailedInvoiceData = {
  invoice: {
    id: number;
    invoiceNumber: string;
    totalAmount: string;
    invoiceDate: Date | string;
    status: "unpaid" | "paid" | "void" | null;
  } | null;
  appointment: {
    id: number;
    appointmentDate: Date | string;
  } | null;
  patient: {
    id: number;
    name: string;
    recordNumber: string;
  } | null;
  operator: {
    id: string;
    name: string;
    specialization: string | null;
  } | null;
};

export function OperatorReports() {
  const [reportData, setReportData] = useState<OperatorReportData[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [monthlyData, setMonthlyData] = useState<MonthlyReportData[]>([]);
  const [detailedData, setDetailedData] = useState<DetailedInvoiceData[]>([]);
  const [loading, setLoading] = useState(true);
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [selectedOperator, setSelectedOperator] = useState<string | null>(null);
  const [startDate, setStartDate] = useState<Date | undefined>(undefined);
  const [endDate, setEndDate] = useState<Date | undefined>(undefined);
  const [dateRangeOpen, setDateRangeOpen] = useState(false);
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false);

  useEffect(() => {
    fetchReportData();
  }, []);

  const fetchReportData = async () => {
    try {
      const [reportResult, monthlyResult] = await Promise.all([
        import("@/app/actions/reports").then(m => m.getOperatorReport()),
        import("@/app/actions/reports").then(m => m.getOperatorMonthlyReport()),
      ]);

      if (reportResult.success) {
        setReportData(reportResult.data);
      } else {
        toast.error("Failed to load operator report");
      }

      if (monthlyResult.success) {
        setMonthlyData(monthlyResult.data);
      } else {
        toast.error("Failed to load monthly data");
      }
    } catch (error) {
      console.error("Error fetching report data:", error);
      toast.error("Failed to load reports");
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateReport = async () => {
    setIsGeneratingReport(true);
    try {
      const result = await import("@/app/actions/reports").then(m =>
        m.getOperatorReport(startDate, endDate)
      );

      if (result.success) {
        setReportData(result.data);
        toast.success("Report generated successfully");
      } else {
        toast.error(result.error || "Failed to generate report");
      }
    } catch (error) {
      console.error("Error generating report:", error);
      toast.error("Failed to generate report");
    } finally {
      setIsGeneratingReport(false);
    }
  };

  const handleViewDetails = async (operatorId: string) => {
    try {
      const result = await import("@/app/actions/reports").then(m =>
        m.getOperatorDetailedReport(operatorId, startDate, endDate)
      );

      if (result.success) {
        setDetailedData(result.data);
        setSelectedOperator(operatorId);
        setDetailsDialogOpen(true);
      } else {
        toast.error(result.error || "Failed to load detailed data");
      }
    } catch (error) {
      console.error("Error loading detailed data:", error);
      toast.error("Failed to load detailed data");
    }
  };

  const handleExportReport = () => {
    const csvContent = generateCSV(reportData);
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const timestamp = format(new Date(), 'yyyy-MM-dd');
    a.download = `operator-report-${timestamp}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success("Report exported successfully");
  };

  const generateCSV = (data: OperatorReportData[]): string => {
    const headers = [
      'Operator Name',
      'Specialization',
      'Patients Treated',
      'Total Appointments',
      'Total Invoices',
      'Total Revenue (IDR)'
    ];

    const rows = data.map(item => [
      item.operator?.name || 'Unknown',
      item.operator?.specialization || 'N/A',
      item.patientCount.toString(),
      item.appointmentCount.toString(),
      item.invoiceCount.toString(),
      Math.round(item.totalRevenue).toLocaleString('id-ID')
    ]);

    return [headers, ...rows].map(row => row.join(',')).join('\n');
  };

  const totalStats = reportData.reduce(
    (acc, item) => ({
      totalPatients: acc.totalPatients + item.patientCount,
      totalAppointments: acc.totalAppointments + item.appointmentCount,
      totalInvoices: acc.totalInvoices + item.invoiceCount,
      totalRevenue: acc.totalRevenue + item.totalRevenue,
    }),
    { totalPatients: 0, totalAppointments: 0, totalInvoices: 0, totalRevenue: 0 }
  );

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Operator Reports</CardTitle>
          <CardDescription>
            Loading operator performance data...
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">Loading reports...</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5" />
              Operator Performance Reports
            </CardTitle>
            <CardDescription>
              Track operator performance, patient count, and revenue generation
            </CardDescription>
          </div>
          <div className="flex gap-2">
            <Popover open={dateRangeOpen} onOpenChange={setDateRangeOpen}>
              <PopoverTrigger asChild>
                <Button variant="outline" size="sm" className="gap-2">
                  <Calendar className="h-4 w-4" />
                  {startDate && endDate
                    ? `${format(startDate, "MMM dd")} - ${format(endDate, "MMM dd")}`
                    : "Date Range"
                  }
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-4" align="end">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Start Date</label>
                    <CalendarComponent
                      mode="single"
                      selected={startDate}
                      onSelect={setStartDate}
                      initialFocus
                      className="rounded-md border"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">End Date</label>
                    <CalendarComponent
                      mode="single"
                      selected={endDate}
                      onSelect={setEndDate}
                      disabled={(date) =>
                        startDate ? date < startDate : false
                      }
                      className="rounded-md border"
                    />
                  </div>
                  <div className="flex gap-2">
                    <Button
                      onClick={() => {
                        handleGenerateReport();
                        setDateRangeOpen(false);
                      }}
                      className="flex-1"
                      size="sm"
                      disabled={isGeneratingReport}
                    >
                      Apply
                    </Button>
                    <Button
                      onClick={() => {
                        setStartDate(undefined);
                        setEndDate(undefined);
                        fetchReportData();
                        setDateRangeOpen(false);
                      }}
                      variant="outline"
                      className="flex-1"
                      size="sm"
                    >
                      Clear
                    </Button>
                  </div>
                </div>
              </PopoverContent>
            </Popover>
            <Button onClick={handleExportReport} variant="outline" size="sm">
              <Download className="mr-2 h-4 w-4" />
              Export
            </Button>
            <Button onClick={fetchReportData} variant="outline" size="sm">
              Refresh
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium">Total Patients</span>
              </div>
              <div className="text-2xl font-bold">{totalStats.totalPatients}</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium">Total Appointments</span>
              </div>
              <div className="text-2xl font-bold">{totalStats.totalAppointments}</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2">
                <DollarSign className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium">Total Revenue</span>
              </div>
              <div className="text-2xl font-bold">
                Rp {Math.round(totalStats.totalRevenue).toLocaleString('id-ID')}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Report Table */}
        {reportData.length === 0 ? (
          <div className="text-center py-8">
            <BarChart3 className="mx-auto h-12 w-12 text-muted-foreground" />
            <h3 className="mt-2 text-sm font-semibold text-muted-foreground">
              No operator data available
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              No operator performance data found for the selected period.
            </p>
          </div>
        ) : (
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Operator</TableHead>
                  <TableHead className="text-right">Patients</TableHead>
                  <TableHead className="text-right">Appointments</TableHead>
                  <TableHead className="text-right">Invoices</TableHead>
                  <TableHead className="text-right">Total Revenue</TableHead>
                  <TableHead className="text-center">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {reportData.map((item, index) => (
                  <TableRow key={item.operator?.id || index}>
                    <TableCell>
                      <div>
                        <div className="font-medium">{item.operator?.name || 'Unknown'}</div>
                        <div className="text-sm text-muted-foreground">
                          {item.operator?.specialization || 'General'}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-right">{item.patientCount}</TableCell>
                    <TableCell className="text-right">{item.appointmentCount}</TableCell>
                    <TableCell className="text-right">{item.invoiceCount}</TableCell>
                    <TableCell className="text-right">
                      Rp {Math.round(item.totalRevenue).toLocaleString('id-ID')}
                    </TableCell>
                    <TableCell className="text-center">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => handleViewDetails(item.operator?.id || '')}
                        disabled={!item.operator?.id}
                      >
                        <Eye className="h-4 w-4" />
                        <span className="sr-only">View details</span>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        {/* Details Dialog */}
        <Dialog open={detailsDialogOpen} onOpenChange={setDetailsDialogOpen}>
          <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Operator Detailed Report</DialogTitle>
              <DialogDescription>
                Individual invoices for the selected operator
              </DialogDescription>
            </DialogHeader>
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Invoice #</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Patient</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {detailedData.map((item, index) => (
                    <TableRow key={item.invoice?.id || index}>
                      <TableCell className="font-medium">
                        {item.invoice?.invoiceNumber || 'No Invoice'}
                      </TableCell>
                      <TableCell>
                        {item.invoice?.invoiceDate
                          ? format(new Date(item.invoice.invoiceDate), 'MMM dd, yyyy')
                          : item.appointment?.appointmentDate
                            ? format(new Date(item.appointment.appointmentDate), 'MMM dd, yyyy')
                            : 'N/A'
                        }
                      </TableCell>
                      <TableCell>
                        <div>
                          <div>{item.patient?.name || 'Unknown'}</div>
                          <div className="text-sm text-muted-foreground">
                            {item.patient?.recordNumber || 'N/A'}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        {item.invoice?.totalAmount
                          ? `Rp ${parseFloat(item.invoice.totalAmount).toLocaleString('id-ID')}`
                          : 'Rp 0'
                        }
                      </TableCell>
                      <TableCell>
                        <Badge variant={
                          item.invoice?.status === 'paid' ? 'default' :
                          item.invoice?.status === 'unpaid' ? 'secondary' : 'destructive'
                        }>
                          {item.invoice?.status?.toUpperCase() || 'NO INVOICE'}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
}