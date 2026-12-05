let products = window.EliteCatalog.getProducts();
const cartStorageKey = 'eliteShopCart';
const wishlistStorageKey = 'eliteShopWishlist';
const orderStorageKey = 'eliteShopOrders';
let cart = loadCart();
let wishlist = loadWishlist();
let toastTimeout;
let activeShopFilter = 'all';
let activeCategoryFilter = 'all';
let activeProductSort = 'featured';
let activeProductView = localStorage.getItem('eliteProductView') === 'list' ? 'list' : 'grid';

function showToast(message) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => toast.classList.remove('show'), 2200);
}

function escapeHtml(value) {
    return String(value).replace(/[&"'<>]/g, character => ({
        '&': '&amp;',
        '"': '&quot;',
        "'": '&#39;',
        '<': '&lt;',
        '>': '&gt;'
    })[character]);
}

function loadCart() {
    try {
        const saved = localStorage.getItem(cartStorageKey);
        if (saved === null) return [];
        const parsed = JSON.parse(saved);
        if (!Array.isArray(parsed)) throw new Error('Saved cart data is invalid.');
        return parsed.filter(item => item && typeof item.name === 'string'
            && typeof item.category === 'string' && Number.isFinite(item.price) && item.price >= 0
            && Number.isInteger(item.quantity) && item.quantity > 0)
            .map(item => ({
                productId: Number.isSafeInteger(item.productId) && item.productId > 0
                    ? item.productId
                    : null,
                name: item.name,
                category: window.EliteCatalog.normalizeCategory(item.category),
                price: item.price,
                alt: typeof item.alt === 'string' ? item.alt : item.name,
                size: typeof item.size === 'string' ? item.size : '',
                color: typeof item.color === 'string' ? item.color : '',
                quantity: item.quantity
            }));
    } catch (error) {
        showToast('Could not load your saved shopping bag.');
        return [];
    }
}

function loadOrders() {
    try {
        const saved = localStorage.getItem(orderStorageKey);
        if (saved === null) return [];
        const parsed = JSON.parse(saved);
        if (!Array.isArray(parsed) || parsed.some(order =>
            !order || typeof order.reference !== 'string' || typeof order.email !== 'string'
            || typeof order.status !== 'string' || !Array.isArray(order.items))) {
            throw new Error('Saved order data is invalid.');
        }
        return parsed;
    } catch (error) {
        showToast('Could not load saved order tracking details.');
        return null;
    }
}

function saveCart(nextCart) {
    try {
        localStorage.setItem(cartStorageKey, JSON.stringify(nextCart));
        cart = nextCart;
        renderCart();
        return true;
    } catch (error) {
        showToast('Could not save your shopping bag. Browser storage may be full.');
        return false;
    }
}

function loadWishlist() {
    try {
        const saved = localStorage.getItem(wishlistStorageKey);
        if (saved === null) return [];
        const parsed = JSON.parse(saved);
        if (!Array.isArray(parsed)) throw new Error('Saved wishlist data is invalid.');
        return parsed.filter(item => item && typeof item.name === 'string' && typeof item.category === 'string')
            .map(item => ({ ...item, category: window.EliteCatalog.normalizeCategory(item.category) }));
    } catch (error) {
        showToast('Could not load your saved wishlist.');
        return [];
    }
}

function productWishlistKey(product) {
    return JSON.stringify([product.name, product.category]);
}

function isWishlisted(product) {
    const key = productWishlistKey(product);
    return wishlist.some(item => productWishlistKey(item) === key);
}

function saveWishlist(nextWishlist) {
    try {
        localStorage.setItem(wishlistStorageKey, JSON.stringify(nextWishlist));
        wishlist = nextWishlist;
        renderWishlist();
        renderProducts();
        return true;
    } catch (error) {
        showToast('Could not save your wishlist. Browser storage may be full.');
        return false;
    }
}

function renderWishlist() {
    const wishlistButton = document.getElementById('wishlist-button');
    document.getElementById('wishlist-count').textContent = wishlist.length;
    wishlistButton.setAttribute('aria-label', `Wishlist, ${wishlist.length} ${wishlist.length === 1 ? 'item' : 'items'}`);
    const wishlistItems = document.getElementById('wishlist-items');
    if (!wishlist.length) {
        wishlistItems.innerHTML = '<p class="cart-empty">Your wishlist is empty. Save something you love for later.</p>';
        return;
    }
    wishlistItems.innerHTML = wishlist.map((item, index) => {
        const productIndex = products.findIndex(product => productWishlistKey(product) === productWishlistKey(item));
        const product = products[productIndex];
        return `<article class="wishlist-item">
            ${product ? `<img src="${escapeHtml(window.EliteCatalog.imageUrl(product.image))}" alt="${escapeHtml(product.alt)}">` : '<div class="cart-item-image" aria-hidden="true"></div>'}
            <div class="cart-item-details">
                <h3>${escapeHtml(item.name)}</h3>
                <p>${escapeHtml(item.category)}</p>
                ${product ? `<strong>R${Number(product.price).toFixed(2)}</strong>` : '<p>This item is no longer available.</p>'}
                <div class="wishlist-item-actions">
                    ${product ? `<button class="wishlist-view" type="button" data-wishlist-view="${productIndex}">Choose options</button>` : ''}
                    <button class="cart-remove" type="button" data-wishlist-remove="${index}">Remove</button>
                </div>
            </div>
        </article>`;
    }).join('');
}

function cartItemKey(item) {
    return JSON.stringify([item.name, item.category, item.size, item.color]);
}

function hasProductOptions(product) {
    return product.sizes.length > 0 && product.colors.length > 0;
}

const colorSwatches = {
    Black: '#202020',
    White: '#ffffff',
    Charcoal: '#4a4a4a',
    Gray: '#858585',
    Red: '#c83e4d',
    Orange: '#ed8a3b',
    Yellow: '#f2cf55',
    Pink: '#e99bb5',
    Purple: '#8055a0',
    Blue: '#4a78c2',
    Navy: '#253b65',
    Teal: '#428f8c',
    Green: '#4d7946',
    Sage: '#9aaa85',
    Olive: '#777b3b',
    Brown: '#81563d',
    Tan: '#bd9368',
    Beige: '#d6c4a0',
    Sand: '#c8b38c',
    Cream: '#f1e8d3'
};

function colorPickerMarkup(colors, id) {
    const options = colors.map(color => `
        <button class="color-picker-option" type="button" role="option" data-color-option="${escapeHtml(color)}" aria-selected="false">
            <span class="color-picker-swatch" style="--swatch-color: ${colorSwatches[color] || '#b8b8b0'}" aria-hidden="true"></span>
            <span>${escapeHtml(color)}</span>
        </button>`).join('');
    return `<div class="color-picker" data-color-picker>
        <button class="color-picker-trigger" id="${id}" type="button" aria-haspopup="listbox" aria-expanded="false" ${colors.length ? '' : 'disabled'}>
            <span class="color-picker-selection"><span class="color-picker-swatch" data-color-swatch aria-hidden="true"></span><span data-color-label>${colors.length ? 'Choose a color' : 'No colors configured'}</span></span>
            <i data-lucide="chevron-down" aria-hidden="true"></i>
        </button>
        <div class="color-picker-menu" role="listbox" aria-labelledby="${id}" hidden>${options}</div>
        <input type="hidden" name="color" value="">
    </div>`;
}

function renderCart() {
    const itemCount = cart.reduce((total, item) => total + item.quantity, 0);
    const cartButton = document.getElementById('cart-button');
    document.getElementById('cart-count').textContent = itemCount;
    cartButton.setAttribute('aria-label', `Shopping bag, ${itemCount} ${itemCount === 1 ? 'item' : 'items'}`);
    const totals = window.EliteOrderPricing.getCartTotals(cart);
    const setCurrencyAmount = (id, cents, free = false) => {
        const element = document.getElementById(id);
        element.classList.toggle('free-shipping', free);
        if (free) {
            const currency = document.createElement('span');
            currency.className = 'currency-symbol';
            const amount = document.createElement('span');
            amount.className = 'currency-amount';
            amount.textContent = 'Free';
            element.replaceChildren(currency, amount);
            return;
        }
        const currency = document.createElement('span');
        currency.className = 'currency-symbol';
        currency.textContent = 'R';
        const amount = document.createElement('span');
        amount.className = 'currency-amount';
        amount.textContent = (cents / 100).toFixed(2);
        element.replaceChildren(currency, amount);
    };
    setCurrencyAmount('cart-subtotal', totals.subtotalCents);
    setCurrencyAmount('cart-tax', totals.taxCents);
    setCurrencyAmount('cart-items-total-incl-vat', totals.itemsTotalIncludingVatCents);
    const shippingIsFree = totals.shippingFeeCents === 0 && itemCount > 0;
    setCurrencyAmount('cart-shipping', totals.shippingFeeCents, shippingIsFree);
    setCurrencyAmount('cart-total', totals.totalCents);
    setCurrencyAmount('checkout-subtotal', totals.subtotalCents);
    setCurrencyAmount('checkout-tax', totals.taxCents);
    setCurrencyAmount('checkout-items-total-incl-vat', totals.itemsTotalIncludingVatCents);
    setCurrencyAmount('checkout-shipping', totals.shippingFeeCents, shippingIsFree);
    setCurrencyAmount('checkout-total', totals.totalCents);
    document.getElementById('cart-checkout').disabled = itemCount === 0;

    const cartItems = document.getElementById('cart-items');
    const checkoutItemsList = document.getElementById('checkout-items-list');
    if (!cart.length) {
        cartItems.innerHTML = '<p class="cart-empty">Your bag is waiting for something lovely.</p>';
        checkoutItemsList.replaceChildren();
        return;
    }

    checkoutItemsList.innerHTML = cart.map(item => {
        const itemOptions = [item.size, item.color].filter(Boolean).join(' · ');
        return `
            <div class="checkout-item">
                <div>
                    <strong>${escapeHtml(item.name)}</strong>
                    ${itemOptions ? `<span>${escapeHtml(itemOptions)}</span>` : ''}
                    <span>Quantity: ${item.quantity} · unit price includes VAT</span>
                </div>
            </div>`;
    }).join('');

    cartItems.innerHTML = cart.map((item, index) => {
        const product = products.find(current => current.name === item.name && current.category === item.category);
        const image = product
            ? `<img src="${escapeHtml(window.EliteCatalog.imageUrl(product.image))}" alt="${escapeHtml(item.alt)}">`
            : '<div class="cart-item-image" aria-hidden="true"></div>';
        return `
            <article class="cart-item">
                ${image}
                <div class="cart-item-details">
                    <h3>${escapeHtml(item.name)}</h3>
                    <p>${escapeHtml(item.category)}</p>
                    ${item.size || item.color ? `<p>${escapeHtml([item.size, item.color].filter(Boolean).join(' · '))}</p>` : ''}
                    <div class="cart-item-actions">
                        <div class="cart-quantity" aria-label="Quantity">
                            <button type="button" data-cart-action="decrease" data-cart-index="${index}" aria-label="Decrease quantity of ${escapeHtml(item.name)}">−</button>
                            <span>${item.quantity}</span>
                            <button type="button" data-cart-action="increase" data-cart-index="${index}" aria-label="Increase quantity of ${escapeHtml(item.name)}">+</button>
                        </div>
                        <button class="cart-remove" type="button" data-cart-action="remove" data-cart-index="${index}">Remove</button>
                    </div>
                </div>
            </article>`;
    }).join('');
}

function renderProducts() {
    const grid = document.getElementById('product-grid');
    grid.classList.toggle('product-grid-list', activeProductView === 'list');
    const searchTerm = document.getElementById('product-search')?.value.toLowerCase() || '';
    const priceFilter = document.getElementById('price-filter')?.value || 'all';
    
    let categoryProducts = activeCategoryFilter === 'all'
        ? products
        : products.filter(product => product.category === activeCategoryFilter);
    
    // Apply search filter
    if (searchTerm) {
        categoryProducts = categoryProducts.filter(product => 
            product.name.toLowerCase().includes(searchTerm) ||
            (product.description && product.description.toLowerCase().includes(searchTerm))
        );
    }
    
    // Apply price filter
    if (priceFilter !== 'all') {
        categoryProducts = categoryProducts.filter(product => {
            const price = Number(product.price);
            if (priceFilter === '0-500') return price < 500;
            if (priceFilter === '500-1000') return price >= 500 && price < 1000;
            if (priceFilter === '1000-2000') return price >= 1000 && price < 2000;
            if (priceFilter === '2000-5000') return price >= 2000 && price < 5000;
            if (priceFilter === '5000+') return price >= 5000;
            return true;
        });
    }
    
    const filteredProducts = activeShopFilter === 'sale'
        ? categoryProducts.filter(product => window.EliteProductPricing.getDiscountPercentage(
            Number(product.price), Number(product.compareAtPrice)) > 0)
        : categoryProducts;
    const visibleProducts = [...filteredProducts].sort((first, second) => {
        if (activeProductSort === 'name-asc' || activeProductSort === 'name-desc') {
            const comparison = first.name.localeCompare(second.name, undefined, { sensitivity: 'base' });
            return activeProductSort === 'name-desc' ? -comparison : comparison;
        }
        if (activeProductSort === 'price-asc' || activeProductSort === 'price-desc') {
            const comparison = Number(first.price) - Number(second.price);
            return activeProductSort === 'price-desc' ? -comparison : comparison;
        }
        return 0;
    });
    grid.innerHTML = visibleProducts.length ? visibleProducts.map((product, index) => `
        <article class="product" data-product-index="${products.indexOf(product)}">
            <div class="product-image">
                <img src="${escapeHtml(window.EliteCatalog.imageUrl(product.image))}" alt="${escapeHtml(product.alt)}" loading="${index < 4 ? 'eager' : 'lazy'}">
                <button class="product-image-trigger" type="button" data-view-product="${products.indexOf(product)}" aria-label="Choose options for ${escapeHtml(product.name)}"></button>
                ${product.badge ? `<span class="badge">${escapeHtml(product.badge)}</span>` : ''}
                ${product.stock === 0 ? '<span class="stock-badge">OUT OF STOCK</span>' : ''}
                <button class="wishlist-toggle ${isWishlisted(product) ? 'is-wishlisted' : ''}" type="button" data-wishlist-toggle="${products.indexOf(product)}" aria-label="${isWishlisted(product) ? 'Remove' : 'Add'} ${escapeHtml(product.name)} ${isWishlisted(product) ? 'from' : 'to'} wishlist" aria-pressed="${isWishlisted(product)}"><i data-lucide="heart"></i></button>
                <button class="add-button" type="button" data-view-product="${products.indexOf(product)}" aria-label="Choose options for ${escapeHtml(product.name)}" title="Choose options"><i data-lucide="plus"></i></button>
            </div>
            <div class="product-info"><div><button class="product-name-trigger" type="button" data-view-product="${products.indexOf(product)}">${escapeHtml(product.name)}</button><p class="product-category">${escapeHtml(product.category)}</p><p class="product-stock-summary ${product.stock === 0 ? 'is-sold-out' : ''}">${product.stock === null ? 'Stock unavailable' : product.stock === 0 ? 'Out of stock' : `${product.stock} left`}</p></div>${productPriceMarkup(product, 'price')}</div>
        </article>`).join('') : `<p class="empty-state">${activeShopFilter === 'sale' ? 'No reduced-price items are available right now.' : activeCategoryFilter !== 'all' ? `No items are available in ${escapeHtml(activeCategoryFilter)}.` : 'No pieces in this collection just yet.'}</p>`;
    lucide.createIcons();
}

function productPriceMarkup(product, className) {
    const price = Number(product.price);
    const compareAtPrice = Number(product.compareAtPrice);
    const discountPercentage = window.EliteProductPricing.getDiscountPercentage(price, compareAtPrice);
    if (!discountPercentage) {
        return `<span class="${className}">R${price.toFixed(2)}</span>`;
    }
    return `<span class="${className} price-sale">
        <span class="price-current">R${price.toFixed(2)}</span>
        <s class="price-original">R${compareAtPrice.toFixed(2)}</s>
        <span class="price-discount">${discountPercentage}% OFF</span>
    </span>`;
}

function renderCategoryControls() {
    const categories = window.EliteCatalog.getCategories();
    const navContainer = document.getElementById('nav-category-links');
    navContainer.innerHTML = categories.map(category =>
        `<button type="button" data-category-link="${escapeHtml(category)}">${escapeHtml(category)}</button>`).join('');
}

async function loadDatabaseProducts() {
    try {
        const response = await fetch('/api/products');
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.error || 'Could not load saved products.');
        if (!Array.isArray(result.products)) throw new Error('The saved product list is invalid.');
        const savedProducts = result.products;
        products = [
            ...products.filter(product => !product.id && !savedProducts.some(savedProduct =>
                String(savedProduct.name).trim().toLowerCase() === String(product.name).trim().toLowerCase()
                && String(savedProduct.category).trim().toLowerCase() === String(product.category).trim().toLowerCase())),
            ...savedProducts
        ];
        repairCartProductIds();
        renderCategoryControls();
        renderProducts();
    } catch (error) {
        showToast(error.message || 'Could not load saved products from the database.');
    }
}

function repairCartProductIds() {
    let changed = false;
    const repairedCart = cart.map(item => {
        if (Number.isSafeInteger(item.productId) && item.productId > 0) {
            const savedProduct = products.find(product => product.id === item.productId);
            if (savedProduct) return item;
            changed = true;
            return null;
        }
        const matches = products.filter(product =>
            Number.isSafeInteger(product.id)
            && product.id > 0
            && product.name === item.name
            && window.EliteCatalog.normalizeCategory(product.category) === item.category
            && product.sizes.includes(item.size)
            && product.colors.includes(item.color));
        if (matches.length !== 1) {
            changed = true;
            return null;
        }
        changed = true;
        return {
            ...item,
            productId: matches[0].id,
            price: Number(matches[0].price),
            alt: matches[0].alt
        };
    }).filter(Boolean);
    if (changed) {
        saveCart(repairedCart);
        showToast('Unavailable items were removed from your bag.');
    }
}

const productDetailDialog = document.getElementById('product-detail-dialog');
const productDetailContent = document.getElementById('product-detail-content');
let currentProductDetailProduct = null;
let currentProductDetailTab = 'pictures';

