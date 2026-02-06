import { useState, useMemo } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { Search, CreditCard, Loader2, Calendar, Clock, Trash2, CheckCircle, User, FileDown } from "lucide-react";
import type { CreditTransaction } from "@shared/schema";

export default function CreditPage() {
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [transactionToDelete, setTransactionToDelete] = useState<CreditTransaction | null>(null);
  const [restoreStock, setRestoreStock] = useState(true);

  const { data: creditTransactions = [], isLoading } = useQuery<CreditTransaction[]>({
    queryKey: ["/api/credit-transactions"],
  });

  const markPaidMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiRequest("PATCH", `/api/credit-transactions/${id}/pay`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/credit-transactions"] });
      toast({
        title: "Амжилттай",
        description: "Зээл төлөгдсөн болгогдлоо",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Алдаа",
        description: error.message || "Зээл төлөгдсөн болгоход алдаа гарлаа",
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async ({ id, restoreStock }: { id: string; restoreStock: boolean }) => {
      return apiRequest("DELETE", `/api/credit-transactions/${id}?restoreStock=${restoreStock}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/credit-transactions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      setDeleteDialogOpen(false);
      setTransactionToDelete(null);
      toast({
        title: "Амжилттай",
        description: "Зээлийн гүйлгээ устгагдлаа",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Алдаа",
        description: error.message || "Зээлийн гүйлгээ устгахад алдаа гарлаа",
        variant: "destructive",
      });
    },
  });

  const filteredTransactions = useMemo(() => {
    if (!searchQuery.trim()) return creditTransactions;
    const query = searchQuery.toLowerCase();
    return creditTransactions.filter((transaction) =>
      transaction.customerName.toLowerCase().includes(query)
    );
  }, [creditTransactions, searchQuery]);

  const unpaidTransactions = filteredTransactions.filter(t => t.isPaid === 0);
  const paidTransactions = filteredTransactions.filter(t => t.isPaid === 1);

  const totalUnpaidAmount = unpaidTransactions.reduce((sum, t) => sum + t.totalAmount, 0);

  function formatDate(dateString: string) {
    const date = new Date(dateString);
    return date.toLocaleDateString("mn-MN", { timeZone: "Asia/Ulaanbaatar" });
  }

  function formatTime(dateString: string) {
    const date = new Date(dateString);
    return date.toLocaleTimeString("mn-MN", { 
      hour: "2-digit", 
      minute: "2-digit",
      timeZone: "Asia/Ulaanbaatar"
    });
  }

  function handleDeleteClick(transaction: CreditTransaction) {
    setTransactionToDelete(transaction);
    setRestoreStock(true);
    setDeleteDialogOpen(true);
  }

  function handleDownloadCSV(transactionId: string) {
    const link = document.createElement("a");
    link.href = `/api/credit-transactions/${transactionId}/csv`;
    link.download = `credit-${transactionId.substring(0, 8)}-${new Date().toISOString().split("T")[0]}.xlsx`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  function handleConfirmDelete() {
    if (transactionToDelete) {
      deleteMutation.mutate({ id: transactionToDelete.id, restoreStock });
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-4 md:space-y-6">
      <Card>
        <CardHeader className="pb-3 md:pb-4">
          <CardTitle className="flex items-center gap-2 text-lg md:text-xl">
            <CreditCard className="h-5 w-5 md:h-6 md:w-6" />
            Зээлийн Түүх
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Хүний нэрээр хайх..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 text-base md:text-sm"
              data-testid="input-search-credit"
            />
          </div>

          {unpaidTransactions.length > 0 && (
            <div className="flex items-center justify-between p-3 bg-orange-50 dark:bg-orange-950/20 rounded-lg border border-orange-200 dark:border-orange-900">
              <span className="text-sm font-medium">Нийт төлөгдөөгүй зээл:</span>
              <span className="text-lg font-bold text-orange-600 dark:text-orange-400" data-testid="text-total-unpaid">
                {totalUnpaidAmount.toLocaleString()}₮
              </span>
            </div>
          )}

          {filteredTransactions.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
              <CreditCard className="h-12 w-12 mb-4 opacity-50" />
              <p className="text-base md:text-sm">
                {searchQuery ? "Зээлийн гүйлгээ олдсонгүй" : "Зээлийн гүйлгээ байхгүй"}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {unpaidTransactions.length > 0 && (
                <div>
                  <h3 className="text-sm font-medium text-muted-foreground mb-2">Төлөгдөөгүй ({unpaidTransactions.length})</h3>
                  <div className="divide-y border rounded-lg">
                    {unpaidTransactions.map((transaction) => (
                      <div 
                        key={transaction.id} 
                        className="p-4 hover-elevate"
                        data-testid={`row-credit-${transaction.id}`}
                      >
                        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 md:gap-4">
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2 md:gap-3 mb-2 md:mb-3">
                              <div className="flex items-center gap-1.5 text-sm md:text-base font-medium text-primary">
                                <User className="h-4 w-4 flex-shrink-0" />
                                <span data-testid={`text-customer-${transaction.id}`}>
                                  {transaction.customerName}
                                </span>
                              </div>
                              <Badge variant="outline" className="text-orange-600 border-orange-300">
                                Төлөгдөөгүй
                              </Badge>
                            </div>
                            <div className="flex flex-wrap items-center gap-2 md:gap-3 mb-2">
                              <div className="flex items-center gap-1.5 text-xs md:text-sm text-muted-foreground">
                                <Calendar className="h-3.5 w-3.5 flex-shrink-0" />
                                <span>{formatDate(transaction.createdAt)}</span>
                              </div>
                              <div className="flex items-center gap-1.5 text-xs md:text-sm text-muted-foreground">
                                <Clock className="h-3.5 w-3.5 flex-shrink-0" />
                                <span>{formatTime(transaction.createdAt)}</span>
                              </div>
                            </div>
                            <div className="space-y-0.5 md:space-y-1">
                              {transaction.items.map((item, itemIndex) => (
                                <div 
                                  key={itemIndex}
                                  className="flex flex-col sm:flex-row sm:items-center sm:gap-2 text-xs md:text-sm"
                                >
                                  <span className="font-medium break-words">{item.productName}</span>
                                  <span className="text-muted-foreground">x{item.quantity} @{item.price.toLocaleString()}₮</span>
                                  <span className="sm:ml-auto font-medium text-primary">
                                    {(item.quantity * item.price).toLocaleString()}₮
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                          <div className="flex items-start gap-2 md:gap-4 flex-shrink-0">
                            <div className="text-right">
                              <p className="text-xs text-muted-foreground mb-1">Нийт дүн</p>
                              <p 
                                className="text-lg md:text-xl font-bold text-primary"
                                data-testid={`text-credit-total-${transaction.id}`}
                              >
                                {transaction.totalAmount.toLocaleString()}₮
                              </p>
                            </div>
                            <div className="flex gap-1 flex-shrink-0">
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleDownloadCSV(transaction.id)}
                                data-testid={`button-download-credit-${transaction.id}`}
                              >
                                <FileDown className="h-7 w-7" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="text-green-600 hover:text-green-700"
                                onClick={() => markPaidMutation.mutate(transaction.id)}
                                disabled={markPaidMutation.isPending}
                                data-testid={`button-mark-paid-${transaction.id}`}
                              >
                                <CheckCircle className="h-5 w-5" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="text-destructive hover:text-destructive flex-shrink-0"
                                onClick={() => handleDeleteClick(transaction)}
                                data-testid={`button-delete-credit-${transaction.id}`}
                              >
                                <Trash2 className="h-5 w-5" />
                              </Button>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {paidTransactions.length > 0 && (
                <div>
                  <h3 className="text-sm font-medium text-muted-foreground mb-2">Төлөгдсөн ({paidTransactions.length})</h3>
                  <div className="divide-y border rounded-lg opacity-70">
                    {paidTransactions.map((transaction) => (
                      <div 
                        key={transaction.id} 
                        className="p-4"
                        data-testid={`row-credit-paid-${transaction.id}`}
                      >
                        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 md:gap-4">
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2 md:gap-3 mb-2 md:mb-3">
                              <div className="flex items-center gap-1.5 text-sm md:text-base font-medium">
                                <User className="h-4 w-4 flex-shrink-0" />
                                <span>{transaction.customerName}</span>
                              </div>
                              <Badge variant="outline" className="text-green-600 border-green-300">
                                Төлөгдсөн
                              </Badge>
                            </div>
                            <div className="flex flex-wrap items-center gap-2 md:gap-3 mb-2">
                              <div className="flex items-center gap-1.5 text-xs md:text-sm text-muted-foreground">
                                <Calendar className="h-3.5 w-3.5 flex-shrink-0" />
                                <span>{formatDate(transaction.createdAt)}</span>
                              </div>
                              <div className="flex items-center gap-1.5 text-xs md:text-sm text-muted-foreground">
                                <Clock className="h-3.5 w-3.5 flex-shrink-0" />
                                <span>{formatTime(transaction.createdAt)}</span>
                              </div>
                            </div>
                            <div className="space-y-0.5 md:space-y-1">
                              {transaction.items.map((item, itemIndex) => (
                                <div 
                                  key={itemIndex}
                                  className="flex flex-col sm:flex-row sm:items-center sm:gap-2 text-xs md:text-sm"
                                >
                                  <span className="font-medium break-words">{item.productName}</span>
                                  <span className="text-muted-foreground">x{item.quantity} @{item.price.toLocaleString()}₮</span>
                                  <span className="sm:ml-auto font-medium">
                                    {(item.quantity * item.price).toLocaleString()}₮
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                          <div className="flex items-start gap-2 md:gap-4 flex-shrink-0">
                            <div className="text-right">
                              <p className="text-xs text-muted-foreground mb-1">Нийт дүн</p>
                              <p className="text-lg md:text-xl font-bold">
                                {transaction.totalAmount.toLocaleString()}₮
                              </p>
                              {transaction.paidAt && (
                                <p className="text-xs text-green-600 mt-1">
                                  Төлсөн: {formatDate(transaction.paidAt)}
                                </p>
                              )}
                            </div>
                            <div className="flex gap-1 flex-shrink-0">
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleDownloadCSV(transaction.id)}
                                data-testid={`button-download-credit-paid-${transaction.id}`}
                              >
                                <FileDown className="h-7 w-7" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="text-destructive hover:text-destructive flex-shrink-0"
                                onClick={() => handleDeleteClick(transaction)}
                                data-testid={`button-delete-credit-paid-${transaction.id}`}
                              >
                                <Trash2 className="h-5 w-5" />
                              </Button>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Зээлийн гүйлгээ устгах</AlertDialogTitle>
            <AlertDialogDescription>
              Энэ зээлийн гүйлгээг устгахдаа итгэлтэй байна уу? Энэ үйлдлийг буцаах боломжгүй.
            </AlertDialogDescription>
          </AlertDialogHeader>
          {transactionToDelete && (
            <div className="py-4">
              <div className="rounded-md bg-muted p-3 mb-4">
                <p className="text-sm font-medium mb-2">Гүйлгээний мэдээлэл:</p>
                <p className="text-sm text-muted-foreground">
                  Үйлчлүүлэгч: {transactionToDelete.customerName}
                </p>
                <p className="text-sm text-muted-foreground">
                  Нийт дүн: {transactionToDelete.totalAmount.toLocaleString()}₮
                </p>
                <p className="text-sm text-muted-foreground">
                  {transactionToDelete.items.length} бүтээгдэхүүн
                </p>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox 
                  id="restore-stock" 
                  checked={restoreStock}
                  onCheckedChange={(checked) => setRestoreStock(checked === true)}
                />
                <Label htmlFor="restore-stock" className="text-sm">
                  Барааны тоо хэмжээг буцаах (агуулах руу нэмэх)
                </Label>
              </div>
            </div>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel>Болих</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={deleteMutation.isPending}
            >
              {deleteMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Устгаж байна...
                </>
              ) : (
                "Устгах"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
