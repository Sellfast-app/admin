"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MobileSidebar } from "./Mobile-sidebar";

export const Navbar = () => {
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  async function signOut() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await fetch("/api/admin/auth/logout", { method: "POST", cache: "no-store" });
    } finally {
      router.replace("/login");
      router.refresh();
    }
  }

  return (
    <header className="h-[80px] w-full bg-card border-b border-[#F5F5F5] dark:border-[#1F1F1F]">
      <div className="h-full px-4 sm:px-6 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="md:hidden">
            <MobileSidebar />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold truncate">Swiftree Admin</p>
            <p className="text-xs text-muted-foreground">Platform operations console</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={signOut}
            disabled={signingOut}
            aria-label="Sign out"
            title="Sign out"
          >
            {signingOut ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : <LogOut aria-hidden="true" />}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => (window.location.href = "/")}
            className="dark:bg-background"
          >
            <span className="hidden sm:inline">View Platform</span>
          </Button>
        </div>
      </div>
    </header>
  );
};