function openProductDetails(productIndex) {
    const product = products[productIndex];
    if (!product) return;
    currentProductDetailProduct = product;
    currentProductDetailTab = 'pictures';
    renderProductDetailContent();
    lucide.createIcons();
    productDetailDialog.showModal();
}

function renderProductDetailContent() {
    const product = currentProductDetailProduct;
    if (!product) return;
    
    const additionalImages = product.images || [];
    const videos = product.videos || [];
    const allImages = [product.image, ...additionalImages];
    
    let mediaContent = '';
    if (currentProductDetailTab === 'pictures') {
        if (allImages.length === 0) {
            mediaContent = '<div class="product-detail-no-media">No images available</div>';
        } else {
            mediaContent = `
                <div class="product-detail-gallery">
                    <img class="product-detail-main-image" id="product-detail-main-image" src="${escapeHtml(window.EliteCatalog.imageUrl(allImages[0]))}" alt="${escapeHtml(product.alt)}">
                    ${allImages.length > 1 ? `
                        <div class="product-detail-thumbnails">
                            ${allImages.map((img, index) => `
                                <img class="product-detail-thumbnail ${index === 0 ? 'is-active' : ''}" 
                                     src="${escapeHtml(window.EliteCatalog.imageUrl(img))}" 
                                     alt="${escapeHtml(product.alt)} ${index + 1}"
                                     data-gallery-index="${index}">
                            `).join('')}
                        </div>
                    ` : ''}
                </div>
            `;
        }
    } else {
        if (videos.length === 0) {
            mediaContent = '<div class="product-detail-no-media">No videos available</div>';
        } else {
            mediaContent = `
                <div class="product-detail-videos">
                    ${videos.map((video, index) => `
                        <video class="product-detail-video" controls>
                            <source src="${escapeHtml(video)}" type="video/mp4">
                            Your browser does not support the video tag.
                        </video>
                    `).join('')}
                </div>
            `;
        }
    }
    
    productDetailContent.innerHTML = `
        <div class="product-detail-gallery">${mediaContent}</div>
        <div class="product-detail-info">
            <p class="product-detail-category">${escapeHtml(product.category)}</p>
            <h3 class="product-detail-name">${escapeHtml(product.name)}</h3>
            ${productPriceMarkup(product, 'product-detail-price')}
            <p class="product-detail-stock">${product.stock === null ? 'Stock not set' : `${product.stock} ${product.stock === 1 ? 'item' : 'items'} left`}</p>
            <form class="product-detail-form" id="product-detail-form" data-product-index="${products.indexOf(product)}">
                <label>Color${colorPickerMarkup(product.colors, `detail-color-${products.indexOf(product)}`)}</label>
                <label>Size<select name="size" ${product.sizes.length ? 'required' : 'disabled'}><option value="">${product.sizes.length ? 'Choose a size' : 'No sizes configured'}</option>${product.sizes.map(size => `<option value="${escapeHtml(size)}">${escapeHtml(size)}</option>`).join('')}</select></label>
                <label>Quantity<input name="quantity" type="number" min="1" ${product.stock === null ? '' : `max="${product.stock}"`} step="1" value="1" required></label>
                ${!hasProductOptions(product) ? '<p class="product-options-unavailable">This item cannot be added until size and color options are set up.</p>' : ''}
                <button class="primary-button product-detail-add" type="submit" ${product.stock === 0 || !hasProductOptions(product) ? 'disabled' : ''}>Add to bag</button>
            </form>
        </div>`;
    
    // Add thumbnail click handlers
    productDetailContent.querySelectorAll('.product-detail-thumbnail').forEach(thumb => {
        thumb.addEventListener('click', () => {
            const index = Number(thumb.dataset.galleryIndex);
            const mainImage = document.getElementById('product-detail-main-image');
            if (mainImage && allImages[index]) {
                mainImage.src = window.EliteCatalog.imageUrl(allImages[index]);
                productDetailContent.querySelectorAll('.product-detail-thumbnail').forEach(t => t.classList.remove('is-active'));
                thumb.classList.add('is-active');
            }
        });
    });
}

// Tab switching
document.getElementById('tab-pictures').addEventListener('click', () => {
    currentProductDetailTab = 'pictures';
    document.getElementById('tab-pictures').setAttribute('aria-selected', 'true');
    document.getElementById('tab-videos').setAttribute('aria-selected', 'false');
    renderProductDetailContent();
});

document.getElementById('tab-videos').addEventListener('click', () => {
    currentProductDetailTab = 'videos';
    document.getElementById('tab-videos').setAttribute('aria-selected', 'true');
    document.getElementById('tab-pictures').setAttribute('aria-selected', 'false');
    renderProductDetailContent();
});

productDetailDialog.querySelector('[data-product-close]').addEventListener('click', () => productDetailDialog.close());
productDetailDialog.addEventListener('click', event => {
    if (event.target === productDetailDialog) productDetailDialog.close();
});
function handleColorPickerClick(event) {
    const trigger = event.target.closest('.color-picker-trigger');
    if (trigger) {
        const picker = trigger.closest('[data-color-picker]');
        const isExpanded = trigger.getAttribute('aria-expanded') === 'true';
        document.querySelectorAll('.color-picker-trigger[aria-expanded="true"]').forEach(openTrigger => {
            openTrigger.setAttribute('aria-expanded', 'false');
            openTrigger.nextElementSibling.hidden = true;
        });
        if (!isExpanded) {
            trigger.setAttribute('aria-expanded', 'true');
            picker.querySelector('.color-picker-menu').hidden = false;
        }
        return;
    }

    const option = event.target.closest('[data-color-option]');
    if (!option) return;
    const picker = option.closest('[data-color-picker]');
    const color = option.dataset.colorOption;
    picker.querySelector('input[name="color"]').value = color;
    picker.querySelector('[data-color-label]').textContent = color;
    picker.querySelector('[data-color-swatch]').style.setProperty('--swatch-color', colorSwatches[color] || '#b8b8b0');
    picker.querySelectorAll('[data-color-option]').forEach(colorOption => {
        colorOption.setAttribute('aria-selected', String(colorOption === option));
    });
    picker.querySelector('.color-picker-trigger').setAttribute('aria-expanded', 'false');
    picker.querySelector('.color-picker-menu').hidden = true;
}
document.getElementById('product-grid').addEventListener('click', handleColorPickerClick);
productDetailContent.addEventListener('click', handleColorPickerClick);
document.addEventListener('click', event => {
    if (event.target.closest('[data-color-picker]')) return;
    document.querySelectorAll('.color-picker-trigger[aria-expanded="true"]').forEach(trigger => {
        trigger.setAttribute('aria-expanded', 'false');
        trigger.nextElementSibling.hidden = true;
    });
});
const wishlistDialog = document.getElementById('wishlist-dialog');
document.getElementById('wishlist-button').addEventListener('click', () => wishlistDialog.showModal());
wishlistDialog.querySelector('[data-wishlist-close]').addEventListener('click', () => wishlistDialog.close());
wishlistDialog.addEventListener('click', event => {
    if (event.target === wishlistDialog) wishlistDialog.close();
});
document.getElementById('wishlist-items').addEventListener('click', event => {
    const viewButton = event.target.closest('[data-wishlist-view]');
    if (viewButton) {
        const productIndex = Number(viewButton.dataset.wishlistView);
        wishlistDialog.close();
        openProductDetails(productIndex);
        return;
    }
    const removeButton = event.target.closest('[data-wishlist-remove]');
    if (removeButton) {
        const nextWishlist = wishlist.filter((_, index) => index !== Number(removeButton.dataset.wishlistRemove));
        if (saveWishlist(nextWishlist)) showToast('Removed from your wishlist');
    }
});
productDetailContent.addEventListener('submit', event => {
    if (event.target.id !== 'product-detail-form') return;
    event.preventDefault();
    const form = event.target;
    if (!form.reportValidity()) return;
    const product = products[Number(form.dataset.productIndex)];
    if (!product) return;
    const formData = new FormData(form);
    if (!formData.get('color') || !formData.get('size')) {
        showToast('Choose a color and size first');
        return;
    }
    const quantity = Number(formData.get('quantity'));
    if (!Number.isInteger(quantity) || quantity < 1) {
        showToast('Choose a whole quantity of at least one');
        return;
    }
    const added = addToCart(product, {
        size: formData.get('size') || '',
        color: formData.get('color') || '',
        quantity
    });
    if (added) productDetailDialog.close();
});

function addToCart(product, { size = '', color = '', quantity = 1 }) {
    if (!hasProductOptions(product)) {
        showToast('This item is not available until its size and color options are set up');
        return false;
    }
    if (!product.sizes.includes(size) || !product.colors.includes(color)) {
        showToast('Choose an available size and color');
        return false;
    }
    const cartItem = {
        productId: product.id,
        name: product.name,
        category: product.category,
        price: Number(product.price),
        alt: product.alt,
        size,
        color,
        quantity
    };
    const productQuantity = cart.filter(item => item.name === cartItem.name && item.category === cartItem.category)
        .reduce((total, item) => total + item.quantity, 0);
    if (product.stock !== null && productQuantity + quantity > product.stock) {
        showToast('This item has reached its available stock');
        return false;
    }
    const key = cartItemKey(cartItem);
    const existingIndex = cart.findIndex(item => cartItemKey(item) === key);
    const nextCart = [...cart];
    if (existingIndex === -1) nextCart.push(cartItem);
    else nextCart[existingIndex] = { ...nextCart[existingIndex], quantity: nextCart[existingIndex].quantity + quantity };
    if (!saveCart(nextCart)) return false;
    showToast(`${product.name} added to your bag`);
    return true;
}

const categoriesButton = document.getElementById('categories-button');
const categoryDropdown = document.getElementById('nav-category-links');
document.getElementById('product-sort').addEventListener('change', event => {
    activeProductSort = event.currentTarget.value;
    renderProducts();
});
document.getElementById('product-search').addEventListener('input', renderProducts);
document.getElementById('price-filter').addEventListener('change', renderProducts);

// Search suggestions
const searchInput = document.getElementById('product-search');
const searchSuggestions = document.getElementById('search-suggestions');
let searchTimeout = null;
let suggestionsClickHandler = null;

if (searchInput && searchSuggestions) {
    searchInput.addEventListener('input', async event => {
        const query = event.target.value.trim();
        
        // Clear previous timeout
        if (searchTimeout) {
            clearTimeout(searchTimeout);
        }
        
        // Hide suggestions if query is too short
        if (query.length < 2) {
            searchSuggestions.hidden = true;
            searchSuggestions.innerHTML = '';
            removeSuggestionsClickHandler();
            return;
        }
        
        // Debounce the request
        searchTimeout = setTimeout(async () => {
            try {
                const response = await fetch(`/api/products/search-suggestions?q=${encodeURIComponent(query)}`);
                const result = await response.json();
                if (response.ok && Array.isArray(result.suggestions)) {
                    displaySearchSuggestions(result.suggestions, query);
                } else {
                    searchSuggestions.hidden = true;
                    removeSuggestionsClickHandler();
                }
            } catch (error) {
                console.error('Failed to fetch search suggestions:', error);
                searchSuggestions.hidden = true;
                removeSuggestionsClickHandler();
            }
        }, 300);
    });

    function displaySearchSuggestions(suggestions, query) {
        if (suggestions.length === 0) {
            searchSuggestions.innerHTML = '<div class="search-suggestions-empty">No matching products found</div>';
            searchSuggestions.hidden = false;
            addSuggestionsClickHandler();
            return;
        }
        
        searchSuggestions.innerHTML = suggestions.map(product => {
            const productName = product.name;
            const index = productName.toLowerCase().indexOf(query.toLowerCase());
            let highlightedName = productName;
            
            if (index !== -1) {
                const before = productName.substring(0, index);
                const match = productName.substring(index, index + query.length);
                const after = productName.substring(index + query.length);
                highlightedName = `${before}<span class="search-suggestion-highlight">${match}</span>${after}`;
            }
            
            return `<div class="search-suggestion-item" data-product-id="${product.id}">${highlightedName}</div>`;
        }).join('');
        
        searchSuggestions.hidden = false;
        addSuggestionsClickHandler();
        
        // Add click handlers to suggestions
        searchSuggestions.querySelectorAll('.search-suggestion-item').forEach(item => {
            item.addEventListener('click', () => {
                searchInput.value = item.textContent;
                searchSuggestions.hidden = true;
                removeSuggestionsClickHandler();
                renderProducts();
            });
        });
    }

    function addSuggestionsClickHandler() {
        if (suggestionsClickHandler) return;
        suggestionsClickHandler = event => {
            if (searchInput && searchSuggestions && 
                !searchSuggestions.hidden &&
                !searchInput.contains(event.target) && 
                !searchSuggestions.contains(event.target)) {
                searchSuggestions.hidden = true;
                removeSuggestionsClickHandler();
            }
        };
        document.addEventListener('click', suggestionsClickHandler, { passive: true });
    }

    function removeSuggestionsClickHandler() {
        if (suggestionsClickHandler) {
            document.removeEventListener('click', suggestionsClickHandler);
            suggestionsClickHandler = null;
        }
    }

    // Hide suggestions on Escape key
    searchInput.addEventListener('keydown', event => {
        if (event.key === 'Escape') {
            searchSuggestions.hidden = true;
            removeSuggestionsClickHandler();
        }
    });
}
document.querySelectorAll('[data-product-view]').forEach(viewButton => {
    const isInitialView = viewButton.dataset.productView === activeProductView;
    viewButton.classList.toggle('is-active', isInitialView);
    viewButton.setAttribute('aria-pressed', String(isInitialView));
    viewButton.addEventListener('click', () => {
        activeProductView = viewButton.dataset.productView;
        localStorage.setItem('eliteProductView', activeProductView);
        document.querySelectorAll('[data-product-view]').forEach(button => {
            const isActive = button.dataset.productView === activeProductView;
            button.classList.toggle('is-active', isActive);
            button.setAttribute('aria-pressed', String(isActive));
        });
        renderProducts();
    });
});
document.querySelectorAll('[data-shop-filter]').forEach(filterLink => {
    filterLink.addEventListener('click', () => {
        activeShopFilter = filterLink.dataset.shopFilter;
        activeCategoryFilter = 'all';
        renderProducts();
    });
});
categoriesButton.addEventListener('click', () => {
    const isExpanded = categoriesButton.getAttribute('aria-expanded') === 'true';
    categoriesButton.setAttribute('aria-expanded', String(!isExpanded));
    categoryDropdown.hidden = isExpanded;
});
categoryDropdown.addEventListener('click', event => {
    const link = event.target.closest('[data-category-link]');
    if (!link) return;
    activeCategoryFilter = link.dataset.categoryLink;
    activeShopFilter = 'all';
    categoriesButton.setAttribute('aria-expanded', 'false');
    categoryDropdown.hidden = true;
    document.getElementById('shop').scrollIntoView({ behavior: 'smooth' });
});

document.getElementById('product-grid').addEventListener('click', event => {
    const wishlistButton = event.target.closest('[data-wishlist-toggle]');
    if (wishlistButton) {
        const product = products[Number(wishlistButton.dataset.wishlistToggle)];
        if (!product) return;
        const key = productWishlistKey(product);
        const wasWishlisted = isWishlisted(product);
        const nextWishlist = wasWishlisted
            ? wishlist.filter(item => productWishlistKey(item) !== key)
            : [...wishlist, { name: product.name, category: product.category }];
        if (saveWishlist(nextWishlist)) showToast(wasWishlisted ? 'Removed from your wishlist' : 'Added to your wishlist');
        return;
    }

    const viewButton = event.target.closest('[data-view-product]');
    if (viewButton) {
        openProductDetails(Number(viewButton.dataset.viewProduct));
        return;
    }

    const productCard = event.target.closest('.product');
    if (productCard && !event.target.closest('button, select, input, a')) {
        openProductDetails(Number(productCard.dataset.productIndex));
    }
});

document.getElementById('product-grid').addEventListener('keydown', event => {
    const productCard = event.target.closest('.product');
    if (productCard && event.target === productCard && (event.key === 'Enter' || event.key === ' ')) {
        event.preventDefault();
        openProductDetails(Number(productCard.dataset.productIndex));
    }
});

document.getElementById('search-button').addEventListener('click', () => {
    document.getElementById('shop').scrollIntoView({ behavior: 'smooth' });
    const searchField = document.getElementById('product-search');
    if (!searchField) return;
    searchField.focus({ preventScroll: true });
    searchField.select();
});

const cartDialog = document.getElementById('cart-dialog');
document.getElementById('cart-button').addEventListener('click', () => cartDialog.showModal());
cartDialog.querySelectorAll('[data-cart-close]').forEach(button => button.addEventListener('click', () => cartDialog.close()));
cartDialog.addEventListener('click', event => {
    if (event.target === cartDialog) cartDialog.close();
});
const checkoutDialog = document.getElementById('checkout-dialog');
const checkoutForm = document.getElementById('checkout-form');
const checkoutConfirmation = document.getElementById('checkout-confirmation');
const checkoutSubmitButton = document.getElementById('checkout-submit');
const checkoutBalanceDisplay = document.getElementById('checkout-balance-display');
const invoiceDialog = document.getElementById('invoice-dialog');
const invoiceContent = document.getElementById('invoice-content');
const deliveryMapSection = document.getElementById('delivery-map-preview');
const deliveryMapStatus = document.getElementById('delivery-map-status');
const deliveryMapOpenButton = document.getElementById('delivery-map-open');
const deliveryMapCanvas = document.getElementById('delivery-map-canvas');
let deliveryMapRequest;
let deliveryMapInstance;
let deliveryMapMarker;
let deliveryMapAccessToken = '';
let activeInvoiceOrder = null;
const deliveryDateInput = document.getElementById('delivery-date');
const deliveryDateDisplay = document.getElementById('delivery-date-display');
const deliveryDateCalendar = document.getElementById('delivery-date-calendar');
const deliveryDateGrid = document.getElementById('delivery-date-grid');
const deliveryDateMonth = document.getElementById('delivery-date-month');
let deliveryCalendarMonth = new Date();

