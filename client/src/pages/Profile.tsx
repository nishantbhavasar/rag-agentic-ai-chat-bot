import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { authApi } from "@/lib/api";
import { useAuthStore } from "@/store/authStore";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

export function ProfilePage() {
  const queryClient = useQueryClient();
  const setUser = useAuthStore((s) => s.login);
  const currentUser = useAuthStore((s) => s.user);
  const accessToken = useAuthStore((s) => s.accessToken);
  const refreshToken = useAuthStore((s) => s.refreshToken);
  const [name, setName] = useState(currentUser?.name ?? "");

  const { data: profile } = useQuery({
    queryKey: ["profile"],
    queryFn: () => authApi.getProfile().then((r) => r.data),
  });

  const mutation = useMutation({
    mutationFn: () => authApi.updateProfile({ name }),
    onSuccess: (res) => {
      if (currentUser && accessToken && refreshToken) {
        setUser(
          { id: currentUser.id, name: res.data.name, email: res.data.email },
          accessToken,
          refreshToken
        );
      }
      queryClient.invalidateQueries({ queryKey: ["profile"] });
    },
  });

  return (
    <div className="h-full overflow-y-auto p-6">
      <div className="mx-auto max-w-lg space-y-6">
        <h1 className="text-2xl font-bold">Profile</h1>

        <div className="rounded-xl border border-border bg-card p-6 space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium">Name</label>
            <Input value={name} onChange={(e) => setName(e.target.value)} />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium">Email</label>
            <Input value={profile?.email ?? currentUser?.email ?? ""} disabled />
          </div>

          <Button onClick={() => mutation.mutate()} disabled={mutation.isPending}>
            {mutation.isPending ? "Saving..." : "Save Changes"}
          </Button>
        </div>
      </div>
    </div>
  );
}
