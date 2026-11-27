import { useCallback, useMemo, useState } from 'react';
import { BRAND } from '../config/brand';
import {
  getAvailableStock,
  getSizes,
  getVariantStock,
  maxQuantityFor,
} from '../services/cartService';
import { useCart } from './useCart';
import { useToast } from './useToast';

/**
 * Selection state and validation for one product: size, colour and quantity.
 * Shared by the product details page and the Quick View modal, so the rules
 * (size/colour required, stock per variant, quantity limits) live in one place.
 */
export default function useProductSelection(product) {
  const { addItem, quantityInCart } = useCart();
  const toast = useToast();

  const sizes = useMemo(() => getSizes(product), [product]);
  const colours = product.colors;
  const needsSizeChoice = sizes.length > 1;
  const needsColourChoice = colours.length > 1;

  const [size, setSize] = useState(needsSizeChoice ? null : sizes[0]);
  const [colour, setColour] = useState(needsColourChoice ? null : colours[0].name);
  const [quantity, setQuantityState] = useState(1);
  const [error, setError] = useState('');

  const selectedSize = needsSizeChoice ? size : sizes[0];
  const selectedColour = needsColourChoice ? colour : colours[0].name;
  const complete = selectedSize !== null && selectedColour !== null;

  const variantStock = complete ? getVariantStock(product, selectedSize, selectedColour) : null;
  const inCart = complete ? quantityInCart(product.id, selectedSize, selectedColour) : 0;
  // Units still addable: the variant's limit minus what is already in the bag
  const remaining = complete ? Math.max(0, maxQuantityFor(variantStock) - inCart) : BRAND.cart.maxQuantityPerItem;

  /** A size is disabled when it is sold out in the chosen colour (or in every colour). */
  const sizeDisabled = useCallback(
    (value) => getAvailableStock(product, { size: value, colour: selectedColour ?? null }) <= 0,
    [product, selectedColour],
  );
  const colourDisabled = useCallback(
    (value) => getAvailableStock(product, { size: needsSizeChoice ? (selectedSize ?? null) : sizes[0], colour: value }) <= 0,
    [product, selectedSize, needsSizeChoice, sizes],
  );

  const chooseSize = (value) => {
    setSize(value);
    setError('');
    setQuantityState(1);
  };
  const chooseColour = (value) => {
    setColour(value);
    setError('');
    setQuantityState(1);
  };

  const setQuantity = (value) => {
    const next = Number.isFinite(value) ? Math.trunc(value) : 1;
    setQuantityState(Math.max(1, Math.min(next, Math.max(remaining, 1))));
    setError('');
  };

  const outOfStock = product.stock <= 0;

  const stockMessage = (() => {
    if (outOfStock) return { tone: 'out', text: 'Currently out of stock' };
    if (!complete) return { tone: 'in', text: 'In stock' };
    if (variantStock <= 0) return { tone: 'out', text: 'This size and colour is out of stock' };
    if (variantStock <= 3) return { tone: 'low', text: `Only ${variantStock} left` };
    return { tone: 'in', text: 'In stock' };
  })();

  /** Validates the selection and adds to the bag. Returns true on success. */
  const submit = () => {
    if (outOfStock) {
      setError('This product is currently out of stock.');
      return false;
    }
    if (selectedSize === null) {
      setError('Please select a size.');
      return false;
    }
    if (selectedColour === null) {
      setError('Please select a colour.');
      return false;
    }
    if (variantStock <= 0) {
      setError('That size and colour is out of stock. Please choose another.');
      return false;
    }
    if (remaining <= 0) {
      setError(`You already have the maximum available (${maxQuantityFor(variantStock)}) in your bag.`);
      return false;
    }

    const outcome = addItem(product, selectedSize, selectedColour, quantity);
    if (!outcome.ok) {
      setError('Sorry, we could not add this item. Please try again.');
      return false;
    }

    const detail = [selectedSize !== 'One Size' ? selectedSize : null, selectedColour].filter(Boolean).join(', ');
    toast.show(
      outcome.clamped
        ? `Added ${outcome.added} (${product.name}): only ${outcome.quantity} available in total.`
        : `${product.name} (${detail}) added to your bag.`,
      { to: '/cart', actionLabel: 'View bag' },
    );
    setQuantityState(1);
    setError('');
    return true;
  };

  return {
    sizes,
    colours,
    needsSizeChoice,
    needsColourChoice,
    selectedSize,
    selectedColour,
    quantity,
    remaining,
    inCart,
    error,
    stockMessage,
    outOfStock,
    sizeDisabled,
    colourDisabled,
    chooseSize,
    chooseColour,
    setQuantity,
    submit,
  };
}
