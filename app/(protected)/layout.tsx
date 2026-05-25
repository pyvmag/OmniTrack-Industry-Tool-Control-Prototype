import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { AppSidebar } from "@/components/layout/AppSidebar";
import { AppHeader } from "@/components/layout/AppHeader";

export default async function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/login");

  return (
    <div className="flex h-screen overflow-hidden">
      <AppSidebar role={session.role} />
      <div className="flex flex-col flex-1 overflow-hidden">
        <AppHeader userName={session.name} />
        <main className="flex-1 overflow-y-auto bg-zinc-50 dark:bg-zinc-950 p-4 lg:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
