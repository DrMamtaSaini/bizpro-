import { useInvoices, useInvoice, type CreateInvoiceInput } from "@/hooks/use-invoices";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus, Download, Loader2, FileText, CheckCircle2, Clock, Trash2 } from "lucide-react";
import { format } from "date-fns";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createInvoiceSchema } from "@shared/routes";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { z } from "zod";
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

// Extend schema for form handling (string -> number coercion)
const invoiceFormSchema = createInvoiceSchema.extend({
  totalAmount: z.coerce.number(),
  items: z.array(z.object({
    description: z.string().min(1, "Description required"),
    quantity: z.coerce.number().min(1),
    amount: z.coerce.number().min(0),
  })).min(1, "Add at least one item"),
});

export default function InvoicesPage() {
  const { invoices, isLoading } = useInvoices();

  if (isLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold font-display tracking-tight">Invoices</h2>
          <p className="text-muted-foreground">Manage customer billing.</p>
        </div>
        <CreateInvoiceDialog />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {invoices?.length === 0 ? (
          <div className="col-span-full text-center py-16 bg-muted/10 rounded-3xl border border-dashed">
            <p className="text-muted-foreground text-lg">No invoices generated yet.</p>
          </div>
        ) : (
          invoices?.map((invoice) => (
            <InvoiceCard key={invoice.id} invoice={invoice} />
          ))
        )}
      </div>
    </div>
  );
}

