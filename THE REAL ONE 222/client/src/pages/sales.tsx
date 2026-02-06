import { useState, useMemo, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Search, ShoppingCart, Check, Loader2, Package, X, CreditCard } from "lucide-react";
import type { Product, CartItem } from "@shared/schema";

const CART_STORAGE_KEY = "warehouse_cart";
const CUSTOMER_NAME_STORAGE_KEY = "warehouse_customer_name";
const PRODUCT_INPUTS_STORAGE_KEY = "warehouse_product_inputs";
const LAST_PRICES_STORAGE_KEY = "warehouse_last_prices";

function loadFromStorage<T>(key: string, defaultValue: T): T {
  try {
    const stored = localStorage.getItem(key);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch (e) {
    console.error("Error loading from localStorage:", e);
  }
  return defaultValue;
}

function saveToStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.error("Error saving to localStorage:", e);
  }
}

function clearCartStorage(): void {
  try {
    localStorage.removeItem(CART_STORAGE_KEY);
    localStorage.removeItem(CUSTOMER_NAME_STORAGE_KEY);
    localStorage.removeItem(PRODUCT_INPUTS_STORAGE_KEY);
  } catch (e) {
    console.error("Error clearing localStorage:", e);
  }
}

export default function SalesPage() {
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [cart, setCart] = useState<CartItem[]>(() => loadFromStorage(CART_STORAGE_KEY, []));
  const [productInputs, setProductInputs] = useState<Record<string, { quantity: string; price: string; kilogram: string; pricePerKg: string }>>(() => loadFromStorage(PRODUCT_INPUTS_STORAGE_KEY, {}));
  const [customerName, setCustomerName] = useState(() => loadFromStorage(CUSTOMER_NAME_STORAGE_KEY, ""));
  const [lastPrices, setLastPrices] = useState<Record<string, { price: string; pricePerKg: string }>>(() => loadFromStorage(LAST_PRICES_STORAGE_KEY, {}));

  useEffect(() => {
    saveToStorage(CART_STORAGE_KEY, cart);
  }, [cart]);

  useEffect(() => {
    saveToStorage(CUSTOMER_NAME_STORAGE_KEY, customerName);
  }, [customerName]);

  useEffect(() => {
    saveToStorage(PRODUCT_INPUTS_STORAGE_KEY, productInputs);
  }, [productInputs]);

  useEffect(() => {
    saveToStorage(LAST_PRICES_STORAGE_KEY, lastPrices);
  }, [lastPrices]);

  const { data: products = [], isLoading } = useQuery<Product[]>({
    queryKey: ["/api/products"],
  });

  const completeSaleMutation = useMutation({
    mutationFn: async (data: { items: CartItem[]; customerName: string }) => {
      return apiRequest("POST", "/api/transactions", { items: data.items, customerName: data.customerName });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      queryClient.invalidateQueries({ queryKey: ["/api/transactions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/analytics"] });
      const newLastPrices: Record<string, { price: string; pricePerKg: string }> = { ...lastPrices };
      cart.forEach((item) => {
        newLastPrices[item.productId] = {
          price: item.price > 0 ? item.price.toString() : (newLastPrices[item.productId]?.price || ""),
          pricePerKg: item.pricePerKg && item.pricePerKg > 0 ? item.pricePerKg.toString() : (newLastPrices[item.productId]?.pricePerKg || ""),
        };
      });
      setLastPrices(newLastPrices);
      setCart([]);
      setProductInputs({});
      setCustomerName("");
      clearCartStorage();
      toast({
        title: "Амжилттай",
        description: "Борлуулалт амжилттай бүртгэгдлээ",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Алдаа",
        description: error.message || "Борлуулалт бүртгэхэд алдаа гарлаа",
        variant: "destructive",
      });
    },
  });

  const creditSaleMutation = useMutation({
    mutationFn: async (data: { items: CartItem[]; customerName: string }) => {
      return apiRequest("POST", "/api/credit-transactions", { items: data.items, customerName: data.customerName });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      queryClient.invalidateQueries({ queryKey: ["/api/credit-transactions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/analytics"] });
      const newLastPrices: Record<string, { price: string; pricePerKg: string }> = { ...lastPrices };
      cart.forEach((item) => {
        newLastPrices[item.productId] = {
          price: item.price > 0 ? item.price.toString() : (newLastPrices[item.productId]?.price || ""),
          pricePerKg: item.pricePerKg && item.pricePerKg > 0 ? item.pricePerKg.toString() : (newLastPrices[item.productId]?.pricePerKg || ""),
        };
      });
      setLastPrices(newLastPrices);
      setCart([]);
      setProductInputs({});
      setCustomerName("");
      clearCartStorage();
      toast({
        title: "Амжилттай",
        description: "Зээлийн борлуулалт амжилттай бүртгэгдлээ",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Алдаа",
        description: error.message || "Зээлийн борлуулалт бүртгэхэд алдаа гарлаа",
        variant: "destructive",
      });
    },
  });

  const filteredProducts = useMemo(() => {
    if (!searchQuery.trim()) return products;
    const query = searchQuery.toLowerCase();
    return products.filter((product) =>
      product.name.toLowerCase().includes(query) ||
      (product.barcode && product.barcode.toLowerCase().includes(query))
    );
  }, [products, searchQuery]);

  const totalAmount = useMemo(() => {
    return cart.reduce((sum, item) => {
      if (item.totalPrice) {
        return sum + item.totalPrice;
      }
      return sum + item.quantity * item.price;
    }, 0);
  }, [cart]);

  function handleInputChange(productId: string, productName: string, field: "quantity" | "price" | "kilogram" | "pricePerKg", value: string) {
    setProductInputs((prev) => ({
      ...prev,
      [productId]: {
        ...prev[productId],
        [field]: value,
      },
    }));

    const inputs = {
      ...productInputs[productId],
      [field]: value,
    };

    const quantity = parseFloat(inputs.quantity || "0");
    const price = parseFloat(inputs.price || "0");
    const kilogram = parseFloat(inputs.kilogram || "0");
    const pricePerKg = parseFloat(inputs.pricePerKg || "0");

    const hasQuantitySale = quantity > 0 && price > 0;
    const hasKilogramSale = kilogram > 0 && pricePerKg > 0;

    if (hasQuantitySale || hasKilogramSale) {
      let totalPrice = 0;
      if (hasQuantitySale) {
        totalPrice += quantity * price;
      }
      if (hasKilogramSale) {
        totalPrice += kilogram * pricePerKg;
      }
      
      setCart((prev) => {
        const existing = prev.find((item) => item.productId === productId);
        const cartItem = { 
          productId, 
          productName, 
          quantity: quantity, 
          price: price, 
          kilogram: kilogram || undefined,
          pricePerKg: pricePerKg || undefined,
          totalPrice 
        };
        if (existing) {
          return prev.map((item) =>
            item.productId === productId ? cartItem : item
          );
        }
        return [...prev, cartItem];
      });
    } else {
      setCart((prev) => prev.filter((item) => item.productId !== productId));
    }
  }

  function removeFromCart(productId: string) {
    setCart((prev) => prev.filter((item) => item.productId !== productId));
    setProductInputs((prev) => {
      const newInputs = { ...prev };
      delete newInputs[productId];
      return newInputs;
    });
  }


  function handleCompleteSale() {
    if (cart.length === 0) {
      toast({
        title: "Анхааруулга",
        description: "Борлуулах бараа сонгоно уу",
        variant: "destructive",
      });
      return;
    }
    completeSaleMutation.mutate({ items: cart, customerName });
  }

  function handleCreditSale() {
    if (cart.length === 0) {
      toast({
        title: "Анхааруулга",
        description: "Борлуулах бараа сонгоно уу",
        variant: "destructive",
      });
      return;
    }
    if (!customerName.trim()) {
      toast({
        title: "Анхааруулга",
        description: "Зээлээр авах хүний нэрийг оруулна уу",
        variant: "destructive",
      });
      return;
    }
    creditSaleMutation.mutate({ items: cart, customerName });
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 h-full md:gap-6">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          type="search"
          placeholder="Бүтээгдэхүүн хайх..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10 text-base md:text-sm"
          data-testid="input-search"
        />
      </div>

      <div className="flex flex-col lg:flex-row gap-4 lg:gap-6 flex-1 min-w-0">
        <div className="flex-1 flex flex-col overflow-hidden lg:min-w-0">
          {filteredProducts.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
              <Package className="h-12 w-12 mb-4 opacity-50" />
              <p className="text-base md:text-sm">
                {searchQuery ? "Бүтээгдэхүүн олдсонгүй" : "Агуулахад бүтээгдэхүүн байхгүй"}
              </p>
            </div>
          ) : (
            <div className="overflow-y-auto space-y-3 pr-2">
              {filteredProducts.map((product, index) => {
                const savedPrices = lastPrices[product.id] || { price: "", pricePerKg: "" };
                const inputs = productInputs[product.id] || { quantity: "", price: savedPrices.price || "", kilogram: "", pricePerKg: savedPrices.pricePerKg || "" };
                const isInCart = cart.some((item) => item.productId === product.id);

                return (
                  <div
                    key={product.id}
                    className={`border rounded-lg p-3 md:p-2 space-y-2 md:space-y-1.5 ${isInCart ? "bg-primary/5 border-primary/20" : "bg-white dark:bg-slate-950"}`}
                    data-testid={`row-product-${product.id}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs md:text-sm text-muted-foreground font-medium">
                            {index + 1}
                          </span>
                          <p className="font-medium text-base md:text-base break-words" data-testid={`text-product-name-${product.id}`}>
                            {product.name}
                          </p>
                        </div>
                        <p className="text-base md:text-sm text-muted-foreground mt-0.5" data-testid={`text-product-quantity-${product.id}`}>
                          Үлдэгдэл: {
                            product.kgPerBox && parseFloat(product.kgPerBox) > 0 && product.kilogram && parseFloat(product.kilogram) > 0
                              ? Math.floor(parseFloat(product.kilogram) / parseFloat(product.kgPerBox))
                              : product.quantity
                          }
                          {product.kilogram && parseFloat(product.kilogram) > 0 && (
                            <span className="ml-1">(kg: {product.kilogram})</span>
                          )}
                          {product.kgPerBox && parseFloat(product.kgPerBox) > 0 && (
                            <span 
                              className="ml-2"
                              data-testid={`text-kg-per-box-${product.id}`}
                            >
                              (1 хайрцаг = {product.kgPerBox}кг)
                            </span>
                          )}
                        </p>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <label className="text-xs text-muted-foreground">Үнэ</label>
                        <Input
                          type="number"
                          min="0"
                          placeholder="Үнэ"
                          value={inputs.price ?? ""}
                          onChange={(e) => handleInputChange(product.id, product.name, "price", e.target.value)}
                          className="h-10 md:h-8 px-3 md:px-2 py-2 md:py-1 text-base md:text-xs"
                          data-testid={`input-price-${product.id}`}
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs text-muted-foreground">Ширхэг</label>
                        <Input
                          type="number"
                          min="0"
                          max={product.quantity}
                          placeholder="Ширхэг"
                          value={inputs.quantity ?? ""}
                          onChange={(e) => handleInputChange(product.id, product.name, "quantity", e.target.value)}
                          className="h-10 md:h-8 px-3 md:px-2 py-2 md:py-1 text-base md:text-xs"
                          data-testid={`input-quantity-${product.id}`}
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs text-muted-foreground">Кг-Үнэ</label>
                        <Input
                          type="number"
                          min="0"
                          placeholder="Кг-Үнэ"
                          value={inputs.pricePerKg ?? ""}
                          onChange={(e) => handleInputChange(product.id, product.name, "pricePerKg", e.target.value)}
                          className="h-10 md:h-8 px-3 md:px-2 py-2 md:py-1 text-base md:text-xs"
                          data-testid={`input-pricePerKg-${product.id}`}
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs text-muted-foreground">Кг</label>
                        <Input
                          type="number"
                          min="0"
                          step="0.01"
                          placeholder="Кг"
                          value={inputs.kilogram ?? ""}
                          onChange={(e) => handleInputChange(product.id, product.name, "kilogram", e.target.value)}
                          className="h-10 md:h-8 px-3 md:px-2 py-2 md:py-1 text-base md:text-xs"
                          data-testid={`input-kilogram-${product.id}`}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="w-full lg:w-72 lg:flex-shrink-0">
          <Card className="flex flex-col h-fit max-h-[calc(100vh-300px)]">
            <CardHeader className="py-3 md:py-3 border-b">
              <CardTitle className="flex items-center gap-2 text-base md:text-lg">
                <ShoppingCart className="h-5 w-5" />
                Сагс
                {cart.length > 0 && (
                  <span className="ml-auto text-sm bg-primary text-primary-foreground px-2 py-0.5 rounded-full">
                    {cart.length}
                  </span>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="flex-1 overflow-y-auto p-0">
              {cart.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
                  <ShoppingCart className="h-10 w-10 mb-3 opacity-50" />
                  <p className="text-sm md:text-sm">Бараа сонгоогүй байна</p>
                </div>
              ) : (
                <div className="divide-y">
                  {cart.map((item) => (
                    <div
                      key={item.productId}
                      className="flex items-start gap-3 px-4 py-3 md:py-2"
                      data-testid={`cart-item-${item.productId}`}
                    >
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate text-base md:text-sm">{item.productName}</p>
                        <div className="text-base md:text-sm text-muted-foreground">
                          {item.quantity > 0 && item.price > 0 && (
                            <p>{item.quantity} x {item.price.toLocaleString()}₮</p>
                          )}
                          {item.kilogram && item.pricePerKg && item.kilogram > 0 && item.pricePerKg > 0 && (
                            <p>{item.kilogram} кг x {item.pricePerKg.toLocaleString()}₮</p>
                          )}
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-base md:text-sm">
                          {(item.totalPrice || (item.quantity * item.price)).toLocaleString()}₮
                        </p>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 md:h-6 md:w-6 mt-1"
                          onClick={() => removeFromCart(item.productId)}
                          data-testid={`button-remove-${item.productId}`}
                        >
                          <X className="h-4 w-4 md:h-3 md:w-3" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
            <CardFooter className="flex-col gap-4 border-t py-4">
              <div className="flex items-center justify-between w-full">
                <span className="text-muted-foreground text-base md:text-sm">Нийт дүн:</span>
                <span className="text-2xl md:text-2xl font-bold" data-testid="text-total-amount">
                  {totalAmount.toLocaleString()}₮
                </span>
              </div>
              <Input
                type="text"
                placeholder="Худалдан авагчийн нэр"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="text-base md:text-sm h-10 md:h-9"
                data-testid="input-customer-name"
              />
              <div className="flex gap-2 w-full">
                <Button
                  className="flex-1 text-base md:text-sm h-12 md:h-10"
                  disabled={cart.length === 0 || completeSaleMutation.isPending || creditSaleMutation.isPending}
                  onClick={handleCompleteSale}
                  data-testid="button-complete-sale"
                >
                  {completeSaleMutation.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Боловсруулж байна...
                    </>
                  ) : (
                    <>
                      <Check className="mr-2 h-4 w-4" />
                      Дуусгах
                    </>
                  )}
                </Button>
                <Button
                  variant="outline"
                  className="flex-1 text-base md:text-sm h-12 md:h-10"
                  disabled={cart.length === 0 || completeSaleMutation.isPending || creditSaleMutation.isPending}
                  onClick={handleCreditSale}
                  data-testid="button-credit-sale"
                >
                  {creditSaleMutation.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Боловсруулж байна...
                    </>
                  ) : (
                    <>
                      <CreditCard className="mr-2 h-4 w-4" />
                      Зээлэх
                    </>
                  )}
                </Button>
              </div>
            </CardFooter>
          </Card>
        </div>
      </div>
    </div>
  );
}
