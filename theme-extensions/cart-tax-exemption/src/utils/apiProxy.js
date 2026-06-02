// --- API calls ---

export async function verifyVat(country, tin) {
  if (!tin) return { valid: true };
  const res = await fetch("/apps/snap-b2b/verify-vat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ country_iso: country, tin }),
  });
  return res.json();
}

export async function applyTaxExemption(customerId, taxExempt, tags) {
  if (!customerId) return { success: true };
  const body = { customerId, taxExempt };
  if (Array.isArray(tags) && tags.length > 0) {
    body.tags = tags.map((t) => String(t).trim()).filter(Boolean);
  }
  const res = await fetch("/apps/snap-b2b/apply-tax-exemption", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return res.json();
}

/**
 * Save VAT data to cart attributes so they appear in Order Details (note_attributes) in Shopify Admin.
 * Use when "Auto exempt tax for valid VAT IDs" is off — VAT is recorded but tax is not exempted.
 */
export async function setCartVatAttributes(attributes) {
  if (!attributes || typeof attributes !== "object") return;
  const root =
    typeof window !== "undefined" && window.Shopify?.routes?.root
      ? window.Shopify.routes.root.replace(/\/?$/, "/")
      : "/";
  const res = await fetch(`${root}cart/update.js`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ attributes }),
  });
  const data = await res.json().catch(() => ({}));
  if (data?.errors) {
    console.warn("Cart VAT attributes update failed:", data.errors);
  }
  return data;
}