function InvoiceCard({ invoice }: { invoice: any }) {
  const { updateStatus } = useInvoices();

  const handleDownload = () => {
    const doc = new jsPDF();
    
    // Header
    doc.setFontSize(20);
    doc.text("INVOICE", 14, 22);
    
    doc.setFontSize(10);
    doc.text(`Invoice #: ${invoice.invoiceNumber}`, 14, 30);
    doc.text(`Date: ${format(new Date(invoice.createdAt), "yyyy-MM-dd")}`, 14, 35);
    
    doc.text(`Bill To:`, 14, 45);
    doc.setFontSize(12);
    doc.text(invoice.customerName, 14, 50);
    doc.setFontSize(10);
    doc.text(invoice.customerPhone, 14, 55);

    // Table
    autoTable(doc, {
      startY: 65,
      head: [['Description', 'Qty', 'Price', 'Total']],
      body: invoice.items.map((item: any) => [
        item.description,
        item.quantity,
        `Rs. ${(item.amount / 100).toFixed(2)}`,
        `Rs. ${((item.amount * item.quantity) / 100).toFixed(2)}`
      ]),
    });

    // Total
    const finalY = (doc as any).lastAutoTable.finalY || 65;
    doc.setFontSize(12);
    doc.text(`Total Amount: Rs. ${(invoice.totalAmount / 100).toFixed(2)}`, 130, finalY + 15);

    doc.save(`invoice-${invoice.invoiceNumber}.pdf`);
  };

  const statusColors = {
    paid: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300",
    unpaid: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
    partial: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300",
  };

  return (
    <Card className="hover:shadow-lg transition-all border-border/60">
      <CardContent className="p-6">
        <div className="flex justify-between items-start mb-4">
          <div>
            <h3 className="font-bold text-lg">{invoice.customerName}</h3>
            <p className="text-sm text-muted-foreground">{invoice.invoiceNumber}</p>
          </div>
          <Badge className={statusColors[invoice.status as keyof typeof statusColors]}>
            {invoice.status.toUpperCase()}
          </Badge>
        </div>

        <div className="space-y-4">
          <div className="flex justify-between items-center text-sm">
            <span className="text-muted-foreground">Amount</span>
            <span className="font-bold text-lg">Rs. ${(invoice.totalAmount / 100).toFixed(2)}</span>
          </div>
          
          <div className="flex justify-between items-center text-sm">
            <span className="text-muted-foreground">Due Date</span>
            <span>{format(new Date(invoice.dueDate), "MMM dd, yyyy")}</span>
          </div>

          <div className="flex gap-2 mt-4 pt-4 border-t">
            <Button variant="outline" size="sm" className="flex-1" onClick={handleDownload}>
              <Download className="w-4 h-4 mr-2" />
              PDF
            </Button>
            {invoice.status !== 'paid' && (
              <Button 
                size="sm" 
                className="flex-1 bg-primary text-primary-foreground"
                onClick={() => updateStatus.mutate({ id: invoice.id, status: 'paid' })}
                disabled={updateStatus.isPending}
              >
                <CheckCircle2 className="w-4 h-4 mr-2" />
                Mark Paid
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function CreateInvoiceDialog() {
  const [open, setOpen] = useState(false);
  const { createInvoice } = useInvoices();
  
  const form = useForm<z.infer<typeof invoiceFormSchema>>({
    resolver: zodResolver(invoiceFormSchema),
    defaultValues: {
      customerName: "",
      customerPhone: "",
      status: "unpaid",
      totalAmount: 0,
      dueDate: new Date().toISOString(), // Default today
      items: [{ description: "", quantity: 1, amount: 0 }],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "items",
  });

  // Calculate total automatically when items change
  const watchItems = form.watch("items");
  const calculatedTotal = watchItems.reduce((sum, item) => sum + (Number(item.quantity) * Number(item.amount)), 0);

  const onSubmit = (data: z.infer<typeof invoiceFormSchema>) => {
    // Transform data for API (amounts to cents)
    const apiData: CreateInvoiceInput = {
      ...data,
      totalAmount: Math.round(calculatedTotal * 100),
      items: data.items.map(item => ({
        ...item,
        amount: Math.round(item.amount * 100)
      }))
    };

    createInvoice.mutate(apiData, {
      onSuccess: () => {
        setOpen(false);
        form.reset();
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="big-button px-6">
          <Plus className="mr-2 h-5 w-5" /> New Invoice
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create New Invoice</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="customerName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Customer Name</FormLabel>
                    <FormControl>
                      <Input placeholder="John Doe" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="customerPhone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Phone Number</FormLabel>
                    <FormControl>
                      <Input placeholder="+1 234 567 8900" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="dueDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Due Date</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} value={field.value ? field.value.split('T')[0] : ''} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="space-y-4">
              <div className="flex justify-between items-center border-b pb-2">
                <h4 className="font-semibold">Invoice Items</h4>
                <Button type="button" variant="outline" size="sm" onClick={() => append({ description: "", quantity: 1, amount: 0 })}>
                  <Plus className="w-4 h-4 mr-1" /> Add Item
                </Button>
              </div>

              {fields.map((field, index) => (
                <div key={field.id} className="grid grid-cols-12 gap-2 items-end">
                  <div className="col-span-6">
                    <FormField
                      control={form.control}
                      name={`items.${index}.description`}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className={index !== 0 ? "sr-only" : ""}>Description</FormLabel>
                          <FormControl>
                            <Input placeholder="Item name" {...field} />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </div>
                  <div className="col-span-2">
                    <FormField
                      control={form.control}
                      name={`items.${index}.quantity`}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className={index !== 0 ? "sr-only" : ""}>Qty</FormLabel>
                          <FormControl>
                            <Input type="number" min="1" {...field} />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </div>
                  <div className="col-span-3">
                    <FormField
                      control={form.control}
                      name={`items.${index}.amount`}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className={index !== 0 ? "sr-only" : ""}>Price (Rs.)</FormLabel>
                          <FormControl>
                            <Input type="number" min="0" step="0.01" {...field} />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </div>
                  <div className="col-span-1 pb-1">
                    <Button type="button" variant="ghost" size="icon" className="text-destructive" onClick={() => remove(index)}>
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-between items-center pt-4 border-t">
              <span className="text-lg font-bold">Total:</span>
              <span className="text-2xl font-bold text-primary">Rs. {calculatedTotal.toFixed(2)}</span>
            </div>

            <Button type="submit" className="w-full h-12 text-lg font-bold" disabled={createInvoice.isPending}>
              {createInvoice.isPending ? <Loader2 className="animate-spin" /> : "Generate Invoice"}
            </Button>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
