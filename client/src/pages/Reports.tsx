import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FileText, Download, Mail, Calendar, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function Reports() {
  const { t } = useTranslation();
  const { toast } = useToast();
  const [dateRange, setDateRange] = useState({
    from: new Date().toISOString().split("T")[0],
    to: new Date().toISOString().split("T")[0],
  });

  // Fetch tickets for the selected date range
  const { data: ticketsData, isLoading } = useQuery({
    queryKey: ["/api/reports/tickets", dateRange],
    queryFn: async () => {
      const params = new URLSearchParams({
        startDate: dateRange.from,
        endDate: dateRange.to,
      });
      const res = await fetch(`/api/reports/tickets?${params}`);
      if (!res.ok) throw new Error("Failed to fetch tickets");
      return res.json();
    },
  });

  const reports = [
    {
      id: "dr6",
      title: t("reports.dr6"),
      description: "Scrap Material Report",
      icon: FileText,
      color: "text-blue-600",
      bgColor: "bg-blue-50 dark:bg-blue-950",
    },
    {
      id: "dr14",
      title: t("reports.dr14"),
      description: "Recycling Center Activity Report",
      icon: FileText,
      color: "text-green-600",
      bgColor: "bg-green-50 dark:bg-green-950",
    },
    {
      id: "receipt_log",
      title: t("reports.receiptLog"),
      description: "Customer Receipt Log",
      icon: FileText,
      color: "text-purple-600",
      bgColor: "bg-purple-50 dark:bg-purple-950",
    },
    {
      id: "daily_shipping",
      title: t("reports.dailyShipping"),
      description: "Daily Shipping Summary",
      icon: FileText,
      color: "text-amber-600",
      bgColor: "bg-amber-50 dark:bg-amber-950",
    },
    {
      id: "pickup_detail",
      title: t("reports.pickupDetail"),
      description: "Pickup Detail Report",
      icon: FileText,
      color: "text-red-600",
      bgColor: "bg-red-50 dark:bg-red-950",
    },
    {
      id: "shipping_report",
      title: t("reports.shippingReport"),
      description: "Shipping Report with Contamination",
      icon: FileText,
      color: "text-indigo-600",
      bgColor: "bg-indigo-50 dark:bg-indigo-950",
    },
  ];

  const handleGenerateReport = (reportId: string) => {
    const tickets = ticketsData || [];
    const count = tickets.length;
    
    toast({
      title: "Generating Report",
      description: `${reportId.toUpperCase()} with ${count} transactions for ${dateRange.from} to ${dateRange.to}`,
    });
    
    // In real implementation, this would generate downloadable CSV/PDF
  };

  const handleExportAll = () => {
    const tickets = ticketsData || [];
    const count = tickets.length;
    
    toast({
      title: "Exporting Audit Packet",
      description: `Generating all 6 reports with ${count} transactions...`,
    });
    
    // In real implementation, this would zip all reports
  };

  const handleEmailReport = (reportId: string) => {
    toast({
      title: "Sending Email",
      description: `${reportId.toUpperCase()} will be emailed via SendGrid`,
    });
    
    // In real implementation, this would call SendGrid API
  };

  return (
    <div className="min-h-screen bg-background p-4 md:p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center md:text-left">
          <h1 className="text-4xl font-black font-display text-primary mb-2">
            {t("reports.title")}
          </h1>
          <p className="text-muted-foreground">
            CalRecycle-compliant reports for audits and compliance
          </p>
        </div>

        {/* Date Range Selector */}
        <Card className="border-2">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Calendar className="w-5 h-5" />
                <h2 className="text-xl font-bold">{t("reports.dateRange")}</h2>
              </div>
              {isLoading ? (
                <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
              ) : (
                <p className="text-sm text-muted-foreground">
                  {ticketsData?.length || 0} transactions found
                </p>
              )}
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col md:flex-row gap-4 items-end">
              <div className="flex-1">
                <Label>{t("reports.from")}</Label>
                <Input
                  type="date"
                  value={dateRange.from}
                  onChange={(e) =>
                    setDateRange({ ...dateRange, from: e.target.value })
                  }
                  className="h-12"
                  data-testid="input-date-from"
                />
              </div>
              <div className="flex-1">
                <Label>{t("reports.to")}</Label>
                <Input
                  type="date"
                  value={dateRange.to}
                  onChange={(e) =>
                    setDateRange({ ...dateRange, to: e.target.value })
                  }
                  className="h-12"
                  data-testid="input-date-to"
                />
              </div>
              <Button
                size="lg"
                onClick={handleExportAll}
                className="min-h-12 md:min-w-48"
                data-testid="button-export-all"
              >
                <Download className="w-5 h-5 mr-2" />
                {t("reports.exportAll")}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Reports Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {reports.map((report) => {
            const Icon = report.icon;
            return (
              <Card
                key={report.id}
                className="border-2 hover-elevate"
                data-testid={`report-card-${report.id}`}
              >
                <CardHeader className="pb-4">
                  <div className="flex items-start gap-3 mb-3">
                    <div className={`p-3 rounded-lg ${report.bgColor}`}>
                      <Icon className={`w-6 h-6 ${report.color}`} />
                    </div>
                    <div className="flex-1">
                      <h3 className="text-lg font-bold">{report.title}</h3>
                      <p className="text-sm text-muted-foreground">
                        {report.description}
                      </p>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-2">
                  <Button
                    className="w-full"
                    onClick={() => handleGenerateReport(report.id)}
                    data-testid={`button-generate-${report.id}`}
                  >
                    <Download className="w-4 h-4 mr-2" />
                    {t("reports.download")}
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() => handleEmailReport(report.id)}
                    data-testid={`button-email-${report.id}`}
                  >
                    <Mail className="w-4 h-4 mr-2" />
                    {t("reports.email")}
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}
