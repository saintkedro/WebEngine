import type { ReactNode } from 'react';
import {
  hasText,
  type CatalogItem,
  type CatalogItemType,
  type CatalogueSource,
  type Cta,
} from '@eds/content-model';
import {
  CardGrid,
  CtaLink,
  ImageSlot,
  SectionFrame,
  sentenceCase,
  type CardData,
} from './primitives.tsx';
import type { RenderContext, SectionProps } from './types.ts';

// Sections that draw their items from the business catalogue.

function selectItems(
  ctx: RenderContext,
  source: CatalogueSource,
  limit: number,
  types?: CatalogItemType[],
): CatalogItem[] {
  let items = ctx.catalogue.items.filter((item) => !types || types.includes(item.type));
  if (source.kind === 'featured') items = items.filter((item) => item.featured);
  if (source.kind === 'category')
    items = items.filter((item) => item.categoryKey === source.categoryKey);
  return items.slice(0, limit);
}

function itemCta(item: CatalogItem, ctx: RenderContext): Cta | undefined {
  if (item.availability === 'unavailable') return undefined;
  if (item.type === 'product' && ctx.business.whatsapp) {
    return {
      label: 'Ask about this',
      target: { kind: 'whatsapp', message: `Hello, I am interested in ${item.name}` },
    };
  }
  return { label: 'Enquire', target: { kind: 'form' } };
}

function attributeLines(item: CatalogItem): string[] {
  return Object.entries(item.attributes)
    .filter(([, value]) => value !== false && value !== '')
    .slice(0, 4)
    .map(([key, value]) => (value === true ? sentenceCase(key) : `${sentenceCase(key)}: ${value}`));
}

function availabilityBadge(item: CatalogItem): string | undefined {
  if (item.availability === 'unavailable') return 'Currently unavailable';
  if (item.availability === 'by_request') return 'By request';
  return undefined;
}

function toCard(item: CatalogItem, ctx: RenderContext, showPrices: boolean): CardData {
  return {
    key: item.id,
    title: item.name,
    body: item.summary,
    image: item.image,
    meta: attributeLines(item),
    price: showPrices ? item.priceText : undefined,
    badge: availabilityBadge(item),
    cta: itemCta(item, ctx),
  };
}

function Empty({ ctx, what }: { ctx: RenderContext; what: string }): ReactNode {
  // A live site shows nothing rather than an empty promise; previews explain the gap.
  return ctx.mode === 'live' ? null : (
    <p className="eds-empty">{what} you add to your catalogue appear here.</p>
  );
}

function ItemSection({
  id,
  type,
  variant,
  heading,
  intro,
  items,
  ctx,
  showPrices,
  layout,
  what,
}: {
  id: string;
  type: SectionProps['type'];
  variant: string;
  heading?: string | undefined;
  intro?: string | undefined;
  items: CatalogItem[];
  ctx: RenderContext;
  showPrices: boolean;
  layout: 'grid' | 'list';
  what: string;
}): ReactNode {
  if (items.length === 0 && ctx.mode === 'live') return null;
  return (
    <SectionFrame id={id} type={type} variant={variant} heading={heading} intro={intro}>
      {items.length === 0 ? (
        <Empty ctx={ctx} what={what} />
      ) : (
        <CardGrid
          ctx={ctx}
          layout={layout}
          items={items.map((item) => toCard(item, ctx, showPrices))}
        />
      )}
    </SectionFrame>
  );
}

export const ItemGrid = ({ id, type, variant, content, ctx }: SectionProps<'item_grid'>) => (
  <ItemSection
    id={id}
    type={type}
    variant={variant}
    heading={content.heading}
    intro={content.intro}
    items={selectItems(ctx, content.source, content.limit)}
    ctx={ctx}
    showPrices={content.showPrices}
    layout="grid"
    what="Items"
  />
);

export const ItemList = ({ id, type, variant, content, ctx }: SectionProps<'item_list'>) => (
  <ItemSection
    id={id}
    type={type}
    variant={variant}
    heading={content.heading}
    intro={content.intro}
    items={selectItems(ctx, content.source, content.limit)}
    ctx={ctx}
    showPrices={content.showPrices}
    layout="list"
    what="Items"
  />
);

export const FeaturedItems = ({
  id,
  type,
  variant,
  content,
  ctx,
}: SectionProps<'featured_items'>) => (
  <ItemSection
    id={id}
    type={type}
    variant={variant}
    heading={content.heading}
    intro={content.intro}
    items={selectItems(ctx, { kind: 'featured' }, content.limit)}
    ctx={ctx}
    showPrices={content.showPrices}
    layout="grid"
    what="Featured items"
  />
);

export const PropertyGrid = ({
  id,
  type,
  variant,
  content,
  ctx,
}: SectionProps<'property_grid'>) => (
  <ItemSection
    id={id}
    type={type}
    variant={variant}
    heading={content.heading}
    intro={content.intro}
    items={selectItems(ctx, content.source, content.limit, ['property'])}
    ctx={ctx}
    showPrices={content.showPrices}
    layout={variant === 'list' ? 'list' : 'grid'}
    what="Properties"
  />
);

export const RoomList = ({ id, type, variant, content, ctx }: SectionProps<'room_list'>) => (
  <ItemSection
    id={id}
    type={type}
    variant={variant}
    heading={content.heading}
    intro={content.intro}
    items={selectItems(ctx, { kind: 'all' }, content.limit, ['room'])}
    ctx={ctx}
    showPrices={content.showPrices}
    layout={variant === 'list' ? 'list' : 'grid'}
    what="Rooms"
  />
);

