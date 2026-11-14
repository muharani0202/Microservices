
import { formatRupiah } from '../utils/format';
import StarRating from './StarRating';
import './ProductCard.css';

export default function ProductCard({ product, onClick }) {
  const {
    name,
    price,
    stock,
    rating,
    totalReviews,
    image_url
  } = product;

  return (
    <article
      className="card product-card-clickable"
      onClick={onClick}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onClick();
        }
      }}
      role="button"
      tabIndex={0}
    >
      <div className="product-card-image">
        {image_url ? (
          <img
            src={image_url}
            alt={name}
            onError={(event) => {
              event.currentTarget.style.display = 'none';
              event.currentTarget.nextSibling.style.display = 'flex';
            }}
          />
        ) : null}

        <div
          className="product-image-placeholder"
          style={{ display: image_url ? 'none' : 'flex' }}
        >
          Foto belum tersedia
        </div>
      </div>

      <div className="product-card-content">
        <h3>{name}</h3>

        <p className="price">{formatRupiah(price)}</p>
        <p className="muted">Stok: {stock}</p>

        {rating !== null && rating !== undefined ? (
          <StarRating
            average={rating}
            total={totalReviews}
          />
        ) : (
          <span className="muted">Rating tidak tersedia</span>
        )}

        <p className="muted">Klik untuk melihat detail produk</p>
      </div>
    </article>
  );
}
