import { useTransactions } from "@/hooks/use-transactions";
import { TransactionItem } from "@/components/TransactionItem";
import { Loader2 } from "lucide-react";

export default function TransactionsPage() {
  const { transactions, isLoading } = useTransactions();

  if (isLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in">
      <h2 className="text-3xl font-bold font-display tracking-tight">Transactions</h2>
      
      <div className="space-y-3">
        {transactions?.length === 0 ? (
          <div className="text-center py-16 bg-muted/10 rounded-3xl border border-dashed">
            <p className="text-muted-foreground text-lg">No transactions found.</p>
          </div>
        ) : (
          transactions?.map((t) => (
            <TransactionItem key={t.id} transaction={t} />
          ))
        )}
      </div>
    </div>
  );
}
