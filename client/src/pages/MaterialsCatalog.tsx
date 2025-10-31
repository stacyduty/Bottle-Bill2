import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useTranslation } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Plus, Edit, Package, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Material } from "@shared/schema";

export default function MaterialsCatalog() {
  const { t } = useTranslation();
  const { toast } = useToast();
  const [showDialog, setShowDialog] = useState(false);
  const [editingMaterial, setEditingMaterial] = useState<Material | null>(null);
  const [formData, setFormData] = useState({
    code: "",
    name: "",
    rate: "",
    basis: "SW",
    smallCrv: "0.05",
    largeCrv: "0.10",
  });

  // Check if user can edit materials (only rc_owner and rc_manager)
  const userStr = localStorage.getItem("user");
  const user = userStr ? JSON.parse(userStr) : null;
  const canEditMaterials = user && (user.role === "rc_owner" || user.role === "rc_manager");

  // Fetch materials from backend
  const { data: materials = [], isLoading } = useQuery<Material[]>({
    queryKey: ["/api/materials"],
  });

  // Create/Update material mutation
  const saveMutation = useMutation({
    mutationFn: async (data: any) => {
      const method = editingMaterial ? "PATCH" : "POST";
      const url = editingMaterial 
        ? `/api/materials/${editingMaterial.id}` 
        : "/api/materials";
      const res = await apiRequest(method, url, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/materials"] });
      toast({
        title: "Success",
        description: editingMaterial ? "Material updated" : "Material created",
      });
      setShowDialog(false);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to save material",
        variant: "destructive",
      });
    },
  });

  const handleAdd = () => {
    setEditingMaterial(null);
    setFormData({
      code: "",
      name: "",
      rate: "",
      basis: "SW",
      smallCrv: "0.05",
      largeCrv: "0.10",
    });
    setShowDialog(true);
  };

  const handleEdit = (material: Material) => {
    setEditingMaterial(material);
    setFormData({
      code: material.code,
      name: material.name,
      rate: material.rate.toString(),
      basis: material.basis,
      smallCrv: material.smallContainerCrv?.toString() || "0.05",
      largeCrv: material.largeContainerCrv?.toString() || "0.10",
    });
    setShowDialog(true);
  };

  const handleSave = () => {
    if (!formData.code || !formData.name || !formData.rate) {
      toast({
        title: "Missing Fields",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    const materialData = {
      code: formData.code.toUpperCase(),
      name: formData.name,
      rate: formData.rate,
      basis: formData.basis,
      smallContainerCrv: formData.smallCrv,
      largeContainerCrv: formData.largeCrv,
    };

    saveMutation.mutate(materialData);
  };

  return (
    <div className="min-h-screen bg-background p-4 md:p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <h1 className="text-4xl font-black font-display text-primary">
            {t("materials.title")}
          </h1>
          {canEditMaterials && (
            <Button
              size="lg"
              onClick={handleAdd}
              className="min-h-12"
              data-testid="button-add-material"
            >
              <Plus className="w-5 h-5 mr-2" />
              {t("materials.addMaterial")}
            </Button>
          )}
        </div>

        {/* Materials Grid */}
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : materials.length === 0 ? (
          <Card className="border-2 col-span-full">
            <CardContent className="text-center py-12">
              <Package className="w-16 h-16 mx-auto mb-4 text-muted-foreground/50" />
              <p className="text-lg text-muted-foreground">No materials found</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {materials.map((material) => (
            <Card
              key={material.id}
              className="border-2 hover-elevate"
              data-testid={`material-card-${material.code}`}
            >
              <CardHeader className="pb-4">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-3 bg-primary/10 rounded-lg">
                      <Package className="w-6 h-6 text-primary" />
                    </div>
                    <div>
                      <h3 className="text-2xl font-black font-mono">
                        {material.code}
                      </h3>
                      <p className="text-sm text-muted-foreground">
                        {material.name}
                      </p>
                    </div>
                  </div>
                  {canEditMaterials && (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleEdit(material)}
                      data-testid={`button-edit-${material.code}`}
                    >
                      <Edit className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="p-3 bg-muted rounded-lg">
                  <p className="text-xs text-muted-foreground mb-1">
                    {t("materials.rate")}
                  </p>
                  <p className="text-2xl font-black font-display text-green-600">
                    ${parseFloat(material.rate).toFixed(3)}/{material.basis === 'SC' ? 'EA' : 'lb'}
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div className="p-2 bg-muted rounded">
                    <p className="text-xs text-muted-foreground">Basis</p>
                    <p className="font-bold font-mono">{material.basis}</p>
                  </div>
                  <div className="p-2 bg-muted rounded">
                    <p className="text-xs text-muted-foreground">CRV</p>
                    <p className="font-bold font-mono">
                      ${parseFloat(material.smallContainerCrv || "0").toFixed(3)}/${parseFloat(material.largeContainerCrv || "0").toFixed(3)}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
          </div>
        )}
      </div>

      {/* Add/Edit Dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingMaterial ? t("materials.editMaterial") : t("materials.addMaterial")}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>{t("materials.code")}</Label>
                <Input
                  value={formData.code}
                  onChange={(e) =>
                    setFormData({ ...formData, code: e.target.value.toUpperCase() })
                  }
                  placeholder="ALUM"
                  className="font-mono"
                  data-testid="input-material-code"
                />
              </div>
              <div>
                <Label>{t("materials.basis")}</Label>
                <Select
                  value={formData.basis}
                  onValueChange={(value) =>
                    setFormData({ ...formData, basis: value })
                  }
                >
                  <SelectTrigger data-testid="select-basis">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="SW">SW - Scrap Weight</SelectItem>
                    <SelectItem value="SC">SC - Containers</SelectItem>
                    <SelectItem value="SP">SP - Special</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label>{t("materials.name")}</Label>
              <Input
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                placeholder="Aluminum"
                data-testid="input-material-name"
              />
            </div>

            <div>
              <Label>{t("materials.rate")}</Label>
              <Input
                type="number"
                step="0.001"
                value={formData.rate}
                onChange={(e) =>
                  setFormData({ ...formData, rate: e.target.value })
                }
                placeholder="1.690"
                className="font-mono"
                data-testid="input-material-rate"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>{t("materials.smallCrv")}</Label>
                <Input
                  type="number"
                  step="0.001"
                  value={formData.smallCrv}
                  onChange={(e) =>
                    setFormData({ ...formData, smallCrv: e.target.value })
                  }
                  className="font-mono"
                  data-testid="input-small-crv"
                />
              </div>
              <div>
                <Label>{t("materials.largeCrv")}</Label>
                <Input
                  type="number"
                  step="0.001"
                  value={formData.largeCrv}
                  onChange={(e) =>
                    setFormData({ ...formData, largeCrv: e.target.value })
                  }
                  className="font-mono"
                  data-testid="input-large-crv"
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowDialog(false)}
              data-testid="button-cancel-material"
            >
              {t("materials.cancel")}
            </Button>
            <Button onClick={handleSave} data-testid="button-save-material">
              {t("materials.save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
