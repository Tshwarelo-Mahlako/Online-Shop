(function (root, factory) {
    const orderPricing = factory();
    if (typeof module === 'object' && module.exports) {
        module.exports = orderPricing;
    } else {
        root.EliteOrderPricing = orderPricing;
    }
}(typeof globalThis === 'undefined' ? this : globalThis, function () {
    const SHIPPING_FEE_CENTS = 5000;
    const TAX_RATE_PERCENT = 15;
    const FREE_SHIPPING_THRESHOLD_CENTS = 40000;

    function getCartTotals(items) {
        const itemsTotalIncludingVatCents = items.reduce((total, item) =>
            total + Math.round(item.price * 100) * item.quantity, 0);
        const hasItems = items.some(item => item.quantity > 0);
        const taxCents = hasItems
            ? Math.round(itemsTotalIncludingVatCents * TAX_RATE_PERCENT / 100)
            : 0;
        const subtotalCents = itemsTotalIncludingVatCents - taxCents;
        const shippingFeeCents = hasItems
            && itemsTotalIncludingVatCents < FREE_SHIPPING_THRESHOLD_CENTS
            ? SHIPPING_FEE_CENTS
            : 0;
        return {
            subtotalCents,
            taxCents,
            itemsTotalIncludingVatCents,
            shippingFeeCents,
            totalCents: itemsTotalIncludingVatCents + shippingFeeCents
        };
    }

    return {
        SHIPPING_FEE_CENTS,
        FREE_SHIPPING_THRESHOLD_CENTS,
        TAX_RATE_PERCENT,
        getCartTotals
    };
}));
