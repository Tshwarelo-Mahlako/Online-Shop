const test = require('node:test');
const assert = require('node:assert/strict');
const {
    FREE_SHIPPING_THRESHOLD_CENTS,
    SHIPPING_FEE_CENTS,
    TAX_RATE_PERCENT,
    getCartTotals
} = require('../server/tools/orderPricing');

test('extracts 15% VAT from listed tax-inclusive prices and adds shipping', () => {
    assert.equal(SHIPPING_FEE_CENTS, 5000);
    assert.equal(TAX_RATE_PERCENT, 15);
    assert.deepEqual(getCartTotals([{ price: 23, quantity: 1 }]), {
        subtotalCents: 1955,
        taxCents: 345,
        itemsTotalIncludingVatCents: 2300,
        shippingFeeCents: 5000,
        totalCents: 7300
    });
});

test('a R320 tax-inclusive items total splits into R272 subtotal and R48 VAT', () => {
    assert.deepEqual(getCartTotals([{ price: 64, quantity: 5 }]), {
        subtotalCents: 27200,
        taxCents: 4800,
        itemsTotalIncludingVatCents: 32000,
        shippingFeeCents: 5000,
        totalCents: 37000
    });
});

test('extracts VAT from multiple tax-inclusive item prices and charges one shipping fee', () => {
    assert.deepEqual(getCartTotals([
        { price: 23, quantity: 2 },
        { price: 10.5, quantity: 1 }
    ]), {
        subtotalCents: 4802,
        taxCents: 848,
        itemsTotalIncludingVatCents: 5650,
        shippingFeeCents: 5000,
        totalCents: 10650
    });
});

test('does not add tax or shipping when the cart is empty', () => {
    assert.deepEqual(getCartTotals([]), {
        subtotalCents: 0,
        taxCents: 0,
        itemsTotalIncludingVatCents: 0,
        shippingFeeCents: 0,
        totalCents: 0
    });
});

test('waives shipping when listed item prices including VAT reach R400', () => {
    assert.equal(FREE_SHIPPING_THRESHOLD_CENTS, 40000);
    assert.deepEqual(getCartTotals([{ price: 399.99, quantity: 1 }]), {
        subtotalCents: 33999,
        taxCents: 6000,
        itemsTotalIncludingVatCents: 39999,
        shippingFeeCents: 5000,
        totalCents: 44999
    });
    assert.deepEqual(getCartTotals([{ price: 400, quantity: 1 }]), {
        subtotalCents: 34000,
        taxCents: 6000,
        itemsTotalIncludingVatCents: 40000,
        shippingFeeCents: 0,
        totalCents: 40000
    });
});

test('charges shipping when listed item prices including VAT are below R400', () => {
    assert.deepEqual(getCartTotals([{ price: 320, quantity: 1 }]), {
        subtotalCents: 27200,
        taxCents: 4800,
        itemsTotalIncludingVatCents: 32000,
        shippingFeeCents: 5000,
        totalCents: 37000
    });
});

test('rounds tax to cents', () => {
    assert.equal(getCartTotals([{ price: 0.03, quantity: 1 }]).taxCents, 0);
    assert.equal(getCartTotals([{ price: 0.04, quantity: 1 }]).taxCents, 1);
});
