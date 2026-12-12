
import { request } from './http';
import { getCart } from './cartApi';
import { getProduct } from './productApi';
import { getProductReviews } from './reviewApi';

// Daftar produk beserta ringkasan rating dari API Gateway.
export async function getProductsWithRating() {
  const { data, meta } = await request(
    import.meta.env.VITE_PRODUCT_URL,
    '/catalog'
  );

  const products = data.map((product) => ({
    ...product,
    rating: product.rating?.average_rating ?? null,
    totalReviews: product.rating?.total_reviews ?? 0,
  }));

  return { products, meta };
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
