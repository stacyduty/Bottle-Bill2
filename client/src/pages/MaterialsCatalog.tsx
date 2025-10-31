import { useState } from "react";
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
import { Plus, Edit, Package } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface Material {
  id: string;
  code: string;
  name: string;
  rate: number;
  basis: string;
  smallCrv: number;
  largeCrv: number;
  isActive: boolean;
}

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

  // Mock materials data for MVP
  const [materials, setMaterials] = useState<Material[]>([
    {
      id: "1",
      code: "ALUM",
      name: "Aluminum",
      rate: 1.69,
      basis: "SW",
      smallCrv: 0.05,
      largeCrv: 0.10,
      isActive: true,
    },
    {
      id: "2",
      code: "PET",
      name: "PET Plastic",
      rate: 1.60,
      basis: "SW",
      smallCrv: 0.05,
      largeCrv: 0.10,
      isActive: true,
    },
    {
      id: "3",
      code: "GLASS",
      name: "Glass",
      rate: 0.10,
      basis: "SW",
      smallCrv: 0.05,
      largeCrv: 0.10,
      isActive: true,
    },
    {
      id: "4",
      code: "HDPE",
      name: "HDPE Plastic",
      rate: 1.20,
      basis: "SW",
      smallCrv: 0.05,
      largeCrv: 0.10,
      isActive: true,
    },
  ]);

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
      smallCrv: material.smallCrv.toString(),
      largeCrv: material.largeCrv.toString(),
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

    const materialData: Material = {
      id: editingMaterial?.id || Date.now().toString(),
      code: formData.code.toUpperCase(),
      name: formData.name,
      rate: parseFloat(formData.rate),
      basis: formData.basis,
      smallCrv: parseFloat(formData.smallCrv),
      largeCrv: parseFloat(formData.largeCrv),
      isActive: true,
    };

    if (editingMaterial) {
      setMaterials(materials.map(m => m.id === editingMaterial.id ? materialData : m));
      toast({
        title: "Material Updated",
        description: `${materialData.code} has been updated`,
      });
    } else {
      setMaterials([...materials, materialData]);
      toast({
        title: "Material Added",
        description: `${materialData.code} has been added to the catalog`,
      });
    }

    setShowDialog(false);
  };

  return (
    <div className="min-h-screen bg-background p-4 md:p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <h1 className="text-4xl font-black font-display text-primary">
            {t("materials.title")}
          </h1>
          <Button
            size="lg"
            onClick={handleAdd}
            className="min-h-12"
            data-testid="button-add-material"
          >
            <Plus className="w-5 h-5 mr-2" />
            {t("materials.addMaterial")}
          </Button>
        </div>

        {/* Materials Grid */}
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
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleEdit(material)}
                    data-testid={`button-edit-${material.code}`}
                  >
                    <Edit className="w-4 h-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="p-3 bg-muted rounded-lg">
                  <p className="text-xs text-muted-foreground mb-1">
                    {t("materials.rate")}
                  </p>
                  <p className="text-2xl font-black font-display text-green-600">
                    ${material.rate.toFixed(2)}/lb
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
                      ${material.smallCrv.toFixed(2)}/${material.largeCrv.toFixed(2)}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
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
                step="0.01"
                value={formData.rate}
                onChange={(e) =>
                  setFormData({ ...formData, rate: e.target.value })
                }
                placeholder="1.69"
                className="font-mono"
                data-testid="input-material-rate"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>{t("materials.smallCrv")}</Label>
                <Input
                  type="number"
                  step="0.01"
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
                  step="0.01"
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
