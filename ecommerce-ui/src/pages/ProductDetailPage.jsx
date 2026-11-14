
import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useAsync } from '../hooks/useAsync';
import { getProductDetail } from '../api/aggregate';
import { addToCart } from '../api/cartApi';
import { formatRupiah } from '../utils/format';
import AsyncView from '../components/AsyncView';
import StarRating from '../components/StarRating';
import ReviewForm from '../components/ReviewForm';

export default function ProductDetailPage({ userId }) {
  const { id } = useParams();

  const [adding, setAdding] = useState(false);
  const [message, setMessage] = useState('');

  const { loading, data, error, reload } = useAsync(
    () => getProductDetail(id),
    [id]
  );

  async function handleAddToCart() {
    try {
      setAdding(true);
      setMessage('');

      await addToCart(userId, Number(id), 1);

      setMessage('Produk berhasil ditambahkan ke keranjang!');
    } catch (err) {
      setMessage(err.message || 'Gagal menambahkan produk ke keranjang.');
    } finally {
      setAdding(false);
    }
  }

  return (
    <section>
      <h1>Detail Produk</h1>

      <AsyncView
        loading={loading}
        error={error}
        onRetry={reload}
      >
        {data && (
          <>
            <article className="card">
              <h2>{data.product.name}</h2>

              <p className="price">
                {formatRupiah(data.product.price)}
              </p>

              <p>Stok: {data.product.stock}</p>

              {/* <button
                type="button"
                onClick={handleAddToCart}
                disabled={adding || data.product.stock <= 0}
              >
                {adding ? 'Menambahkan...' : 'Tambah ke Keranjang'}
              </button> */}

              {message && <p>{message}</p>}

              {data.reviews ? (
                <StarRating
                  average={data.reviews.summary.average_rating}
                  total={data.reviews.summary.total_reviews}
                />
              ) : (
                <p className="muted">Ulasan belum tersedia.</p>
              )}
            </article>

            <ReviewForm
              productId={Number(id)}
              userId={userId}
              onCreated={reload}
            />

            <h2>Ulasan Produk</h2>

            {data.reviews?.reviews?.length > 0 ? (
              data.reviews.reviews.map((review) => (
                <article className="card" key={review.id}>
                  <p>Rating: {review.rating} / 5</p>
                  <p>{review.comment}</p>
                </article>
              ))
            ) : (
              <p>Belum ada ulasan untuk produk ini.</p>
            )}
          </>
        )}
      </AsyncView>
    </section>
  );
}
