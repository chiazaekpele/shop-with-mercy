/** Columns a products query needs to build ProductCard props with toCardProduct. */
export const CARD_PRODUCT_SELECT = `
	id, name, price, sale_price,
	product_colours (
		colour_name, colour_hex, sort_order,
		product_images ( cloudinary_public_id, sort_order ),
		product_variants ( stock_quantity )
	)
`;

export type CardProductRow = {
	id: string;
	name: string;
	price: number;
	sale_price: number | null;
	product_colours: Array<{
		sort_order: number;
		product_images: Array<{ cloudinary_public_id: string; sort_order: number }>;
		product_variants: Array<{ stock_quantity: number }>;
	}>;
};

/** Cover image is the first image of the first colour; stock is summed across every variant. */
export function toCardProduct(p: CardProductRow) {
	const colours = [...p.product_colours].sort((a, b) => a.sort_order - b.sort_order);
	const first = colours[0];
	const images = first ? [...first.product_images].sort((a, b) => a.sort_order - b.sort_order) : [];
	const totalStock = p.product_colours
		.flatMap((c) => c.product_variants)
		.reduce((sum, v) => sum + Number(v.stock_quantity), 0);

	return {
		id: p.id,
		name: p.name,
		price: p.price,
		salePrice: p.sale_price,
		coverPublicId: images[0]?.cloudinary_public_id ?? null,
		totalStock
	};
}
