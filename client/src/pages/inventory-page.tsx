import { useState } from "react";
import { useLocation } from "wouter";
import { 
  Plus, 
  Search, 
  MoreVertical, 
  Edit2, 
  Trash2, 
  AlertTriangle,
  Package,
  ArrowUpDown
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

// Mock data
const MOCK_INVENTORY = [
  { id: 1, name: "Milk", quantity: 50, costPrice: 4000, sellingPrice: 5000, lowStockLimit: 10, category: "Dairy" },
  { id: 2, name: "Bread", quantity: 5, costPrice: 2000, sellingPrice: 3000, lowStockLimit: 10, category: "Bakery" },
  { id: 3, name: "Soap", quantity: 100, costPrice: 1500, sellingPrice: 2500, lowStockLimit: 20, category: "Personal Care" },
  { id: 4, name: "Rice", quantity: 8, costPrice: 6000, sellingPrice: 8000, lowStockLimit: 15, category: "Grains" },
];

export default function InventoryPage() {
  const [search, setSearch] = useState("");
  const [items] = useState(MOCK_INVENTORY);

  const filteredItems = items.filter(item => 
    item.name.toLowerCase().includes(search.toLowerCase()) ||
    item.category.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-3xl font-bold font-display tracking-tight">Inventory</h2>
          <p className="text-muted-foreground">Manage your shop's stock levels.</p>
        </div>
        <div className="flex gap-3 w-full sm:w-auto">
          <Button className="flex-1 sm:flex-none big-button bg-primary">
            <Plus className="mr-2 h-5 w-5" /> Add Item
          </Button>
          <Button variant="outline" className="flex-1 sm:flex-none big-button border-primary text-primary hover:bg-primary/10">
            <Package className="mr-2 h-5 w-5" /> Add Stock
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-card border-border/50">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Items</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{items.length}</div>
          </CardContent>
        </Card>
        <Card className="bg-card border-border/50">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Low Stock Items</CardTitle>
            <AlertTriangle className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">
              {items.filter(i => i.quantity <= i.lowStockLimit).length}
            </div>
          </CardContent>
        </Card>
        <Card className="bg-card border-border/50">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Inventory Value</CardTitle>
            <ArrowUpDown className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              ₹{(items.reduce((acc, i) => acc + (i.quantity * i.costPrice), 0) / 100).toFixed(2)}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="flex items-center gap-4 bg-card p-4 rounded-2xl border border-border/50">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Search by name or category..." 
            className="pl-10 h-12 text-lg rounded-xl border-none bg-muted/20 focus-visible:ring-primary"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="bg-card rounded-2xl border border-border/50 overflow-hidden">
        <Table>
          <TableHeader className="bg-muted/30">
            <TableRow>
              <TableHead className="font-bold">Item Name</TableHead>
              <TableHead className="font-bold text-right">Qty</TableHead>
              <TableHead className="font-bold text-right">Cost</TableHead>
              <TableHead className="font-bold text-right">Price</TableHead>
              <TableHead className="font-bold text-right">Low Limit</TableHead>
              <TableHead className="font-bold">Status</TableHead>
              <TableHead className="w-[80px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredItems.map((item) => {
              const isLowStock = item.quantity <= item.lowStockLimit;
              return (
                <TableRow key={item.id} className={isLowStock ? "bg-destructive/5" : ""}>
                  <TableCell>
                    <div className="font-medium text-lg">{item.name}</div>
                    <div className="text-xs text-muted-foreground">{item.category}</div>
                  </TableCell>
                  <TableCell className="text-right">
                    <span className={cn("font-bold text-lg", isLowStock ? "text-destructive" : "")}>
                      {item.quantity}
                    </span>
                  </TableCell>
                  <TableCell className="text-right font-mono">₹{(item.costPrice / 100).toFixed(2)}</TableCell>
                  <TableCell className="text-right font-mono">₹{(item.sellingPrice / 100).toFixed(2)}</TableCell>
                  <TableCell className="text-right text-muted-foreground">{item.lowStockLimit}</TableCell>
                  <TableCell>
                    <Badge 
                      variant="outline"
                      className={cn(
                        "font-bold px-3 py-1",
                        isLowStock 
                          ? "bg-destructive/10 text-destructive border-destructive/20" 
                          : "bg-success/10 text-emerald-600 border-success/20"
                      )}
                    >
                      {isLowStock ? "LOW STOCK" : "IN STOCK"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-10 w-10">
                          <MoreVertical className="h-5 w-5" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-40 rounded-xl">
                        <DropdownMenuItem className="gap-2 p-3 cursor-pointer">
                          <Edit2 className="h-4 w-4" /> Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem className="gap-2 p-3 text-destructive cursor-pointer focus:text-destructive">
                          <Trash2 className="h-4 w-4" /> Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

function cn(...classes: any[]) {
  return classes.filter(Boolean).join(" ");
}
