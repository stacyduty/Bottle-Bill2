import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useTranslation } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardContent, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BarcodeScanner, type CADriverLicense } from "@/components/BarcodeScanner";
import { SignatureCanvas } from "@/components/SignatureCanvas";
import { Camera, Plus, Trash2, Lock } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Material } from "@shared/schema";

interface TicketLine {
  id: string;
  materialId: string;
  materialCode: string;
  materialName: string;
  grossWeight: number;
  tareWeight: number;
  netWeight: number;
  smallContainers: number;
  largeContainers: number;
  rate: number;
  scrapAmount: number;
  containerAmount: number;
  totalAmount: number;
}

interface CustomerInfo extends CADriverLicense {
  id?: string;
}

export default function BuyerStation() {
  const { t } = useTranslation();
  const { toast } = useToast();
  const [showScanner, setShowScanner] = useState(false);
  const [customer, setCustomer] = useState<CustomerInfo | null>(null);
  const [lines, setLines] = useState<TicketLine[]>([]);
  const [currentLine, setCurrentLine] = useState({
    materialCode: "",
    grossWeight: "",
    tareWeight: "",
    smallContainers: "0",
    largeContainers: "0",
  });
  const [signature, setSignature] = useState<string>("");

  // Fetch real materials from API
  const { data: materials = [], isLoading: materialsLoading } = useQuery<Material[]>({
    queryKey: ["/api/materials"],
  });

  // Create customer mutation
  const createCustomerMutation = useMutation({
    mutationFn: async (customerData: any) => {
      const res = await apiRequest("POST", "/api/customers", customerData);
      return res.json();
    },
  });

  // Create ticket mutation
  const parkTicketMutation = useMutation({
    mutationFn: async (ticketData: any) => {
      const res = await apiRequest("POST", "/api/tickets/park", ticketData);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tickets/parked"] });
    },
  });

  const handleScanComplete = async (data: CADriverLicense) => {
    try {
      const customerData = await createCustomerMutation.mutateAsync(data);
      setCustomer({ ...data, id: customerData.id });
      toast({
        title: "ID Scanned",
        description: `Customer: ${data.firstName} ${data.lastName}`,
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to save customer information",
        variant: "destructive",
      });
    }
  };

  const calculateNet = () => {
    const gross = parseFloat(currentLine.grossWeight) || 0;
    const tare = parseFloat(currentLine.tareWeight) || 0;
    return Math.max(0, gross - tare).toFixed(2);
  };

  const addLine = () => {
    if (!currentLine.materialCode || !currentLine.grossWeight || !currentLine.tareWeight) {
      toast({
        title: "Missing Information",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    const material = materials.find(m => m.code === currentLine.materialCode);
    if (!material) return;

    const gross = parseFloat(currentLine.grossWeight);
    const tare = parseFloat(currentLine.tareWeight);
    const net = gross - tare;
    const small = parseInt(currentLine.smallContainers) || 0;
    const large = parseInt(currentLine.largeContainers) || 0;

    const rate = parseFloat(material.rate);
    // Round payout amounts to 2 decimals (e.g., $0.105/lb × 10 lbs = $1.05, not $1.050)
    const scrapAmount = Math.round((net * rate) * 100) / 100;
    const containerAmount = Math.round(((small * parseFloat(material.smallContainerCrv || "0")) + (large * parseFloat(material.largeContainerCrv || "0"))) * 100) / 100;
    const totalAmount = Math.round((scrapAmount + containerAmount) * 100) / 100;

    const newLine: TicketLine = {
      id: Date.now().toString(),
      materialId: material.id,
      materialCode: material.code,
      materialName: material.name,
      grossWeight: gross,
      tareWeight: tare,
      netWeight: net,
      smallContainers: small,
      largeContainers: large,
      rate,
      scrapAmount,
      containerAmount,
      totalAmount,
    };

    setLines([...lines, newLine]);
    setCurrentLine({
      materialCode: "",
      grossWeight: "",
      tareWeight: "",
      smallContainers: "0",
      largeContainers: "0",
    });
  };

  const removeLine = (id: string) => {
    setLines(lines.filter(l => l.id !== id));
  };

  const getTotalAmount = () => {
    return lines.reduce((sum, line) => sum + line.totalAmount, 0).toFixed(2);
  };

  const handleParkTicket = async () => {
    const totalAmount = parseFloat(getTotalAmount());

    if (lines.length === 0) {
      toast({
        title: "No Items",
        description: "Please add at least one material line",
        variant: "destructive",
      });
      return;
    }

    if (!signature) {
      toast({
        title: "No Signature",
        description: "Please capture customer signature",
        variant: "destructive",
      });
      return;
    }

    // Warn if ticket >$100 without ID scan (CalRecycle compliance)
    if (!customer && totalAmount > 100) {
      toast({
        title: "⚠️ CalRecycle Warning",
        description: "Transactions over $100 require customer ID scan (PRC §14573.5). Please scan ID before parking.",
        variant: "destructive",
        duration: 6000,
      });
      return;
    }

    try {
      // Get buyerId from localStorage
      const userStr = localStorage.getItem("user");
      const user = userStr ? JSON.parse(userStr) : null;
      const buyerId = user?.id || "buyer-default";

      // Create anonymous customer if not scanned
      let customerId = customer?.id;
      if (!customerId) {
        const anonymousCustomer = await createCustomerMutation.mutateAsync({
          firstName: "Walk-in",
          lastName: "Customer",
          address: "Not Scanned",
          city: "N/A",
          state: "CA",
          zip: "00000",
          licenseNumber: `ANON-${Date.now()}`,
          dateOfBirth: "1990-01-01",
        });
        customerId = anonymousCustomer.id;
      }

      const ticketData = {
        customerId,
        buyerId,
        buyerSignature: signature,
        lines: lines.map(line => ({
          materialId: line.materialId,
          grossWeight: line.grossWeight.toFixed(2),
          tareWeight: line.tareWeight.toFixed(2),
          netWeight: line.netWeight.toFixed(2),
          smallContainers: line.smallContainers,
          largeContainers: line.largeContainers,
          scrapAmount: line.scrapAmount.toFixed(2),
          containerAmount: line.containerAmount.toFixed(2),
          totalAmount: line.totalAmount.toFixed(2),
        })),
      };

      await parkTicketMutation.mutateAsync(ticketData);

      toast({
        title: t("buyer.ticketParked"),
        description: `Total: $${getTotalAmount()}`,
      });

      // Reset form
      setCustomer(null);
      setLines([]);
      setSignature("");
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to park ticket",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="min-h-screen bg-background p-4 md:p-6 relative">
      {/* Floating ID Scanner Button */}
      <Button
        size="icon"
        variant="default"
        className="fixed top-20 right-4 z-50 w-16 h-16 rounded-full shadow-lg"
        onClick={() => setShowScanner(true)}
        data-testid="button-scan-id-float"
      >
        <Camera className="w-7 h-7" />
      </Button>

      <div className="max-w-2xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-4xl font-black font-display text-primary mb-2">
            {t("buyer.title")}
          </h1>
          {!customer && (
            <p className="text-sm text-muted-foreground">
              Tap camera icon to scan customer ID (required for $100+)
            </p>
          )}
        </div>

        {/* Customer Info - Only show if scanned */}
        {customer && (
          <Card className="border-2">
            <CardHeader className="pb-4">
              <h2 className="text-xl font-bold">{t("buyer.customer")}</h2>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 text-sm">
                <p className="text-lg font-bold">
                  {customer.firstName} {customer.lastName}
                </p>
                <p className="text-muted-foreground">{customer.address}</p>
                <p className="text-muted-foreground">
                  {customer.city}, {customer.state} {customer.zip}
                </p>
                <p className="text-muted-foreground font-mono">
                  DL: {customer.licenseNumber}
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Add Material Line - Always show */}
        {(
          <Card className="border-2">
            <CardHeader className="pb-4">
              <h2 className="text-xl font-bold">{t("buyer.addMaterial")}</h2>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>{t("buyer.selectMaterial")}</Label>
                <Select
                  value={currentLine.materialCode}
                  onValueChange={(value) =>
                    setCurrentLine({ ...currentLine, materialCode: value })
                  }
                >
                  <SelectTrigger className="h-12" data-testid="select-material">
                    <SelectValue placeholder={t("buyer.selectMaterial")} />
                  </SelectTrigger>
                  <SelectContent>
                    {materials.map((mat) => (
                      <SelectItem key={mat.code} value={mat.code}>
                        {mat.code} - {mat.name} (${parseFloat(mat.rate).toFixed(3)}/{mat.basis === 'SC' ? 'EA' : 'lb'})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>{t("buyer.grossWeight")}</Label>
                  <Input
                    type="number"
                    step="0.01"
                    className="h-12 text-lg font-mono"
                    value={currentLine.grossWeight}
                    onChange={(e) =>
                      setCurrentLine({ ...currentLine, grossWeight: e.target.value })
                    }
                    data-testid="input-gross-weight"
                  />
                </div>
                <div>
                  <Label>{t("buyer.tareWeight")}</Label>
                  <Input
                    type="number"
                    step="0.01"
                    className="h-12 text-lg font-mono"
                    value={currentLine.tareWeight}
                    onChange={(e) =>
                      setCurrentLine({ ...currentLine, tareWeight: e.target.value })
                    }
                    data-testid="input-tare-weight"
                  />
                </div>
              </div>

              <div>
                <Label className="flex items-center gap-2">
                  {t("buyer.netWeight")}
                  <Lock className="w-4 h-4 text-muted-foreground" />
                  <span className="text-xs text-muted-foreground">
                    ({t("buyer.locked")})
                  </span>
                </Label>
                <div className="h-12 border-2 rounded-md bg-muted flex items-center px-3 text-lg font-mono font-bold">
                  {calculateNet()} lbs
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>{t("buyer.smallContainers")}</Label>
                  <Input
                    type="number"
                    className="h-12 text-lg font-mono"
                    value={currentLine.smallContainers}
                    onChange={(e) =>
                      setCurrentLine({ ...currentLine, smallContainers: e.target.value })
                    }
                    data-testid="input-small-containers"
                  />
                </div>
                <div>
                  <Label>{t("buyer.largeContainers")}</Label>
                  <Input
                    type="number"
                    className="h-12 text-lg font-mono"
                    value={currentLine.largeContainers}
                    onChange={(e) =>
                      setCurrentLine({ ...currentLine, largeContainers: e.target.value })
                    }
                    data-testid="input-large-containers"
                  />
                </div>
              </div>

              <Button
                className="w-full min-h-12"
                onClick={addLine}
                data-testid="button-add-line"
              >
                <Plus className="w-5 h-5 mr-2" />
                {t("buyer.addMaterial")}
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Ticket Lines */}
        {lines.length > 0 && (
          <Card className="border-2">
            <CardHeader className="pb-4">
              <h2 className="text-xl font-bold">Ticket Items</h2>
            </CardHeader>
            <CardContent className="space-y-2">
              {lines.map((line) => (
                <div
                  key={line.id}
                  className="flex items-center justify-between p-3 border rounded-lg"
                >
                  <div className="flex-1">
                    <p className="font-bold">{line.materialCode} - {line.materialName}</p>
                    <p className="text-sm text-muted-foreground font-mono">
                      {line.netWeight.toFixed(2)} lbs × ${line.rate}/lb = $
                      {(line.netWeight * line.rate).toFixed(2)}
                    </p>
                    {(line.smallContainers > 0 || line.largeContainers > 0) && (
                      <p className="text-sm text-muted-foreground">
                        Containers: {line.smallContainers}S + {line.largeContainers}L
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    <p className="text-xl font-bold font-mono">
                      ${line.totalAmount.toFixed(2)}
                    </p>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => removeLine(line.id)}
                      data-testid={`button-remove-line-${line.id}`}
                    >
                      <Trash2 className="w-5 h-5 text-destructive" />
                    </Button>
                  </div>
                </div>
              ))}
            </CardContent>
            <CardFooter className="flex justify-between items-center pt-4 border-t">
              <p className="text-xl font-bold">Total</p>
              <p className="text-3xl font-black font-display text-primary">
                ${getTotalAmount()}
              </p>
            </CardFooter>
          </Card>
        )}

        {/* Signature */}
        {lines.length > 0 && (
          <Card className="border-2">
            <CardHeader className="pb-4">
              <h2 className="text-xl font-bold">{t("buyer.signature")}</h2>
            </CardHeader>
            <CardContent>
              <SignatureCanvas
                onSave={setSignature}
                initialSignature={signature}
              />
            </CardContent>
          </Card>
        )}

        {/* Park Ticket Button */}
        {lines.length > 0 && (
          <Button
            size="lg"
            variant="default"
            className="w-full min-h-20 text-2xl font-black font-display bg-primary hover:bg-primary/90 shadow-lg"
            onClick={handleParkTicket}
            disabled={!signature || parkTicketMutation.isPending}
            data-testid="button-park-ticket"
          >
            {parkTicketMutation.isPending ? "Parking..." : t("buyer.parkTicket")}
          </Button>
        )}
      </div>

      {/* Scanner Modal */}
      {showScanner && (
        <BarcodeScanner
          onScan={handleScanComplete}
          onClose={() => setShowScanner(false)}
        />
      )}
    </div>
  );
}
