import type { Locale } from "./content";

/**
 * Contenido SEO por ciudad. No describe sucursales: CHECK coordina la entrega en el aeropuerto.
 * Los textos son editables aquí sin afectar al resto del sitio.
 */
export interface CitySeo {
  title: string;
  description: string;
  h1: string;
  intro: string[];
  keywords: string[];
}

export const CITY_SEO: Record<string, Record<Locale, CitySeo>> = {
  orlando: {
    en: {
      title: "Car Rental Orlando Florida | Airport Car Rental at MCO – CHECK",
      description:
        "Car rental in Orlando, Florida with coordinated delivery at Orlando International Airport (MCO). Midsize, SUV, Full Size SUV, Minivan and Maxivan. Get your quote on WhatsApp.",
      h1: "Car Rental in Orlando, Florida",
      intro: [
        "Landing at Orlando International Airport (MCO)? CHECK coordinates your vehicle delivery right at the airport, so you can skip the counter line and start your trip sooner.",
        "Whether you're visiting the theme parks, attending a convention or exploring Central Florida with your family, choose from five categories with automatic transmission: Midsize, SUV, SUV Full Size, Maxivan and Minivan.",
        "Tell us your dates and needs, and a real CHECK advisor will confirm price, availability and delivery details with you on WhatsApp.",
      ],
      keywords: ["car rental Orlando Florida", "airport car rental Orlando", "MCO car rental", "Orlando SUV rental", "Orlando minivan rental"],
    },
    es: {
      title: "Alquiler de autos en Orlando, Florida | Entrega en aeropuerto MCO – CHECK",
      description:
        "Alquiler de vehículos en Orlando, Florida, con entrega coordinada en Orlando International Airport (MCO). Midsize, SUV, SUV Full Size, Minivan y Maxivan. Cotiza por WhatsApp.",
      h1: "Alquiler de autos en Orlando, Florida",
      intro: [
        "¿Aterrizas en Orlando International Airport (MCO)? CHECK coordina la entrega de tu vehículo directamente en el aeropuerto, para que evites la fila del counter y empieces tu viaje antes.",
        "Ya sea que visites los parques temáticos, asistas a una convención o recorras el centro de Florida en familia, elige entre cinco categorías con transmisión automática: Midsize, SUV, SUV Full Size, Maxivan y Minivan.",
        "Cuéntanos tus fechas y necesidades, y un asesor real de CHECK te confirmará precio, disponibilidad y detalles de entrega por WhatsApp.",
      ],
      keywords: ["alquiler de autos Orlando", "renta de carros Orlando", "alquiler de carros aeropuerto Orlando", "car rental Orlando Florida"],
    },
  },
  miami: {
    en: {
      title: "Car Rental Miami Florida | Airport Car Rental at MIA – CHECK",
      description:
        "Car rental in Miami, Florida with coordinated delivery at Miami International Airport (MIA). SUV, Minivan, Maxivan and more, all automatic. Request your quote on WhatsApp.",
      h1: "Car Rental in Miami, Florida",
      intro: [
        "Arriving at Miami International Airport (MIA)? CHECK coordinates the delivery of your vehicle at the airport, so you avoid long rental-counter lines.",
        "From the beaches to downtown and the drive down to the Keys, pick the category that fits your group: Midsize, SUV, SUV Full Size, Maxivan or Minivan, all with automatic transmission.",
        "Send us your trip details and a real CHECK advisor will confirm price, availability and terms with you on WhatsApp.",
      ],
      keywords: ["car rental Miami Florida", "airport car rental Miami", "MIA car rental", "Miami SUV rental", "Miami van rental"],
    },
    es: {
      title: "Alquiler de autos en Miami, Florida | Entrega en aeropuerto MIA – CHECK",
      description:
        "Alquiler de vehículos en Miami, Florida, con entrega coordinada en Miami International Airport (MIA). SUV, Minivan, Maxivan y más, todos automáticos. Cotiza por WhatsApp.",
      h1: "Alquiler de autos en Miami, Florida",
      intro: [
        "¿Llegas a Miami International Airport (MIA)? CHECK coordina la entrega de tu vehículo en el aeropuerto para que evites las largas filas del counter.",
        "De las playas al downtown y la ruta hacia los Cayos, elige la categoría ideal para tu grupo: Midsize, SUV, SUV Full Size, Maxivan o Minivan, todas con transmisión automática.",
        "Envíanos los detalles de tu viaje y un asesor real de CHECK te confirmará precio, disponibilidad y condiciones por WhatsApp.",
      ],
      keywords: ["alquiler de autos Miami", "renta de carros Miami", "alquiler de carros aeropuerto Miami", "car rental Miami Florida"],
    },
  },
  "fort-lauderdale": {
    en: {
      title: "Car Rental Fort Lauderdale Florida | Airport Car Rental at FLL – CHECK",
      description:
        "Car rental in Fort Lauderdale, Florida with coordinated delivery at Fort Lauderdale-Hollywood International Airport (FLL). Automatic vehicles for couples, families and groups. Quote on WhatsApp.",
      h1: "Car Rental in Fort Lauderdale, Florida",
      intro: [
        "Flying into Fort Lauderdale-Hollywood International Airport (FLL)? CHECK coordinates your vehicle delivery at the airport so your trip starts without counter lines.",
        "Whether you're heading to the beach, a cruise or a family visit in South Florida, choose Midsize, SUV, SUV Full Size, Maxivan or Minivan, all automatic.",
        "Share your dates and needs and a real CHECK advisor will confirm price, availability and delivery details on WhatsApp.",
      ],
      keywords: ["car rental Fort Lauderdale Florida", "airport car rental Fort Lauderdale", "FLL car rental", "Fort Lauderdale minivan rental"],
    },
    es: {
      title: "Alquiler de autos en Fort Lauderdale, Florida | Entrega en aeropuerto FLL – CHECK",
      description:
        "Alquiler de vehículos en Fort Lauderdale, Florida, con entrega coordinada en Fort Lauderdale-Hollywood International Airport (FLL). Vehículos automáticos para parejas, familias y grupos. Cotiza por WhatsApp.",
      h1: "Alquiler de autos en Fort Lauderdale, Florida",
      intro: [
        "¿Aterrizas en Fort Lauderdale-Hollywood International Airport (FLL)? CHECK coordina la entrega de tu vehículo en el aeropuerto para que tu viaje comience sin filas en el counter.",
        "Si vas a la playa, a un crucero o a visitar a la familia en el sur de Florida, elige Midsize, SUV, SUV Full Size, Maxivan o Minivan, todas automáticas.",
        "Comparte tus fechas y necesidades, y un asesor real de CHECK te confirmará precio, disponibilidad y detalles de entrega por WhatsApp.",
      ],
      keywords: ["alquiler de autos Fort Lauderdale", "renta de carros Fort Lauderdale", "alquiler de carros aeropuerto Fort Lauderdale", "car rental Fort Lauderdale Florida"],
    },
  },
};

export const HOME_SEO: Record<Locale, { title: string; description: string }> = {
  en: {
    title: "CHECK Car Rental Florida | Orlando, Miami & Fort Lauderdale – Airport Delivery",
    description:
      "Car rental in Orlando, Miami and Fort Lauderdale with coordinated delivery at MCO, MIA and FLL airports. Midsize, SUV, Full Size SUV, Minivan and Maxivan. Get a personalized quote on WhatsApp.",
  },
  es: {
    title: "CHECK Alquiler de Autos en Florida | Orlando, Miami y Fort Lauderdale",
    description:
      "Alquiler de vehículos en Orlando, Miami y Fort Lauderdale con entrega coordinada en los aeropuertos MCO, MIA y FLL. Midsize, SUV, SUV Full Size, Minivan y Maxivan. Cotiza por WhatsApp.",
  },
};
