import { AdminPanel } from "@/components/admin-panel";
import { AdminLogoutButton } from "@/components/admin-logout-button";

export default function AdminPage() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
          Admin Console
        </h1>
        <AdminLogoutButton />
      </div>
      <AdminPanel />
    </main>
  );
}