async function fetchCustomerBalance() {
    const email = sessionStorage.getItem('eliteDemoEmail');
    if (!email) return;
    try {
        const response = await fetch('/api/customer/balance', {
            headers: { 'X-Customer-Email': email }
        });
        const result = await response.json();
        if (response.ok && result.balance !== undefined) {
            const balanceCents = result.balance || 0;
            const balanceRands = balanceCents / 100;
            if (checkoutBalanceDisplay) {
                checkoutBalanceDisplay.textContent = `Balance: R${balanceRands.toFixed(2)}`;
            }
            const accountBalance = document.getElementById('account-balance');
            if (accountBalance) {
                accountBalance.textContent = `Balance: R${balanceRands.toFixed(2)}`;
            }
        }
    } catch (error) {
        console.error('Failed to fetch balance:', error);
    }
}

// Balance dialogs
const balanceTopupDialog = document.getElementById('balance-topup-dialog');
const balanceTopupForm = document.getElementById('balance-topup-form');
const balanceHistoryDialog = document.getElementById('balance-history-dialog');
const balanceWithdrawDialog = document.getElementById('balance-withdraw-dialog');
const balanceWithdrawForm = document.getElementById('balance-withdraw-form');

document.getElementById('balance-topup').addEventListener('click', () => {
    balanceTopupDialog.showModal();
});

document.getElementById('balance-topup-close').addEventListener('click', () => balanceTopupDialog.close());
balanceTopupDialog.addEventListener('click', event => {
    if (event.target === balanceTopupDialog) balanceTopupDialog.close();
});

balanceTopupForm.addEventListener('submit', async event => {
    event.preventDefault();
    const formData = new FormData(balanceTopupForm);
    const amountCents = Math.round(Number(formData.get('amount')) * 100);
    if (amountCents < 1000) {
        showToast('Minimum top-up amount is R10');
        return;
    }
    try {
        const response = await fetch('/api/customer/topup', {
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json',
                'X-Customer-Email': sessionStorage.getItem('eliteDemoEmail')
            },
            body: JSON.stringify({ amountCents })
        });
        const result = await response.json();
        if (response.ok) {
            showToast('Balance topped up successfully!');
            balanceTopupDialog.close();
            balanceTopupForm.reset();
            fetchCustomerBalance();
        } else {
            showToast(result.error || 'Top-up failed');
        }
    } catch (error) {
        showToast('Top-up failed. Please try again.');
    }
});

document.getElementById('balance-history').addEventListener('click', async () => {
    balanceHistoryDialog.showModal();
    await loadBalanceHistory();
});

document.getElementById('balance-history-close').addEventListener('click', () => balanceHistoryDialog.close());
balanceHistoryDialog.addEventListener('click', event => {
    if (event.target === balanceHistoryDialog) balanceHistoryDialog.close();
});

async function loadBalanceHistory() {
    const list = document.getElementById('balance-transactions-list');
    try {
        const response = await fetch('/api/customer/transactions', {
            headers: { 'X-Customer-Email': sessionStorage.getItem('eliteDemoEmail') }
        });
        const result = await response.json();
        if (response.ok && Array.isArray(result.transactions)) {
            list.innerHTML = result.transactions.map(tx => `
                <div style="padding: 12px; border-bottom: 1px solid var(--line);">
                    <strong>${tx.type.toUpperCase()}</strong>
                    <span style="float: right;">${tx.amount_cents >= 0 ? '+' : ''}R${(tx.amount_cents / 100).toFixed(2)}</span>
                    <br><small>${new Date(tx.created_at).toLocaleString()}</small>
                    ${tx.description ? `<br><small>${tx.description}</small>` : ''}
                </div>
            `).join('');
        } else {
            list.innerHTML = '<p style="padding: 20px; text-align: center;">No transactions yet</p>';
        }
    } catch (error) {
        list.innerHTML = '<p style="padding: 20px; text-align: center;">Failed to load transactions</p>';
    }
}

document.getElementById('balance-withdraw').addEventListener('click', () => {
    balanceWithdrawDialog.showModal();
});

document.getElementById('balance-withdraw-close').addEventListener('click', () => balanceWithdrawDialog.close());
balanceWithdrawDialog.addEventListener('click', event => {
    if (event.target === balanceWithdrawDialog) balanceWithdrawDialog.close();
});

balanceWithdrawForm.addEventListener('submit', async event => {
    event.preventDefault();
    const formData = new FormData(balanceWithdrawForm);
    const amountCents = Math.round(Number(formData.get('amount')) * 100);
    const bankAccount = formData.get('bankAccount').trim();
    if (amountCents < 1000) {
        showToast('Minimum withdrawal amount is R10');
        return;
    }
    try {
        const response = await fetch('/api/customer/withdraw', {
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json',
                'X-Customer-Email': sessionStorage.getItem('eliteDemoEmail')
            },
            body: JSON.stringify({ amountCents, bankAccount })
        });
        const result = await response.json();
        if (response.ok) {
            showToast('Withdrawal request submitted successfully!');
            balanceWithdrawDialog.close();
            balanceWithdrawForm.reset();
            fetchCustomerBalance();
        } else {
            showToast(result.error || 'Withdrawal failed');
        }
    } catch (error) {
        showToast('Withdrawal failed. Please try again.');
    }
});

function isoCalendarDate(year, month, day) {
    return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function renderDeliveryDateCalendar() {
    const year = deliveryCalendarMonth.getFullYear();
    const month = deliveryCalendarMonth.getMonth();
    const monthDate = new Date(Date.UTC(year, month, 1, 12));
    deliveryDateMonth.textContent = new Intl.DateTimeFormat('en-ZA', {
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC'
    }).format(monthDate);
    deliveryDateGrid.replaceChildren();

    for (const weekday of ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']) {
        const heading = document.createElement('span');
        heading.className = 'delivery-date-weekday';
        heading.textContent = weekday;
        deliveryDateGrid.append(heading);
    }

    const firstWeekdayOffset = (monthDate.getUTCDay() + 6) % 7;
    for (let blank = 0; blank < firstWeekdayOffset; blank += 1) {
        const spacer = document.createElement('span');
        spacer.setAttribute('aria-hidden', 'true');
        deliveryDateGrid.append(spacer);
    }

    const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    for (let day = 1; day <= daysInMonth; day += 1) {
        const value = isoCalendarDate(year, month, day);
        const date = new Date(`${value}T12:00:00.000Z`);
        const unavailableReason = window.EliteDeliveryDates.getUnavailableReason(value);
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'delivery-date-day';
        button.textContent = String(day);
        button.disabled = Boolean(unavailableReason);
        button.setAttribute('aria-pressed', String(deliveryDateInput.value === value));
        button.title = unavailableReason || 'Available for delivery';
        button.setAttribute('aria-label', `${new Intl.DateTimeFormat('en-ZA', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            year: 'numeric',
            timeZone: 'UTC'
        }).format(date)}${unavailableReason ? `, unavailable: ${unavailableReason}` : ''}`);
        if (deliveryDateInput.value === value) {
            button.classList.add('is-selected');
        }
        button.addEventListener('click', () => {
            deliveryDateInput.value = value;
            deliveryDateDisplay.value = new Intl.DateTimeFormat('en-ZA', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
                timeZone: 'UTC'
            }).format(date);
            deliveryDateDisplay.setCustomValidity('');
            deliveryDateCalendar.hidden = true;
            deliveryDateDisplay.setAttribute('aria-expanded', 'false');
            deliveryDateDisplay.focus();
        });
        deliveryDateGrid.append(button);
    }
}

function validateDeliveryDateSelection() {
    const reason = deliveryDateInput.value
        ? window.EliteDeliveryDates.getUnavailableReason(deliveryDateInput.value)
        : 'Choose a preferred delivery date.';
    deliveryDateDisplay.setCustomValidity(reason
        ? `Preferred delivery date unavailable: ${reason}`
        : '');
}

deliveryDateDisplay.addEventListener('click', () => {
    const opening = deliveryDateCalendar.hidden;
    deliveryDateCalendar.hidden = !opening;
    deliveryDateDisplay.setAttribute('aria-expanded', String(opening));
    if (!opening) return;

    const initialDate = deliveryDateInput.value
        ? new Date(`${deliveryDateInput.value}T12:00:00.000Z`)
        : new Date(`${window.EliteDeliveryDates.getMinimumDeliveryDate()}T12:00:00.000Z`);
    deliveryCalendarMonth = new Date(initialDate.getUTCFullYear(), initialDate.getUTCMonth(), 1);
    renderDeliveryDateCalendar();
});

document.getElementById('delivery-date-previous').addEventListener('click', () => {
    deliveryCalendarMonth.setMonth(deliveryCalendarMonth.getMonth() - 1);
    renderDeliveryDateCalendar();
});
document.getElementById('delivery-date-next').addEventListener('click', () => {
    deliveryCalendarMonth.setMonth(deliveryCalendarMonth.getMonth() + 1);
    renderDeliveryDateCalendar();
});
document.getElementById('account-date-of-birth').max = window.EliteDeliveryDates.getSouthAfricanDate();
document.getElementById('cart-checkout').addEventListener('click', () => {
    if (!cart.length) return;
    const email = sessionStorage.getItem('eliteDemoEmail');
    const role = sessionStorage.getItem('eliteDemoRole');
    if (role !== 'customer' || !email) {
        cartDialog.close();
        setAccountMode('sign-up');
        setAccountMenuOpen(true);
        document.getElementById('account-name').focus();
        showToast('Create a customer account before checkout');
        return;
    }
    renderCart();
    checkoutForm.elements.email.value = email;
    checkoutForm.elements.name.value = sessionStorage.getItem('eliteDemoName') || '';
    cartDialog.close();
    checkoutDialog.showModal();
});
checkoutDialog.querySelectorAll('[data-checkout-close]').forEach(button => button.addEventListener('click', () => checkoutDialog.close()));
checkoutDialog.addEventListener('click', event => {
    if (event.target === checkoutDialog) checkoutDialog.close();
});
checkoutDialog.addEventListener('close', () => {
    if (checkoutConfirmation.hidden) return;
    checkoutForm.reset();
    deliveryDateCalendar.hidden = true;
    deliveryDateDisplay.setAttribute('aria-expanded', 'false');
    deliveryDateDisplay.setCustomValidity('');
    checkoutForm.hidden = false;
    checkoutConfirmation.hidden = true;
    checkoutSubmitButton.disabled = false;
    checkoutSubmitButton.textContent = 'Continue to secure payment';
    fetchCustomerBalance();
    lucide.createIcons();
});

async function initializeDeliveryMap() {
    try {
        const response = await fetch('/api/delivery-map');
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Map availability could not be checked.');
        deliveryMapSection.hidden = false;
        if (!result.available || !result.accessToken) {
            deliveryMapStatus.textContent = 'Delivery map is unavailable until a Mapbox access token is configured on the shop server.';
            deliveryMapOpenButton.disabled = true;
            return;
        }
        deliveryMapAccessToken = result.accessToken;
        deliveryMapStatus.textContent = 'Open the map to choose your delivery location.';
    } catch (error) {
        deliveryMapSection.hidden = false;
        deliveryMapStatus.textContent = error.message || 'Delivery map availability could not be checked.';
        deliveryMapOpenButton.disabled = true;
    }
}

function createDeliveryMap() {
    if (deliveryMapInstance) {
        deliveryMapInstance.resize();
        return;
    }
    if (!window.mapboxgl) {
        throw new Error('Mapbox could not be loaded. Check your internet connection and try again.');
    }
    window.mapboxgl.accessToken = deliveryMapAccessToken;
    deliveryMapInstance = new window.mapboxgl.Map({
        container: deliveryMapCanvas,
        style: 'mapbox://styles/mapbox/streets-v12',
        center: [24, -29],
        zoom: 4.4,
        minZoom: 4,
        maxZoom: 19,
        maxBounds: [[16, -35.5], [33.5, -21.5]],
        cooperativeGestures: true
    });
    deliveryMapInstance.addControl(new window.mapboxgl.NavigationControl(), 'top-right');
    deliveryMapInstance.on('click', event => selectDeliveryMapLocation(event.lngLat));
    deliveryMapMarker = new window.mapboxgl.Marker({ color: '#35694d', draggable: true })
        .setLngLat([24, -29])
        .addTo(deliveryMapInstance);
    deliveryMapMarker.on('dragend', () => {
        selectDeliveryMapLocation(deliveryMapMarker.getLngLat());
    });
}

async function selectDeliveryMapLocation(location) {
    deliveryMapRequest?.abort();
    deliveryMapRequest = new AbortController();
    const longitude = Number(location.lng);
    const latitude = Number(location.lat);
    deliveryMapMarker.setLngLat([longitude, latitude]);
    deliveryMapStatus.textContent = 'Looking up the selected location…';
    try {
        const response = await fetch('/api/delivery-map', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ longitude, latitude }),
            signal: deliveryMapRequest.signal
        });
        if (!response.ok) {
            const result = await response.json().catch(() => ({}));
            throw new Error(result.error || 'The selected delivery location could not be identified.');
        }
        const result = await response.json();
        if (result.address) checkoutForm.elements.address.value = result.address;
        if (result.city) checkoutForm.elements.city.value = result.city;
        if (result.postalCode) checkoutForm.elements.postalCode.value = result.postalCode;
        deliveryMapStatus.textContent = result.placeName
            ? `Selected: ${result.placeName}. Confirm the address fields before checkout.`
            : 'Location selected. Confirm the address fields before checkout.';
    } catch (error) {
        if (error.name === 'AbortError') return;
        deliveryMapStatus.textContent = error.message || 'The delivery map could not be loaded.';
    }
}

deliveryMapOpenButton.addEventListener('click', () => {
    const opening = deliveryMapCanvas.hidden;
    deliveryMapCanvas.hidden = !opening;
    deliveryMapOpenButton.textContent = opening ? 'Hide map' : 'Choose location on map';
    if (!opening) return;
    try {
        createDeliveryMap();
        requestAnimationFrame(() => deliveryMapInstance.resize());
        deliveryMapStatus.textContent = 'Click the map or drag the pin to set your delivery location.';
    } catch (error) {
        deliveryMapCanvas.hidden = true;
        deliveryMapOpenButton.textContent = 'Choose location on map';
        deliveryMapStatus.textContent = error.message || 'Mapbox could not be opened.';
    }
});

function formatInvoiceAmount(value) {
    const amount = Number(value);
    return Number.isFinite(amount)
        ? `R${amount.toFixed(2)}`
        : 'R0.00';
}

function invoiceImageMarkup(item) {
    const image = typeof item.image === 'string'
        && (/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(item.image)
            || /^https:\/\/images\.unsplash\.com\/[A-Za-z0-9/?=&._%-]+$/i.test(item.image))
        ? item.image
        : '';
    return image
        ? `<img src="${escapeHtml(image)}" alt="${escapeHtml(item.name)}">`
        : '<div class="invoice-item-placeholder" aria-label="Product photo unavailable">Photo unavailable</div>';
}

function buildInvoiceMarkup(order) {
    const items = order.items.map(item => `
        <div class="invoice-line">
            ${invoiceImageMarkup(item)}
            <div class="invoice-line-description">
                <strong>${escapeHtml(item.name)}</strong>
                <span>${escapeHtml([item.size, item.color].filter(Boolean).join(' · '))} · Quantity: ${Number(item.quantity)}</span>
                <span>${formatInvoiceAmount(item.price)} each incl. VAT</span>
            </div>
            <strong>${formatInvoiceAmount(Number(item.price) * Number(item.quantity))}</strong>
        </div>`).join('');
    const itemsTotal = order.items.reduce((total, item) =>
        total + Number(item.price) * Number(item.quantity), 0);
    const issuedAt = order.createdAt && !Number.isNaN(Date.parse(order.createdAt))
        ? new Date(order.createdAt).toLocaleString('en-ZA')
        : 'Date unavailable';
    const paymentLabel = order.paymentMode === 'demo'
        ? 'Demo payment — no money charged'
        : 'Paid via PayFast';
    const shipping = Number(order.shippingFee) === 0
        ? '<strong class="invoice-free">Free</strong>'
        : `<strong>${formatInvoiceAmount(order.shippingFee)}</strong>`;
    return `
        <article class="invoice-paper">
            <header class="invoice-paper-heading">
                <div><p>ELITE SHOP</p><h3>Tax Invoice</h3></div>
                <div><span>Invoice number</span><strong>${escapeHtml(order.reference)}</strong><span>${escapeHtml(issuedAt)}</span></div>
            </header>
            <section class="invoice-customer">
                <div><span>Billed to</span><strong>${escapeHtml(order.customerName)}</strong><span>${escapeHtml(order.email)}</span><span>${escapeHtml(order.deliveryAddress)}</span></div>
                <div><span>Payment</span><strong>${escapeHtml(paymentLabel)}</strong><span>Requested delivery: ${escapeHtml(order.deliveryDate)}</span></div>
            </section>
            <section class="invoice-lines" aria-label="Purchased items">${items}</section>
            <section class="invoice-totals">
                <p><span>Items subtotal</span><strong>${formatInvoiceAmount(order.subtotal)}</strong></p>
                <p><span>Tax (15% of items)</span><strong>${formatInvoiceAmount(order.tax)}</strong></p>
                <p><span>Items Total (incl. VAT)</span><strong>${formatInvoiceAmount(itemsTotal)}</strong></p>
                <p><span>Shipping</span>${shipping}</p>
                <p class="invoice-grand-total"><span>Total</span><strong>${formatInvoiceAmount(order.total)}</strong></p>
            </section>
            <p class="invoice-note">The selected delivery date is a request and must be confirmed by the shop.${order.paymentMode === 'demo' ? ' This demo invoice is for testing only and is not proof of a real payment.' : ''}</p>
        </article>`;
}

function showInvoice(order) {
    activeInvoiceOrder = order;
    invoiceContent.innerHTML = buildInvoiceMarkup(order);
    invoiceDialog.showModal();
}

