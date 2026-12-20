import { notFound } from "next/navigation";

/** Cualquier ruta desconocida dentro de /es o /en muestra la página 404 del sitio en su idioma. */
export default function UnknownPage() {
  notFound();
}
