import { useStats } from "@/hooks/use-stats";
import { useDailyClosings } from "@/hooks/use-daily-closings";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useState } from "react";
import { format } from "date-fns";
import { Loader2, Calculator } from "lucide-react";

export default function DailyClosingPage() {
  const { data: stats } = useStats();
  const { closings, createClosing, isLoading } = useDailyClosings();
  const [cashInHand, setCashInHand] = useState<string>("");

  const expectedCash = (stats?.todayProfit || 0) / 100; // Simplified logic: Profit = Sales - Expenses. Assuming starting cash is 0 for simplicity or handled elsewhere.
  const actualCash = parseFloat(cashInHand || "0");
  const discrepancy = actualCash - expectedCash;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!stats) return;

    createClosing.mutate({
      date: format(new Date(), "yyyy-MM-dd"),
      totalSales: stats.todaySales,
      totalExpenses: stats.todayExpenses,
      expectedCash: Math.round(expectedCash * 100),
      cashInHand: Math.round(actualCash * 100),
      discrepancy: Math.round(discrepancy * 100),
    }, {
      onSuccess: () => setCashInHand(""),
    });
  };

  return (
    <div className="space-y-8 animate-in fade-in">
      <div>
        <h2 className="text-3xl font-bold font-display tracking-tight">Daily Closing</h2>
        <p className="text-muted-foreground">Reconcile your cash at the end of the day.</p>
      </div>

      <div className="grid md:grid-cols-2 gap-8">
        {/* Input Form */}
        <Card className="border-border/60 shadow-lg">
          <CardHeader>
            <CardTitle>Close Register</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-muted/30 p-4 rounded-xl">
                  <span className="text-sm text-muted-foreground block mb-1">Total Sales</span>
                  <span className="text-xl font-bold text-emerald-600">Rs. {((stats?.todaySales || 0) / 100).toFixed(2)}</span>
                </div>
                <div className="bg-muted/30 p-4 rounded-xl">
                  <span className="text-sm text-muted-foreground block mb-1">Total Expenses</span>
                  <span className="text-xl font-bold text-red-600">Rs. {((stats?.todayExpenses || 0) / 100).toFixed(2)}</span>
                </div>
              </div>

              <div className="bg-primary/5 p-4 rounded-xl border border-primary/20">
                <span className="text-sm font-semibold text-primary block mb-1">Expected Cash</span>
                <span className="text-2xl font-bold text-primary">Rs. {expectedCash.toFixed(2)}</span>
              </div>

              <div className="space-y-2">
                <Label htmlFor="cashInHand">Actual Cash in Hand</Label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground font-bold text-sm">Rs.</span>
                  <Input 
                    id="cashInHand"
                    type="number" 
                    step="0.01" 
                    placeholder="0.00" 
                    className="pl-10 h-12 text-lg font-bold"
                    value={cashInHand}
                    onChange={(e) => setCashInHand(e.target.value)}
                    required
                  />
                </div>
              </div>

              {cashInHand && (
                <div className={`p-4 rounded-xl border ${discrepancy === 0 ? "bg-emerald-50 border-emerald-200 text-emerald-700" : "bg-yellow-50 border-yellow-200 text-yellow-700"}`}>
                  <div className="flex justify-between items-center">
                    <span className="font-medium">Discrepancy:</span>
                    <span className="font-bold text-lg">
                      {discrepancy > 0 ? "+" : ""}{discrepancy.toFixed(2)}
                    </span>
                  </div>
                  {discrepancy !== 0 && (
                    <p className="text-xs mt-1 opacity-80">
                      {discrepancy > 0 ? "You have extra cash." : "You are missing cash."}
                    </p>
                  )}
                </div>
              )}

              <Button type="submit" className="w-full h-12 text-lg font-bold" disabled={createClosing.isPending}>
                {createClosing.isPending ? <Loader2 className="animate-spin" /> : "Submit Closing"}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* History List */}
        <div className="space-y-4">
          <h3 className="text-xl font-bold font-display">Recent Closings</h3>
          <div className="space-y-3">
            {isLoading ? (
              <Loader2 className="animate-spin text-muted-foreground" />
            ) : closings?.length === 0 ? (
              <p className="text-muted-foreground">No history yet.</p>
            ) : (
              closings?.map((closing) => (
                <div key={closing.id} className="p-4 bg-card rounded-xl border border-border/50 flex justify-between items-center">
                  <div>
                    <p className="font-semibold">{format(new Date(closing.date), "MMM dd, yyyy")}</p>
                    <p className="text-xs text-muted-foreground">Sales: Rs. {(closing.totalSales / 100).toFixed(2)}</p>
                  </div>
                  <div className="text-right">
                    <span className="block font-bold">Rs. {(closing.cashInHand / 100).toFixed(2)}</span>
                    <span className={`text-xs ${(closing.discrepancy || 0) === 0 ? "text-emerald-600" : "text-yellow-600"}`}>
                      {(closing.discrepancy || 0) === 0 ? "Matched" : `Diff: Rs. ${((closing.discrepancy || 0) / 100).toFixed(2)}`}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