function buildInvoiceDocument(order) {
    const styles = `
        body{margin:0;padding:28px;background:#f4f3ef;color:#252a25;font:14px Arial,sans-serif}
        .invoice-paper{max-width:760px;margin:0 auto;padding:36px;background:#fff}
        .invoice-paper-heading,.invoice-customer,.invoice-line,.invoice-totals p{display:flex;justify-content:space-between;gap:16px}
        .invoice-paper-heading,.invoice-customer{padding-bottom:22px;border-bottom:1px solid #deded8}
        .invoice-paper-heading p,.invoice-paper-heading h3,.invoice-paper-heading span,.invoice-paper-heading strong,.invoice-customer span,.invoice-customer strong{display:block;margin:0 0 7px}
        .invoice-paper-heading h3{font-size:28px}.invoice-paper-heading p{color:#35694d;font-weight:bold;letter-spacing:.12em}
        .invoice-customer{padding-top:20px}.invoice-customer span,.invoice-paper-heading span,.invoice-line-description span{color:#727871;font-size:12px}
        .invoice-lines{padding:8px 0}.invoice-line{align-items:center;padding:12px 0;border-bottom:1px solid #e6e6e1}
        .invoice-line img,.invoice-item-placeholder{width:66px;height:66px;object-fit:cover;background:#f0f0ec}
        .invoice-item-placeholder{display:grid;place-items:center;font-size:9px;color:#727871}
        .invoice-line-description{display:grid;flex:1;gap:5px}
        .invoice-totals{width:min(320px,100%);margin:14px 0 0 auto}
        .invoice-totals p{margin:0;padding:7px 0}.invoice-grand-total{border-top:1px solid #deded8;font-size:17px;font-weight:bold}
        .invoice-free{color:#27834c}.invoice-note{margin-top:26px;color:#727871;font-size:11px}
        @media print{body{padding:0;background:#fff}.invoice-paper{max-width:none;padding:0}}
    `;
    return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Invoice ${escapeHtml(order.reference)}</title><style>${styles}</style></head><body>${buildInvoiceMarkup(order)}</body></html>`;
}

function downloadInvoice(order = activeInvoiceOrder) {
    if (!order) return;
    const file = new Blob([buildInvoiceDocument(order)], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ELITE-invoice-${order.reference}.html`;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function printInvoice(order = activeInvoiceOrder) {
    if (!order) return;
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
        showToast('Allow pop-ups to print the invoice.');
        return;
    }
    printWindow.document.open();
    printWindow.document.write(buildInvoiceDocument(order));
    printWindow.document.close();
    printWindow.addEventListener('load', () => {
        printWindow.focus();
        printWindow.print();
    }, { once: true });
}

function saveCompletedOrder(order) {
    const orders = loadOrders();
    if (!orders) return false;
    try {
        const updatedOrders = orders.filter(savedOrder => savedOrder.reference !== order.reference);
        localStorage.setItem(orderStorageKey, JSON.stringify([...updatedOrders, order]));
        return true;
    } catch (error) {
        console.error('Could not save the completed order to browser storage:', error.message);
        return false;
    }
}

function showOrderConfirmation(order) {
    document.getElementById('checkout-order-reference').textContent = order.reference;
    document.getElementById('checkout-delivery-date').textContent = order.deliveryDate;
    const paymentModeText = order.paymentMode === 'balance'
        ? 'Paid using your balance.'
        : order.paymentMode === 'demo'
            ? 'Demo checkout completed. No real payment was taken.'
            : 'Payment confirmed by PayFast.';
    document.getElementById('checkout-payment-status').textContent = paymentModeText;
    document.getElementById('checkout-email-status').textContent = order.paymentMode === 'demo'
        ? order.emailSent
            ? `Purchase confirmation and invoice emailed to ${order.email}.`
            : order.emailError || 'The purchase email and invoice could not be sent.'
        : '';
    const resendInvoiceButton = document.getElementById('checkout-email-invoice-again');
    resendInvoiceButton.hidden = order.paymentMode !== 'demo';
    resendInvoiceButton.disabled = false;
    resendInvoiceButton.textContent = 'Email invoice again';
    checkoutForm.hidden = true;
    checkoutConfirmation.hidden = false;
    checkoutDialog.showModal();
    lucide.createIcons();
    activeInvoiceOrder = order;
}

document.querySelectorAll('[data-invoice-close]').forEach(button =>
    button.addEventListener('click', () => invoiceDialog.close()));
invoiceDialog.addEventListener('click', event => {
    if (event.target === invoiceDialog) invoiceDialog.close();
});
document.getElementById('checkout-view-invoice').addEventListener('click', () => {
    if (activeInvoiceOrder) showInvoice(activeInvoiceOrder);
});
document.getElementById('checkout-download-invoice').addEventListener('click', () => downloadInvoice());
document.getElementById('checkout-print-invoice').addEventListener('click', () => printInvoice());
document.getElementById('invoice-download').addEventListener('click', () => downloadInvoice());
document.getElementById('invoice-print').addEventListener('click', () => printInvoice());
document.getElementById('checkout-email-invoice-again').addEventListener('click', async event => {
    if (!activeInvoiceOrder || activeInvoiceOrder.paymentMode !== 'demo') return;
    const button = event.currentTarget;
    button.disabled = true;
    button.textContent = 'Sending email...';
    try {
        const response = await fetch('/api/demo-checkout/email', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ reference: activeInvoiceOrder.reference })
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok || result.emailSent !== true) {
            throw new Error(result.error || 'The invoice email could not be sent.');
        }
        activeInvoiceOrder.emailSent = true;
        saveCompletedOrder(activeInvoiceOrder);
        document.getElementById('checkout-email-status').textContent =
            `Purchase confirmation and invoice emailed to ${activeInvoiceOrder.email}.`;
        showToast('Purchase confirmation and invoice emailed.');
    } catch (error) {
        document.getElementById('checkout-email-status').textContent =
            error.message || 'The purchase confirmation and invoice could not be emailed.';
        showToast(error.message || 'The invoice email could not be sent.');
    } finally {
        button.disabled = false;
        button.textContent = 'Email invoice again';
    }
});

checkoutForm.addEventListener('submit', async event => {
    event.preventDefault();
    validateDeliveryDateSelection();
    if (!checkoutForm.reportValidity() || !cart.length) return;
    if (cart.some(item => !Number.isSafeInteger(item.productId) || item.productId < 1)) {
        showToast('A product in your bag is not saved in shop inventory yet. Ask the shop administrator to add it with its price, options, and stock before checkout.');
        return;
    }
    const formData = new FormData(checkoutForm);
    const paymentMethod = formData.get('paymentMethod');
    checkoutSubmitButton.disabled = true;
    checkoutSubmitButton.textContent = paymentMethod === 'balance' ? 'Processing balance payment...' : 'Preparing secure checkout...';

    try {
        if (paymentMethod === 'balance') {
            // Balance payment flow
            const response = await fetch('/api/payfast/balance-payment', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name: String(formData.get('name')).trim(),
                    email: String(formData.get('email')).trim().toLowerCase(),
                    phone: sessionStorage.getItem('eliteDemoPhone') || '',
                    deliveryDate: String(formData.get('deliveryDate')),
                    deliveryAddress: [
                        String(formData.get('address')).trim(),
                        String(formData.get('city')).trim(),
                        String(formData.get('postalCode')).trim()
                    ].join(', '),
                    items: cart.map(item => ({
                        productId: item.productId,
                        name: item.name,
                        category: item.category,
                        quantity: item.quantity,
                        size: item.size,
                        color: item.color
                    }))
                })
            });
            const result = await response.json().catch(() => ({}));
            if (!response.ok) {
                throw new Error(result.error || 'Balance payment could not be processed.');
            }
            showCheckoutConfirmation(result.order);
            saveCompletedOrder(result.order);
            cart = [];
            saveCart();
            renderCart();
            updateCartCount();
            return;
        }

        // Card payment flow (PayFast)
        const response = await fetch('/api/payfast/create', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                name: String(formData.get('name')).trim(),
                email: String(formData.get('email')).trim().toLowerCase(),
                phone: sessionStorage.getItem('eliteDemoPhone') || '',
                deliveryDate: String(formData.get('deliveryDate')),
                deliveryAddress: [
                    String(formData.get('address')).trim(),
                    String(formData.get('city')).trim(),
                    String(formData.get('postalCode')).trim()
                ].join(', '),
                items: cart.map(item => ({
                    productId: item.productId,
                    name: item.name,
                    category: item.category,
                    quantity: item.quantity,
                    size: item.size,
                    color: item.color
                }))
            })
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok) {
            throw new Error(result.error || 'Secure payment checkout could not be started.');
        }

        const paymentForm = document.createElement('form');
        paymentForm.method = 'POST';
        paymentForm.action = result.paymentUrl;
        paymentForm.hidden = true;
        for (const [name, value] of Object.entries(result.fields)) {
            const input = document.createElement('input');
            input.type = 'hidden';
            input.name = name;
            input.value = String(value);
            paymentForm.append(input);
        }
        document.body.append(paymentForm);
        paymentForm.submit();
    } catch (error) {
        showToast(error instanceof TypeError
            ? 'Could not connect to the shop server. Your cart has been kept.'
            : error.message || 'Secure payment checkout could not be started.');
        checkoutSubmitButton.disabled = false;
        checkoutSubmitButton.textContent = 'Continue to secure payment';
    }
});
initializeDeliveryMap();
document.getElementById('cart-items').addEventListener('click', event => {
    const action = event.target.closest('[data-cart-action]');
    if (!action) return;
    const index = Number(action.dataset.cartIndex);
    const item = cart[index];
    if (!item) return;
    const nextCart = [...cart];
    if (action.dataset.cartAction === 'remove' || (action.dataset.cartAction === 'decrease' && item.quantity === 1)) {
        nextCart.splice(index, 1);
    } else if (action.dataset.cartAction === 'decrease') {
        nextCart[index] = { ...item, quantity: item.quantity - 1 };
    } else if (action.dataset.cartAction === 'increase') {
        const product = products.find(current => current.name === item.name && current.category === item.category);
        const productQuantity = cart.filter(current => current.name === item.name && current.category === item.category)
            .reduce((total, current) => total + current.quantity, 0);
        if (product && product.stock !== null && productQuantity >= product.stock) {
            showToast('This item has reached its available stock');
            return;
        }
        nextCart[index] = { ...item, quantity: item.quantity + 1 };
    }
    saveCart(nextCart);
});
const accountButton = document.getElementById('account-button');
const accountDropdown = document.getElementById('account-dropdown');
const accountMenuHeading = accountDropdown.querySelector('.account-menu-heading');
const accountUser = document.getElementById('account-user');
const accountBalance = document.getElementById('account-balance');
const balanceDropdown = document.getElementById('balance-dropdown');
const accountSignIn = document.getElementById('account-sign-in');
const accountSignOut = document.getElementById('account-sign-out');
const adminDashboardLink = document.getElementById('admin-dashboard-link');
const addCategoryLink = document.getElementById('add-category-link');
const customerAccountLink = document.getElementById('customer-account-link');
const customerOrdersLink = document.getElementById('customer-orders-link');
const accountSignUp = document.getElementById('account-sign-up');
const accountEmailVerification = document.getElementById('account-email-verification');
const showSignIn = document.getElementById('show-sign-in');
const showSignUp = document.getElementById('show-sign-up');
const accountRecoveryForm = document.getElementById('account-password-recovery');
const accountPasswordResetForm = document.getElementById('account-password-reset');
const demoAdminEmail = 'tshwarelo3@eliteshop.com';
const accountPasswordInput = document.getElementById('account-sign-up-password');
const accountConfirmPasswordInput = document.getElementById('account-confirm-password');
const newPasswordInput = document.getElementById('account-new-password');
const newPasswordConfirmInput = document.getElementById('account-new-password-confirm');
const urlResetToken = new URLSearchParams(window.location.search).get('password-reset') || '';
let recoveryToken = urlResetToken || sessionStorage.getItem('elitePasswordResetToken') || '';

if (urlResetToken) {
    sessionStorage.setItem('elitePasswordResetToken', urlResetToken);
    window.history.replaceState(null, '', `${window.location.pathname}${window.location.hash}`);
}

const pendingEmailVerification = sessionStorage.getItem('eliteEmailVerificationAddress') || '';
let accountMode = recoveryToken
    ? 'reset-password'
    : pendingEmailVerification ? 'verify-email' : 'sign-in';
document.getElementById('account-verification-email').value = pendingEmailVerification;

function validateSignupPasswords() {
    accountConfirmPasswordInput.setCustomValidity(
        accountConfirmPasswordInput.value === accountPasswordInput.value
            ? ''
            : 'Passwords do not match.'
    );
}

accountPasswordInput.addEventListener('input', validateSignupPasswords);
accountConfirmPasswordInput.addEventListener('input', validateSignupPasswords);

function validateResetPasswords() {
    if (newPasswordInput.value.length < 8) {
        newPasswordInput.setCustomValidity('Password must be at least 8 characters long.');
    } else {
        newPasswordInput.setCustomValidity('');
    }

    newPasswordConfirmInput.setCustomValidity(
        newPasswordConfirmInput.value === newPasswordInput.value
            ? ''
            : 'Passwords do not match.'
    );
}

newPasswordInput.addEventListener('input', validateResetPasswords);
newPasswordConfirmInput.addEventListener('input', validateResetPasswords);

function setAccountMode(mode) {
    accountMode = mode;
    renderAccountMenu();

    if (mode === 'recovery') {
        setTimeout(() => document.getElementById('account-recovery-email')?.focus(), 50);
    } else if (mode === 'reset-password') {
        setTimeout(() => document.getElementById('account-new-password')?.focus(), 50);
    } else if (mode === 'sign-up') {
        setTimeout(() => document.getElementById('account-name')?.focus(), 50);
    } else if (mode === 'verify-email') {
        setTimeout(() => document.getElementById('account-verification-code')?.focus(), 50);
    } else if (mode === 'sign-in') {
        setTimeout(() => document.getElementById('account-email')?.focus(), 50);
    }
}

function setAccountMenuOpen(isOpen) {
    accountButton.setAttribute('aria-expanded', String(isOpen));
    accountDropdown.hidden = !isOpen;
}

function renderAccountMenu() {
    const email = sessionStorage.getItem('eliteDemoEmail');
    const role = sessionStorage.getItem('eliteDemoRole');
    const isSignedIn = Boolean(email && (role === 'admin' || role === 'customer'));
    const isAdmin = isSignedIn && role === 'admin';

    if (isAdmin) {
        accountMenuHeading.textContent = 'Admin Menu';
    } else if (isSignedIn) {
        accountMenuHeading.textContent = 'Customer Menu';
    } else if (accountMode === 'recovery') {
        accountMenuHeading.textContent = 'Reset Password';
    } else if (accountMode === 'reset-password') {
        accountMenuHeading.textContent = 'New Password';
    } else if (accountMode === 'sign-up') {
        accountMenuHeading.textContent = 'Create Account';
    } else if (accountMode === 'verify-email') {
        accountMenuHeading.textContent = 'Verify Email';
    } else {
        accountMenuHeading.textContent = 'Customer Menu';
    }

    accountDropdown.setAttribute('aria-label', accountMenuHeading.textContent);
    accountUser.hidden = !isSignedIn;
    accountUser.textContent = isSignedIn ? email : '';
    accountBalance.hidden = false;
    accountSignUp.hidden = isSignedIn || accountMode !== 'sign-up';
    accountSignIn.hidden = isSignedIn || accountMode !== 'sign-in';
    accountEmailVerification.hidden = isSignedIn || accountMode !== 'verify-email';
    accountRecoveryForm.hidden = isSignedIn || accountMode !== 'recovery';
    accountPasswordResetForm.hidden = isSignedIn || accountMode !== 'reset-password';
    accountSignOut.hidden = !isSignedIn;
    adminDashboardLink.hidden = !isAdmin;
    addCategoryLink.hidden = !isAdmin;
    customerAccountLink.hidden = !isSignedIn || isAdmin;
    customerOrdersLink.hidden = !isSignedIn || isAdmin;
    accountButton.setAttribute('aria-label', isSignedIn ? `${accountMenuHeading.textContent}: ${email}` : 'Manage account');
}

accountButton.addEventListener('click', () => {
    if (!accountDropdown.hidden) {
        setAccountMenuOpen(false);
        return;
    }
    if (recoveryToken) {
        setAccountMode('reset-password');
    } else if (!sessionStorage.getItem('eliteDemoEmail')
        && accountMode !== 'recovery'
        && accountMode !== 'sign-up'
        && accountMode !== 'verify-email') {
        setAccountMode('sign-in');
    }
    setAccountMenuOpen(true);
});

accountBalance.addEventListener('click', (e) => {
    e.preventDefault();
    balanceDropdown.hidden = !balanceDropdown.hidden;
    accountBalance.setAttribute('aria-expanded', !balanceDropdown.hidden);
});

document.addEventListener('click', (e) => {
    if (!e.target.closest('.balance-menu')) {
        balanceDropdown.hidden = true;
        accountBalance.setAttribute('aria-expanded', 'false');
    }
});

showSignIn.addEventListener('click', () => setAccountMode('sign-in'));
showSignUp.addEventListener('click', () => setAccountMode('sign-up'));
document.getElementById('verification-back-to-sign-in').addEventListener('click', () => setAccountMode('sign-in'));
document.getElementById('show-password-recovery').addEventListener('click', () => {
    const signInEmail = document.getElementById('account-email')?.value.trim();
    const recoveryEmail = document.getElementById('account-recovery-email');
    if (signInEmail && recoveryEmail) {
        recoveryEmail.value = signInEmail;
    }
    setAccountMode('recovery');
});
document.getElementById('recovery-back-to-sign-in').addEventListener('click', () => setAccountMode('sign-in'));
document.getElementById('reset-back-to-sign-in').addEventListener('click', () => {
    sessionStorage.removeItem('elitePasswordResetToken');
    recoveryToken = '';
    setAccountMode('sign-in');
});

accountRecoveryForm.addEventListener('submit', event => {
    event.preventDefault();
    if (!accountRecoveryForm.reportValidity()) return;
    const submitButton = accountRecoveryForm.querySelector('[type="submit"]');
    submitButton.disabled = true;
    submitButton.textContent = 'Sending recovery link...';
    fetch('/api/password-reset/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: String(new FormData(accountRecoveryForm).get('email')).trim() })
    }).then(async response => {
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.error || 'Could not request password recovery.');
        accountRecoveryForm.reset();
        setAccountMode('sign-in');
        showToast(result.message || 'If an account exists for that email, recovery instructions will be sent.');
    }).catch(error => {
        showToast(error instanceof TypeError
            ? 'Could not reach the server. Check that the shop server is running and try again.'
            : error.message || 'Could not request password recovery.');
    }).finally(() => {
        submitButton.disabled = false;
        submitButton.textContent = 'Send recovery link';
    });
});

