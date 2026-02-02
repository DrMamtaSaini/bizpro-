import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, type InsertDailyClosing } from "@shared/routes";
import { useToast } from "@/hooks/use-toast";

export function useDailyClosings() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: closings, isLoading } = useQuery({
    queryKey: [api.dailyClosings.list.path],
    queryFn: async () => {
      const res = await fetch(api.dailyClosings.list.path);
      if (!res.ok) throw new Error("Failed to fetch closings");
      return api.dailyClosings.list.responses[200].parse(await res.json());
    },
  });

  const createClosing = useMutation({
    mutationFn: async (data: InsertDailyClosing) => {
      const res = await fetch(api.dailyClosings.create.path, {
        method: api.dailyClosings.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed to submit closing");
      return api.dailyClosings.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.dailyClosings.list.path] });
      toast({ title: "Day Closed", description: "Daily report submitted successfully" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to submit daily report", variant: "destructive" });
    },
  });

  return { closings, isLoading, createClosing };
}
