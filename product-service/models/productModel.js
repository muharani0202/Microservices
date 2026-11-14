
const pool = require('../config/db');

async function getAllProducts() {
    const [rows] = await pool.query(
        'SELECT * FROM products ORDER BY created_at DESC'
    );
    return rows;
}

async function getProductById(id) {
    const [rows] = await pool.query(
        'SELECT * FROM products WHERE id = ?',
        [id]
    );
    return rows[0];
}

async function createProduct(product) {
    const { name, description, price, stock, image, image_url } = product;

    const [result] = await pool.query(
        `INSERT INTO products
        (name, description, price, stock, image, image_url)
        VALUES (?, ?, ?, ?, ?, ?)`,
        [name, description, price, stock, image ?? null, image_url ?? null]
    );

    return getProductById(result.insertId);
}

async function updateProduct(id, product) {
    const { name, description, price, stock, image, image_url } = product;

    await pool.query(
        `UPDATE products
        SET name = ?,
            description = ?,
            price = ?,
            stock = ?,
            image = COALESCE(?, image),
            image_url = COALESCE(?, image_url)
        WHERE id = ?`,
        [name, description, price, stock, image ?? null, image_url ?? null, id]
    );

    return getProductById(id);
}

async function deleteProduct(id) {
    const [result] = await pool.query(
        'DELETE FROM products WHERE id = ?',
        [id]
    );
    return result.affectedRows > 0;
}

module.exports = {
    getAllProducts,
    getProductById,
    createProduct,
    updateProduct,
    deleteProduct
};
