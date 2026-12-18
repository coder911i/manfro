import React from 'react';
import { formatINR } from '../../data/seedData';
import { Product } from '../../types/store';
import { SmartImage } from '../SmartImage';
import { GlassButton } from './GlassButton';

interface ProductCardProps {
  product: Product;
  isWished: boolean;
  ratingAvg: number;
  ratingCount: number;
  onOpen: () => void;
  onToggleWishlist: () => void;
  onAddToCart: () => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  isWished,
  ratingAvg,
  ratingCount,
  onOpen,
  onToggleWishlist,
  onAddToCart,
}) => {
  const outOfStock = product.stock <= 0 || product.stockStatus === 'out_of_stock';
  const hasVariants = product.variants.length > 1;
  const discPct =
    product.mrp > product.price ? Math.round(((product.mrp - product.price) / product.mrp) * 100) : 0;

  const statusTag = outOfStock
    ? 'Out of Stock'
    : product.stockStatus === 'pre_order'
    ? 'Pre-Order'
    : product.isNewArrival
    ? 'New Arrival'
    : product.isBestSeller
    ? 'Best Seller'
    : null;

  return (
    <article className="glass-card rounded-2xl overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-[0_18px_38px_-14px_rgba(0,104,116,0.2)] group">
      <div className="relative bg-light-surface-container-low/70 overflow-hidden aspect-[4/3]">
        <button
          type="button"
          onClick={onOpen}
          className="block w-full h-full focus-visible:outline-none"
          aria-label={`View details for ${product.name}`}
        >
          <SmartImage
            imageKey={product.imageKey}
            alt={product.name}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </button>

        {statusTag && (
          <span
            className={`absolute top-3 left-3 px-2.5 py-1 rounded-lg backdrop-blur-md text-[11px] font-label font-semibold border ${
              outOfStock
                ? 'bg-error/90 text-white border-error/50'
                : product.stockStatus === 'pre_order'
                ? 'bg-antique-gold/95 text-space-black border-white/40'
                : 'bg-midnight-navy/75 text-white border-white/20'
            }`}
          >
            {statusTag}
          </span>
        )}

        <button
          type="button"
          onClick={onToggleWishlist}
          aria-label={isWished ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          className={`absolute top-3 right-3 min-w-[40px] min-h-[40px] rounded-full backdrop-blur-md border flex items-center justify-center transition-all duration-150 ${
            isWished
              ? 'bg-error/90 text-white border-white/40 shadow-md'
              : 'bg-white/85 text-light-on-surface border-white/80 hover:text-error hover:bg-white shadow-sm'
          }`}
        >
          <span className="material-symbols-outlined text-title-md">
            {isWished ? 'favorite' : 'favorite_border'}
          </span>
        </button>
      </div>

      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="flex flex-col gap-1.5 min-w-0">
          <div className="flex items-center justify-between gap-2 text-xs text-light-on-surface-variant">
            <span className="font-label font-semibold text-light-primary truncate">
              {product.category}
            </span>
            <span className="font-mono text-[11px] truncate shrink-0">{product.graha}</span>
          </div>

          <button
            type="button"
            onClick={onOpen}
            className="text-left font-title text-title-md text-light-on-surface hover:text-light-primary transition-colors line-clamp-2"
          >
            {product.name}
          </button>

          <p className="font-body text-xs text-light-on-surface-variant line-clamp-2">
            {product.subtitle}
          </p>

          {ratingCount > 0 && (
            <div className="font-mono text-xs text-warning tabular-nums flex items-center gap-1 pt-0.5">
              <span>{ratingAvg.toFixed(1)} ★</span>
              <span className="text-light-on-surface-variant">({ratingCount})</span>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-3 pt-3 border-t border-light-outline-variant/70">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-2 tabular-nums">
              <span className="font-mono text-title-md text-light-on-surface font-semibold">
                {formatINR(product.price)}
              </span>
              {product.mrp > product.price && (
                <>
                  <span className="font-mono text-xs text-light-on-surface-variant line-through">
                    {formatINR(product.mrp)}
                  </span>
                  <span className="font-label text-xs text-success font-semibold">
                    {discPct}% off
                  </span>
                </>
              )}
            </div>
            <span className="font-mono text-[11px] text-light-on-surface-variant tabular-nums">
              {outOfStock ? 'Unavailable' : `${product.stock} left`}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <GlassButton
              variant={hasVariants || outOfStock ? 'secondary' : 'outline'}
              size="sm"
              onClick={onOpen}
              className="flex-1"
            >
              {hasVariants ? 'Select Options' : 'View Details'}
            </GlassButton>
            {!outOfStock && !hasVariants && (
              <GlassButton variant="primary" size="sm" onClick={onAddToCart} className="flex-1">
                Add to Bag
              </GlassButton>
            )}
          </div>
        </div>
      </div>
    </article>
  );
};
