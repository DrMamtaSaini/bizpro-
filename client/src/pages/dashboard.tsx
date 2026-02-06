import { useStats } from "@/hooks/use-stats";
import { StatsCard } from "@/components/StatsCard";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, TrendingUp, TrendingDown, Receipt, ArrowRight, AlertTriangle, Package } from "lucide-react";
import { useTransactions } from "@/hooks/use-transactions";
import { TransactionItem } from "@/components/TransactionItem";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertTransactionSchema } from "@shared/routes";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useState } from "react";
import { Link, useLocation } from "wouter";
import { z } from "zod";
import { Loader2 } from "lucide-react";

// Schema wrapper to handle string to number conversion for amount
const formSchema = insertTransactionSchema.extend({
  amount: z.coerce.number().min(0.01, "Amount must be greater than 0"),
});

export default function Dashboard() {
  const { data: stats, isLoading } = useStats();
  const { transactions } = useTransactions();
  const [, setLocation] = useLocation();
  
  // Mock low stock count for now
  const lowStockCount = 2;

  // Only show first 5 transactions
  const recentTransactions = transactions?.slice(0, 5);

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-3xl font-bold font-display tracking-tight">Overview</h2>
          <p className="text-muted-foreground">Here's what's happening today.</p>
        </div>
        <div className="flex gap-3 w-full sm:w-auto">
          <TransactionDialog type="sale" />
          <TransactionDialog type="expense" />
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-32 bg-muted/20 animate-pulse rounded-2xl" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          <StatsCard
            title="Today's Sales"
            value={`Rs. ${((stats?.todaySales || 0) / 100).toFixed(2)}`}
            icon={<TrendingUp className="w-5 h-5" />}
            variant="success"
          />
          <StatsCard
            title="Today's Expenses"
            value={`Rs. ${((stats?.todayExpenses || 0) / 100).toFixed(2)}`}
            icon={<TrendingDown className="w-5 h-5" />}
            variant="destructive"
          />
          <StatsCard
            title="Net Profit"
            value={`Rs. ${((stats?.todayProfit || 0) / 100).toFixed(2)}`}
            icon={<TrendingUp className="w-5 h-5" />}
            variant={(stats?.todayProfit || 0) >= 0 ? "default" : "destructive"}
          />
          <StatsCard
            title="Pending Payments"
            value={`Rs. ${((stats?.pendingPayments || 0) / 100).toFixed(2)}`}
            icon={<Receipt className="w-5 h-5" />}
            variant="warning"
          />
          <div onClick={() => setLocation("/inventory")} className="cursor-pointer">
            <StatsCard
              title="Low Stock Items"
              value={lowStockCount.toString()}
              icon={<AlertTriangle className="w-5 h-5" />}
              variant={lowStockCount > 0 ? "destructive" : "default"}
              className="hover:scale-105 transition-transform"
            />
          </div>
        </div>
      )}

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xl font-bold font-display">Recent Activity</h3>
          <Link href="/transactions">
            <Button variant="ghost" className="text-primary hover:text-primary/80">
              View All <ArrowRight className="w-4 h-4 ml-1" />
            </Button>
          </Link>
        </div>

        <div className="space-y-3">
          {recentTransactions?.length === 0 ? (
            <div className="text-center py-12 bg-muted/10 rounded-2xl border border-dashed">
              <p className="text-muted-foreground">No transactions recorded yet.</p>
            </div>
          ) : (
            recentTransactions?.map((t) => (
              <TransactionItem key={t.id} transaction={t} />
            ))
          )}
        </div>
      </div>
    </div>
  );
}

function TransactionDialog({ type }: { type: "sale" | "expense" }) {
  const [open, setOpen] = useState(false);
  const { createTransaction } = useTransactions();
  
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      type,
      amount: 0,
      description: "",
    },
  });

  const onSubmit = (data: z.infer<typeof formSchema>) => {
    // Convert dollars to cents for backend
    createTransaction.mutate(
      { ...data, amount: Math.round(data.amount * 100) },
      {
        onSuccess: () => {
          setOpen(false);
          form.reset();
        },
      }
    );
  };

  const isSale = type === "sale";

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button 
          className={`flex-1 sm:flex-none big-button ${isSale ? "bg-success hover:bg-success/90" : "bg-destructive hover:bg-destructive/90"}`}
        >
          {isSale ? <Plus className="mr-2 h-5 w-5" /> : <TrendingDown className="mr-2 h-5 w-5" />}
          {isSale ? "Add Sale" : "Add Expense"}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isSale ? "Record New Sale" : "Record New Expense"}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 mt-4">
            <FormField
              control={form.control}
              name="amount"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Amount (Rs.)</FormLabel>
                  <FormControl>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground font-bold text-sm">Rs.</span>
                      <Input 
                        type="number" 
                        step="0.01" 
                        placeholder="0.00" 
                        className="pl-10 text-lg font-bold h-12" 
                        {...field} 
                      />
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea placeholder={isSale ? "e.g. Sold 2 items" : "e.g. Lunch, Supplies"} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button 
              type="submit" 
              className={`w-full h-12 text-lg font-bold ${isSale ? "bg-success hover:bg-success/90" : "bg-destructive hover:bg-destructive/90"}`}
              disabled={createTransaction.isPending}
            >
              {createTransaction.isPending ? <Loader2 className="animate-spin" /> : "Save Transaction"}
            </Button>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
