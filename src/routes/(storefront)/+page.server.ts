import type { PageServerLoad } from './$types';
import { CARD_PRODUCT_SELECT, toCardProduct, type CardProductRow } from '$lib/product-card';

type CategoryRow = { id: string; name: string };

// Supabase stub types lack Relationships — cast at query boundary
type QR<T> = { data: T | null; error: unknown };

export const load: PageServerLoad = async ({ locals }) => {
	const [categoriesResult, productsResult] = (await Promise.all([
		locals.supabase.from('categories').select('id, name').order('sort_order'),
		locals.supabase
			.from('products')
			.select(CARD_PRODUCT_SELECT)
			.eq('published', true)
			.order('created_at', { ascending: false })
			.limit(8)
	])) as unknown as [QR<CategoryRow[]>, QR<CardProductRow[]>];

	const featuredProducts = (productsResult.data ?? []).map(toCardProduct);

	return {
		categories: categoriesResult.data ?? [],
		featuredProducts
	};
};
