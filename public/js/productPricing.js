(function (root, factory) {
    const productPricing = factory();
    if (typeof module === 'object' && module.exports) {
        module.exports = productPricing;
    } else {
        root.EliteProductPricing = productPricing;
    }
}(typeof globalThis === 'undefined' ? this : globalThis, function () {
    function getCompareAtPrice(previousPrice, currentCompareAtPrice, newPrice) {
        if (newPrice < previousPrice) return previousPrice;
        if (newPrice > previousPrice) return null;
        return Number.isFinite(currentCompareAtPrice) && currentCompareAtPrice > newPrice
            ? currentCompareAtPrice
            : null;
    }

    function getDiscountPercentage(price, compareAtPrice) {
        if (!Number.isFinite(price) || price <= 0
            || !Number.isFinite(compareAtPrice) || compareAtPrice <= price) {
            return 0;
        }
        return Number((((compareAtPrice - price) / compareAtPrice) * 100).toFixed(1));
    }

    return {
        getCompareAtPrice,
        getDiscountPercentage
    };
}));