accountPasswordResetForm.addEventListener('submit', event => {
    event.preventDefault();
    validateResetPasswords();
    if (!recoveryToken) {
        setAccountMode('recovery');
        showToast('Open the password recovery link from your email to continue.');
        return;
    }
    if (!accountPasswordResetForm.reportValidity()) return;
    const submitButton = accountPasswordResetForm.querySelector('[type="submit"]');
    submitButton.disabled = true;
    submitButton.textContent = 'Resetting password...';
    fetch('/api/password-reset/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: recoveryToken, password: newPasswordInput.value })
    }).then(async response => {
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.error || 'Could not reset the password.');
        sessionStorage.removeItem('elitePasswordResetToken');
        recoveryToken = '';
        accountPasswordResetForm.reset();
        setAccountMode('sign-in');
        showToast(result.message || 'Your password has been reset. You can now sign in.');
        document.getElementById('account-password')?.focus();
    }).catch(error => {
        showToast(error instanceof TypeError
            ? 'Could not reach the server. Check that the shop server is running and try again.'
            : error.message || 'Could not reset the password.');
    }).finally(() => {
        submitButton.disabled = false;
        submitButton.textContent = 'Reset password';
    });
});

accountEmailVerification.addEventListener('submit', event => {
    event.preventDefault();
    if (!accountEmailVerification.reportValidity()) return;
    const formData = new FormData(accountEmailVerification);
    const email = String(formData.get('email')).trim().toLowerCase();
    const code = String(formData.get('code')).trim();
    const submitButton = accountEmailVerification.querySelector('[type="submit"]');
    submitButton.disabled = true;
    submitButton.textContent = 'Verifying email...';

    fetch('/api/register/verify-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code })
    }).then(async response => {
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.error || 'Could not verify your email.');
        return result;
    }).then(result => {
        const user = result.user;
        sessionStorage.removeItem('eliteEmailVerificationAddress');
        sessionStorage.setItem('eliteDemoEmail', user.email);
        sessionStorage.setItem('eliteDemoName', user.name);
        sessionStorage.setItem('eliteDemoPhone', user.phone);
        sessionStorage.setItem('eliteDemoDateOfBirth', user.dateOfBirth);
        sessionStorage.setItem('eliteDemoRole', 'customer');
        if (result.chatToken) sessionStorage.setItem('eliteChatToken', result.chatToken);
        else sessionStorage.removeItem('eliteChatToken');
        pingCustomerHeartbeat();
        accountEmailVerification.reset();
        renderAccountMenu();
        setAccountMenuOpen(false);
        showToast(result.emailSent
            ? `Email verified. Your ELITE account registration email was sent to ${user.email}.`
            : `Email verified, but the account registration email could not be sent. Please contact the shop.`);
        if (cart.length) cartDialog.showModal();
    }).catch(error => {
        showToast(error instanceof TypeError
            ? 'Could not reach the server. Check that the shop server is running and try again.'
            : error.message || 'Could not verify your email.');
    }).finally(() => {
        submitButton.disabled = false;
        submitButton.textContent = 'Verify email';
    });
});

document.getElementById('resend-verification-code').addEventListener('click', event => {
    const emailInput = document.getElementById('account-verification-email');
    if (!emailInput.reportValidity()) return;
    const button = event.currentTarget;
    button.disabled = true;
    fetch('/api/register/resend-verification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emailInput.value.trim().toLowerCase() })
    }).then(async response => {
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.error || 'Could not resend the verification code.');
        showToast(result.message || 'A new verification code has been requested.');
    }).catch(error => {
        showToast(error instanceof TypeError
            ? 'Could not reach the server. Check that the shop server is running and try again.'
            : error.message || 'Could not resend the verification code.');
    }).finally(() => {
        button.disabled = false;
    });
});

accountSignUp.addEventListener('submit', event => {
    event.preventDefault();
    validateSignupPasswords();
    if (!accountSignUp.reportValidity()) return;
    const formData = new FormData(accountSignUp);
    const name = String(formData.get('name')).trim();
    const email = String(formData.get('email')).trim().toLowerCase();
    const phone = String(formData.get('phone')).trim();
    const dateOfBirth = String(formData.get('dateOfBirth'));
    if (email === demoAdminEmail) {
        showToast('That email is reserved for the shop administrator');
        return;
    }
    const submitButton = accountSignUp.querySelector('[type="submit"]');
    submitButton.disabled = true;
    submitButton.textContent = 'Creating account...';
    fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            name,
            email,
            phone,
            dateOfBirth,
            password: String(formData.get('password'))
        })
    }).then(async response => {
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.error || 'Could not create your account.');
        return result;
    }).then(result => {
        sessionStorage.setItem('eliteEmailVerificationAddress', email);
        document.getElementById('account-verification-email').value = email;
        setAccountMode('verify-email');
        accountSignUp.reset();
        showToast(result.emailSent
            ? `We sent a verification code to ${email}. Enter it to finish creating your account.`
            : `Your account is pending verification. We could not send the code; check email settings and try again in one minute.`);
    }).catch(error => {
        showToast(error instanceof TypeError
            ? 'Could not reach the server. Check that the shop server is running and try again.'
            : error.message || 'Could not create your account. Please try again.');
    }).finally(() => {
        submitButton.disabled = false;
        submitButton.textContent = 'Create account';
    });
});

accountSignIn.addEventListener('submit', event => {
    event.preventDefault();
    event.stopPropagation();
    const formData = new FormData(accountSignIn);
    const email = String(formData.get('email')).trim().toLowerCase();
    const password = String(formData.get('password'));
    if (email === demoAdminEmail) {
        sessionStorage.setItem('eliteDemoEmail', email);
        sessionStorage.setItem('eliteDemoRole', 'admin');
        renderAccountMenu();
        setAccountMenuOpen(false);
        accountSignIn.reset();
        window.location.href = 'admin.html';
        return;
    }

    const submitButton = accountSignIn.querySelector('[type="submit"]');
    submitButton.disabled = true;
    fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
    }).then(async response => {
        const result = await response.json().catch(() => ({}));
        if (!response.ok) {
            const error = new Error(result.error || 'Could not sign in.');
            error.emailVerificationRequired = result.emailVerificationRequired;
            throw error;
        }
        return result;
    }).then(({ user, chatToken }) => {
        sessionStorage.setItem('eliteDemoEmail', user.email);
        sessionStorage.setItem('eliteDemoName', user.name);
        sessionStorage.setItem('eliteDemoPhone', user.phone);
        sessionStorage.setItem('eliteDemoDateOfBirth', user.dateOfBirth);
        sessionStorage.setItem('eliteDemoRole', 'customer');
        sessionStorage.setItem('eliteChatToken', chatToken);
        pingCustomerHeartbeat();
        renderAccountMenu();
        setAccountMenuOpen(false);
        accountSignIn.reset();
        showToast(`Welcome back, ${user.name}.`);
    }).catch(error => {
        if (error.emailVerificationRequired) {
            document.getElementById('account-verification-email').value = email;
            setAccountMode('verify-email');
            showToast(error.message);
            return;
        }
        showToast(error instanceof TypeError
            ? 'Could not reach the server. Check that the shop server is running and try again.'
            : error.message || 'Could not sign in. Please try again.');
    }).finally(() => {
        submitButton.disabled = false;
    });
});

accountSignOut.addEventListener('click', () => {
    sessionStorage.removeItem('eliteDemoEmail');
    sessionStorage.removeItem('eliteChatToken');
    sessionStorage.removeItem('eliteDemoName');
    sessionStorage.removeItem('eliteDemoPhone');
    sessionStorage.removeItem('eliteDemoDateOfBirth');
    sessionStorage.removeItem('eliteDemoRole');
    renderAccountMenu();
    setAccountMode('sign-in');
    setAccountMenuOpen(false);
    showToast('You have signed out');
});

function pingCustomerHeartbeat() {
    const currentRole = sessionStorage.getItem('eliteDemoRole');
    const currentEmail = sessionStorage.getItem('eliteDemoEmail');
    const chatToken = sessionStorage.getItem('eliteChatToken');
    if (currentRole !== 'customer' || !currentEmail) return;
    fetch('/api/customer/heartbeat', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            ...(chatToken ? { 'X-Customer-Chat-Token': chatToken } : {})
        },
        body: JSON.stringify({ email: currentEmail })
    }).catch(() => {});
}

pingCustomerHeartbeat();
window.setInterval(pingCustomerHeartbeat, 30000);
document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') pingCustomerHeartbeat();
});

document.addEventListener('click', event => {
    if (!event.target.closest('.account-menu') && !event.target.closest('.account-dropdown')) setAccountMenuOpen(false);
    if (!event.target.closest('.nav-category-menu')) {
        categoriesButton.setAttribute('aria-expanded', 'false');
        categoryDropdown.hidden = true;
    }
});

document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !accountDropdown.hidden) {
        setAccountMenuOpen(false);
        accountButton.focus();
    }
    if (event.key === 'Escape' && !categoryDropdown.hidden) {
        categoriesButton.setAttribute('aria-expanded', 'false');
        categoryDropdown.hidden = true;
        categoriesButton.focus();
    }
});

window.addEventListener('storage', event => {
    if (event.key === window.EliteCatalog.storageKey) {
        products = window.EliteCatalog.getProducts();
        loadDatabaseProducts();
        renderCategoryControls();
        renderProducts();
    } else if (event.key === cartStorageKey) {
        cart = loadCart();
        renderCart();
    } else if (event.key === wishlistStorageKey) {
        wishlist = loadWishlist();
        renderWishlist();
        renderProducts();
    } else if (event.key === window.EliteCatalog.categoryStorageKey) {
        renderCategoryControls();
    } else if (event.key === 'eliteShopDatabaseProductsUpdated') {
        loadDatabaseProducts();
    }
});

renderAccountMenu();
if (recoveryToken) {
    setAccountMode('reset-password');
    setAccountMenuOpen(true);
}
renderCategoryControls();
loadDatabaseProducts();

async function handlePayFastReturn() {
    const params = new URLSearchParams(window.location.search);
    const paymentResult = params.get('payment');
    const reference = params.get('reference');
    if (!paymentResult || !reference) return;
    window.history.replaceState(null, '', `${window.location.pathname}${window.location.hash}`);

    if (paymentResult === 'cancelled') {
        showToast('Payment was cancelled. Your cart is still available.');
        return;
    }
    if (paymentResult !== 'return') return;

    for (let attempt = 0; attempt < 8; attempt++) {
        try {
            const response = await fetch(`/api/payfast/status?reference=${encodeURIComponent(reference)}`);
            const result = await response.json().catch(() => ({}));
            if (!response.ok) throw new Error(result.error || 'Could not check payment status.');

            if (result.status === 'paid') {
                const order = result.order;
                if (!saveCompletedOrder(order)) {
                    showToast('Payment received, but this browser could not save the local order history.');
                } else {
                    saveCart([]);
                }
                showOrderConfirmation(order);
                showToast(order.paymentMode === 'demo'
                    ? `Demo checkout completed for order ${reference}.`
                    : `PayFast confirmed payment for order ${reference}.`);
                return;
            }
            if (result.status === 'failed') {
                showToast('PayFast did not complete the payment. Your cart is still available.');
                return;
            }
        } catch (error) {
            showToast(error.message || 'Could not confirm payment status. Please contact the shop with your order reference.');
            return;
        }
        await new Promise(resolve => setTimeout(resolve, 1500));
    }

    showToast(`Payment for ${reference} is still being confirmed. Check again shortly before placing another order.`);
}

handlePayFastReturn();

document.getElementById('signup-form').addEventListener('submit', event => {
    event.preventDefault();
    showToast('You’re on the list. Look out for a note from us!');
    event.currentTarget.reset();
});

const chatLauncher = document.getElementById('chat-launcher');
const chatUnread = document.getElementById('chat-unread');
const chatPanel = document.getElementById('chat-panel');
const chatMessages = document.getElementById('chat-messages');
const chatForm = document.getElementById('chat-form');
const chatInput = document.getElementById('chat-input');
const chatEmojiToggle = document.getElementById('chat-emoji-toggle');
const chatEmojiMenu = document.getElementById('chat-emoji-menu');
const chatTranslateToggle = document.getElementById('chat-translate-toggle');
const chatTranslateMenu = document.getElementById('chat-translate-menu');
const chatAttachmentInput = document.getElementById('chat-attachment-input');
const chatAttachmentQueue = document.getElementById('chat-attachment-queue');
const chatAttachments = [];
let customerChatPoll = null;
const chatAttachmentLimit = 3;
const chatAttachmentMaxBytes = 4 * 1024 * 1024;
const chatAttachmentTotalMaxBytes = 8 * 1024 * 1024;

const chatEmojiGroups = [
    {
        label: 'Faces',
        emojis: [
            ['😀', 'Grinning face'], ['😃', 'Grinning face with big eyes'], ['😄', 'Smiling face with smiling eyes'],
            ['😁', 'Beaming face'], ['😆', 'Grinning squinting face'], ['😅', 'Grinning face with sweat'],
            ['🤣', 'Rolling on the floor laughing'], ['😂', 'Face with tears of joy'], ['🙂', 'Slightly smiling face'],
            ['🙃', 'Upside-down face'], ['😉', 'Winking face'], ['😊', 'Smiling face'],
            ['😇', 'Smiling face with halo'], ['🥰', 'Smiling face with hearts'], ['😍', 'Heart eyes'],
            ['🤩', 'Star-struck'], ['😘', 'Face blowing a kiss'], ['😋', 'Face savoring food'],
            ['😛', 'Face with tongue'], ['🤔', 'Thinking face'], ['🤗', 'Hugging face'],
            ['🤭', 'Face with hand over mouth'], ['😎', 'Smiling face with sunglasses'], ['🥳', 'Partying face'],
            ['😭', 'Loudly crying face'], ['😴', 'Sleeping face'], ['🤯', 'Exploding head'],
            ['😮', 'Face with open mouth'], ['😬', 'Grimacing face'], ['🫶', 'Heart hands']
        ]
    },
    {
        label: 'Hearts & feelings',
        emojis: [
            ['❤️', 'Red heart'], ['🧡', 'Orange heart'], ['💛', 'Yellow heart'],
            ['💚', 'Green heart'], ['💙', 'Blue heart'], ['💜', 'Purple heart'],
            ['🖤', 'Black heart'], ['🤍', 'White heart'], ['💖', 'Sparkling heart'],
            ['💗', 'Growing heart'], ['💓', 'Beating heart'], ['💞', 'Revolving hearts'],
            ['💕', 'Two hearts'], ['💌', 'Love letter'], ['💝', 'Heart with ribbon'],
            ['💘', 'Heart with arrow'], ['💔', 'Broken heart'], ['✨', 'Sparkles']
        ]
    },
    {
        label: 'Hands & gestures',
        emojis: [
            ['👋', 'Waving hand'], ['🤚', 'Raised back of hand'], ['🖐️', 'Hand with fingers splayed'],
            ['✋', 'Raised hand'], ['🖖', 'Vulcan salute'], ['👌', 'OK hand'],
            ['🤌', 'Pinched fingers'], ['🤏', 'Pinching hand'], ['✌️', 'Victory hand'],
            ['🤞', 'Crossed fingers'], ['🤟', 'Love-you gesture'], ['🤘', 'Sign of the horns'],
            ['🤙', 'Call me hand'], ['👈', 'Backhand pointing left'], ['👉', 'Backhand pointing right'],
            ['👆', 'Backhand pointing up'], ['👇', 'Backhand pointing down'], ['☝️', 'Index pointing up'],
            ['👍', 'Thumbs up'], ['👎', 'Thumbs down'], ['👏', 'Clapping hands'],
            ['🙌', 'Raising hands'], ['🙏', 'Folded hands'], ['💪', 'Flexed biceps']
        ]
    },
    {
        label: 'Shopping & objects',
        emojis: [
            ['🛍️', 'Shopping bags'], ['🛒', 'Shopping cart'], ['🎁', 'Wrapped gift'],
            ['👗', 'Dress'], ['👚', 'Clothing'], ['👕', 'T-shirt'],
            ['👖', 'Jeans'], ['👟', 'Running shoe'], ['👜', 'Handbag'],
            ['👛', 'Purse'], ['🎒', 'Backpack'], ['💍', 'Ring'],
            ['⌚', 'Watch'], ['🏺', 'Amphora'], ['🕯️', 'Candle'],
            ['☕', 'Hot beverage'], ['🏠', 'House'], ['🪴', 'Potted plant'],
            ['🛋️', 'Couch and lamp'], ['🧸', 'Teddy bear'], ['📦', 'Package'],
            ['🏷️', 'Label'], ['💐', 'Bouquet'], ['🌹', 'Rose']
        ]
    },
    {
        label: 'Celebration & nature',
        emojis: [
            ['🎉', 'Party popper'], ['🎊', 'Confetti ball'], ['🎈', 'Balloon'],
            ['🎂', 'Birthday cake'], ['🥂', 'Clinking glasses'], ['🍾', 'Bottle with popping cork'],
            ['🌟', 'Glowing star'], ['⭐', 'Star'], ['🌈', 'Rainbow'],
            ['☀️', 'Sun'], ['🌸', 'Cherry blossom'], ['🌷', 'Tulip'],
            ['🌻', 'Sunflower'], ['🍀', 'Four-leaf clover'], ['🦋', 'Butterfly'],
            ['🐶', 'Dog face'], ['🐱', 'Cat face'], ['🐻', 'Bear face']
        ]
    }
];

for (const group of chatEmojiGroups) {
    const section = document.createElement('div');
    section.className = 'chat-emoji-category';
    const heading = document.createElement('strong');
    heading.textContent = group.label;
    section.append(heading);
    for (const [emoji, label] of group.emojis) {
        const button = document.createElement('button');
        button.type = 'button';
        button.setAttribute('aria-label', label);
        button.title = label;
        button.textContent = emoji;
        section.append(button);
    }
    chatEmojiMenu.append(section);
}

chatEmojiToggle.addEventListener('click', () => {
    const opening = chatEmojiMenu.hidden;
    chatEmojiMenu.hidden = !opening;
    chatEmojiToggle.setAttribute('aria-expanded', String(opening));
    if (opening) chatEmojiMenu.querySelector('button')?.focus();
});

