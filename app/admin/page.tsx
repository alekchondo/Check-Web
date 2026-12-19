import Image from "next/image";
import { notFound } from "next/navigation";
import { adminEnabled, isAdminSession } from "@/lib/admin-auth";
import { getLeadStore } from "@/lib/db";
import { site } from "@/lib/content";
import LoginForm from "@/components/admin/LoginForm";
import LeadsDashboard from "@/components/admin/LeadsDashboard";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  // Sin ADMIN_TOKEN el panel no existe: se responde como página no encontrada.
  if (!adminEnabled()) notFound();
  if (!(await isAdminSession())) {
    return (
      <Centered>
        <LoginForm />
      </Centered>
    );
  }
  let initial;
  try {
    const store = getLeadStore();
    initial = { ...(await store.list({ limit: 50, offset: 0 })), counts: await store.counts() };
  } catch (err) {
    console.error("admin_store_error", err);
    return (
      <Centered>
        <p className="text-center text-sm text-ink-soft">
          El panel está activo, pero falta conectar el almacenamiento de solicitudes (Vercel Blob) en el proyecto de Vercel. Consulta la sección «Publicar en Vercel» del README.
        </p>
      </Centered>
    );
  }
  return <LeadsDashboard initial={initial} whatsappNumber={site.contact.whatsapp} />;
}

function Centered({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-dvh items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-3xl bg-white p-8 shadow-xl ring-1 ring-gray-200">
        <Image src={site.brand.logo} alt="CHECK" width={site.brand.logoWidth} height={site.brand.logoHeight} className="mx-auto mb-6 h-14 w-auto" priority />
        {children}
      </div>
    </main>
  );
}
