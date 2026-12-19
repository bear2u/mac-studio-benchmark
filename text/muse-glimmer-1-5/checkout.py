def checkout(items, coupon):
    if type(coupon) is not int or not 0 <= coupon <= 100:
        raise ValueError
    try:
        iterator = iter(items)
    except TypeError:
        raise ValueError
    prices = {}
    subtotal = 0
    for item in iterator:
        if type(item) is not tuple or len(item) != 3:
            raise ValueError
        sku, unit_price, quantity = item
        if type(sku) is not str or not sku:
            raise ValueError
        if type(unit_price) is not int or unit_price < 0:
            raise ValueError
        if type(quantity) is not int or quantity < 0:
            raise ValueError
        if sku in prices:
            if prices[sku] != unit_price:
                raise ValueError
        else:
            prices[sku] = unit_price
        subtotal += unit_price * quantity
    discount = subtotal * coupon // 100
    discounted = subtotal - discount
    shipping = 3000 if 0 < discounted < 50000 else 0
    return {"subtotal": subtotal, "discount": discount, "shipping": shipping, "total": discounted + shipping}
