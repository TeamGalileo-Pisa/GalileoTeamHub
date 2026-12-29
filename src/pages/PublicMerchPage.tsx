import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { PageHeader } from "../components/PageHeader";
import { productTechnique, sortByPlainName } from "../lib/merch-products";
import { sortSizes } from "../lib/merch-sizes";
import { supabase } from "../lib/supabase";

type Variant = { id: string; label: string; stock: number | null };
type Category = "felpa" | "polo" | "tshirt" | "altro";
type Product = { id: string; name: string; description: string; image_url: string | null; price_cents: number; category?: Category; variants: Variant[] };
const CATEGORIES: { id: Category; label: string }[] = [
  { id: "altro", label: "Accessori" },
  { id: "tshirt", label: "T-shirt" },
  { id: "felpa", label: "Felpe" },
  { id: "polo", label: "Polo (obbligatoria)" },
];
type Line = { variantId: string; quantity: number };
type ProductSelection = { key: string; variantId: string; quantity: string };
const euro = (cents: number) => new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR" }).format(cents / 100);

// Conta una visita anonima al giorno: solo un id casuale del browser, nessun dato personale.
function visitorId(): string {
  const fresh = crypto.randomUUID();
  try {
    const saved = window.localStorage.getItem("merch-visitor");
    if (saved) return saved;
    window.localStorage.setItem("merch-visitor", fresh);
  } catch { /* storage non disponibile: l'id vale solo per questa visita */ }
  return fresh;
}

async function request<T>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke("merch-paypal", { body });
  if (error) {
    const result = error.context instanceof Response ? await error.context.json().catch(() => ({})) : {};
    const messages: Record<string, string> = {
      OUT_OF_STOCK: "La quantità richiesta non è più disponibile.",
      UNAVAILABLE: "Uno dei prodotti scelti non è più disponibile.",
      PAYPAL_NOT_CONFIGURED: "PayPal non è ancora configurato sul server.",
      PAYPAL_MODE_INVALID: "La modalità PayPal sul server deve essere sandbox o live.",
      PAYPAL_AUTH_FAILED: "PayPal Live ha rifiutato le credenziali. Verifica che modalità e coppia Client ID/Secret siano entrambe Live (non Sandbox).",
      PAYPAL_ORDER_FAILED: "PayPal non è riuscito a creare il pagamento. Verifica le credenziali Live e riprova.",
      ORDER_EXPIRED: "La prenotazione è scaduta. Ripeti l’ordine.",
      INVALID_STUDENT_EMAIL: "Inserisci un indirizzo istituzionale @studenti.unipi.it.",
      EMAIL_QUEUE_FAILED: "Non siamo riusciti a inviare la richiesta. Riprova tra poco.",
    };
    throw new Error(messages[result.error] ?? "Invio non riuscito. Riprova.");
  }
  return data as T;
}

