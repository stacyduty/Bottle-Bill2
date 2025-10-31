import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useTranslation } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { BarcodeScanner, type CADriverLicense } from "@/components/BarcodeScanner";
import { SignatureCanvas } from "@/components/SignatureCanvas";
import { Camera, Plus, Trash2, ChevronLeft, Check } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Material, TicketLine as DBTicketLine } from "@shared/schema";
import { NumberPad } from "@/components/buyer-station/NumberPad";
import { MaterialGroupButton } from "@/components/buyer-station/MaterialGroupButton";
import { MaterialProductButton } from "@/components/buyer-station/MaterialProductButton";
import { LineItemCard } from "@/components/buyer-station/LineItemCard";
import { getAllMaterialGroups, type MaterialGroup } from "@/lib/materialGroups";

interface LocalTicketLine {
  id: string;
  materialId: string;
  material: Material;
  grossWeight: number;
  tareWeight: number;
  netWeight: number;
  smallContainers: number;
  largeContainers: number;
  scrapAmount: number;
  containerAmount: number;
  totalAmount: number;
}

interface CustomerInfo extends CADriverLicense {
  id?: string;
}

type EntryStep = "selectGroup" | "selectProduct" | "enterGross" | "enterTare" | "complete";

export default function BuyerStation() {
  const { t } = useTranslation();
  const { toast } = useToast();
  
  // Scanner state
  const [showScanner, setShowScanner] = useState(false);
  const [customer, setCustomer] = useState<CustomerInfo | null>(null);
  
  // Ticket state
  const [lines, setLines] = useState<LocalTicketLine[]>([]);
  const [signature, setSignature] = useState<string>("");
  const [showSignature, setShowSignature] = useState(false);
  
  // Material selection flow state
  const [currentStep, setCurrentStep] = useState<EntryStep>("selectGroup");
  const [selectedGroup, setSelectedGroup] = useState<MaterialGroup | null>(null);
  const [selectedMaterial, setSelectedMaterial] = useState<Material | null>(null);
  const [grossWeight, setGrossWeight] = useState("");
  const [tareWeight, setTareWeight] = useState("");

  // Fetch materials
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

  // Park ticket mutation
  const parkTicketMutation = useMutation({
    mutationFn: async (ticketData: any) => {
      const res = await apiRequest("POST", "/api/tickets/park", ticketData);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tickets/parked"] });
    },
  });

  // Get material groups
  const materialGroups = getAllMaterialGroups(materials, true);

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

  const handleGroupSelect = (group: MaterialGroup) => {
    setSelectedGroup(group);
    setCurrentStep("selectProduct");
  };

  const handleProductSelect = (material: Material) => {
    setSelectedMaterial(material);
    setCurrentStep("enterGross");
  };

  const handleGrossEnter = () => {
    if (!grossWeight) return;
    setCurrentStep("enterTare");
  };

  const handleTareEnter = () => {
    if (!tareWeight) return;
    addLineItem();
  };

  const addLineItem = () => {
    if (!selectedMaterial || !grossWeight || !tareWeight) return;

    const gross = parseFloat(grossWeight);
    const tareVal = parseFloat(tareWeight);
    const net = gross - tareVal;

    if (net <= 0) {
      toast({
        title: "Invalid Weight",
        description: "Net weight must be positive",
        variant: "destructive",
      });
      resetFlow();
      return;
    }

    const scrapAmount = Math.round((net * parseFloat(selectedMaterial.rate)) * 100) / 100;
    const containerAmount = 0;
    const totalAmount = Math.round((scrapAmount + containerAmount) * 100) / 100;

    const newLine: LocalTicketLine = {
      id: Date.now().toString(),
      materialId: selectedMaterial.id,
      material: selectedMaterial,
      grossWeight: gross,
      tareWeight: tareVal,
      netWeight: net,
      smallContainers: 0,
      largeContainers: 0,
      scrapAmount,
      containerAmount,
      totalAmount,
    };

    setLines([...lines, newLine]);
    toast({
      title: "Line Added",
      description: `${selectedMaterial.code}: $${totalAmount.toFixed(2)}`,
    });
    
    resetFlow();
  };

  const resetFlow = () => {
    setCurrentStep("selectGroup");
    setSelectedGroup(null);
    setSelectedMaterial(null);
    setGrossWeight("");
    setTareWeight("");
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

    // CalRecycle compliance check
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
      const userStr = localStorage.getItem("user");
      const user = userStr ? JSON.parse(userStr) : null;
      const buyerId = user?.id || "buyer-default";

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
      setShowSignature(false);
      resetFlow();
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to park ticket",
        variant: "destructive",
      });
    }
  };

  const calculateNet = () => {
    if (!grossWeight || !tareWeight) return "0.00";
    const gross = parseFloat(grossWeight) || 0;
    const tare = parseFloat(tareWeight) || 0;
    return Math.max(0, gross - tare).toFixed(2);
  };

  return (
    <div className="min-h-screen bg-black">
      {/* Floating ID Scanner Button */}
      <Button
        size="icon"
        variant="default"
        className="fixed top-4 right-4 z-50 w-16 h-16 rounded-full shadow-lg"
        onClick={() => setShowScanner(true)}
        data-testid="button-scan-id-float"
        aria-label="Scan customer ID"
      >
        <Camera className="w-7 h-7" />
      </Button>

      {/* Two-Panel Layout */}
      <div className="flex h-screen">
        {/* LEFT PANEL - Line Items (65%) */}
        <div className="w-[65%] border-r-4 border-yellow-500 flex flex-col">
          {/* Header */}
          <div className="border-b-4 border-yellow-500 p-4">
            <h1 className="text-3xl font-black text-yellow-500 uppercase tracking-wide">
              {t("buyer.title")}
            </h1>
            {customer && (
              <p className="text-sm text-yellow-500/80 mt-1">
                {customer.firstName} {customer.lastName} - DL: {customer.licenseNumber}
              </p>
            )}
          </div>

          {/* Line Items List */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {lines.length === 0 ? (
              <div className="flex items-center justify-center h-full">
                <p className="text-yellow-500/50 text-2xl font-bold">
                  No items yet - Select material to add
                </p>
              </div>
            ) : (
              lines.map((line) => (
                <LineItemCard
                  key={line.id}
                  line={line}
                  onRemove={() => removeLine(line.id)}
                />
              ))
            )}
          </div>

          {/* Total Bar */}
          <div className="border-t-4 border-yellow-500 p-6 bg-black">
            <div className="flex items-center justify-between mb-4">
              <span className="text-2xl font-bold text-yellow-500 uppercase">
                Total
              </span>
              <span className="text-5xl font-black text-yellow-500 font-mono">
                ${getTotalAmount()}
              </span>
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-2 gap-3">
              <Button
                size="xxl"
                variant="outline"
                onClick={() => setShowSignature(!showSignature)}
                data-testid="button-toggle-signature"
                disabled={lines.length === 0}
              >
                {signature ? <Check className="w-6 h-6 mr-2" /> : null}
                {showSignature ? "Hide Signature" : "Sign"}
              </Button>
              <Button
                size="xxl"
                variant="default"
                onClick={handleParkTicket}
                disabled={!signature || lines.length === 0 || parkTicketMutation.isPending}
                data-testid="button-park-ticket"
              >
                {parkTicketMutation.isPending ? "Parking..." : "Park Ticket"}
              </Button>
            </div>

            {/* Signature Canvas */}
            {showSignature && (
              <div className="mt-4 border-2 border-yellow-500 rounded-lg p-4 bg-black">
                <SignatureCanvas
                  onSave={setSignature}
                  initialSignature={signature}
                />
              </div>
            )}
          </div>
        </div>

        {/* RIGHT PANEL - Material Selection & Number Pad (35%) */}
        <div className="w-[35%] flex flex-col bg-black">
          {/* Step Indicator */}
          <div className="border-b-4 border-yellow-500 p-4">
            <div className="flex items-center gap-2 text-yellow-500">
              {currentStep !== "selectGroup" && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={resetFlow}
                  data-testid="button-back"
                  aria-label="Back to material groups"
                >
                  <ChevronLeft className="w-6 h-6" />
                </Button>
              )}
              <div className="flex-1">
                <p className="text-sm font-bold uppercase tracking-wide">
                  {currentStep === "selectGroup" && "Select Material Group"}
                  {currentStep === "selectProduct" && `${selectedGroup?.displayName} - Select Product`}
                  {currentStep === "enterGross" && `${selectedMaterial?.code} - Enter Gross`}
                  {currentStep === "enterTare" && `${selectedMaterial?.code} - Enter Tare`}
                </p>
                {selectedMaterial && currentStep === "enterTare" && (
                  <p className="text-xs text-yellow-500/70 mt-1">
                    Gross: {grossWeight} lbs
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Dynamic Content Area */}
          <div className="flex-1 overflow-y-auto p-4">
            {/* Step 1: Select Material Group */}
            {currentStep === "selectGroup" && (
              <div className="grid grid-cols-2 gap-3">
                {materialGroups.map((group) => (
                  <MaterialGroupButton
                    key={group.id}
                    name={group.displayName}
                    itemCount={group.count}
                    onClick={() => handleGroupSelect(group)}
                  />
                ))}
              </div>
            )}

            {/* Step 2: Select Product */}
            {currentStep === "selectProduct" && selectedGroup && (
              <div className="grid grid-cols-1 gap-2">
                {selectedGroup.materials.map((material) => (
                  <MaterialProductButton
                    key={material.id}
                    material={material}
                    onClick={() => handleProductSelect(material)}
                  />
                ))}
              </div>
            )}

            {/* Step 3 & 4: Number Pad for Weight Entry */}
            {(currentStep === "enterGross" || currentStep === "enterTare") && (
              <div className="space-y-4">
                {/* Display */}
                <div className="border-4 border-yellow-500 rounded-lg p-6 bg-black">
                  <p className="text-sm text-yellow-500/80 mb-2 uppercase font-bold">
                    {currentStep === "enterGross" ? "Gross Weight" : "Tare Weight"}
                  </p>
                  <p className="text-6xl font-black text-yellow-500 font-mono text-right">
                    {currentStep === "enterGross" ? (grossWeight || "0") : (tareWeight || "0")}
                  </p>
                  <p className="text-right text-yellow-500/60 text-xl font-bold mt-2">
                    lbs
                  </p>
                </div>

                {/* Net Weight Preview (when entering tare) */}
                {currentStep === "enterTare" && (
                  <div className="border-2 border-yellow-500/50 rounded-lg p-4 bg-black">
                    <p className="text-sm text-yellow-500/80 mb-1 uppercase font-bold">
                      Net Weight (Calculated)
                    </p>
                    <p className="text-4xl font-black text-yellow-500 font-mono text-right">
                      {calculateNet()}
                    </p>
                    <p className="text-right text-yellow-500/60 text-lg font-bold mt-1">
                      lbs
                    </p>
                  </div>
                )}

                {/* Number Pad */}
                <NumberPad
                  onValueChange={currentStep === "enterGross" ? setGrossWeight : setTareWeight}
                  onEnter={currentStep === "enterGross" ? handleGrossEnter : handleTareEnter}
                  value={currentStep === "enterGross" ? grossWeight : tareWeight}
                />
              </div>
            )}
          </div>
        </div>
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
