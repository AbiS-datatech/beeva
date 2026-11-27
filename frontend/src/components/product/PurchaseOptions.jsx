import { useId } from 'react';
import { Heart, Minus, Plus } from 'lucide-react';
import useProductSelection from '../../hooks/useProductSelection';
import { useWishlist } from '../../hooks/useWishlist';
import { useToast } from '../../hooks/useToast';
import './PurchaseOptions.css';

/**
 * Size, colour, quantity, stock message, Add to bag and wishlist heart for one product.
 * Used by the product details page and the Quick View modal.
 */
export default function PurchaseOptions({ product, idPrefix = 'po' }) {
  const selection = useProductSelection(product);
  const { has, toggle } = useWishlist();
  const toast = useToast();
  const errorId = useId();
  const wishlisted = has(product.id);

  const handleWishlist = () => {
    const saved = toggle(product.id);
    toast.show(saved ? `${product.name} saved to your wishlist.` : `${product.name} removed from your wishlist.`, {
      to: saved ? '/wishlist' : undefined,
      actionLabel: saved ? 'View wishlist' : undefined,
    });
  };

  const { stockMessage } = selection;

  return (
    <div className="purchase">
      {selection.needsSizeChoice && (
        <fieldset className="purchase__group">
          <legend className="purchase__label">
            Size{selection.selectedSize ? <span className="purchase__chosen">: {selection.selectedSize}</span> : ''}
          </legend>
          <div className="purchase__options">
            {selection.sizes.map((size) => {
              const disabled = selection.sizeDisabled(size);
              return (
                <label key={size} className={`choice${disabled ? ' choice--disabled' : ''}`}>
                  <input
                    type="radio"
                    name={`${idPrefix}-size`}
                    value={size}
                    checked={selection.selectedSize === size}
                    disabled={disabled}
                    onChange={() => selection.chooseSize(size)}
                    aria-describedby={selection.error ? errorId : undefined}
                  />
                  <span>{size}</span>
                </label>
              );
            })}
          </div>
        </fieldset>
      )}

      {!selection.needsSizeChoice && selection.selectedSize === 'One Size' && (
        <p className="purchase__single">Size: One Size</p>
      )}

      {selection.needsColourChoice ? (
        <fieldset className="purchase__group">
          <legend className="purchase__label">
            Colour{selection.selectedColour ? <span className="purchase__chosen">: {selection.selectedColour}</span> : ''}
          </legend>
          <div className="purchase__options">
            {selection.colours.map((colour) => {
              const disabled = selection.colourDisabled(colour.name);
              return (
                <label key={colour.name} className={`swatch-choice${disabled ? ' swatch-choice--disabled' : ''}`}>
                  <input
                    type="radio"
                    name={`${idPrefix}-colour`}
                    value={colour.name}
                    checked={selection.selectedColour === colour.name}
                    disabled={disabled}
                    onChange={() => selection.chooseColour(colour.name)}
                    aria-describedby={selection.error ? errorId : undefined}
                  />
                  <span className="swatch-choice__dot" style={{ backgroundColor: colour.hex }} />
                  <span className="sr-only">{colour.name}</span>
                </label>
              );
            })}
          </div>
        </fieldset>
      ) : (
        <p className="purchase__single">Colour: {selection.colours[0].name}</p>
      )}

      <p className={`purchase__stock purchase__stock--${stockMessage.tone}`} role="status">
        {stockMessage.text}
      </p>

      <div className="purchase__group">
        <p className="purchase__label" id={`${idPrefix}-qty-label`}>
          Quantity
        </p>
        <div className="quantity" role="group" aria-labelledby={`${idPrefix}-qty-label`}>
          <button
            type="button"
            aria-label="Decrease quantity"
            disabled={selection.quantity <= 1}
            onClick={() => selection.setQuantity(selection.quantity - 1)}
          >
            <Minus size={16} strokeWidth={1.75} aria-hidden="true" />
          </button>
          <span className="quantity__value" aria-live="polite">
            {selection.quantity}
          </span>
          <button
            type="button"
            aria-label="Increase quantity"
            disabled={selection.outOfStock || selection.quantity >= Math.max(selection.remaining, 1)}
            onClick={() => selection.setQuantity(selection.quantity + 1)}
          >
            <Plus size={16} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
        {selection.inCart > 0 && <p className="purchase__hint">{selection.inCart} already in your bag</p>}
      </div>

      {selection.error && (
        <p id={errorId} className="purchase__error" role="alert">
          {selection.error}
        </p>
      )}

      <div className="purchase__actions">
        <button
          type="button"
          className="btn btn--primary purchase__add"
          disabled={selection.outOfStock}
          onClick={selection.submit}
        >
          {selection.outOfStock ? 'Out of stock' : 'Add to bag'}
        </button>
        <button
          type="button"
          className={`purchase__heart${wishlisted ? ' purchase__heart--on' : ''}`}
          aria-pressed={wishlisted}
          aria-label={`${wishlisted ? 'Remove' : 'Add'} ${product.name} ${wishlisted ? 'from' : 'to'} wishlist`}
          onClick={handleWishlist}
        >
          <Heart size={22} strokeWidth={1.5} fill={wishlisted ? 'currentColor' : 'none'} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
