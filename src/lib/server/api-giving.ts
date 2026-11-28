import { error } from '@sveltejs/kit';
import { isObject, jsonObject } from './api';
import type { Giving } from './donor-giving';

export async function givingBody(request: Request): Promise<Giving> {
	const { amount, allocations, payment, confirmAmount } = await jsonObject(request);
	if (typeof amount !== 'number' || !Number.isInteger(amount) || amount < 1 || amount > 1000)
		error(400, 'Choose a monthly amount from 1 to 1000 euros.');
	if (payment !== 'demo' && payment !== 'checkout') error(400, 'Invalid payment mode.');
	if (
		confirmAmount !== undefined &&
		(typeof confirmAmount !== 'number' ||
			!Number.isInteger(confirmAmount) ||
			confirmAmount < 1 ||
			confirmAmount > 1000)
	)
		error(400, 'Invalid confirmed amount.');
	if (!Array.isArray(allocations) || allocations.length < 1 || allocations.length > 12)
		error(400, 'Choose between 1 and 12 organisations.');
	const slices = allocations.map((a: unknown) => {
		if (
			!isObject(a) ||
			typeof a.ngoId !== 'string' ||
			!a.ngoId ||
			a.ngoId.length > 100 ||
			typeof a.percent !== 'number' ||
			!Number.isFinite(a.percent) ||
			a.percent < 0 ||
			a.percent > 100
		)
			error(400, 'Invalid allocation.');
		return { ngoId: a.ngoId, percent: a.percent };
	});
	if (!slices.some((slice) => slice.percent > 0))
		error(400, 'Please give at least one organisation a share.');
	return {
		amount,
		ngoIds: slices.map((s) => s.ngoId),
		weights: slices.map((s) => s.percent),
		skip: payment === 'demo',
		confirmAmount
	};
}
