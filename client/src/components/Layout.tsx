import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { LayoutDashboard, Receipt, DollarSign, PieChart, LogOut, Menu, Package } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const [location] = useLocation();
  const { logoutMutation } = useAuth();

  const navItems = [
    { icon: LayoutDashboard, label: "Dashboard", href: "/" },
    { icon: DollarSign, label: "Transactions", href: "/transactions" },
    { icon: Package, label: "Inventory", href: "/inventory" },
    { icon: Receipt, label: "Invoices", href: "/invoices" },
    { icon: PieChart, label: "Closing", href: "/closing" },
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col md:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-64 border-r bg-card p-6 h-screen sticky top-0">
        <div className="mb-8">
          <h1 className="text-2xl font-bold font-display text-primary tracking-tight">BizControl</h1>
          <p className="text-sm text-muted-foreground mt-1">Manage your shop</p>
        </div>

        <nav className="flex-1 space-y-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location === item.href;
            return (
              <Link key={item.href} href={item.href}>
                <div className={cn(
                  "flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 cursor-pointer group",
                  isActive 
                    ? "bg-primary text-primary-foreground shadow-md shadow-primary/25 font-semibold" 
                    : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                )}>
                  <Icon className={cn("w-5 h-5", isActive ? "stroke-[2.5px]" : "stroke-2")} />
                  <span>{item.label}</span>
                </div>
              </Link>
            );
          })}
        </nav>

        <Button 
          variant="ghost" 
          className="justify-start gap-3 text-destructive hover:text-destructive hover:bg-destructive/10 mt-auto"
          onClick={() => logoutMutation.mutate()}
        >
          <LogOut className="w-5 h-5" />
          Logout
        </Button>
      </aside>

      {/* Mobile Header */}
      <header className="md:hidden flex items-center justify-between p-4 border-b bg-card sticky top-0 z-20">
        <h1 className="text-xl font-bold font-display text-primary">BizControl</h1>
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon">
              <Menu className="w-6 h-6" />
            </Button>
          </SheetTrigger>
          <SheetContent>
            <div className="flex flex-col h-full mt-6">
              <nav className="space-y-2 flex-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = location === item.href;
                  return (
                    <Link key={item.href} href={item.href}>
                      <div className={cn(
                        "flex items-center gap-3 px-4 py-3 rounded-xl transition-all cursor-pointer",
                        isActive 
                          ? "bg-primary text-primary-foreground font-semibold" 
                          : "text-muted-foreground hover:bg-muted"
                      )}>
                        <Icon className="w-5 h-5" />
                        <span>{item.label}</span>
                      </div>
                    </Link>
                  );
                })}
              </nav>
              <Button 
                variant="outline" 
                className="justify-start gap-3 text-destructive hover:text-destructive w-full mt-4"
                onClick={() => logoutMutation.mutate()}
              >
                <LogOut className="w-5 h-5" />
                Logout
              </Button>
            </div>
          </SheetContent>
        </Sheet>
      </header>

      {/* Main Content */}
      <main className="flex-1 p-4 pb-24 md:p-8 md:pb-8 overflow-y-auto w-full max-w-7xl mx-auto">
        {children}
      </main>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-card border-t p-2 flex justify-around items-center z-20 pb-safe">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = location === item.href;
          return (
            <Link key={item.href} href={item.href}>
              <div className={cn(
                "flex flex-col items-center gap-1 p-2 rounded-lg min-w-[4rem] transition-colors cursor-pointer",
                isActive ? "text-primary" : "text-muted-foreground"
              )}>
                <Icon className={cn("w-6 h-6", isActive && "fill-primary/20")} />
                <span className="text-[10px] font-medium">{item.label}</span>
              </div>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
