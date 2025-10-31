import { useState, useMemo } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useTranslation } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { 
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Plus, Edit, Package, Loader2, Search, Filter } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Material } from "@shared/schema";

// Material category helper
function getMaterialCategory(code: string): string {
  const upperCode = code.toUpperCase();
  if (upperCode.includes("PET") || upperCode.includes("HDPE") || upperCode.includes("LDPE") || 
      upperCode.includes("PP") || upperCode.includes("PS") || upperCode.includes("PVC")) {
    return "Plastics";
  }
  if (upperCode.includes("ALUM") || upperCode.includes("METAL") || upperCode.includes("TIN") || 
      upperCode.includes("STEEL") || upperCode.includes("BI-")) {
    return "Metals";
  }
  if (upperCode.includes("GLASS")) {
    return "Glass";
  }
  return "Other";
}

export default function MaterialsCatalog() {
  const { t } = useTranslation();
  const { toast } = useToast();
  const [showDialog, setShowDialog] = useState(false);
  const [editingMaterial, setEditingMaterial] = useState<Material | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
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

  // Filter and group materials
  const { filteredMaterials, groupedMaterials, categories } = useMemo(() => {
    let filtered = materials;

    // Apply search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (m) =>
          m.code.toLowerCase().includes(query) ||
          m.name.toLowerCase().includes(query)
      );
    }

    // Apply category filter
    if (selectedCategory !== "All") {
      filtered = filtered.filter(
        (m) => getMaterialCategory(m.code) === selectedCategory
      );
    }

    // Group by category
    const grouped = filtered.reduce((acc, material) => {
      const category = getMaterialCategory(material.code);
      if (!acc[category]) {
        acc[category] = [];
      }
      acc[category].push(material);
      return acc;
    }, {} as Record<string, Material[]>);

    // Get unique categories from all materials
    const allCategories = Array.from(
      new Set(materials.map((m) => getMaterialCategory(m.code)))
    ).sort();

    return {
      filteredMaterials: filtered,
      groupedMaterials: grouped,
      categories: ["All", ...allCategories],
    };
  }, [materials, searchQuery, selectedCategory]);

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
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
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

        {/* Search and Filters */}
        <div className="space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Search materials by code or name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 h-12 text-base"
              data-testid="input-search-materials"
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <Filter className="w-5 h-5 text-muted-foreground" />
            {categories.map((category) => (
              <Button
                key={category}
                variant={selectedCategory === category ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedCategory(category)}
                data-testid={`filter-${category.toLowerCase()}`}
                className="min-h-9"
              >
                {category}
                {category !== "All" && (
                  <Badge variant="secondary" className="ml-2">
                    {materials.filter((m) => getMaterialCategory(m.code) === category).length}
                  </Badge>
                )}
              </Button>
            ))}
          </div>
        </div>

        {/* Materials Grid */}
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : filteredMaterials.length === 0 ? (
          <Card className="border-2 col-span-full">
            <CardContent className="text-center py-12">
              <Package className="w-16 h-16 mx-auto mb-4 text-muted-foreground/50" />
              <p className="text-lg text-muted-foreground">
                {searchQuery ? "No materials match your search" : "No materials found"}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-8">
            {Object.entries(groupedMaterials).map(([category, categoryMaterials]) => (
              <div key={category}>
                <h2 className="text-2xl font-black font-display text-foreground mb-4 flex items-center gap-2">
                  {category}
                  <Badge variant="secondary" className="text-sm">
                    {categoryMaterials.length}
                  </Badge>
                </h2>
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {categoryMaterials.map((material) => (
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
              </div>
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