function Rows({ items, showPrices }: { items: CatalogItem[]; showPrices: boolean }): ReactNode {
  return (
    <ul className="eds-rows">
      {items.map((item) => {
        const attrs = attributeLines(item);
        const badge = availabilityBadge(item);
        return (
          <li key={item.id} className="eds-row">
            <div className="eds-row__head">
              <span className="eds-row__name">{item.name}</span>
              <span className="eds-row__dots" aria-hidden="true" />
              {showPrices && hasText(item.priceText) ? (
                <span className="eds-price">{item.priceText}</span>
              ) : null}
            </div>
            {hasText(item.summary) ? <p className="eds-row__text">{item.summary}</p> : null}
            {attrs.length > 0 || badge ? (
              <div className="eds-card__chips">
                {badge ? <span className="eds-badge">{badge}</span> : null}
                {attrs.map((line) => (
                  <span key={line} className="eds-chip">
                    {line}
                  </span>
                ))}
              </div>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

export function PriceList({
  id,
  type,
  variant,
  content,
  ctx,
}: SectionProps<'price_list'>): ReactNode {
  const items = selectItems(ctx, content.source, content.limit);
  if (items.length === 0 && ctx.mode === 'live') return null;
  return (
    <SectionFrame
      id={id}
      type={type}
      variant={variant}
      heading={content.heading}
      intro={content.intro}
    >
      {items.length === 0 ? (
        <Empty ctx={ctx} what="Items" />
      ) : (
        <Rows items={items} showPrices={content.showPrices} />
      )}
    </SectionFrame>
  );
}

function groupByCategory(ctx: RenderContext, items: CatalogItem[], onlyKeys?: string[]) {
  const groups: { key: string; name: string; items: CatalogItem[] }[] = [];
  for (const category of ctx.catalogue.categories) {
    if (onlyKeys && onlyKeys.length > 0 && !onlyKeys.includes(category.key)) continue;
    const inCategory = items.filter((item) => item.categoryKey === category.key);
    if (inCategory.length > 0)
      groups.push({ key: category.key, name: category.name, items: inCategory });
  }
  return groups;
}

export function Menu({ id, type, variant, content, ctx }: SectionProps<'menu'>): ReactNode {
  const items = ctx.catalogue.items.filter((item) => item.type === 'menu_item');
  const groups = groupByCategory(ctx, items, content.categoryKeys);
  if (groups.length === 0 && ctx.mode === 'live') return null;
  return (
    <SectionFrame
      id={id}
      type={type}
      variant={variant}
      heading={content.heading}
      intro={content.intro}
    >
      {groups.length === 0 ? <Empty ctx={ctx} what="Menu items" /> : null}
      <div className="eds-menu">
        {groups.map((group) => (
          <div key={group.key} className="eds-menu__group">
            <h3>{group.name}</h3>
            <Rows items={group.items} showPrices={content.showPrices} />
          </div>
        ))}
      </div>
      {hasText(content.note) ? <p className="eds-note">{content.note}</p> : null}
    </SectionFrame>
  );
}

export function CategoryTabs({
  id,
  type,
  variant,
  content,
  ctx,
}: SectionProps<'category_tabs'>): ReactNode {
  const groups = groupByCategory(ctx, ctx.catalogue.items);
  if (groups.length === 0 && ctx.mode === 'live') return null;
  return (
    <SectionFrame
      id={id}
      type={type}
      variant={variant}
      heading={content.heading}
      intro={content.intro}
    >
      {groups.length === 0 ? (
        <Empty ctx={ctx} what="Items" />
      ) : (
        <>
          <nav className="eds-tabs" aria-label="Categories">
            <ul>
              {groups.map((group) => (
                <li key={group.key}>
                  <a href={`#c-${id}-${group.key}`}>{group.name}</a>
                </li>
              ))}
            </ul>
          </nav>
          {groups.map((group) => (
            <div key={group.key} id={`c-${id}-${group.key}`} className="eds-category">
              <h3>{group.name}</h3>
              <CardGrid
                ctx={ctx}
                layout="grid"
                items={group.items
                  .slice(0, content.itemsPerCategory)
                  .map((item) => toCard(item, ctx, content.showPrices))}
              />
            </div>
          ))}
        </>
      )}
    </SectionFrame>
  );
}

export function PropertyDetail({
  id,
  type,
  variant,
  content,
  ctx,
}: SectionProps<'property_detail'>): ReactNode {
  const item = ctx.catalogue.items.find(
    (i) => i.type === 'property' && i.slug === content.itemSlug,
  );
  if (!item) {
    return ctx.mode === 'live' ? null : (
      <SectionFrame id={id} type={type} variant={variant}>
        <p className="eds-empty">Choose a property from your catalogue to show its details here.</p>
      </SectionFrame>
    );
  }
  return (
    <SectionFrame id={id} type={type} variant={variant} heading={item.name}>
      <div className="eds-split">
        <div className="eds-split__media">
          <ImageSlot image={item.image} ctx={ctx} />
        </div>
        <div className="eds-split__text">
          {hasText(item.priceText) ? <p className="eds-price">{item.priceText}</p> : null}
          {hasText(item.summary) ? <p>{item.summary}</p> : null}
          <ul className="eds-meta">
            {attributeLines(item).map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          {hasText(item.description) ? <p>{item.description}</p> : null}
          {content.showEnquiry ? (
            <CtaLink
              cta={{ label: 'Enquire about this property', target: { kind: 'form' } }}
              ctx={ctx}
            />
          ) : null}
        </div>
      </div>
    </SectionFrame>
  );
}
