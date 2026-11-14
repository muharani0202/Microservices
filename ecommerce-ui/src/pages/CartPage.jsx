
import { useAsync } from '../hooks/useAsync';
import { getCartDetail } from '../api/aggregate';
import {
  updateCartItem,
  removeCartItem,
} from '../api/cartApi';
import { formatRupiah } from '../utils/format';
import AsyncView from '../components/AsyncView';

export default function CartPage({ userId }) {
  const { loading, data, error, reload } = useAsync(
    () => getCartDetail(userId),
    [userId]
  );

  async function handleUpdate(itemId, quantity) {
    try {
      await updateCartItem(itemId, quantity);
      reload();
    } catch (err) {
      alert(err.message);
    }
  }

  async function handleRemove(itemId) {
    try {
      await removeCartItem(itemId);
      reload();
    } catch (err) {
      alert(err.message);
    }
  }

  return (
    <section>
      <h1>Keranjang Belanja</h1>

      <AsyncView
        loading={loading}
        error={error}
        onRetry={reload}
      >
        {data && (
          <>
            {data.items.length === 0 ? (
              <p>Keranjang masih kosong.</p>
            ) : (
              <>
                <div className="cart-items-grid">
  {data.items.map((item) => (
    <article className="card cart-item" key={item.id}>

                    {/* Foto Produk */}
                    <div className="cart-product-image">
                      {item.product?.image_url ? (
                        <img
                          src={item.product.image_url}
                          alt={item.product.name}
                          onError={(event) => {
                            event.currentTarget.style.display = 'none';
                            event.currentTarget.nextSibling.style.display = 'flex';
                          }}
                        />
                      ) : null}

                      <div
                        className="cart-image-placeholder"
                        style={{
                          display: item.product?.image_url ? 'none' : 'flex'
                        }}
                      >
                        Foto belum tersedia
                      </div>
                    </div>

                    <h3>
                      {item.product?.name || 'Produk tidak tersedia'}
                    </h3>

                    <p>
                      Harga: {formatRupiah(item.product?.price || 0)}
                    </p>

                    
            

                    <p>Jumlah: {item.quantity}</p>

                    <button
                      type="button"
                      disabled={item.quantity <= 1}
                      onClick={() =>
                        handleUpdate(item.id, item.quantity - 1)
                      }
                    >
                      -
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        handleUpdate(item.id, item.quantity + 1)
                      }
                    >
                      +
                    </button>

                    <button
                      type="button"
                      onClick={() => handleRemove(item.id)}
                    >
                      Hapus
                    </button>

                  </article>
                  ))}
</div>

                <h2>Total: {formatRupiah(data.totalPrice)}</h2>
              </>
            )}
          </>
        )}
      </AsyncView>
    </section>
  );
}