export function PublicMerchPage({ embedded = false }: { embedded?: boolean } = {}) {
  useEffect(() => {
    if (embedded) return;
    void Promise.resolve(supabase.rpc("record_merch_link_visit", { p_visitor: visitorId() })).catch(() => undefined);
  }, [embedded]);
  const catalog = useQuery({
    queryKey: ["public-merch-catalog"],
    queryFn: () => request<Product[]>({ action: "public-catalog" }),
  });
  const [selections, setSelections] = useState<Record<string, ProductSelection[]>>({});
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmation, setConfirmation] = useState<{ orderNumber: string | null } | null>(null);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const products = useMemo(() => catalog.data ?? [], [catalog.data]);
  const sections = useMemo(() => CATEGORIES
    .map((category) => ({ ...category, items: products.filter((product) => (CATEGORIES.some((entry) => entry.id === product.category) ? product.category : "altro") === category.id) }))
    .map((section) => section.id === "altro" ? { ...section, items: sortByPlainName(section.items) } : section)
    .filter((section) => section.items.length > 0), [products]);
  const selected = useMemo(() => products.flatMap((product) => {
    return (selections[product.id] ?? []).flatMap((selection) => {
      const variant = product.variants.find((item) => item.id === selection.variantId);
      const quantity = Number(selection.quantity);
      return variant && Number.isInteger(quantity) && quantity > 0
        ? [{ product, variant, quantity }]
        : [];
    });
  }), [products, selections]);
  const total = selected.reduce((sum, line) => sum + line.product.price_cents * line.quantity, 0);

  async function checkout(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setError(""); setNotice("");
    try {
      if (!selected.length) throw new Error("Scegli almeno un prodotto.");
      if (!/^[^@\s]+@studenti\.unipi\.it$/i.test(email.trim())) throw new Error("Inserisci un indirizzo istituzionale @studenti.unipi.it.");
      const result = await request<{ submitted: boolean; orderNumber?: string | null }>({
        action: "public-order-email", firstName, lastName, email: email.trim().toLowerCase(),
        items: selected.map((line) => ({ variantId: line.variant.id, quantity: line.quantity } satisfies Line)),
      });
      setConfirmation({ orderNumber: result?.orderNumber ?? null });
      setSelections({});
      setFirstName(""); setLastName(""); setEmail("");
      setBusy(false);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Impossibile avviare il pagamento.");
      setBusy(false);
    }
  }

  return <div className="page-container">
    <PageHeader title="Ordina il merchandising" eyebrow={embedded ? "Team Galileo" : "Team Galileo · Link pubblico"} description="Scegli prodotti, taglie e quantità, poi inserisci i tuoi dati. Riceverai via email la richiesta d’ordine con la logistica in copia." />
    {!embedded && <p><Link to="/">Torna a GalileoHub</Link></p>}
    {error && <p className="form-error" role="alert">{error}</p>}
    {notice && <p className="form-success" role="status">{notice}</p>}
    {busy && !confirmation && <p role="status">Invio della richiesta in corso…</p>}
    {confirmation ? <section className="panel panel__body merch-confirmation" role="status">
      <h2>Richiesta inviata</h2>
      {confirmation.orderNumber && <p>Numero ordine: <strong>{confirmation.orderNumber}</strong></p>}
      <p>Ti arriverà una conferma all’indirizzo indicato; la logistica è in copia e ti confermerà disponibilità e ritiro. Non serve inviare di nuovo il modulo.</p>
      <button className="button button--secondary" type="button" onClick={() => setConfirmation(null)}>Fai un altro ordine</button>
    </section> : catalog.isLoading ? <p>Caricamento catalogo…</p> : catalog.error ? <p role="alert">Catalogo non disponibile. Riprova più tardi.</p> : <form onSubmit={(event) => void checkout(event)}>
      {sections.map((section) => <section key={section.id} className="merch-category" data-category={section.id} aria-labelledby={`merch-category-${section.id}`}>
      <h2 id={`merch-category-${section.id}`} className="merch-category__title">{section.label}</h2>
      {section.id === "polo" && <p className="merch-category__note">Per i membri del team: la polo è la divisa ufficiale. Se sei già in squadra, ordinala qui.</p>}
      <div className="merch-grid">
        {section.items.map((product) => <article className="panel merch-card" data-category={section.id} key={product.id}>
          {productTechnique(product.name) && <span className="merch-card__tag" data-technique={productTechnique(product.name)}>{productTechnique(product.name)}</span>}
          {section.id === "polo" && <span className="merch-card__badge">Per i membri del team</span>}
          {product.image_url && <img className="merch-card__image" src={product.image_url} alt={product.name} loading="lazy" />}
          <div className="panel__body"><div className="merch-card__heading"><h2>{product.name}</h2><strong>{euro(product.price_cents)}</strong></div>
            {product.description && <p>{product.description}</p>}
            <fieldset className="merch-size-picker">
              <legend>Personalizza il tuo articolo</legend>
              {product.variants.length ? <>
                <div className="merch-product-options">
                  {(selections[product.id] ?? []).map((selection, index) => {
                    const currentVariant = product.variants.find((variant) => variant.id === selection.variantId);
                    const chosenElsewhere = new Set((selections[product.id] ?? []).filter((row) => row.key !== selection.key).map((row) => row.variantId));
                    return <div className="merch-size-row" key={selection.key}>
                      <label className="merch-option-field">
                        <span>Taglia</span>
                        <select
                          className="select"
                          aria-label={`${product.name}, taglia ${index + 1}`}
                          value={selection.variantId}
                          onChange={(event) => setSelections((old) => ({
                            ...old,
                            [product.id]: (old[product.id] ?? []).map((row) => row.key === selection.key ? { ...row, variantId: event.target.value, quantity: "" } : row),
                          }))}
                        >
                          <option value="">Seleziona taglia</option>
                          {sortSizes(product.variants).map((variant) => <option key={variant.id} value={variant.id} disabled={variant.stock === 0 || (chosenElsewhere.has(variant.id) && variant.id !== selection.variantId)}>
                            {variant.label === "Unica" ? "Taglia unica" : variant.label}{variant.stock === 0 ? " · Esaurita" : ""}
                          </option>)}
                        </select>
                      </label>
                      <label className="merch-option-field">
                        <span>Quantità</span>
                        <input
                          className="input"
                          aria-label={`${product.name}, quantità taglia ${index + 1}`}
                          type="number"
                          inputMode="numeric"
                          min="1"
                          max={Math.min(20, currentVariant?.stock ?? 20)}
                          placeholder="1"
                          value={selection.quantity}
                          disabled={!selection.variantId}
                          onChange={(event) => setSelections((old) => ({
                            ...old,
                            [product.id]: (old[product.id] ?? []).map((row) => row.key === selection.key ? { ...row, quantity: event.target.value === "0" ? "" : event.target.value } : row),
                          }))}
                        />
                      </label>
                      <button
                        className="button button--secondary button--small merch-size-remove"
                        type="button"
                        aria-label={`Rimuovi taglia ${currentVariant?.label ?? index + 1} da ${product.name}`}
                        onClick={() => setSelections((old) => ({ ...old, [product.id]: (old[product.id] ?? []).filter((row) => row.key !== selection.key) }))}
                      >Rimuovi</button>
                      {currentVariant && currentVariant.stock !== null && <small className="merch-stock-note">{currentVariant.stock} disponibili</small>}
                    </div>;
                  })}
                </div>
                <button
                  className="button button--secondary button--small merch-add-size"
                  type="button"
                  disabled={product.variants.every((variant) => variant.stock === 0) || (selections[product.id]?.length ?? 0) >= product.variants.length}
                  onClick={() => setSelections((old) => ({
                    ...old,
                    [product.id]: [...(old[product.id] ?? []), { key: crypto.randomUUID(), variantId: "", quantity: "" }],
                  }))}
                >+ Aggiungi un’altra taglia</button>
              </> : <p className="field-help">Le taglie non sono ancora disponibili per questo prodotto.</p>}
            </fieldset>
          </div>
        </article>)}
      </div>
      </section>)}
      {!products.length && <p>Nessun prodotto disponibile.</p>}
      <section className="panel panel__body merch-checkout">
        <h2>I tuoi dati e il totale</h2>
        <div className="form-grid">
          <label className="form-field">Nome<input className="input" autoComplete="given-name" required maxLength={100} value={firstName} onChange={(event) => setFirstName(event.target.value)} /></label>
          <label className="form-field">Cognome<input className="input" autoComplete="family-name" required maxLength={100} value={lastName} onChange={(event) => setLastName(event.target.value)} /></label>
          <label className="form-field form-field--full">Email istituzionale
            <input className="input" type="email" autoComplete="email" inputMode="email" required maxLength={254} pattern="[^ @]+@studenti[.]unipi[.]it" title="Usa un indirizzo @studenti.unipi.it" placeholder="nome@studenti.unipi.it" value={email} onChange={(event) => setEmail(event.target.value)} />
          </label>
        </div>
        {selected.length ? selected.map((line) => <div className="merch-variant" key={line.variant.id}><span>{line.product.name} · {line.variant.label} × {line.quantity}</span><strong>{euro(line.product.price_cents * line.quantity)}</strong></div>) : <p>Seleziona articoli e quantità.</p>}
        <div className="merch-total"><strong>Totale</strong><strong>{euro(total)}</strong></div>
        <button className="button button--primary" type="submit" disabled={!selected.length || busy || !products.length}>{busy ? "Invio…" : "Invia richiesta d’ordine"}</button>
      </section>
    </form>}
  </div>;
}

