import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
import { format } from "date-fns";
import type { Transaction } from "@shared/schema";

interface TransactionItemProps {
  transaction: Transaction;
}

export function TransactionItem({ transaction }: TransactionItemProps) {
  const isExpense = transaction.type === "expense";

  return (
    <div className="flex items-center justify-between p-4 bg-card rounded-xl border border-border/50 hover:border-border transition-colors">
      <div className="flex items-center gap-4">
        <div className={`p-3 rounded-full ${isExpense ? "bg-destructive/10 text-destructive" : "bg-success/10 text-emerald-600"}`}>
          {isExpense ? <ArrowUpRight className="w-5 h-5" /> : <ArrowDownLeft className="w-5 h-5" />}
        </div>
        <div>
          <h4 className="font-semibold text-foreground">{transaction.description}</h4>
          <p className="text-xs text-muted-foreground">{format(new Date(transaction.date), "MMM d, h:mm a")}</p>
        </div>
      </div>
      <span className={`font-mono font-bold ${isExpense ? "text-destructive" : "text-emerald-600"}`}>
        {isExpense ? "-" : " "}Rs. {(transaction.amount / 100).toFixed(2)}
      </span>
    </div>
  );
}