chatEmojiMenu.addEventListener('click', event => {
    const emojiButton = event.target.closest('button');
    if (!emojiButton) return;
    const emoji = emojiButton.textContent;
    const start = chatInput.selectionStart ?? chatInput.value.length;
    const end = chatInput.selectionEnd ?? start;
    const nextValue = `${chatInput.value.slice(0, start)}${emoji}${chatInput.value.slice(end)}`;
    if (nextValue.length > Number(chatInput.maxLength)) {
        showToast('Your message has reached the 300 character limit.');
        chatInput.focus();
        return;
    }
    chatInput.value = nextValue;
    const caret = start + emoji.length;
    chatInput.focus();
    chatInput.setSelectionRange(caret, caret);
    chatEmojiMenu.hidden = true;
    chatEmojiToggle.setAttribute('aria-expanded', 'false');
});

document.addEventListener('click', event => {
    if (!event.target.closest('.chat-emoji-picker')) {
        chatEmojiMenu.hidden = true;
        chatEmojiToggle.setAttribute('aria-expanded', 'false');
    }
    if (chatTranslateMenu && !event.target.closest('.chat-translate-picker')) {
        chatTranslateMenu.hidden = true;
        chatTranslateToggle?.setAttribute('aria-expanded', 'false');
    }
});

chatEmojiMenu.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    event.stopPropagation();
    chatEmojiMenu.hidden = true;
    chatEmojiToggle.setAttribute('aria-expanded', 'false');
    chatEmojiToggle.focus();
});

if (chatTranslateToggle && chatTranslateMenu) {
    chatTranslateToggle.addEventListener('click', () => {
        const opening = chatTranslateMenu.hidden;
        chatTranslateMenu.hidden = !opening;
        chatTranslateToggle.setAttribute('aria-expanded', String(opening));
        if (opening) {
            chatEmojiMenu.hidden = true;
            chatEmojiToggle.setAttribute('aria-expanded', 'false');
            chatTranslateMenu.querySelector('button')?.focus();
        }
    });

    chatTranslateMenu.addEventListener('click', async event => {
        const langButton = event.target.closest('button');
        if (!langButton) return;
        const targetLang = langButton.dataset.lang;
        chatTranslateMenu.hidden = true;
        chatTranslateToggle.setAttribute('aria-expanded', 'false');

        const currentText = chatInput.value.trim();
        if (!currentText) {
            chatInput.value = `Translate to ${targetLang}: `;
            chatInput.focus();
            return;
        }

        const originalText = chatInput.value;
        chatInput.disabled = true;
        chatTranslateToggle.textContent = '⏳';
        try {
            const response = await fetch('/api/translate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    text: currentText,
                    targetLanguage: targetLang
                })
            });
            const data = await response.json();
            if (!response.ok) throw new Error(data.error || 'Translation failed.');
            chatInput.value = data.translatedText;
            showToast(`Translated to ${targetLang}`);
        } catch (error) {
            chatInput.value = originalText;
            showToast(error.message || 'Translation unavailable.');
        } finally {
            chatInput.disabled = false;
            chatTranslateToggle.textContent = '🌐';
            chatInput.focus();
        }
    });

    chatTranslateMenu.addEventListener('keydown', event => {
        if (event.key !== 'Escape') return;
        event.stopPropagation();
        chatTranslateMenu.hidden = true;
        chatTranslateToggle.setAttribute('aria-expanded', 'false');
        chatTranslateToggle.focus();
    });
}
let waitingForOrderReference = false;

function formatChatWeatherDate(dateString) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateString || '')) return '';
    return new Intl.DateTimeFormat('en-ZA', {
        timeZone: 'Africa/Johannesburg',
        weekday: 'short',
        day: 'numeric',
        month: 'short'
    }).format(new Date(`${dateString}T12:00:00.000Z`));
}

function addChatMessage(text, sender, productIndices = [], attachments = [], weather = null) {
    const message = document.createElement('p');
    message.className = `chat-message ${sender}-message`;
    message.textContent = text;
    chatMessages.append(message);
    if (attachments.length) {
        const attachmentList = document.createElement('div');
        attachmentList.className = 'chat-message user-message chat-attachment-thumbnails';
        for (const attachment of attachments) {
            const extension = attachment.name.split('.').pop().toLowerCase();
            const imageType = attachment.type || ({
                jpg: 'image/jpeg',
                jpeg: 'image/jpeg',
                png: 'image/png',
                gif: 'image/gif',
                webp: 'image/webp'
            })[extension] || '';
            if (imageType.startsWith('image/')) {
                const image = document.createElement('img');
                image.src = `data:${imageType};base64,${attachment.data}`;
                image.alt = attachment.name;
                attachmentList.append(image);
            } else {
                const label = document.createElement('span');
                label.textContent = attachment.name;
                attachmentList.append(label);
            }
        }
        chatMessages.append(attachmentList);
    }
    if (weather && typeof weather === 'object') {
        const card = document.createElement('div');
        card.className = 'chat-weather-card';
        const icon = document.createElement('div');
        icon.className = 'chat-weather-icon';
        icon.textContent = weather.icon || '🌡️';
        icon.setAttribute('aria-hidden', 'true');
        const body = document.createElement('div');
        body.className = 'chat-weather-body';
        const heading = document.createElement('div');
        heading.className = 'chat-weather-heading';
        heading.textContent = [weather.location, formatChatWeatherDate(weather.date)].filter(Boolean).join(' · ');
        const condition = document.createElement('div');
        condition.className = 'chat-weather-condition';
        condition.textContent = weather.description
            ? weather.description.replace(/^\w/, letter => letter.toUpperCase())
            : 'Forecast';
        const temperatures = document.createElement('div');
        temperatures.className = 'chat-weather-temps';
        const minimum = Number.isFinite(weather.temperatureCelsius?.minimum)
            ? `${Math.round(weather.temperatureCelsius.minimum)}°C`
            : '—';
        const maximum = Number.isFinite(weather.temperatureCelsius?.maximum)
            ? `${Math.round(weather.temperatureCelsius.maximum)}°C`
            : '—';
        temperatures.textContent = `High ${maximum} · Low ${minimum}`;
        const stats = document.createElement('div');
        stats.className = 'chat-weather-stats';
        const addStat = (label, value) => {
            const stat = document.createElement('div');
            stat.className = 'chat-weather-stat';
            const statValue = document.createElement('strong');
            statValue.textContent = value;
            const statLabel = document.createElement('span');
            statLabel.textContent = label;
            stat.append(statValue, statLabel);
            return stat;
        };
        stats.append(
            addStat('Rain chance', Number.isFinite(weather.precipitationProbabilityPercent) ? `${weather.precipitationProbabilityPercent}%` : '—'),
            addStat('Expected rain', Number.isFinite(weather.precipitationMillimeters) ? `${weather.precipitationMillimeters} mm` : '—'),
            addStat('Max wind', Number.isFinite(weather.maximumWindKilometersPerHour) ? `${Math.round(weather.maximumWindKilometersPerHour)} km/h` : '—')
        );
        body.append(heading, condition, temperatures, stats);
        if (weather.outlook) {
            const outlook = document.createElement('div');
            outlook.className = 'chat-weather-outlook';
            outlook.textContent = weather.outlook;
            body.append(outlook);
        }
        if (weather.note) {
            const note = document.createElement('div');
            note.className = 'chat-weather-note';
            note.textContent = weather.note;
            body.append(note);
        }
        card.append(icon, body);
        chatMessages.append(card);
    }
    const requestedIndices = Array.isArray(productIndices)
        ? productIndices
        : (productIndices === null || productIndices === undefined ? [] : [productIndices]);
    const shownProducts = [];
    for (const index of requestedIndices) {
        const product = products[index];
        if (product && !shownProducts.includes(index)) shownProducts.push(index);
    }
    if (shownProducts.length) {
        const gallery = document.createElement('div');
        gallery.className = 'chat-product-gallery';
        for (const index of shownProducts) {
            const product = products[index];
            const productButton = document.createElement('button');
            productButton.type = 'button';
            productButton.className = 'chat-product-image-button';
            productButton.dataset.chatProduct = String(index);
            productButton.title = `View options for ${product.name}`;
            const image = document.createElement('img');
            image.className = 'chat-product-image';
            image.src = window.EliteCatalog.imageUrl(product.image);
            image.alt = product.alt || product.name;
            image.loading = 'lazy';
            const caption = document.createElement('span');
            caption.className = 'chat-product-image-caption';
            caption.textContent = product.name;
            productButton.append(image, caption);
            gallery.append(productButton);
        }
        chatMessages.append(gallery);
    }
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

function getChatOrderReply(message) {
    const query = message.toLowerCase();
    const orderReference = message.match(/\bEL-[A-Z0-9-]+\b/i)?.[0].toUpperCase();
    if (waitingForOrderReference && !orderReference) {
        return { text: 'Please enter the order reference shown after checkout. It looks like EL-ABC123-XYZ.' };
    }
    if (orderReference || /\b(track|tracking)\b.*\b(order|package|parcel)\b|\b(order|package|parcel)\b.*\b(track|tracking)\b/i.test(message)) {
        if (!orderReference) {
            waitingForOrderReference = true;
            return { text: 'Sure, I can look up your order. Please enter the order reference shown after checkout (for example, EL-ABC123-XYZ).' };
        }
        waitingForOrderReference = false;
        const email = sessionStorage.getItem('eliteDemoEmail');
        if (sessionStorage.getItem('eliteDemoRole') !== 'customer' || !email) {
            return { text: 'Please sign in with the customer account used at checkout, then send your order reference again.' };
        }
        const orders = loadOrders();
        if (!orders) return { text: 'I couldn’t read the saved order records. Please try again or contact the shop.' };
        const order = orders.find(savedOrder =>
            savedOrder.reference.toUpperCase() === orderReference && savedOrder.email === email);
        if (!order) {
            return { text: 'I couldn’t find that reference among the orders saved in this browser for your signed-in account. Check the reference and try again.' };
        }
        return {
            text: `Order ${order.reference} was placed on ${new Date(order.createdAt).toLocaleDateString()}${order.deliveryDate ? ` with a requested delivery date of ${new Date(`${order.deliveryDate}T12:00:00`).toLocaleDateString()}` : ''}. Status: ${order.status}. Order history is stored in this browser; shipping is not connected to a delivery carrier.`
        };
    }
    return null;
}

function getChatHistory() {
    return [...chatMessages.querySelectorAll('.chat-message')]
        .filter(message => message.classList.contains('user-message')
            || message.classList.contains('assistant-message')
            || message.classList.contains('admin-message'))
        .slice(-9, -1)
        .map(message => ({
            role: message.classList.contains('user-message') ? 'user' : 'assistant',
            content: message.textContent.trim().slice(0, 1000)
        }))
        .filter(message => message.content);
}

async function loadCustomerConversation() {
    const token = sessionStorage.getItem('eliteChatToken');
    if (!token) {
        if (sessionStorage.getItem('eliteDemoRole') === 'customer'
            && !chatMessages.querySelector('[data-chat-sync-warning]')) {
            const warning = document.createElement('p');
            warning.className = 'chat-message assistant-message';
            warning.dataset.chatSyncWarning = 'true';
            warning.textContent = 'Please sign out and sign in again to sync this conversation with the shop.';
            chatMessages.append(warning);
        }
        return;
    }
    const response = await fetch('/api/customer/conversation', {
        headers: { 'X-Customer-Chat-Token': token },
        cache: 'no-store'
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || 'Your conversation could not be loaded.');
    const lastSeenMessageId = Number(sessionStorage.getItem('eliteChatLastSeenMessageId') || 0);
    const unreadAdminMessages = result.messages.filter(message =>
        message.sender === 'admin' && Number(message.id) > lastSeenMessageId);
    const latestAdminMessage = [...result.messages].reverse().find(message => message.sender === 'admin');
    if (!chatPanel.hidden && latestAdminMessage) {
        sessionStorage.setItem('eliteChatLastSeenMessageId', String(latestAdminMessage.id));
    }
    const unreadCount = chatPanel.hidden ? unreadAdminMessages.length : 0;
    chatUnread.textContent = unreadCount > 9 ? '9+' : String(unreadCount);
    chatUnread.hidden = unreadCount === 0;
    chatLauncher.setAttribute('aria-label', unreadCount
        ? `Open chat assistant, ${unreadCount} unread`
        : 'Open chat assistant');
    if (!result.messages.length) return;
    chatMessages.querySelector('[data-chat-sync-warning]')?.remove();
    const previousScrollTop = chatMessages.scrollTop;
    const shouldStickToBottom = chatMessages.scrollHeight - previousScrollTop - chatMessages.clientHeight < 48;
    chatMessages.replaceChildren();
    for (const savedMessage of result.messages) {
        const sender = savedMessage.sender === 'customer' ? 'user'
            : savedMessage.sender === 'admin' ? 'admin' : 'assistant';
        addChatMessage(savedMessage.message, sender);
    }
    if (!shouldStickToBottom) chatMessages.scrollTop = Math.min(previousScrollTop, chatMessages.scrollHeight - chatMessages.clientHeight);
}

function findMentionedProductIndices(message, reply) {
    const combined = `${message} ${reply}`.toLowerCase();
    return products.reduce((indices, product, index) => {
        if (combined.includes(product.name.toLowerCase())) indices.push(index);
        return indices;
    }, []);
}

function findProductsToShow(message, reply) {
    const mentioned = findMentionedProductIndices(message, reply);
    if (mentioned.length) return mentioned;
    if (/\b(picture|pictures|photo|photos|image|images)\b/i.test(message)) {
        const previousAssistantMessage = [...chatMessages.querySelectorAll('.assistant-message')].pop();
        if (previousAssistantMessage) return findMentionedProductIndices('', previousAssistantMessage.textContent);
    }
    return mentioned;
}

async function getChatReply(message, attachments) {
    if (sessionStorage.getItem('eliteDemoRole') === 'customer'
        && !sessionStorage.getItem('eliteChatToken')) {
        throw new Error('Sign out and sign in again so this conversation can be shared with the ELITE team.');
    }
    const orderReply = attachments.length ? null : getChatOrderReply(message);
    if (orderReply) {
        const token = sessionStorage.getItem('eliteChatToken');
        if (token) {
            const response = await fetch('/api/customer/conversation', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'X-Customer-Chat-Token': token },
                body: JSON.stringify({ message, reply: orderReply.text })
            });
            if (!response.ok) throw new Error('Your conversation could not be saved. Please try again.');
        }
        return orderReply;
    }

    const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            ...(sessionStorage.getItem('eliteChatToken')
                ? { 'X-Customer-Chat-Token': sessionStorage.getItem('eliteChatToken') }
                : {})
        },
        body: JSON.stringify({
            message,
            history: getChatHistory(),
            attachments
        })
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
        throw new Error(result.error || 'Kyliee could not answer right now. Please try again shortly.');
    }
    if (result.autoReply === false) {
        return { text: result.notice || 'Your message has been sent to the ELITE team. An admin will reply shortly.' };
    }
    if (typeof result.reply !== 'string' || !result.reply.trim()) {
        throw new Error('Kyliee returned an empty reply. Please try again.');
    }
    return {
        text: result.reply.trim(),
        productIndices: findProductsToShow(message, result.reply),
        weather: result.weather || null
    };
}

chatLauncher.addEventListener('click', () => {
    const isOpen = chatLauncher.getAttribute('aria-expanded') === 'true';
    chatLauncher.setAttribute('aria-expanded', String(!isOpen));
    chatPanel.hidden = isOpen;
    chatLauncher.setAttribute('aria-label', isOpen ? 'Open chat assistant' : 'Close chat assistant');
    if (!isOpen) {
        loadCustomerConversation().catch(error => showToast(error.message));
        if (sessionStorage.getItem('eliteChatToken') && !customerChatPoll) {
            customerChatPoll = window.setInterval(() => {
                loadCustomerConversation().catch(error => console.warn(error.message));
            }, 3000);
        }
        chatInput.focus();
    }
});

function renderChatAttachmentQueue() {
    chatAttachmentQueue.replaceChildren();
    chatAttachmentQueue.hidden = chatAttachments.length === 0;
    for (const [index, file] of chatAttachments.entries()) {
        const chip = document.createElement('span');
        chip.className = 'chat-attachment-chip';
        const name = document.createElement('span');
        name.textContent = file.name;
        const remove = document.createElement('button');
        remove.type = 'button';
        remove.setAttribute('aria-label', `Remove ${file.name}`);
        remove.textContent = '×';
        remove.addEventListener('click', () => {
            chatAttachments.splice(index, 1);
            renderChatAttachmentQueue();
        });
        chip.append(name, remove);
        chatAttachmentQueue.append(chip);
    }
}

chatAttachmentInput.addEventListener('change', () => {
    const selected = [...chatAttachmentInput.files];
    chatAttachmentInput.value = '';
    for (const file of selected) {
        if (chatAttachments.length >= chatAttachmentLimit) {
            showToast('Attach up to 3 files at a time.');
            break;
        }
        if (file.size > chatAttachmentMaxBytes) {
            showToast(`${file.name} is larger than the 4 MB limit.`);
            continue;
        }
        const queuedBytes = chatAttachments.reduce((total, attachment) => total + attachment.size, 0);
        if (queuedBytes + file.size > chatAttachmentTotalMaxBytes) {
            showToast('Attachments must total 8 MB or less. Remove a file before adding this one.');
            continue;
        }
        chatAttachments.push(file);
    }
    renderChatAttachmentQueue();
});

function fileToChatAttachment(file) {
    return file.arrayBuffer().then(buffer => {
        const bytes = new Uint8Array(buffer);
        let binary = '';
        for (let offset = 0; offset < bytes.length; offset += 0x8000) {
            binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
        }
        return {
            name: file.name,
            type: file.type,
            data: btoa(binary)
        };
    });
}

const contactDialog = document.getElementById('contact-dialog');
const contactDetails = document.getElementById('contact-details');
let contactDetailsLoaded = false;

function addContactDetail(label, value, href, icon) {
    const section = document.createElement('a');
    section.className = 'contact-detail';
    section.href = href;
    const iconContainer = document.createElement('span');
    iconContainer.className = 'contact-detail-icon';
    const iconElement = document.createElement('i');
    iconElement.setAttribute('data-lucide', icon);
    iconElement.setAttribute('aria-hidden', 'true');
    iconContainer.append(iconElement);
    const copy = document.createElement('span');
    copy.className = 'contact-detail-copy';
    const heading = document.createElement('strong');
    heading.textContent = label;
    const detail = document.createElement('span');
    detail.className = 'contact-detail-value';
    detail.textContent = value;
    copy.append(heading, detail);
    section.append(iconContainer, copy);
    contactDetails.append(section);
}

