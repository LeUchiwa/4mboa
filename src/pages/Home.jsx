import Header from '../components/layout/Header/Header';
import Footer from '../components/layout/Footer/Footer';
import Hero from '../sections/Hero/Hero';
import CategoryGrid from '../sections/CategoryGrid/CategoryGrid';
import ProductGrid from '../sections/ProductGrid/ProductGrid';
import ProductShowcase from '../sections/ProductShowcase/ProductShowcase';
import About from '../sections/About/About';
import Newsletter from '../sections/Newsletter/Newsletter';
import { useProducts } from '../hooks/useProducts';

export default function Home() {
  const { products, loading, error } = useProducts();

  if (loading) {
    return (
      <>
        <Header />
        <div style={{ padding: 80, textAlign: 'center', fontFamily: 'sans-serif' }}>
          Chargement des produits…
        </div>
      </>
    );
  }

  if (error) {
    return (
      <>
        <Header />
        <div style={{ padding: 80, textAlign: 'center', color: 'red', fontFamily: 'sans-serif' }}>
          Erreur : {error}
        </div>
      </>
    );
  }

  return (
    <>
      <Header />
      <main>
        <Hero />
        <CategoryGrid />
        <ProductGrid
          eyebrow="Sélection"
          title="Offres du moment"
          products={products.slice(0, 4)}
        />
        <ProductShowcase
          title="Jus 100% naturel d'ananas"
          description="Le jus d'ananas 100% naturel de 4MBOA est une véritable invitation à la fraîcheur et à l'authenticité."
          image="https://images.unsplash.com/photo-1587049352846-4a222e784d38?auto=format&fit=crop&w=1200&q=80"
        />
        <ProductGrid
          eyebrow="Fraîchement arrivé"
          title="Nouveautés"
          products={products.slice(0, 8)}
        />
        <ProductGrid
          eyebrow="Tendances"
          title="Les plus populaires"
          products={products.slice(0, 4)}
        />
        <About image="https://images.unsplash.com/photo-1523805009345-7448845a9e53?auto=format&fit=crop&w=1200&q=80" />
        <Newsletter />
      </main>
      <Footer />
    </>
  );
}
