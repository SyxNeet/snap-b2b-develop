import {createStorefrontApiClient} from '@shopify/storefront-api-client';
import {queryProductsByIdsGql} from './graphql';
import type {Product} from './interfaces';

const {shop, storefront_access_token} = window.sb2bGlData;
const storefrontApiClient = createStorefrontApiClient({
	storeDomain: shop.permanent_domain,
	apiVersion: '2024-07',
	publicAccessToken: storefront_access_token,
});

const getProductByIds = async (productIds: string[]): Promise<Product[]> => {
	if (productIds.length === 0) return [];
	const {data, errors} = await storefrontApiClient.request(
		queryProductsByIdsGql,
		{
			variables: {
				ids: productIds,
				country: (window as any).Shopify?.country ?? 'AR',
			},
		}
	);

	if (errors) {
		console.error(errors);
		throw new Error('Failed to fetch products');
	}

	return data.nodes.map((node: any) => {
		const {id, variants, collections} = node;
		return {
			id,
			variants: variants.nodes.map((variant: any) => ({
				id: variant.id,
				price: +variant.price.amount,
				compareAtPrice: variant.compareAtPrice
					? +variant.compareAtPrice.amount
					: undefined,
				productId: id,
				available: variant.availableForSale,
			})),
			collections: collections.nodes.map((collection: any) => collection.id),
		};
	});
};