document.getElementById('contact-us-button').addEventListener('click', async () => {
    contactDialog.showModal();
    if (contactDetailsLoaded) return;

    contactDetails.replaceChildren();
    const loading = document.createElement('p');
    loading.textContent = 'Loading contact details...';
    contactDetails.append(loading);

    try {
        const response = await fetch('/api/contact-details', {
            cache: 'no-store',
            credentials: 'same-origin'
        });
        if (!response.ok) {
            throw new Error(`Contact details could not be loaded (HTTP ${response.status}).`);
        }
        const contact = await response.json();
        const location = contact.location;
        if (
            typeof contact.cell_number !== 'string'
            || typeof contact.email_address !== 'string'
            || !location
            || typeof location.street_name !== 'string'
            || typeof location.suburb !== 'string'
            || typeof location.city !== 'string'
            || typeof location.region !== 'string'
            || typeof location.postal_code !== 'string'
        ) {
            throw new Error('Contact details are incomplete. Please contact the shop administrator.');
        }

        contactDetails.replaceChildren();
        addContactDetail('Phone', contact.cell_number, `tel:${contact.cell_number.replace(/[^\d+]/g, '')}`, 'phone');
        addContactDetail('Email', contact.email_address, `mailto:${contact.email_address}`, 'mail');
        const whatsappNumber = contact.cell_number.replace(/\D/g, '').replace(/^0/, '27');
        document.getElementById('contact-whatsapp-link').href = `https://wa.me/${whatsappNumber}`;
        const address = [
            location.street_name,
            location.suburb,
            location.city,
            location.region,
            location.postal_code
        ].join(', ');
        addContactDetail('Address', address, `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`, 'map-pin');
        contactDetailsLoaded = true;
        lucide.createIcons();
    } catch (error) {
        contactDetails.replaceChildren();
        const errorMessage = document.createElement('p');
        errorMessage.textContent = error.message || 'Contact details could not be loaded. Please try again.';
        contactDetails.append(errorMessage);
    }
});

document.querySelector('[data-contact-close]').addEventListener('click', () => contactDialog.close());

document.getElementById('chat-close').addEventListener('click', () => {
    chatPanel.hidden = true;
    chatLauncher.setAttribute('aria-expanded', 'false');
    chatLauncher.setAttribute('aria-label', 'Open chat assistant');
    chatLauncher.focus();
});

chatForm.addEventListener('submit', async event => {
    event.preventDefault();
    const message = chatInput.value.trim();
    if (!message && !chatAttachments.length) {
        chatInput.focus();
        return;
    }
    const composerControls = chatForm.querySelectorAll('button, input');
    composerControls.forEach(control => { control.disabled = true; });
    chatInput.placeholder = 'Kyliee is replying...';
    try {
        const attachments = await Promise.all(chatAttachments.map(fileToChatAttachment));
        const attachmentPrompt = attachments.length
            ? `Attached: ${attachments.map(file => file.name).join(', ')}`
            : '';
        addChatMessage([message, attachmentPrompt].filter(Boolean).join('\n'), 'user', null, attachments);
        const reply = await getChatReply(message, attachments);
        addChatMessage(reply.text, 'assistant', reply.productIndices, [], reply.weather);
        chatInput.value = '';
        chatAttachments.splice(0, chatAttachments.length);
        renderChatAttachmentQueue();
    } catch (error) {
        addChatMessage(error.message || 'Kyliee could not answer right now. Please try again shortly.', 'assistant');
    } finally {
        composerControls.forEach(control => { control.disabled = false; });
        chatInput.placeholder = 'Type a message...';
        chatInput.focus();
    }
});

// Offline game functionality
const offlineGameContainer = document.getElementById('offline-game-container');
const offlineGameCanvas = document.getElementById('offline-game-canvas');
const offlinePointsDisplay = document.getElementById('offline-points');

let offlinePoints = 0;
let offlineRoadOffset = 0;
let offlineCurrentBackground = 0;
let offlineGameRunning = false;
let offlineCtx = null;
let offlineAnimationId = null;

// Car controls
let offlineCarX = 0;
let offlineCarSpeed = 5;
let offlineCarLane = 1; // 0 = left, 1 = center, 2 = right
let offlineKeys = {};

// Enemy cars
let enemyCars = [];
let enemyCarSpawnTimer = 0;
let gameOver = false;

// Vehicle types
const vehicleTypes = [
    { name: 'sedan', width: 50, height: 25, color: '#ff6b00' },
    { name: 'van', width: 55, height: 30, color: '#3498db' },
    { name: 'suv', width: 55, height: 28, color: '#e74c3c' },
    { name: 'truck', width: 60, height: 35, color: '#9b59b6' },
    { name: 'bus', width: 65, height: 40, color: '#f39c12' },
    { name: 'compact', width: 45, height: 22, color: '#2ecc71' },
    { name: 'lorry', width: 70, height: 45, color: '#1abc9c' }
];

const offlineBackgrounds = [
    { type: 'road', color: '#2d5a27', detail: '#3d6a37', accent: '#4a7a40' },
    { type: 'road', color: '#5a4a3a', detail: '#6a5a4a', accent: '#7a6a5a' },
    { type: 'road', color: '#3a4a5a', detail: '#4a5a6a', accent: '#5a6a7a' },
    { type: 'offroad', color: '#2d5a27', detail: '#3d6a37', accent: '#4a7a40' },
    { type: 'offroad', color: '#8b7355', detail: '#a0826d', accent: '#b0927d' },
    { type: 'offroad', color: '#4682b4', detail: '#5c9bd6', accent: '#6ca7e6' },
    { type: 'road', color: '#5a3a3a', detail: '#6a4a4a', accent: '#7a5a5a' },
    { type: 'offroad', color: '#5a6a4a', detail: '#6a7a5a', accent: '#7a8a6a' },
];

function initOfflineGame() {
    if (!offlineGameCanvas) return;
    offlineCtx = offlineGameCanvas.getContext('2d');
    resizeOfflineCanvas();
    offlineCarX = offlineGameCanvas.width / 2;
}

function resizeOfflineCanvas() {
    if (offlineGameCanvas) {
        offlineGameCanvas.width = window.innerWidth;
        offlineGameCanvas.height = window.innerHeight;
        offlineCarX = offlineGameCanvas.width / 2;
    }
}

function drawOfflineRoad(y) {
    const bg = offlineBackgrounds[offlineCurrentBackground];
    
    // Gradient background
    const gradient = offlineCtx.createLinearGradient(0, y, 0, offlineGameCanvas.height);
    gradient.addColorStop(0, bg.color);
    gradient.addColorStop(1, bg.accent);
    offlineCtx.fillStyle = gradient;
    offlineCtx.fillRect(0, y, offlineGameCanvas.width, offlineGameCanvas.height - y);
    
    const roadWidth = Math.min(500, offlineGameCanvas.width * 0.9);
    const roadX = (offlineGameCanvas.width - roadWidth) / 2;
    
    // Road with gradient
    const roadGradient = offlineCtx.createLinearGradient(roadX, y, roadX + roadWidth, y);
    roadGradient.addColorStop(0, bg.detail);
    roadGradient.addColorStop(0.5, bg.accent);
    roadGradient.addColorStop(1, bg.detail);
    offlineCtx.fillStyle = roadGradient;
    offlineCtx.fillRect(roadX, y, roadWidth, offlineGameCanvas.height - y);
    
    // Road edges (curbs)
    offlineCtx.fillStyle = '#ffffff';
    offlineCtx.fillRect(roadX - 5, y, 5, offlineGameCanvas.height - y);
    offlineCtx.fillRect(roadX + roadWidth, y, 5, offlineGameCanvas.height - y);
    
    // Draw 5 lanes (4 lane dividers) with glow effect
    offlineCtx.strokeStyle = '#ffffff';
    offlineCtx.lineWidth = 3;
    offlineCtx.setLineDash([30, 30]);
    offlineCtx.lineDashOffset = -offlineRoadOffset;
    offlineCtx.shadowColor = '#ffffff';
    offlineCtx.shadowBlur = 5;
    
    for (let i = 1; i < 5; i++) {
        const laneX = roadX + (roadWidth / 5) * i;
        offlineCtx.beginPath();
        offlineCtx.moveTo(laneX, y);
        offlineCtx.lineTo(laneX, offlineGameCanvas.height);
        offlineCtx.stroke();
    }
    
    offlineCtx.setLineDash([]);
    offlineCtx.shadowBlur = 0;
}

function drawOfflineCar(y) {
    const carWidth = 50;
    const carHeight = 25;
    const carX = offlineCarX - carWidth / 2;
    const carY = offlineGameCanvas.height - 150;
    
    // Shadow under car
    offlineCtx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    offlineCtx.beginPath();
    offlineCtx.ellipse(carX + carWidth / 2, carY + carHeight + 8, carWidth / 2 + 5, 8, 0, 0, Math.PI * 2);
    offlineCtx.fill();
    
    // Convertible car body with gradient
    const bodyGradient = offlineCtx.createLinearGradient(carX, carY, carX, carY + carHeight);
    bodyGradient.addColorStop(0, '#ff8c00');
    bodyGradient.addColorStop(1, '#cc5500');
    offlineCtx.fillStyle = bodyGradient;
    
    // Main body shape
    offlineCtx.beginPath();
    offlineCtx.moveTo(carX + 5, carY + carHeight);
    offlineCtx.lineTo(carX + carWidth - 5, carY + carHeight);
    offlineCtx.lineTo(carX + carWidth - 5, carY + carHeight - 12);
    offlineCtx.lineTo(carX + carWidth - 15, carY + carHeight - 12);
    offlineCtx.lineTo(carX + carWidth - 15, carY + 3);
    offlineCtx.lineTo(carX + 15, carY + 3);
    offlineCtx.lineTo(carX + 15, carY + carHeight - 12);
    offlineCtx.lineTo(carX + 5, carY + carHeight - 12);
    offlineCtx.closePath();
    offlineCtx.fill();
    
    // Highlight on body
    offlineCtx.fillStyle = 'rgba(255, 255, 255, 0.3)';
    offlineCtx.beginPath();
    offlineCtx.moveTo(carX + 8, carY + carHeight - 10);
    offlineCtx.lineTo(carX + 15, carY + carHeight - 10);
    offlineCtx.lineTo(carX + 15, carY + 5);
    offlineCtx.lineTo(carX + 8, carY + 5);
    offlineCtx.closePath();
    offlineCtx.fill();
    
    // Windshield with gradient
    const windshieldGradient = offlineCtx.createLinearGradient(carX + 15, carY + 5, carX + carWidth - 15, carY + 13);
    windshieldGradient.addColorStop(0, '#1a3a5a');
    windshieldGradient.addColorStop(1, '#0a2a4a');
    offlineCtx.fillStyle = windshieldGradient;
    offlineCtx.fillRect(carX + 15, carY + 5, carWidth - 30, 8);
    
    // Roll bars with gradient
    const rollBarGradient = offlineCtx.createLinearGradient(carX + 18, carY + 3, carX + 24, carY + 13);
    rollBarGradient.addColorStop(0, '#555');
    rollBarGradient.addColorStop(1, '#333');
    offlineCtx.fillStyle = rollBarGradient;
    offlineCtx.fillRect(carX + 18, carY + 3, 6, 10);
    
    const rollBarGradient2 = offlineCtx.createLinearGradient(carX + carWidth - 24, carY + 3, carX + carWidth - 18, carY + 13);
    rollBarGradient2.addColorStop(0, '#555');
    rollBarGradient2.addColorStop(1, '#333');
    offlineCtx.fillStyle = rollBarGradient2;
    offlineCtx.fillRect(carX + carWidth - 24, carY + 3, 6, 10);
    
    // Front bumper with gradient
    const bumperGradient = offlineCtx.createLinearGradient(carX + 10, carY + carHeight - 5, carX + carWidth - 10, carY + carHeight);
    bumperGradient.addColorStop(0, '#333');
    bumperGradient.addColorStop(0.5, '#555');
    bumperGradient.addColorStop(1, '#333');
    offlineCtx.fillStyle = bumperGradient;
    offlineCtx.fillRect(carX + 10, carY + carHeight - 5, carWidth - 20, 5);
    
    // Headlights with glow
    offlineCtx.shadowColor = '#ffff00';
    offlineCtx.shadowBlur = 10;
    offlineCtx.fillStyle = '#ffff00';
    offlineCtx.beginPath();
    offlineCtx.arc(carX + 8, carY + carHeight - 3, 5, 0, Math.PI * 2);
    offlineCtx.fill();
    offlineCtx.beginPath();
    offlineCtx.arc(carX + carWidth - 8, carY + carHeight - 3, 5, 0, Math.PI * 2);
    offlineCtx.fill();
    offlineCtx.shadowBlur = 0;
    
    // Tail lights
    offlineCtx.shadowColor = '#ff0000';
    offlineCtx.shadowBlur = 8;
    offlineCtx.fillStyle = '#ff0000';
    offlineCtx.beginPath();
    offlineCtx.arc(carX + 8, carY + carHeight - 2, 3, 0, Math.PI * 2);
    offlineCtx.fill();
    offlineCtx.beginPath();
    offlineCtx.arc(carX + carWidth - 8, carY + carHeight - 2, 3, 0, Math.PI * 2);
    offlineCtx.fill();
    offlineCtx.shadowBlur = 0;
    
    // Wheels with detailed design
    drawDetailedWheels(carX, carY, carWidth, carHeight);
}

function spawnEnemyCar() {
    const roadWidth = Math.min(500, offlineGameCanvas.width * 0.9);
    const roadX = (offlineGameCanvas.width - roadWidth) / 2;
    const laneWidth = roadWidth / 5;
    
    // Random lane (0, 1, 2, 3, or 4)
    const lane = Math.floor(Math.random() * 5);
    const laneX = roadX + (lane * laneWidth) + (laneWidth / 2);
    
    // Random vehicle type
    const vehicleType = vehicleTypes[Math.floor(Math.random() * vehicleTypes.length)];
    
    enemyCars.push({
        x: laneX,
        y: -100,
        width: vehicleType.width,
        height: vehicleType.height,
        speed: offlineCarSpeed * 0.5,
        color: vehicleType.color,
        type: vehicleType.name,
        lane: lane
    });
}

function drawEnemyCar(car) {
    const carWidth = car.width;
    const carHeight = car.height;
    const carX = car.x - carWidth / 2;
    const carY = car.y;
    const type = car.type;
    
    // Draw based on vehicle type
    switch(type) {
        case 'sedan':
            drawSedan(carX, carY, carWidth, carHeight, car.color);
            break;
        case 'van':
            drawVan(carX, carY, carWidth, carHeight, car.color);
            break;
        case 'suv':
            drawSUV(carX, carY, carWidth, carHeight, car.color);
            break;
        case 'truck':
            drawTruck(carX, carY, carWidth, carHeight, car.color);
            break;
        case 'bus':
            drawBus(carX, carY, carWidth, carHeight, car.color);
            break;
        case 'compact':
            drawCompact(carX, carY, carWidth, carHeight, car.color);
            break;
        case 'lorry':
            drawLorry(carX, carY, carWidth, carHeight, car.color);
            break;
        default:
            drawSedan(carX, carY, carWidth, carHeight, car.color);
    }
}

function drawSedan(x, y, w, h, color) {
    // Shadow
    offlineCtx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    offlineCtx.beginPath();
    offlineCtx.ellipse(x + w / 2, y + h + 8, w / 2 + 5, 8, 0, 0, Math.PI * 2);
    offlineCtx.fill();
    
    // Body with gradient
    const gradient = offlineCtx.createLinearGradient(x, y, x, y + h);
    gradient.addColorStop(0, lightenColor(color, 30));
    gradient.addColorStop(1, color);
    offlineCtx.fillStyle = gradient;
    offlineCtx.fillRect(x + 5, y + h - 15, w - 10, 15);
    offlineCtx.fillRect(x + 10, y + h - 25, w - 20, 10);
    
    // Windshield
    offlineCtx.fillStyle = '#1a3a5a';
    offlineCtx.fillRect(x + 12, y + h - 24, w - 24, 8);
    
    // Headlights
    offlineCtx.shadowColor = '#ffff00';
    offlineCtx.shadowBlur = 8;
    offlineCtx.fillStyle = '#ffff00';
    offlineCtx.beginPath();
    offlineCtx.arc(x + 10, y + h - 3, 4, 0, Math.PI * 2);
    offlineCtx.fill();
    offlineCtx.beginPath();
    offlineCtx.arc(x + w - 10, y + h - 3, 4, 0, Math.PI * 2);
    offlineCtx.fill();
    offlineCtx.shadowBlur = 0;
    
    drawDetailedWheels(x, y, w, h);
}

function drawVan(x, y, w, h, color) {
    // Shadow
    offlineCtx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    offlineCtx.beginPath();
    offlineCtx.ellipse(x + w / 2, y + h + 8, w / 2 + 5, 8, 0, 0, Math.PI * 2);
    offlineCtx.fill();
    
    const gradient = offlineCtx.createLinearGradient(x, y, x, y + h);
    gradient.addColorStop(0, lightenColor(color, 30));
    gradient.addColorStop(1, color);
    offlineCtx.fillStyle = gradient;
    offlineCtx.fillRect(x + 5, y + h - 20, w - 10, 20);
    offlineCtx.fillRect(x + 8, y + h - 28, w - 16, 8);
    
    offlineCtx.fillStyle = '#1a3a5a';
    offlineCtx.fillRect(x + 10, y + h - 27, w - 20, 6);
    
    drawDetailedWheels(x, y, w, h);
}

function drawSUV(x, y, w, h, color) {
    // Shadow
    offlineCtx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    offlineCtx.beginPath();
    offlineCtx.ellipse(x + w / 2, y + h + 8, w / 2 + 5, 8, 0, 0, Math.PI * 2);
    offlineCtx.fill();
    
    const gradient = offlineCtx.createLinearGradient(x, y, x, y + h);
    gradient.addColorStop(0, lightenColor(color, 30));
    gradient.addColorStop(1, color);
    offlineCtx.fillStyle = gradient;
    offlineCtx.fillRect(x + 5, y + h - 20, w - 10, 20);
    offlineCtx.fillRect(x + 10, y + h - 26, w - 20, 6);
    
    offlineCtx.fillStyle = '#1a3a5a';
    offlineCtx.fillRect(x + 12, y + h - 25, w - 24, 5);
    
    drawDetailedWheels(x, y, w, h);
}

