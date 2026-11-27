import useDocumentTitle from '../hooks/useDocumentTitle';
import { getBestSellers, getNewArrivals } from '../services/productService';
import HeroSection from '../components/home/HeroSection';
import CategoryShowcase from '../components/home/CategoryShowcase';
import ProductSection from '../components/home/ProductSection';
import PromoBanner from '../components/home/PromoBanner';
import AccessoriesShowcase from '../components/home/AccessoriesShowcase';
import OccasionCollections from '../components/home/OccasionCollections';
import TrustStrip from '../components/home/TrustStrip';
import NewsletterSection from '../components/home/NewsletterSection';

// Stable loader references for useAsyncData
const loadNewArrivals = () => getNewArrivals(8);
const loadBestSellers = () => getBestSellers(4);

export default function Home() {
  useDocumentTitle();

  return (
    <>
      <HeroSection />
      <CategoryShowcase />
      <ProductSection
        id="new-arrivals-title"
        title="New arrivals"
        text="Just in for the season."
        loader={loadNewArrivals}
        viewAllTo="/products?collection=new-arrivals&sort=newest"
      />
      <PromoBanner />
      <ProductSection
        id="best-sellers-title"
        title="Best sellers"
        text="The pieces our customers return to."
        loader={loadBestSellers}
        viewAllTo="/products?collection=best-sellers&sort=popular"
        badge="Best seller"
      />
      <AccessoriesShowcase />
      <OccasionCollections />
      <TrustStrip />
      <NewsletterSection />
    </>
  );
}
