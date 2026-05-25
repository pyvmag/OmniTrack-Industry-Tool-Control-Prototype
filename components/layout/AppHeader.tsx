"use client";

import { Menu, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAppStore } from "@/store/useAppStore";
import { logoutAction } from "@/app/(protected)/actions";
import { useTransition } from "react";

interface Props {
  userName: string;
}

export function AppHeader({ userName }: Props) {
  const { toggleSidebar } = useAppStore();
  const [isPending, startTransition] = useTransition();

  return (
    <header className="h-16 border-b bg-background flex items-center justify-between px-4 shrink-0">
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden"
          onClick={toggleSidebar}
        >
          <Menu className="h-5 w-5" />
        </Button>
        <span className="text-sm text-muted-foreground hidden sm:block">
          Digital Tool Control System
        </span>
      </div>

      <div className="flex items-center gap-3">
        <span className="text-sm font-medium hidden sm:block">{userName}</span>
        <Button
          variant="ghost"
          size="icon"
          disabled={isPending}
          onClick={() => startTransition(() => logoutAction())}
          title="Sign out"
        >
          <LogOut className="h-4 w-4" />
        </Button>
      </div>
    </header>
  );
}
