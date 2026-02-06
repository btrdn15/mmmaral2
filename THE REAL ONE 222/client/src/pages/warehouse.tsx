import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Plus, Package, Loader2, Boxes, Edit2, Check, X, Search, Trash2 } from "lucide-react";
import type { Product } from "@shared/schema";

export default function WarehousePage() {
  const { toast } = useToast();
  const [name, setName] = useState("");
  const [quantity, setQuantity] = useState("");
  const [kilogram, setKilogram] = useState("");
  const [kgPerBox, setKgPerBox] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");
  const [editingQuantity, setEditingQuantity] = useState("");
  const [editingKilogram, setEditingKilogram] = useState("");
  const [editingKgPerBox, setEditingKgPerBox] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  const { data: products = [], isLoading } = useQuery<Product[]>({
    queryKey: ["/api/products"],
  });

  const addProductMutation = useMutation({
    mutationFn: async (data: { name: string; quantity: number; kilogram: string; kgPerBox: string }) => {
      return apiRequest("POST", "/api/products", {
        name: data.name,
        quantity: data.quantity,
        kilogram: data.kilogram,
        kgPerBox: data.kgPerBox,
        category: "other",
        lowStockThreshold: 10,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      setName("");
      setQuantity("");
      setKilogram("");
      setKgPerBox("");
      toast({
        title: "Амжилттай",
        description: "Бүтээгдэхүүн амжилттай нэмэгдлээ",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Алдаа",
        description: error.message || "Бүтээгдэхүүн нэмэхэд алдаа гарлаа",
        variant: "destructive",
      });
    },
  });

  const updateProductMutation = useMutation({
    mutationFn: async (data: { id: string; name: string; quantity: number; kilogram: string; kgPerBox: string }) => {
      return apiRequest("PATCH", `/api/products/${data.id}`, { name: data.name, quantity: data.quantity, kilogram: data.kilogram, kgPerBox: data.kgPerBox });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      setEditingId(null);
      setEditingName("");
      setEditingQuantity("");
      setEditingKilogram("");
      setEditingKgPerBox("");
      toast({
        title: "Амжилттай",
        description: "Бүтээгдэхүүний мэдээлэл амжилттай шинэчлэгдлээ",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Алдаа",
        description: error.message || "Бүтээгдэхүүний нэр шинэчлэхэд алдаа гарлаа",
        variant: "destructive",
      });
    },
  });

  const deleteProductMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiRequest("DELETE", `/api/products/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      toast({
        title: "Амжилттай",
        description: "Бүтээгдэхүүн амжилттай устгагдлаа",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Алдаа",
        description: error.message || "Бүтээгдэхүүн устгахад алдаа гарлаа",
        variant: "destructive",
      });
    },
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    
    if (!name.trim()) {
      toast({
        title: "Анхааруулга",
        description: "Бүтээгдэхүүний нэр оруулна уу",
        variant: "destructive",
      });
      return;
    }

    const qty = parseInt(quantity, 10) || 0;
    const kg = parseFloat(kilogram) || 0;
    
    if (qty <= 0 && kg <= 0) {
      toast({
        title: "Анхааруулга",
        description: "Тоо эсвэл килограмм оруулна уу",
        variant: "destructive",
      });
      return;
    }

    addProductMutation.mutate({ 
      name: name.trim(), 
      quantity: qty,
      kilogram: kg.toString(),
      kgPerBox: kgPerBox.trim(),
    });
  }

  function handleEditClick(product: Product) {
    setEditingId(product.id);
    setEditingName(product.name);
    setEditingQuantity(product.quantity?.toString() || "0");
    setEditingKilogram(product.kilogram || "0");
    setEditingKgPerBox(product.kgPerBox || "");
  }

  // When quantity (boxes) changes, update kilogram accordingly
  function handleEditQuantityChange(value: string) {
    setEditingQuantity(value);
    const kgPerBoxVal = parseFloat(editingKgPerBox) || 0;
    if (kgPerBoxVal > 0) {
      const qty = parseInt(value, 10) || 0;
      const newKg = qty * kgPerBoxVal;
      setEditingKilogram(newKg.toString());
    }
  }

  // When kilogram changes, update quantity (boxes) accordingly
  function handleEditKilogramChange(value: string) {
    setEditingKilogram(value);
    const kgPerBoxVal = parseFloat(editingKgPerBox) || 0;
    if (kgPerBoxVal > 0) {
      const kg = parseFloat(value) || 0;
      const newQty = Math.floor(kg / kgPerBoxVal);
      setEditingQuantity(newQty.toString());
    }
  }

  function handleSaveName(productId: string) {
    if (!editingName.trim()) {
      toast({
        title: "Анхааруулга",
        description: "Бүтээгдэхүүний нэр хоосон байж болохгүй",
        variant: "destructive",
      });
      return;
    }
    const qty = parseInt(editingQuantity, 10) || 0;
    const kg = parseFloat(editingKilogram) || 0;
    updateProductMutation.mutate({ id: productId, name: editingName.trim(), quantity: qty, kilogram: kg.toString(), kgPerBox: editingKgPerBox.trim() });
  }

  function handleCancelEdit() {
    setEditingId(null);
    setEditingName("");
    setEditingQuantity("");
    setEditingKilogram("");
    setEditingKgPerBox("");
  }

  // Auto-calculate kilogram when adding new product
  function handleAddQuantityChange(value: string) {
    setQuantity(value);
    const kgPerBoxVal = parseFloat(kgPerBox) || 0;
    if (kgPerBoxVal > 0) {
      const qty = parseInt(value, 10) || 0;
      const newKg = qty * kgPerBoxVal;
      setKilogram(newKg.toString());
    }
  }

  function handleAddKgPerBoxChange(value: string) {
    setKgPerBox(value);
    const qty = parseInt(quantity, 10) || 0;
    const kgPerBoxVal = parseFloat(value) || 0;
    if (qty > 0 && kgPerBoxVal > 0) {
      const newKg = qty * kgPerBoxVal;
      setKilogram(newKg.toString());
    }
  }

  const filteredProducts = searchQuery.trim() 
    ? products.filter(p => p.name.toLowerCase().includes(searchQuery.toLowerCase()))
    : products;

  const totalQuantity = products.reduce((sum, p) => sum + p.quantity, 0);

  return (
    <div className="space-y-4 md:space-y-6">
      <Card>
        <CardContent className="p-6 md:pt-6 pl-[10px] pr-[10px] pt-[10px] pb-[10px]">
          <div className="flex items-center gap-3 md:gap-4">
            <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
              <Boxes className="h-6 w-6 text-primary" />
            </div>
            <div className="min-w-0">
              <p className="text-xs md:text-sm text-muted-foreground">Нийт тоо ширхэг</p>
              <p className="text-xl md:text-2xl font-bold" data-testid="text-total-quantity">{totalQuantity.toLocaleString()}</p>
            </div>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="py-3 md:py-3">
          <CardTitle className="flex items-center gap-2 text-base md:text-base">
            <Plus className="h-5 w-5" />
            Бүтээгдэхүүн нэмэх
          </CardTitle>
        </CardHeader>
        <CardContent className="py-3 md:py-3">
          <form onSubmit={handleSubmit} className="space-y-2 md:space-y-2">
            <div className="flex flex-col md:flex-row gap-2 md:gap-2">
              <Input
                type="text"
                placeholder="Бүтээгдэхүүний нэр"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="flex-1 h-10 md:h-10 text-base md:text-sm"
                data-testid="input-product-name"
              />
              <Input
                type="number"
                min="0"
                placeholder="Тоо"
                value={quantity}
                onChange={(e) => handleAddQuantityChange(e.target.value)}
                className="w-full md:w-24 h-10 md:h-10 text-base md:text-sm"
                data-testid="input-product-quantity"
              />
              <Input
                type="number"
                min="0"
                step="0.01"
                placeholder="Кг"
                value={kilogram}
                onChange={(e) => setKilogram(e.target.value)}
                className="w-full md:w-24 h-10 md:h-10 text-base md:text-sm"
                data-testid="input-product-kilogram"
                readOnly={parseFloat(kgPerBox) > 0}
              />
              <Input
                type="text"
                placeholder="Хайрцаг кг (жнь: 6)"
                value={kgPerBox}
                onChange={(e) => handleAddKgPerBoxChange(e.target.value)}
                className="w-full md:w-36 h-10 md:h-10 text-base md:text-sm"
                data-testid="input-product-kgperbox"
              />
              <Button 
                type="submit" 
                disabled={addProductMutation.isPending}
                size="icon"
                className="h-10 w-10 md:h-10 md:w-10 flex-shrink-0"
                data-testid="button-add-product"
              >
                {addProductMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="pb-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Бүтээгдэхүүн хайх..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 text-base md:text-sm"
              data-testid="input-search-product"
            />
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
              <Package className="h-12 w-12 mb-4 opacity-50" />
              <p className="text-sm md:text-sm">
                {searchQuery ? "Бүтээгдэхүүн олдсонгүй" : "Агуулахад бүтээгдэхүүн байхгүй"}
              </p>
              <p className="text-xs md:text-xs mt-1">
                {searchQuery ? "Өөр нэрээр хайна уу" : "Дээрх формоор бүтээгдэхүүн нэмнэ үү"}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm md:text-sm">
                <thead>
                  <tr className="border-b bg-muted/30">
                    <th className="text-left py-2 md:py-3 px-2 md:px-4 font-medium text-muted-foreground text-xs md:text-sm w-12">№</th>
                    <th className="text-left py-2 md:py-3 px-2 md:px-4 font-medium text-muted-foreground text-xs md:text-sm">Бүтээгдэхүүний нэр</th>
                    <th className="text-right py-2 md:py-3 px-2 md:px-4 font-medium text-muted-foreground text-xs md:text-sm">Тоо</th>
                    <th className="text-right py-2 md:py-3 px-2 md:px-4 font-medium text-muted-foreground text-xs md:text-sm">Кг</th>
                    <th className="text-right py-2 md:py-3 px-2 md:px-4 font-medium text-muted-foreground text-xs md:text-sm">Хайрцаг кг</th>
                    <th className="text-center py-2 md:py-3 px-2 md:px-4 font-medium text-muted-foreground text-xs md:text-sm">Үйлдэл</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {filteredProducts.map((product, index) => {
                    const isEditing = editingId === product.id;

                    return (
                      <tr 
                        key={product.id} 
                        className="hover-elevate"
                        data-testid={`row-warehouse-product-${product.id}`}
                      >
                        <td className="py-2 md:py-3 px-2 md:px-4 text-muted-foreground text-xs md:text-sm">{index + 1}</td>
                        <td className="py-2 md:py-3 px-2 md:px-4 text-xs md:text-sm">
                          {isEditing ? (
                            <Input
                              autoFocus
                              type="text"
                              value={editingName}
                              onChange={(e) => setEditingName(e.target.value)}
                              className="h-8 md:h-8 text-xs md:text-sm"
                              data-testid={`input-edit-product-name-${product.id}`}
                            />
                          ) : (
                            <span className="font-medium break-words" data-testid={`text-warehouse-product-name-${product.id}`}>
                              {product.name}
                            </span>
                          )}
                        </td>
                        <td className="py-2 md:py-3 px-2 md:px-4 text-right text-xs md:text-sm">
                          {isEditing ? (
                            <Input
                              type="number"
                              min="0"
                              value={editingQuantity}
                              onChange={(e) => handleEditQuantityChange(e.target.value)}
                              className="h-8 md:h-8 w-20 ml-auto text-xs md:text-sm"
                              data-testid={`input-edit-product-quantity-${product.id}`}
                            />
                          ) : (
                            <span className="font-medium" data-testid={`text-warehouse-product-quantity-${product.id}`}>
                              {product.kgPerBox && parseFloat(product.kgPerBox) > 0 && product.kilogram && parseFloat(product.kilogram) > 0
                                ? Math.floor(parseFloat(product.kilogram) / parseFloat(product.kgPerBox))
                                : product.quantity.toLocaleString()}
                            </span>
                          )}
                        </td>
                        <td className="py-2 md:py-3 px-2 md:px-4 text-right text-xs md:text-sm">
                          {isEditing ? (
                            <Input
                              type="number"
                              min="0"
                              step="0.01"
                              value={editingKilogram}
                              onChange={(e) => handleEditKilogramChange(e.target.value)}
                              className="h-8 md:h-8 w-20 ml-auto text-xs md:text-sm"
                              data-testid={`input-edit-product-kilogram-${product.id}`}
                            />
                          ) : (
                            <span className="font-medium" data-testid={`text-warehouse-product-kilogram-${product.id}`}>
                              {parseFloat(product.kilogram || "0") > 0 ? parseFloat(product.kilogram || "0").toLocaleString() : "-"}
                            </span>
                          )}
                        </td>
                        <td className="py-2 md:py-3 px-2 md:px-4 text-right text-xs md:text-sm">
                          {isEditing ? (
                            <Input
                              type="text"
                              placeholder="кг"
                              value={editingKgPerBox}
                              onChange={(e) => setEditingKgPerBox(e.target.value)}
                              className="h-8 md:h-8 w-20 ml-auto text-xs md:text-sm"
                              data-testid={`input-edit-product-kgperbox-${product.id}`}
                            />
                          ) : (
                            <span className="font-medium" data-testid={`text-warehouse-product-kgperbox-${product.id}`}>
                              {product.kgPerBox && parseFloat(product.kgPerBox) > 0 ? product.kgPerBox : "-"}
                            </span>
                          )}
                        </td>
                        <td className="py-2 md:py-3 px-2 md:px-4 text-center">
                          {isEditing ? (
                            <div className="flex items-center justify-center gap-1">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 md:h-8 md:w-8 text-primary"
                                onClick={() => handleSaveName(product.id)}
                                disabled={updateProductMutation.isPending}
                                data-testid={`button-save-product-name-${product.id}`}
                              >
                                <Check className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 md:h-8 md:w-8 text-muted-foreground"
                                onClick={handleCancelEdit}
                                data-testid={`button-cancel-edit-${product.id}`}
                              >
                                <X className="h-4 w-4" />
                              </Button>
                            </div>
                          ) : (
                            <div className="flex items-center justify-center gap-1">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 md:h-8 md:w-8 text-muted-foreground hover:text-primary"
                                onClick={() => handleEditClick(product)}
                                data-testid={`button-edit-product-name-${product.id}`}
                              >
                                <Edit2 className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 md:h-8 md:w-8 text-destructive hover:text-destructive"
                                onClick={() => deleteProductMutation.mutate(product.id)}
                                disabled={deleteProductMutation.isPending}
                                data-testid={`button-delete-product-${product.id}`}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
