
import { useState } from 'react';
import { createReview } from '../api/reviewApi';
import { describeError } from '../utils/format';

export default function ReviewForm({ productId, userId, onCreated }) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [modal, setModal] = useState(null);

  async function handleSubmit(event) {
    event.preventDefault();

    if (!comment.trim()) {
      setModal({
        type: 'error',
        title: 'Komentar belum diisi',
        message: 'Silakan tuliskan komentar sebelum mengirim review.',
      });
      return;
    }

    setSubmitting(true);
    setModal(null);

    try {
      await createReview({
        productId,
        userId,
        rating,
        comment: comment.trim(),
      });

      setComment('');

      setModal({
        type: 'success',
        title: 'Review berhasil dikirim!',
        message:
          'Terima kasih! Review kamu berhasil dikirim dan tersimpan. Pendapat kamu sangat berarti bagi kami.',
      });

      onCreated();
    } catch (err) {
      let message =
        'Maaf, terjadi kesalahan. Silakan coba kembali beberapa saat lagi.';

      if (err.status === 503) {
        message =
          'Layanan pendukung sedang tidak dapat dijangkau. Silakan coba kembali beberapa saat lagi.';
      } else if (err.status === 422) {
        message =
          describeError(err) ||
          'Data review belum sesuai. Periksa kembali rating dan komentar kamu.';
      } else if (err.status === 0) {
        message =
          'Tidak dapat terhubung ke server. Periksa koneksi internet atau server terlebih dahulu.';
      } else if (err.message) {
        message = describeError(err);
      }

      setModal({
        type: 'error',
        title: 'Review gagal dikirim',
        message,
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <form className="form" onSubmit={handleSubmit}>
        <h3>Tulis review sebagai user {userId}</h3>

        <label>
          Rating
          <select
            value={rating}
            onChange={(e) => setRating(Number(e.target.value))}
            disabled={submitting}
          >
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n} value={n}>
                {n} bintang
              </option>
            ))}
          </select>
        </label>

        <label>
          Komentar
          <textarea
            rows="3"
            maxLength="1000"
            placeholder="Bagaimana pengalaman kamu menggunakan produk ini?"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            disabled={submitting}
          />
          <small className="character-count">
            {comment.length}/1000 karakter
          </small>
        </label>

        <button type="submit" disabled={submitting}>
          {submitting ? 'Mengirim review...' : 'Kirim review'}
        </button>
      </form>

      {modal && (
        <div
          className="review-modal-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget && !submitting) {
              setModal(null);
            }
          }}
        >
          <div
            className="review-modal"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="review-modal-title"
          >
            <div
              className={`review-modal-icon ${
                modal.type === 'success' ? 'success' : 'error'
              }`}
            >
              {modal.type === 'success' ? '✓' : '!'}
            </div>

            <h2 id="review-modal-title">{modal.title}</h2>

            <p>{modal.message}</p>

            <button
              type="button"
              className="review-modal-button"
              onClick={() => setModal(null)}
            >
              {modal.type === 'success' ? 'Lihat ulasan' : 'Mengerti'}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
