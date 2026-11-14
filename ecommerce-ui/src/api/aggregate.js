
import { getCart } from './cartApi';
import { getProduct, getProducts } from './productApi';
import { getProductReviews } from './reviewApi';

// Daftar produk beserta rating.
export async function getProductsWithRating() {
  const products = await getProducts();

  return Promise.all(
    products.map(async (product) => {
      try {
        const reviews = await getProductReviews(product.id);

        return {
          ...product,
          rating: reviews.summary.average_rating,
          totalReviews: reviews.summary.total_reviews,
        };
      } catch {
        return {
          ...product,
          rating: null,
          totalReviews: 0,
        };
      }
    })
  );
}

// Detail satu produk beserta review.
export async function getProductDetail(productId) {
  const [productResult, reviewResult] = await Promise.allSettled([
    getProduct(productId),
    getProductReviews(productId),
  ]);

  if (productResult.status === 'rejected') {
    throw productResult.reason;
  }

  return {
    product: productResult.value,
    reviews:
      reviewResult.status === 'fulfilled'
        ? reviewResult.value
        : null,
  };
}

// Isi keranjang beserta nama dan harga produk.
export async function getCartDetail(userId) {
  const cart = await getCart(userId);

  const items = await Promise.all(
    cart.items.map(async (item) => {
      try {
        const product = await getProduct(item.product_id);
        return { ...item, product };
      } catch {
        return { ...item, product: null };
      }
    })
  );

  const totalPrice = items.reduce(
    (sum, item) =>
      sum +
      (item.product
        ? Number(item.product.price) * item.quantity
        : 0),
    0
  );

  return { items, totalPrice };
}
