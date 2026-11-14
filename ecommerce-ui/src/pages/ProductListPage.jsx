
import { useState } from 'react';
import { useAsync } from '../hooks/useAsync';
import { getProductsWithRating } from '../api/aggregate';
import AsyncView from '../components/AsyncView';
import ProductCard from '../components/ProductCard';
import ProductModal from '../components/ProductModal';

export default function ProductListPage({ userId }) {
  const { loading, data, error, reload } = useAsync(
    getProductsWithRating,
    []
  );

  const [selectedProduct, setSelectedProduct] = useState(null);

  return (
    <section>
      <h1>Daftar Produk</h1>

      <AsyncView
        loading={loading}
        error={error}
        onRetry={reload}
      >
        {data && data.length > 0 ? (
          <div className="product-grid">
            {data.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onClick={() => setSelectedProduct(product)}
              />
            ))}
          </div>
        ) : (
          <p>Belum ada produk tersedia.</p>
        )}
      </AsyncView>

      {selectedProduct && (
        <ProductModal
          productId={selectedProduct.id}
          userId={userId}
          onClose={() => setSelectedProduct(null)}
        />
      )}
    </section>
  );
}