function drawTruck(x, y, w, h, color) {
    // Shadow
    offlineCtx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    offlineCtx.beginPath();
    offlineCtx.ellipse(x + w / 2, y + h + 8, w / 2 + 5, 8, 0, 0, Math.PI * 2);
    offlineCtx.fill();
    
    const gradient = offlineCtx.createLinearGradient(x, y, x, y + h);
    gradient.addColorStop(0, lightenColor(color, 30));
    gradient.addColorStop(1, color);
    offlineCtx.fillStyle = gradient;
    offlineCtx.fillRect(x + w - 25, y + h - 35, 20, 35);
    offlineCtx.fillRect(x + 5, y + h - 30, w - 30, 30);
    
    offlineCtx.fillStyle = '#1a3a5a';
    offlineCtx.fillRect(x + w - 23, y + h - 33, 16, 8);
    
    drawDetailedWheels(x, y, w, h);
}

function drawBus(x, y, w, h, color) {
    // Shadow
    offlineCtx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    offlineCtx.beginPath();
    offlineCtx.ellipse(x + w / 2, y + h + 8, w / 2 + 5, 8, 0, 0, Math.PI * 2);
    offlineCtx.fill();
    
    const gradient = offlineCtx.createLinearGradient(x, y, x, y + h);
    gradient.addColorStop(0, lightenColor(color, 30));
    gradient.addColorStop(1, color);
    offlineCtx.fillStyle = gradient;
    offlineCtx.fillRect(x + 5, y + h - 40, w - 10, 40);
    
    offlineCtx.fillStyle = '#1a3a5a';
    for (let i = 0; i < 4; i++) {
        offlineCtx.fillRect(x + 10 + (i * 12), y + h - 38, 10, 12);
    }
    
    drawDetailedWheels(x, y, w, h);
}

function drawCompact(x, y, w, h, color) {
    // Shadow
    offlineCtx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    offlineCtx.beginPath();
    offlineCtx.ellipse(x + w / 2, y + h + 8, w / 2 + 5, 8, 0, 0, Math.PI * 2);
    offlineCtx.fill();
    
    const gradient = offlineCtx.createLinearGradient(x, y, x, y + h);
    gradient.addColorStop(0, lightenColor(color, 30));
    gradient.addColorStop(1, color);
    offlineCtx.fillStyle = gradient;
    offlineCtx.fillRect(x + 8, y + h - 12, w - 16, 12);
    offlineCtx.fillRect(x + 12, y + h - 18, w - 24, 6);
    
    offlineCtx.fillStyle = '#1a3a5a';
    offlineCtx.fillRect(x + 14, y + h - 17, w - 28, 5);
    
    drawDetailedWheels(x, y, w, h);
}

function drawLorry(x, y, w, h, color) {
    // Shadow
    offlineCtx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    offlineCtx.beginPath();
    offlineCtx.ellipse(x + w / 2, y + h + 8, w / 2 + 5, 8, 0, 0, Math.PI * 2);
    offlineCtx.fill();
    
    const gradient = offlineCtx.createLinearGradient(x, y, x, y + h);
    gradient.addColorStop(0, lightenColor(color, 30));
    gradient.addColorStop(1, color);
    offlineCtx.fillStyle = gradient;
    offlineCtx.fillRect(x + w - 30, y + h - 45, 25, 45);
    offlineCtx.fillRect(x + 5, y + h - 40, w - 35, 40);
    
    offlineCtx.fillStyle = '#1a3a5a';
    offlineCtx.fillRect(x + w - 28, y + h - 43, 21, 10);
    
    drawDetailedWheels(x, y, w, h);
}

function lightenColor(color, percent) {
    const num = parseInt(color.replace('#', ''), 16);
    const amt = Math.round(2.55 * percent);
    const R = (num >> 16) + amt;
    const G = (num >> 8 & 0x00FF) + amt;
    const B = (num & 0x0000FF) + amt;
    return '#' + (0x1000000 + (R < 255 ? R < 1 ? 0 : R : 255) * 0x10000 + (G < 255 ? G < 1 ? 0 : G : 255) * 0x100 + (B < 255 ? B < 1 ? 0 : B : 255)).toString(16).slice(1);
}

function drawWheels(x, y, w, h) {
    offlineCtx.fillStyle = '#1a1a1a';
    const wheelRadius = Math.min(8, h / 5);
    offlineCtx.beginPath();
    offlineCtx.arc(x + 15, y + h + wheelRadius, wheelRadius, 0, Math.PI * 2);
    offlineCtx.fill();
    offlineCtx.beginPath();
    offlineCtx.arc(x + w - 15, y + h + wheelRadius, wheelRadius, 0, Math.PI * 2);
    offlineCtx.fill();
}

function drawDetailedWheels(x, y, w, h) {
    const wheelRadius = 8;
    const wheelY = y + h + wheelRadius;
    
    // Shadow under wheels
    offlineCtx.fillStyle = 'rgba(0, 0, 0, 0.2)';
    offlineCtx.beginPath();
    offlineCtx.ellipse(x + 15, wheelY + 3, wheelRadius + 2, 4, 0, 0, Math.PI * 2);
    offlineCtx.fill();
    offlineCtx.beginPath();
    offlineCtx.ellipse(x + w - 15, wheelY + 3, wheelRadius + 2, 4, 0, 0, Math.PI * 2);
    offlineCtx.fill();
    
    // Tire (black)
    offlineCtx.fillStyle = '#1a1a1a';
    offlineCtx.beginPath();
    offlineCtx.arc(x + 15, wheelY, wheelRadius, 0, Math.PI * 2);
    offlineCtx.fill();
    offlineCtx.beginPath();
    offlineCtx.arc(x + w - 15, wheelY, wheelRadius, 0, Math.PI * 2);
    offlineCtx.fill();
    
    // Rim (silver gradient)
    const rimGradient = offlineCtx.createRadialGradient(x + 15, wheelY, 2, x + 15, wheelY, wheelRadius - 1);
    rimGradient.addColorStop(0, '#ffffff');
    rimGradient.addColorStop(0.5, '#c0c0c0');
    rimGradient.addColorStop(1, '#808080');
    offlineCtx.fillStyle = rimGradient;
    offlineCtx.beginPath();
    offlineCtx.arc(x + 15, wheelY, wheelRadius - 1, 0, Math.PI * 2);
    offlineCtx.fill();
    
    const rimGradient2 = offlineCtx.createRadialGradient(x + w - 15, wheelY, 2, x + w - 15, wheelY, wheelRadius - 1);
    rimGradient2.addColorStop(0, '#ffffff');
    rimGradient2.addColorStop(0.5, '#c0c0c0');
    rimGradient2.addColorStop(1, '#808080');
    offlineCtx.fillStyle = rimGradient2;
    offlineCtx.beginPath();
    offlineCtx.arc(x + w - 15, wheelY, wheelRadius - 1, 0, Math.PI * 2);
    offlineCtx.fill();
    
    // Hub (orange)
    offlineCtx.fillStyle = '#ff6b00';
    offlineCtx.beginPath();
    offlineCtx.arc(x + 15, wheelY, 3, 0, Math.PI * 2);
    offlineCtx.fill();
    offlineCtx.beginPath();
    offlineCtx.arc(x + w - 15, wheelY, 3, 0, Math.PI * 2);
    offlineCtx.fill();
}

function checkCollision(car1, car2) {
    const car1Width = 50;
    const car1Height = 25;
    const car1X = car1 - car1Width / 2;
    const car1Y = offlineGameCanvas.height - 150; // Match the car's actual Y position
    
    const car2X = car2.x - car2.width / 2;
    const car2Y = car2.y;
    
    // Add padding to make collision detection more accurate (only hit when actually touching)
    const padding = 10;
    
    return (car1X + padding < car2X + car2.width - padding &&
            car1X + car1Width - padding > car2X + padding &&
            car1Y + padding < car2Y + car2.height - padding &&
            car1Y + car1Height - padding > car2Y + padding);
}

function offlineGameLoop() {
    if (!offlineGameRunning || !offlineCtx) return;
    
    if (gameOver) return;
    
    offlineCtx.clearRect(0, 0, offlineGameCanvas.width, offlineGameCanvas.height);
    
    // Handle keyboard controls
    const roadWidth = Math.min(500, offlineGameCanvas.width * 0.9);
    const roadX = (offlineGameCanvas.width - roadWidth) / 2;
    const laneWidth = roadWidth / 5;
    
    if (offlineKeys['ArrowLeft'] || offlineKeys['a'] || offlineKeys['A']) {
        offlineCarX -= 8;
    }
    if (offlineKeys['ArrowRight'] || offlineKeys['d'] || offlineKeys['D']) {
        offlineCarX += 8;
    }
    
    // Keep car on road
    if (offlineCarX < roadX + 30) offlineCarX = roadX + 30;
    if (offlineCarX > roadX + roadWidth - 30) offlineCarX = roadX + roadWidth - 30;
    
    offlineRoadOffset += offlineCarSpeed;
    if (offlineRoadOffset > 70) offlineRoadOffset = 0;
    
    if (offlinePoints > 0 && offlinePoints % 500 === 0 && offlinePoints !== offlineLastBackgroundChange) {
        offlineCurrentBackground = (offlineCurrentBackground + 1) % offlineBackgrounds.length;
        offlineLastBackgroundChange = offlinePoints;
    }
    
    // Spawn enemy cars - spawn immediately and frequently
    enemyCarSpawnTimer++;
    if (enemyCarSpawnTimer > 30) { // Changed from 50 to 30 for more frequent spawning
        spawnEnemyCar();
        enemyCarSpawnTimer = 0;
    }
    
    // Update and draw enemy cars
    for (let i = enemyCars.length - 1; i >= 0; i--) {
        enemyCars[i].y += offlineCarSpeed;
        
        // Enemy cars stay in their original lanes - no lane changing
        // Just move straight down in their assigned lane
        
        // Check if enemy car passed the player (add point)
        const playerY = offlineGameCanvas.height - 150;
        if (enemyCars[i].y > playerY && !enemyCars[i].passed) {
            enemyCars[i].passed = true;
            offlinePoints++;
            if (offlinePointsDisplay) offlinePointsDisplay.textContent = offlinePoints;
        }
        
        if (enemyCars[i].y > offlineGameCanvas.height + 100) {
            enemyCars.splice(i, 1);
            continue;
        }
        
        // Check collision
        if (checkCollision(offlineCarX, enemyCars[i])) {
            gameOver = true;
            const gameOverScreen = document.getElementById('game-over-screen');
            const finalScore = document.getElementById('final-score');
            if (gameOverScreen) gameOverScreen.style.display = 'block';
            if (finalScore) finalScore.textContent = offlinePoints;
            return;
        }
        
        drawEnemyCar(enemyCars[i]);
    }
    
    // Draw road first, then enemy cars, then player car on top
    drawOfflineRoad(0);
    // Re-draw enemy cars on top of road
    for (const enemyCar of enemyCars) {
        drawEnemyCar(enemyCar);
    }
    drawOfflineCar(0);
    
    // Points are now earned when enemy cars pass, not every frame
    // No automatic point increment here
    
    offlineAnimationId = requestAnimationFrame(offlineGameLoop);
}

// Button controls
const acceleratorBtn = document.getElementById('accelerator-btn');
const brakeBtn = document.getElementById('brake-btn');
const leftBtn = document.getElementById('left-btn');
const rightBtn = document.getElementById('right-btn');
const restartBtn = document.getElementById('restart-btn');

let isAccelerating = false;
let isBraking = false;
let isTurningLeft = false;
let isTurningRight = false;

if (acceleratorBtn) {
    acceleratorBtn.addEventListener('mousedown', () => { isAccelerating = true; });
    acceleratorBtn.addEventListener('mouseup', () => { isAccelerating = false; });
    acceleratorBtn.addEventListener('mouseleave', () => { isAccelerating = false; });
    acceleratorBtn.addEventListener('touchstart', (e) => { e.preventDefault(); isAccelerating = true; });
    acceleratorBtn.addEventListener('touchend', (e) => { e.preventDefault(); isAccelerating = false; });
}

if (brakeBtn) {
    brakeBtn.addEventListener('mousedown', () => { isBraking = true; });
    brakeBtn.addEventListener('mouseup', () => { isBraking = false; });
    brakeBtn.addEventListener('mouseleave', () => { isBraking = false; });
    brakeBtn.addEventListener('touchstart', (e) => { e.preventDefault(); isBraking = true; });
    brakeBtn.addEventListener('touchend', (e) => { e.preventDefault(); isBraking = false; });
}

if (leftBtn) {
    leftBtn.addEventListener('mousedown', () => { isTurningLeft = true; });
    leftBtn.addEventListener('mouseup', () => { isTurningLeft = false; });
    leftBtn.addEventListener('mouseleave', () => { isTurningLeft = false; });
    leftBtn.addEventListener('touchstart', (e) => { e.preventDefault(); isTurningLeft = true; });
    leftBtn.addEventListener('touchend', (e) => { e.preventDefault(); isTurningLeft = false; });
}

if (rightBtn) {
    rightBtn.addEventListener('mousedown', () => { isTurningRight = true; });
    rightBtn.addEventListener('mouseup', () => { isTurningRight = false; });
    rightBtn.addEventListener('mouseleave', () => { isTurningRight = false; });
    rightBtn.addEventListener('touchstart', (e) => { e.preventDefault(); isTurningRight = true; });
    rightBtn.addEventListener('touchend', (e) => { e.preventDefault(); isTurningRight = false; });
}

if (restartBtn) {
    restartBtn.addEventListener('click', () => {
        gameOver = false;
        offlinePoints = 0;
        enemyCars = [];
        enemyCarSpawnTimer = 0;
        offlineCarX = offlineGameCanvas.width / 2;
        const gameOverScreen = document.getElementById('game-over-screen');
        if (gameOverScreen) gameOverScreen.style.display = 'none';
        offlineGameLoop();
    });
}

// Speed control interval
setInterval(() => {
    if (offlineGameRunning && !gameOver) {
        if (isAccelerating) {
            offlineCarSpeed = Math.min(offlineCarSpeed + 0.5, 15);
        } else if (isBraking) {
            offlineCarSpeed = Math.max(offlineCarSpeed - 0.5, 2);
        } else {
            // Gradually return to normal speed
            if (offlineCarSpeed > 5) {
                offlineCarSpeed -= 0.2;
            } else if (offlineCarSpeed < 5) {
                offlineCarSpeed += 0.2;
            }
        }
        
        // Handle touch steering
        const roadWidth = Math.min(500, offlineGameCanvas.width * 0.9);
        const roadX = (offlineGameCanvas.width - roadWidth) / 2;
        
        if (isTurningLeft) {
            offlineCarX -= 8;
        }
        if (isTurningRight) {
            offlineCarX += 8;
        }
        
        // Keep car on road
        if (offlineCarX < roadX + 30) offlineCarX = roadX + 30;
        if (offlineCarX > roadX + roadWidth - 30) offlineCarX = roadX + roadWidth - 30;
    }
}, 50);

let offlineLastBackgroundChange = 0;

function startOfflineGame() {
    if (offlineGameRunning) return;
    initOfflineGame();
    offlineGameRunning = true;
    offlinePoints = 0;
    offlineCurrentBackground = 0;
    offlineLastBackgroundChange = 0;
    enemyCars = [];
    enemyCarSpawnTimer = 0;
    gameOver = false;
    const gameOverScreen = document.getElementById('game-over-screen');
    if (gameOverScreen) gameOverScreen.style.display = 'none';
    if (offlineGameContainer) {
        offlineGameContainer.style.display = 'block';
    }
    // Spawn initial enemy cars immediately
    for (let i = 0; i < 3; i++) {
        setTimeout(() => spawnEnemyCar(), i * 500);
    }
    offlineGameLoop();
}

function stopOfflineGame() {
    offlineGameRunning = false;
    if (offlineAnimationId) {
        cancelAnimationFrame(offlineAnimationId);
    }
    if (offlineGameContainer) {
        offlineGameContainer.style.display = 'none';
    }
}

function checkOnlineStatus() {
    if (navigator.onLine) {
        stopOfflineGame();
    } else {
        startOfflineGame();
    }
}

window.addEventListener('online', () => {
    console.log('Connection restored');
    checkOnlineStatus();
});

window.addEventListener('offline', () => {
    console.log('Connection lost');
    checkOnlineStatus();
});

window.addEventListener('resize', resizeOfflineCanvas);

// Test button for offline game
const testGameBtn = document.getElementById('test-game-btn');
if (testGameBtn) {
    testGameBtn.addEventListener('click', () => {
        if (offlineGameRunning) {
            stopOfflineGame();
            testGameBtn.textContent = 'Test Offline Game';
        } else {
            startOfflineGame();
            testGameBtn.textContent = 'Stop Game';
        }
    });
}

// Keyboard controls
window.addEventListener('keydown', (e) => {
    offlineKeys[e.key] = true;
});

window.addEventListener('keyup', (e) => {
    offlineKeys[e.key] = false;
});

checkOnlineStatus();
setInterval(checkOnlineStatus, 1000);

chatMessages.addEventListener('click', event => {
    const trackButton = event.target.closest('[data-chat-track]');
    if (trackButton) {
        waitingForOrderReference = true;
        addChatMessage('Sure, I can look up your order. Please enter the order reference shown after checkout.', 'assistant');
        chatInput.focus();
        return;
    }
    const productButton = event.target.closest('[data-chat-product]');
    if (!productButton) return;
    const productIndex = Number(productButton.dataset.chatProduct);
    chatPanel.hidden = true;
    chatLauncher.setAttribute('aria-expanded', 'false');
    chatLauncher.setAttribute('aria-label', 'Open chat assistant');
    openProductDetails(productIndex);
});

document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !chatPanel.hidden) {
        chatPanel.hidden = true;
        chatLauncher.setAttribute('aria-expanded', 'false');
        chatLauncher.setAttribute('aria-label', 'Open chat assistant');
    }
});

lucide.createIcons();
renderProducts();
renderCart();
renderWishlist();
if (sessionStorage.getItem('eliteChatToken')) {
    loadCustomerConversation().catch(error => console.warn(error.message));
    customerChatPoll = window.setInterval(() => {
        loadCustomerConversation().catch(error => console.warn(error.message));
    }, 3000);
}
if (new URLSearchParams(window.location.search).get('chat') === 'open') {
    chatLauncher.click();
}