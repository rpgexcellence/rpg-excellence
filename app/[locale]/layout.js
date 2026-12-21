import { PublicationBasketProvider } from "../../components/PublicationBasket";
import { basketCatalogue } from "../../lib/publication-basket-catalogue.mjs";

export default async function LocaleLayout({ children, params }) {
  const { locale } = await params;
  const products = basketCatalogue.map(({ slug, title, amount, image, format }) => ({ slug, title, amount, image, format }));
  return <PublicationBasketProvider locale={locale} products={products}>{children}</PublicationBasketProvider>;
}
