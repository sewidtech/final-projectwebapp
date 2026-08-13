import express from 'express';
import cors from 'cors';

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 4002;

// Demo catalog data
const PRODUCTS = {
  'textbook': {
    id: 'textbook',
    name: 'Used Textbook',
    price: 20,
    category: 'Books',
    description: 'Great condition used textbook. Ready for the next semester.',
    imageKey: 'textbook.svg'
  },
  'mountain-bike': {
    id: 'mountain-bike',
    name: 'Mountain Bike',
    price: 300,
    category: 'Sports & Outdoors',
    description: 'Great condition mountain bike. 21-speed, lightweight frame, and plenty of tread left.',
    imageKey: 'bike.jpg'
  },
  'gaming-laptop': {
    id: 'gaming-laptop',
    name: 'Gaming Laptop',
    price: 1200,
    category: 'Electronics',
    description: 'High-performance gaming laptop with an upgraded cooling system.',
    imageKey: 'laptop.svg'
  }
};

// Demo stock data
const STOCK = {
  'textbook': 7,
  'mountain-bike': 3,
  'gaming-laptop': 0
};

function buildImageUrl({ storageMode, imageKey }) {
  // storageMode:
  // - 'mock': serve from same frontend/nginx
  // - 'gcs': Google Cloud Storage public bucket

  if (storageMode === 'gcs') {
    const bucketUrl = process.env.GCS_BUCKET_URL;   // https://storage.googleapis.com
    const bucketName = process.env.GCS_BUCKET_NAME; // e.g. mktpl-images

    if (!bucketUrl || !bucketName) {
      return `./${encodeURIComponent(imageKey)}`;
    }

    return `${bucketUrl}/${bucketName}/${encodeURIComponent(imageKey)}`;
  }

  // mock/local: point to relative paths (frontend already includes bike.jpg)
  return `./${encodeURIComponent(imageKey)}`;
}

app.get('/healthz', (req, res) => {
  res.status(200).json({ ok: true });
});

// A list endpoint lets the website render and filter the catalogue instead
// of duplicating product data in HTML.
app.get('/products', (req, res) => {
  const storageMode = process.env.IMAGE_STORAGE_MODE || 'mock';
  return res.json(Object.values(PRODUCTS).map(product => ({
    id: product.id,
    name: product.name,
    price: product.price,
    category: product.category,
    description: product.description,
    imageUrl: buildImageUrl({ storageMode, imageKey: product.imageKey })
  })));
});

// Matches frontend: GET /products/:productId
app.get('/products/:productId', (req, res) => {
  const product = PRODUCTS[req.params.productId];
  if (!product) return res.status(404).json(null);

  const storageMode = process.env.IMAGE_STORAGE_MODE || 'mock';
  const imageUrl = buildImageUrl({ storageMode, imageKey: product.imageKey });

  return res.json({
    id: product.id,
    name: product.name,
    price: product.price,
    category: product.category,
    description: product.description,
    imageUrl
  });
});

// Matches frontend: GET /products/:productId/stock
app.get('/products/:productId/stock', (req, res) => {
  const qty = STOCK[req.params.productId];
  if (qty === undefined) return res.status(404).json({ stockQuantity: 0 });
  return res.json({ stockQuantity: qty });
});

app.listen(PORT, () => {
  console.log(`product-catalog-service listening on port ${PORT}`);
});
