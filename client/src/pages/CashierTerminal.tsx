import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useTranslation } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardContent, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { CheckCircle2, XCircle, DollarSign, FileText } from "lucide-react";
import { SignatureCanvas } from "@/components/SignatureCanvas";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { TicketWithDetails } from "@shared/schema";

export default function CashierTerminal() {
  const { t } = useTranslation();
  const { toast } = useToast();
  const [selectedTicket, setSelectedTicket] = useState<TicketWithDetails | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "check">("cash");
  const [checkNumber, setCheckNumber] = useState("");
  const [cashierSignature, setCashierSignature] = useState("");
  const [showVoidDialog, setShowVoidDialog] = useState(false);
  const [voidReason, setVoidReason] = useState("");
  const [managerPin, setManagerPin] = useState("");

  // Fetch real parked tickets from API
  const { data: parkedTickets = [], isLoading } = useQuery<TicketWithDetails[]>({
    queryKey: ["/api/tickets/parked"],
    refetchInterval: 5000, // Auto-refresh every 5 seconds
  });

  // Complete payment mutation
  const completePaymentMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", "/api/tickets/complete", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tickets/parked"] });
    },
  });

  // Void ticket mutation
  const voidTicketMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", "/api/tickets/void", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tickets/parked"] });
    },
  });

  const handleCompletePayment = async () => {
    if (!selectedTicket) return;

    if (!cashierSignature) {
      toast({
        title: "Missing Signature",
        description: "Please capture cashier signature",
        variant: "destructive",
      });
      return;
    }

    if (paymentMethod === "check" && !checkNumber) {
      toast({
        title: "Missing Check Number",
        description: "Please enter check number",
        variant: "destructive",
      });
      return;
    }

    try {
      const userStr = localStorage.getItem("user");
      const user = userStr ? JSON.parse(userStr) : null;
      const cashierId = user?.id || "cashier-default";

      await completePaymentMutation.mutateAsync({
        ticketId: selectedTicket.id,
        cashierId,
        cashierSignature,
        paymentMethod,
        paymentAmount: selectedTicket.paymentAmount,
        checkNumber: paymentMethod === "check" ? checkNumber : undefined,
      });

      toast({
        title: t("cashier.ticketCompleted"),
        description: `Ticket #${selectedTicket.ticketNumber} - $${selectedTicket.paymentAmount}`,
      });

      setSelectedTicket(null);
      setCashierSignature("");
      setCheckNumber("");
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to complete payment",
        variant: "destructive",
      });
    }
  };

  const handleVoid = async () => {
    if (!selectedTicket) return;
    
    if (!managerPin || !voidReason) {
      toast({
        title: "Missing Information",
        description: "Please enter manager PIN and void reason",
        variant: "destructive",
      });
      return;
    }

    try {
      const userStr = localStorage.getItem("user");
      const user = userStr ? JSON.parse(userStr) : null;
      const voidedBy = user?.id || "manager-default";

      await voidTicketMutation.mutateAsync({
        ticketId: selectedTicket.id,
        voidedBy,
        voidReason,
        managerPin,
      });

      toast({
        title: t("cashier.ticketVoided"),
        description: `Ticket #${selectedTicket.ticketNumber} has been voided`,
      });

      setSelectedTicket(null);
      setShowVoidDialog(false);
      setVoidReason("");
      setManagerPin("");
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to void ticket",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="min-h-screen bg-background p-4 md:p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-4xl font-black font-display text-primary mb-2">
            {t("cashier.title")}
          </h1>
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          {/* Parked Tickets List */}
          <div>
            <Card className="border-2">
              <CardHeader>
                <h2 className="text-2xl font-bold">
                  {t("cashier.parkedTickets")}
                </h2>
              </CardHeader>
              <CardContent className="space-y-3">
                {parkedTickets.length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground">
                    <FileText className="w-16 h-16 mx-auto mb-4 opacity-50" />
                    <p className="text-lg">{t("cashier.noParked")}</p>
                  </div>
                ) : (
                  parkedTickets.map((ticket) => (
                    <Card
                      key={ticket.id}
                      className={`cursor-pointer transition-all hover-elevate ${
                        selectedTicket?.id === ticket.id
                          ? "border-2 border-primary"
                          : "border"
                      }`}
                      onClick={() => setSelectedTicket(ticket)}
                      data-testid={`ticket-card-${ticket.id}`}
                    >
                      <CardContent className="p-4">
                        <div className="flex justify-between items-start mb-2">
                          <div>
                            <p className="text-xl font-bold font-mono">
                              #{ticket.ticketNumber}
                            </p>
                            <p className="text-sm text-muted-foreground">
                              {ticket.customer?.firstName} {ticket.customer?.lastName}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-2xl font-black font-display text-primary">
                              ${ticket.paymentAmount}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {ticket.lines?.length || 0} items
                            </p>
                          </div>
                        </div>
                        <div className="flex justify-between items-center text-xs text-muted-foreground mt-2 pt-2 border-t">
                          <span>Buyer: {ticket.buyer?.firstName} {ticket.buyer?.lastName}</span>
                          <span>
                            {new Date(ticket.createdAt).toLocaleTimeString()}
                          </span>
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </CardContent>
            </Card>
          </div>

          {/* Payment Section */}
          <div>
            {!selectedTicket ? (
              <Card className="border-2 h-full flex items-center justify-center">
                <CardContent className="text-center py-12">
                  <DollarSign className="w-20 h-20 mx-auto mb-4 text-muted-foreground/50" />
                  <p className="text-lg text-muted-foreground">
                    Select a parked ticket to process payment
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                <Card className="border-2">
                  <CardHeader className="pb-4">
                    <div className="flex justify-between items-start">
                      <div>
                        <h2 className="text-2xl font-bold font-mono">
                          #{selectedTicket.ticketNumber}
                        </h2>
                        <p className="text-lg text-muted-foreground">
                          {selectedTicket.customer?.firstName} {selectedTicket.customer?.lastName}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-4xl font-black font-display text-primary">
                          ${selectedTicket.paymentAmount}
                        </p>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {/* Payment Method */}
                    <div>
                      <Label className="text-base font-semibold mb-3 block">
                        {t("cashier.paymentMethod")}
                      </Label>
                      <RadioGroup
                        value={paymentMethod}
                        onValueChange={(value: "cash" | "check") =>
                          setPaymentMethod(value)
                        }
                        className="grid grid-cols-2 gap-4"
                      >
                        <Label
                          htmlFor="cash"
                          className={`flex items-center justify-center gap-2 border-2 rounded-lg p-4 cursor-pointer transition-all hover-elevate ${
                            paymentMethod === "cash"
                              ? "border-primary bg-primary/5"
                              : "border-border"
                          }`}
                        >
                          <RadioGroupItem value="cash" id="cash" />
                          <span className="text-lg font-bold">
                            {t("cashier.cash")}
                          </span>
                        </Label>
                        <Label
                          htmlFor="check"
                          className={`flex items-center justify-center gap-2 border-2 rounded-lg p-4 cursor-pointer transition-all hover-elevate ${
                            paymentMethod === "check"
                              ? "border-primary bg-primary/5"
                              : "border-border"
                          }`}
                        >
                          <RadioGroupItem value="check" id="check" />
                          <span className="text-lg font-bold">
                            {t("cashier.check")}
                          </span>
                        </Label>
                      </RadioGroup>
                    </div>

                    {/* Check Number */}
                    {paymentMethod === "check" && (
                      <div>
                        <Label>{t("cashier.checkNumber")}</Label>
                        <Input
                          type="text"
                          className="h-12 text-lg font-mono"
                          value={checkNumber}
                          onChange={(e) => setCheckNumber(e.target.value)}
                          placeholder="1234"
                          data-testid="input-check-number"
                        />
                      </div>
                    )}

                    {/* Signature Verification */}
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label className="text-sm font-semibold mb-2 block">
                          Customer Signature
                        </Label>
                        <Card className="border-2 aspect-[3/2] bg-muted flex items-center justify-center">
                          <p className="text-muted-foreground text-sm">
                            [Buyer Signature]
                          </p>
                        </Card>
                      </div>
                      <div>
                        <Label className="text-sm font-semibold mb-2 block">
                          Cashier Signature
                        </Label>
                        <div className="border-2 rounded-lg p-2">
                          <SignatureCanvas
                            onSave={setCashierSignature}
                            initialSignature={cashierSignature}
                          />
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Action Buttons */}
                <div className="space-y-3">
                  <Button
                    size="lg"
                    className="w-full min-h-16 text-2xl font-black font-display bg-green-600 hover:bg-green-700 text-white"
                    onClick={handleCompletePayment}
                    disabled={!cashierSignature}
                    data-testid="button-complete-payment"
                  >
                    <CheckCircle2 className="w-6 h-6 mr-3" />
                    {t("cashier.completePayment")}
                  </Button>

                  <Button
                    size="lg"
                    variant="destructive"
                    className="w-full min-h-14 text-lg font-bold"
                    onClick={() => setShowVoidDialog(true)}
                    data-testid="button-void"
                  >
                    <XCircle className="w-5 h-5 mr-2" />
                    {t("cashier.void")}
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Void Dialog */}
      <Dialog open={showVoidDialog} onOpenChange={setShowVoidDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("cashier.void")}</DialogTitle>
            <DialogDescription>
              This action requires manager approval
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label>{t("cashier.voidReason")}</Label>
              <Textarea
                value={voidReason}
                onChange={(e) => setVoidReason(e.target.value)}
                placeholder="Enter reason for voiding this ticket..."
                className="min-h-24"
                data-testid="input-void-reason"
              />
            </div>
            <div>
              <Label>{t("cashier.managerPin")}</Label>
              <Input
                type="password"
                value={managerPin}
                onChange={(e) => setManagerPin(e.target.value)}
                placeholder="****"
                className="h-12 text-lg font-mono"
                data-testid="input-manager-pin"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowVoidDialog(false)}
              data-testid="button-cancel-void"
            >
              {t("materials.cancel")}
            </Button>
            <Button
              variant="destructive"
              onClick={handleVoid}
              data-testid="button-confirm-void"
            >
              {t("cashier.confirmVoid")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
