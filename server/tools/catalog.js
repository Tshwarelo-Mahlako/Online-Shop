(() => {
    const storageKey = 'eliteShopProducts';
    const categoryStorageKey = 'eliteShopCategories';
    const defaultCategories = [
        'Apparel & Accessories',
        'Electronics & Computers',
        'Home & Garden',
        'Health & Beauty',
        'Food, Beverages & Tobacco',
        'Toys & Games',
        'Sporting Goods',
        'Animals & Pet Supplies',
        'Media & Entertainment',
        'Baby & Toddler'
    ];
    const legacyCategoryMap = {
        Home: 'Home & Garden',
        Accessories: 'Apparel & Accessories',
        Wellness: 'Health & Beauty'
    };
    const defaults = [
        { name: 'Everyday Ceramic Vase', category: 'Home & Garden', price: 38, image: 'photo-1578500494198-246f612d3b3d', alt: 'Sculptural ceramic vase in a soft neutral glaze', badge: 'BESTSELLER', stock: null, sizes: [], colors: [] },
        { name: 'Soft Form Throw', category: 'Home & Garden', price: 64, image: 'photo-1600210492486-724fe5c67fb0', alt: 'Textured throw and soft furnishings in a calm interior', badge: 'MADE TO LAST', stock: null, sizes: [], colors: [] },
        { name: 'Arc Everyday Tote', category: 'Apparel & Accessories', price: 42, image: 'photo-1590874103328-eac38a683ce7', alt: 'Minimal everyday leather tote bag', badge: 'SMALL BATCH', stock: null, sizes: [], colors: [] },
        { name: 'Sunday Ritual Candle', category: 'Home & Garden', price: 28, image: 'photo-1603006905003-be475563bc59', alt: 'Hand-poured candle for a quiet evening', badge: 'A LITTLE LUXURY', stock: null, sizes: [], colors: [] },
        { name: 'Pebble Stoneware Cup', category: 'Home & Garden', price: 24, image: 'photo-1514228742587-6b1558fcca3d', alt: 'Hand-finished stoneware cup', badge: 'HAND FINISHED', stock: null, sizes: [], colors: [] },
        { name: 'Market Day Basket', category: 'Home & Garden', price: 48, image: 'photo-1591561954557-26941169b49e', alt: 'Woven basket for market days and weekends', badge: 'NATURAL FIBRE', stock: null, sizes: [], colors: [] },
        { name: 'Quiet Moments Oil', category: 'Health & Beauty', price: 32, image: 'photo-1608571423902-eed4a5ad8108', alt: 'Botanical care oil with natural ingredients', badge: 'PLANT BASED', stock: null, sizes: [], colors: [] },
        { name: 'Sunday Table Linen', category: 'Home & Garden', price: 56, image: 'photo-1603199506016-b9a594b593c0', alt: 'Relaxed table linen set in a bright dining room', badge: 'LOVED DAILY', stock: null, sizes: [], colors: [] }
    ];

    function normalizeCategory(category) {
        return legacyCategoryMap[category] || category;
    }

    function normalizeProduct(product) {
        const price = Number(product.price);
        const compareAtPrice = Number(product.compareAtPrice);
        return {
            ...product,
            category: normalizeCategory(product.category),
            compareAtPrice: Number.isFinite(compareAtPrice) && compareAtPrice > price ? compareAtPrice : null,
            stock: Number.isInteger(product.stock) && product.stock >= 0 ? product.stock : null,
            sizes: Array.isArray(product.sizes) ? product.sizes.filter(size => typeof size === 'string') : [],
            colors: Array.isArray(product.colors) ? product.colors.filter(color => typeof color === 'string') : []
        };
    }

    function getProducts() {
        const stored = localStorage.getItem(storageKey);
        return (stored === null ? defaults : JSON.parse(stored)).map(normalizeProduct);
    }

    function saveProducts(products) {
        localStorage.setItem(storageKey, JSON.stringify(products.map(normalizeProduct)));
    }

    function getCategories() {
        const stored = localStorage.getItem(categoryStorageKey);
        const savedCategories = stored === null ? defaultCategories : JSON.parse(stored);
        if (!Array.isArray(savedCategories) || !savedCategories.every(category => typeof category === 'string')) {
            throw new Error('Saved product categories are invalid.');
        }
        const categories = savedCategories.map(normalizeCategory);
        const productCategories = getProducts().map(product => product.category);
        return [...new Set([...defaultCategories, ...categories, ...productCategories])];
    }

    function saveCategories(categories) {
        if (!Array.isArray(categories) || !categories.every(category => typeof category === 'string')) {
            throw new TypeError('Product categories must be a list of names.');
        }
        localStorage.setItem(categoryStorageKey, JSON.stringify([...new Set(categories.map(normalizeCategory))]));
    }

    function imageUrl(image) {
        if (/^data:image\//i.test(image)) return image;
        if (/^https?:\/\//i.test(image)) return image;
        return `https://images.unsplash.com/${image}?auto=format&fit=crop&w=700&q=80`;
    }

    const catalog = {
        getProducts,
        getDefaultProducts: () => defaults.map(normalizeProduct),
        saveProducts,
        getCategories,
        saveCategories,
        normalizeCategory,
        imageUrl,
        storageKey,
        categoryStorageKey
    };
    if (typeof window !== 'undefined') window.EliteCatalog = catalog;
    if (typeof module === 'object' && module.exports) module.exports = catalog;
})();
