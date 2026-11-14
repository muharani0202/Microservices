
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getProductDetail } from '../api/aggregate';
import { addToCart } from '../api/cartApi';
import { formatRupiah } from '../utils/format';
import StarRating from './StarRating';
import './ProductModal.css';

export default function ProductModal({ productId, userId, onClose }) {
  const navigate = useNavigate();

  const [product, setProduct] = useState(null);
  const [reviews, setReviews] = useState(null);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadProduct() {
      try {
        setLoading(true);
        setError('');

        const result = await getProductDetail(productId);

        if (active) {
          setProduct(result.product);
          setReviews(result.reviews);
        }
      } catch (err) {
        if (active) {
          setError(err.message || 'Gagal mengambil detail produk.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadProduct();

    return () => {
      active = false;
    };
  }, [productId]);

  async function handleAddToCart() {
    try {
      setAdding(true);
      setError('');

      await addToCart(userId, Number(productId), 1);

      onClose();
      navigate('/cart');
    } catch (err) {
      setError(err.message || 'Gagal menambahkan produk ke keranjang.');
      setAdding(false);
    }
  }

  function handleReviewProduct() {
    onClose();
    navigate(`/products/${productId}`);
  }

  return (
    <div
      className="product-modal-overlay"
      onClick={onClose}
    >
      <div
        className="product-modal"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="product-modal-title"
      >
        <button
          type="button"
          className="product-modal-close"
          onClick={onClose}
          aria-label="Tutup"
        >
          &times;
        </button>

        {loading ? (
          <p>Memuat detail produk...</p>
        ) : error && !product ? (
          <p className="product-modal-error">{error}</p>
        ) : product ? (
          <>
            {product.image_url ? (
              <img
                src={product.image_url}
                alt={product.name}
                className="product-modal-image"
                onError={(event) => {
                  event.currentTarget.style.display = 'none';
                }}
              />
            ) : (
              <div className="product-modal-no-image">
                Foto belum tersedia
              </div>
            )}

            <h2 id="product-modal-title">{product.name}</h2>

            <p className="product-modal-price">
              {formatRupiah(product.price)}
            </p>

            <p>Stok tersedia: {product.stock}</p>

            {product.description && (
              <div className="product-modal-description">
                <h3>Deskripsi Produk</h3>
                <p>{product.description}</p>
              </div>
            )}

            {reviews && (
              <div className="product-modal-rating">
                <h3>Rating Produk</h3>
                <StarRating
                  average={reviews.summary.average_rating}
                  total={reviews.summary.total_reviews}
                />
              </div>
            )}

            {error && (
              <p className="product-modal-error">{error}</p>
            )}

            <div className="product-modal-footer">
              <button
                type="button"
                className="product-modal-add"
                onClick={handleAddToCart}
                disabled={adding || product.stock <= 0}
              >
                {adding
                  ? 'Menambahkan...'
                  : product.stock <= 0
                    ? 'Stok Habis'
                    : 'Tambah ke Keranjang'}
              </button>

              <button
                type="button"
                className="review-product-button"
                onClick={handleReviewProduct}
              >
                Review Produk
              </button>
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}
