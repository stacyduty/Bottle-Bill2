import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useTranslation } from "@/lib/i18n";
import { Card, CardHeader, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { 
  DollarSign, 
  CircleDollarSign,
  TrendingDown,
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  History
} from "lucide-react";

interface CashDrawer {
  id: string;
  tenantId: string;
  userId: string;
  status: "open" | "closed";
  startingCash: string;
  expectedCash: string;
  actualCash: string | null;
  shortage: string | null;
  notes: string | null;
  openedAt: string;
  closedAt: string | null;
  closedBy: string | null;
}

interface CashDrawerTransaction {
  id: string;
  drawerId: string;
  type: string;
  amount: string;
  description: string | null;
  createdAt: string;
}

export default function CashDrawer() {
  const { t } = useTranslation();
  const { toast } = useToast();
  const [showOpenDialog, setShowOpenDialog] = useState(false);
  const [showCloseDialog, setShowCloseDialog] = useState(false);
  const [openDrawerData, setOpenDrawerData] = useState({ startingCash: "", notes: "" });
  const [closeDrawerData, setCloseDrawerData] = useState({ actualCash: "", notes: "" });

  // Fetch active drawer
  const { data: activeDrawer, isLoading } = useQuery<CashDrawer | null>({
    queryKey: ["/api/cash-drawer/active"],
    refetchInterval: 5000, // Auto-refresh every 5 seconds
  });

  // Fetch transactions for active drawer
  const { data: transactions = [] } = useQuery<CashDrawerTransaction[]>({
    queryKey: ["/api/cash-drawer", activeDrawer?.id, "transactions"],
    enabled: !!activeDrawer?.id,
    refetchInterval: 10000,
  });

  // Open drawer mutation
  const openDrawerMutation = useMutation({
    mutationFn: async (data: typeof openDrawerData) => {
      const res = await apiRequest("POST", "/api/cash-drawer/open", {
        openingCash: data.startingCash,
        notes: data.notes || undefined,
      });
      return res.json();
    },
    onSuccess: () => {
      toast({
        title: "Cash Drawer Opened",
        description: "Drawer is now active and ready for transactions",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/cash-drawer/active"] });
      setShowOpenDialog(false);
      setOpenDrawerData({ startingCash: "", notes: "" });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to open cash drawer",
        variant: "destructive",
      });
    },
  });

  // Close drawer mutation
  const closeDrawerMutation = useMutation({
    mutationFn: async (data: typeof closeDrawerData & { drawerId: string }) => {
      const res = await apiRequest("POST", "/api/cash-drawer/close", {
        drawerId: data.drawerId,
        actualCash: data.actualCash,
        notes: data.notes || undefined,
      });
      return res.json();
    },
    onSuccess: () => {
      toast({
        title: "Cash Drawer Closed",
        description: "Drawer has been successfully closed",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/cash-drawer/active"] });
      setShowCloseDialog(false);
      setCloseDrawerData({ actualCash: "", notes: "" });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to close cash drawer",
        variant: "destructive",
      });
    },
  });

  const handleOpenDrawer = () => {
    openDrawerMutation.mutate(openDrawerData);
  };

  const handleCloseDrawer = () => {
    if (!activeDrawer) return;
    closeDrawerMutation.mutate({
      ...closeDrawerData,
      drawerId: activeDrawer.id,
    });
  };

  const expectedCash = parseFloat(activeDrawer?.expectedCash || "0");
  const hasLowBalance = expectedCash > 0 && expectedCash < 50;

  return (
    <div className="container mx-auto p-4 max-w-6xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">{t("nav.cashDrawer") || "Cash Drawer"}</h1>
          <p className="text-muted-foreground">Manage your cash drawer and track transactions</p>
        </div>
        {!activeDrawer && (
          <Button
            onClick={() => setShowOpenDialog(true)}
            size="lg"
            className="min-h-12"
            data-testid="button-open-drawer"
          >
            <CircleDollarSign className="w-5 h-5 mr-2" />
            Open Drawer
          </Button>
        )}
      </div>

      {/* Low Balance Alert */}
      {activeDrawer && hasLowBalance && (
        <Alert variant="destructive" data-testid="alert-low-balance">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            <strong>Low Balance Warning:</strong> Cash drawer balance is below $50 (${expectedCash.toFixed(2)})
          </AlertDescription>
        </Alert>
      )}

      {/* Active Drawer Status */}
      {activeDrawer ? (
        <Card className="border-2">
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-primary/10 rounded-lg">
                  <DollarSign className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <h2 className="text-xl font-bold">Active Cash Drawer</h2>
                  <p className="text-sm text-muted-foreground">
                    Opened {new Date(activeDrawer.openedAt).toLocaleString()}
                  </p>
                </div>
              </div>
              <Badge variant="default" className="text-base px-4 py-2">
                <CheckCircle2 className="w-4 h-4 mr-1" />
                Open
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 bg-card rounded-lg border">
                <p className="text-sm text-muted-foreground mb-1">Starting Cash</p>
                <p className="text-2xl font-bold font-mono">
                  ${parseFloat(activeDrawer.startingCash).toFixed(2)}
                </p>
              </div>
              <div className="p-4 bg-card rounded-lg border">
                <p className="text-sm text-muted-foreground mb-1">Expected Cash</p>
                <p className={`text-2xl font-bold font-mono ${hasLowBalance ? 'text-destructive' : ''}`}>
                  ${parseFloat(activeDrawer.expectedCash).toFixed(2)}
                </p>
              </div>
              <div className="p-4 bg-card rounded-lg border">
                <p className="text-sm text-muted-foreground mb-1">Transactions</p>
                <p className="text-2xl font-bold font-mono">{transactions.length}</p>
              </div>
            </div>
          </CardContent>
          <CardFooter className="border-t pt-4">
            <Button
              variant="destructive"
              onClick={() => setShowCloseDialog(true)}
              size="lg"
              className="w-full min-h-12"
              data-testid="button-close-drawer"
            >
              <XCircle className="w-5 h-5 mr-2" />
              Close Drawer
            </Button>
          </CardFooter>
        </Card>
      ) : (
        <Card className="border-2">
          <CardContent className="py-12">
            <div className="text-center space-y-4">
              <div className="flex justify-center">
                <div className="p-6 bg-muted rounded-full">
                  <DollarSign className="w-12 h-12 text-muted-foreground" />
                </div>
              </div>
              <div>
                <h3 className="text-xl font-bold">No Active Cash Drawer</h3>
                <p className="text-muted-foreground">
                  Open a cash drawer to start processing transactions
                </p>
              </div>
              <Button
                onClick={() => setShowOpenDialog(true)}
                size="lg"
                className="min-h-12"
                data-testid="button-open-drawer-empty"
              >
                <CircleDollarSign className="w-5 h-5 mr-2" />
                Open Drawer
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Transaction History */}
      {activeDrawer && transactions.length > 0 && (
        <Card className="border-2">
          <CardHeader className="pb-4">
            <div className="flex items-center gap-3">
              <History className="w-5 h-5" />
              <h2 className="text-xl font-bold">Transaction History</h2>
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            {transactions.map((transaction) => (
              <div
                key={transaction.id}
                className="flex items-center justify-between p-3 border rounded-lg hover-elevate"
              >
                <div>
                  <p className="font-semibold">{transaction.description || transaction.type}</p>
                  <p className="text-sm text-muted-foreground">
                    {new Date(transaction.createdAt).toLocaleString()}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-lg font-bold font-mono text-primary">
                    +${parseFloat(transaction.amount).toFixed(2)}
                  </p>
                  <Badge variant="outline" className="text-xs">
                    {transaction.type}
                  </Badge>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Open Drawer Dialog */}
      <Dialog open={showOpenDialog} onOpenChange={setShowOpenDialog}>
        <DialogContent data-testid="dialog-open-drawer">
          <DialogHeader>
            <DialogTitle>Open Cash Drawer</DialogTitle>
            <DialogDescription>
              Enter the starting cash amount to open the drawer
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="startingCash">Starting Cash ($)</Label>
              <Input
                id="startingCash"
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                value={openDrawerData.startingCash}
                onChange={(e) =>
                  setOpenDrawerData({ ...openDrawerData, startingCash: e.target.value })
                }
                data-testid="input-starting-cash"
              />
            </div>
            <div>
              <Label htmlFor="openNotes">Notes (optional)</Label>
              <Textarea
                id="openNotes"
                placeholder="Add any notes..."
                value={openDrawerData.notes}
                onChange={(e) =>
                  setOpenDrawerData({ ...openDrawerData, notes: e.target.value })
                }
                data-testid="input-open-notes"
              />
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => setShowOpenDialog(false)}
                className="flex-1"
                data-testid="button-cancel-open"
              >
                Cancel
              </Button>
              <Button
                onClick={handleOpenDrawer}
                disabled={openDrawerMutation.isPending}
                className="flex-1"
                data-testid="button-confirm-open"
              >
                {openDrawerMutation.isPending ? "Opening..." : "Open Drawer"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Close Drawer Dialog */}
      <Dialog open={showCloseDialog} onOpenChange={setShowCloseDialog}>
        <DialogContent data-testid="dialog-close-drawer">
          <DialogHeader>
            <DialogTitle>Close Cash Drawer</DialogTitle>
            <DialogDescription>
              Count the cash and enter the actual amount in the drawer
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Alert>
              <AlertDescription>
                <strong>Expected Cash:</strong> ${parseFloat(activeDrawer?.expectedCash || "0").toFixed(2)}
              </AlertDescription>
            </Alert>
            <div>
              <Label htmlFor="actualCash">Actual Cash Counted ($)</Label>
              <Input
                id="actualCash"
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                value={closeDrawerData.actualCash}
                onChange={(e) =>
                  setCloseDrawerData({ ...closeDrawerData, actualCash: e.target.value })
                }
                data-testid="input-actual-cash"
              />
            </div>
            {closeDrawerData.actualCash && (
              <Alert
                variant={
                  parseFloat(closeDrawerData.actualCash) < parseFloat(activeDrawer?.expectedCash || "0")
                    ? "destructive"
                    : "default"
                }
              >
                <AlertDescription>
                  <strong>Shortage/Overage:</strong> $
                  {(
                    parseFloat(activeDrawer?.expectedCash || "0") -
                    parseFloat(closeDrawerData.actualCash)
                  ).toFixed(2)}
                </AlertDescription>
              </Alert>
            )}
            <div>
              <Label htmlFor="closeNotes">Notes (optional)</Label>
              <Textarea
                id="closeNotes"
                placeholder="Add any notes about discrepancies..."
                value={closeDrawerData.notes}
                onChange={(e) =>
                  setCloseDrawerData({ ...closeDrawerData, notes: e.target.value })
                }
                data-testid="input-close-notes"
              />
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => setShowCloseDialog(false)}
                className="flex-1"
                data-testid="button-cancel-close"
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={handleCloseDrawer}
                disabled={closeDrawerMutation.isPending || !closeDrawerData.actualCash}
                className="flex-1"
                data-testid="button-confirm-close"
              >
                {closeDrawerMutation.isPending ? "Closing..." : "Close Drawer"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
