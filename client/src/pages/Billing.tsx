import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { CreditCard, Download, DollarSign, TrendingUp, AlertCircle } from "lucide-react";
import { format } from "date-fns";

interface Invoice {
  id: string;
  tenantId: string;
  stripeInvoiceId: string | null;
  amount: string;
  currency: string;
  status: "draft" | "open" | "paid" | "void" | "uncollectible";
  periodStart: Date;
  periodEnd: Date;
  ticketCount: number;
  baseCharge: string;
  usageCharge: string;
  invoiceUrl: string | null;
  paidAt: Date | null;
  createdAt: Date;
}

interface UsageData {
  ticketCount: number;
  ticketLimit: number;
  percentUsed: number;
  estimatedCharge: number;
  daysLeftInCycle: number;
  nextBillingDate: string;
}

export default function Billing() {
  // Fetch usage data
  const { data: usage, isLoading: usageLoading } = useQuery<UsageData>({
    queryKey: ["/api/billing/usage"],
  });

  // Fetch invoice history
  const { data: invoices, isLoading: invoicesLoading } = useQuery<Invoice[]>({
    queryKey: ["/api/billing/invoices"],
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case "paid":
        return "bg-green-500/10 text-green-500 border-green-500/20";
      case "open":
        return "bg-yellow-500/10 text-yellow-500 border-yellow-500/20";
      case "void":
        return "bg-gray-500/10 text-gray-500 border-gray-500/20";
      default:
        return "bg-red-500/10 text-red-500 border-red-500/20";
    }
  };

  return (
    <div className="container max-w-6xl mx-auto p-6 space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black text-primary font-display">
            Billing & Usage
          </h1>
          <p className="text-muted-foreground mt-1">
            Manage your subscription, view invoices, and track usage
          </p>
        </div>
      </div>

      {/* Current Usage Card */}
      <Card className="border-primary/20">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-primary" />
                Current Billing Cycle
              </CardTitle>
              <CardDescription>
                {usage?.nextBillingDate && (
                  <>
                    Next billing date: {format(new Date(usage.nextBillingDate), "MMMM d, yyyy")}
                  </>
                )}
              </CardDescription>
            </div>
            {usage && (
              <div className="text-right">
                <div className="text-3xl font-black text-primary font-mono">
                  ${usage.estimatedCharge}
                </div>
                <div className="text-sm text-muted-foreground">
                  Estimated charge
                </div>
              </div>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {usageLoading ? (
            <div className="space-y-2">
              <div className="h-4 bg-muted rounded animate-pulse" />
              <div className="h-8 bg-muted rounded animate-pulse" />
            </div>
          ) : usage ? (
            <>
              {/* Progress Bar */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">
                    Tickets used
                  </span>
                  <span className="font-mono font-semibold">
                    {usage.ticketCount.toLocaleString()} / {usage.ticketLimit.toLocaleString()}
                  </span>
                </div>
                <Progress 
                  value={usage.percentUsed} 
                  className="h-3"
                />
                <div className="text-xs text-muted-foreground">
                  {usage.percentUsed.toFixed(1)}% of included tickets used
                </div>
              </div>

              {/* Usage Breakdown */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t">
                <div className="space-y-1">
                  <div className="text-sm text-muted-foreground">Base Fee</div>
                  <div className="text-2xl font-bold font-mono">$50</div>
                  <div className="text-xs text-muted-foreground">
                    Includes {usage.ticketLimit.toLocaleString()} tickets
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="text-sm text-muted-foreground">Usage Charges</div>
                  <div className="text-2xl font-bold font-mono">
                    ${usage.estimatedCharge - 50}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {Math.max(0, usage.ticketCount - usage.ticketLimit).toLocaleString()} extra tickets
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="text-sm text-muted-foreground">Days Left</div>
                  <div className="text-2xl font-bold font-mono">{usage.daysLeftInCycle}</div>
                  <div className="text-xs text-muted-foreground">Until next billing cycle</div>
                </div>
              </div>

              {/* Warning if approaching limit */}
              {usage.percentUsed > 80 && (
                <div className="flex items-start gap-3 p-4 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
                  <AlertCircle className="h-5 w-5 text-yellow-500 flex-shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <div className="font-semibold text-yellow-500">
                      Approaching usage limit
                    </div>
                    <div className="text-sm text-muted-foreground">
                      You've used {usage.percentUsed.toFixed(0)}% of your included tickets. 
                      Additional tickets will be charged at $25 per 1,500 tickets.
                    </div>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              No usage data available
            </div>
          )}
        </CardContent>
      </Card>

      {/* Payment Method Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CreditCard className="h-5 w-5 text-primary" />
            Payment Method
          </CardTitle>
          <CardDescription>
            Manage your payment information
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between p-4 border border-dashed rounded-lg">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-muted flex items-center justify-center">
                <CreditCard className="h-5 w-5 text-muted-foreground" />
              </div>
              <div>
                <div className="font-semibold">No payment method on file</div>
                <div className="text-sm text-muted-foreground">
                  Add a credit card to continue after your trial
                </div>
              </div>
            </div>
            <Button 
              variant="outline" 
              className="border-primary text-primary"
              data-testid="button-add-payment-method"
            >
              Add Payment Method
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Invoice History */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <DollarSign className="h-5 w-5 text-primary" />
            Invoice History
          </CardTitle>
          <CardDescription>
            View and download past invoices
          </CardDescription>
        </CardHeader>
        <CardContent>
          {invoicesLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-16 bg-muted rounded animate-pulse" />
              ))}
            </div>
          ) : invoices && invoices.length > 0 ? (
            <div className="space-y-3">
              {invoices.map((invoice) => (
                <div 
                  key={invoice.id}
                  className="flex items-center justify-between p-4 border rounded-lg hover-elevate"
                  data-testid={`invoice-${invoice.id}`}
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-1">
                      <span className="font-semibold font-mono">
                        {format(new Date(invoice.periodStart), "MMM yyyy")}
                      </span>
                      <Badge className={getStatusColor(invoice.status)}>
                        {invoice.status}
                      </Badge>
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {format(new Date(invoice.periodStart), "MMM d")} - {format(new Date(invoice.periodEnd), "MMM d, yyyy")}
                      {" • "}
                      {invoice.ticketCount.toLocaleString()} tickets
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <div className="text-xl font-bold font-mono">
                        ${parseFloat(invoice.amount).toFixed(2)}
                      </div>
                      {invoice.paidAt && (
                        <div className="text-xs text-muted-foreground">
                          Paid {format(new Date(invoice.paidAt), "MMM d")}
                        </div>
                      )}
                    </div>
                    {invoice.invoiceUrl && (
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => window.open(invoice.invoiceUrl!, "_blank")}
                        data-testid={`button-download-invoice-${invoice.id}`}
                      >
                        <Download className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <DollarSign className="h-12 w-12 mx-auto mb-3 opacity-20" />
              <div>No invoices yet</div>
              <div className="text-sm">
                Your invoices will appear here after your first billing cycle
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
