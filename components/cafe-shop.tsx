import Image from "next/image";
import type { Locale } from "@/lib/content";
import { SpotlightRail } from "@/components/spotlight-vine-rail";
import cappuccinoCups from "@/public/images/products/mugs/cappuccino-flat-white-black-red-split.webp";
import espressoCups from "@/public/images/products/mugs/espresso-black-red-split.webp";
import teaAssortment from "@/public/images/products/tea/tea-assortment.webp";
import styles from "./cafe-shop.module.css";

const shopEmail = "email@email.ro";
const shopPhone = "0712345678";

const products = [
  { id: "cup-01", kind: "cup", tone: "stone", ro: "Ceașcă de espresso", en: "Espresso cup", image: espressoCups },
  {
    id: "cup-02",
    kind: "cup",
    tone: "cream",
    ro: "Ceașcă de cappuccino / flat white",
    en: "Cappuccino / flat white cup",
    image: cappuccinoCups,
  },
  {
    id: "tea-01",
    kind: "tea",
    tone: "moss",
    ro: "Ceai de specialitate",
    en: "Specialty tea",
    image: teaAssortment,
    details: { ro: "5 sortimente", en: "5 varieties", price: "32–37 lei" },
  },
  { id: "tea-02", kind: "tea", tone: "clay", ro: "Ceai vrac 02", en: "Loose-leaf tea 02" },
] as const;

const copy = {
  ro: {
    label: "Magazin PEBBLE",
    title: "Un pic de PEBBLE acasă.",
    intro: "Cești PEBBLE și ceai vrac la pungă. Scrie-ne sau sună-ne pentru detalii și disponibilitate.",
    ask: "Întreabă-ne",
    askAbout: "Întreabă-ne despre",
    cupColors: "neagră sau roșie",
    cupDraft: (name: string, colors: string) => [
      "Bună!",
      "",
      `Mă interesează produsul „${name}”. Îmi puteți spune prețul și dacă este disponibil?`,
      "",
      `Culoare preferată – [${colors}]`,
      "Cantitate – [număr]",
      "",
      "Mulțumesc!",
    ].join("\r\n"),
    contact: "Ai o întrebare?",
    email: "Scrie-ne la",
    phone: "Sună-ne la",
  },
  en: {
    label: "PEBBLE shop",
    title: "A little PEBBLE to take home.",
    intro: "PEBBLE cups and pouches of loose-leaf tea. Email or call us for details and availability.",
    ask: "Ask us",
    askAbout: "Ask us about",
    cupColors: "black or red",
    cupDraft: (name: string, colors: string) => [
      "Hi PEBBLE!",
      "",
      `I'm interested in the “${name}”. Could you let me know the price and whether it's available?`,
      "",
      `Preferred colour – [${colors}]`,
      "Quantity – [number]",
      "",
      "Thanks!",
    ].join("\r\n"),
    contact: "Have a question?",
    email: "Email us at",
    phone: "Call us at",
  },
};

function emailLink(subject?: string, body?: string) {
  const address = `mailto:${shopEmail}`;
  if (!subject) return address;

  return `${address}?subject=${encodeURIComponent(subject)}${body ? `&body=${encodeURIComponent(body)}` : ""}`;
}

export default function CafeShop({ locale }: { locale: Locale }) {
  const t = copy[locale];

  return (
    <section id="shop" className="pebble-pad pebble-section" aria-labelledby="shop-title">
      <SpotlightRail variant={2} />
      <div className={styles.inner}>
        <div className={styles.intro}>
          <div>
            <p className="eyebrow pebble-section-label">{t.label}</p>
            <h2 id="shop-title" className="pebble-reveal">{t.title}</h2>
          </div>
          <p className={styles.description}>{t.intro}</p>
        </div>
        <ul className={styles.grid} role="list">
          {products.map((product) => {
            const name = product[locale];
            const photo = "image" in product ? product.image : undefined;
            const details = "details" in product
              ? `${product.details[locale]} · ${product.details.price}`
              : undefined;
            const isCup = product.kind === "cup";
            const inquiry = `${t.askAbout} ${name}${isCup ? ` (${t.cupColors})` : ""}`;
            const href = isCup
              ? emailLink(`PEBBLE - ${name}`, t.cupDraft(name, t.cupColors))
              : emailLink(`${t.label} — ${name}`);

            return (
              <li key={product.id} className="pebble-reveal">
                <a className={styles.card} href={href} aria-label={details ? `${inquiry}, ${details}` : inquiry}>
                  <div className={styles.placeholder} data-tone={product.tone}>
                    {photo ? (
                      <Image
                        src={photo}
                        alt=""
                        fill
                        sizes="(min-width: 1675px) 316px, (min-width: 1000px) 20vw, 46vw"
                        className={styles.productImage}
                      />
                    ) : <h3>{name}</h3>}
                  </div>
                  <span className={styles.action}>
                    <span>
                      {photo ? name : t.ask}
                      {details && <span className={styles.details}>{details}</span>}
                    </span>
                    <i className="ri-arrow-right-up-line" aria-hidden="true" />
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
        <div className={styles.contact}>
          <p>{t.contact}</p>
          <div className={styles.contactLinks}>
            <a href={emailLink()} aria-label={`${t.email} ${shopEmail}`}>
              <i className="ri-mail-line" aria-hidden="true" />{shopEmail}
            </a>
            <a href={`tel:${shopPhone}`} aria-label={`${t.phone} ${shopPhone}`}>
              <i className="ri-phone-line" aria-hidden="true" />{shopPhone}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
