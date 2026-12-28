<script lang="ts">
	import { enhance } from '$app/forms';
	import type { PageData, ActionData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	const STATUSES = ['all', 'pending', 'paid', 'fulfilled', 'delivered', 'cancelled', 'refunded'];

	const STATUS_LABELS: Record<string, string> = {
		pending: 'Pending', paid: 'Paid', fulfilled: 'Fulfilled',
		delivered: 'Delivered', cancelled: 'Cancelled', refunded: 'Refunded'
	};

	const VALID_NEXT: Record<string, string[]> = {
		pending: ['paid', 'cancelled'],
		paid: ['fulfilled', 'cancelled'],
		fulfilled: ['delivered', 'cancelled'],
		delivered: ['refunded'],
		cancelled: ['refunded'],
		refunded: []
	};

	function formatNaira(naira: number) {
		return '₦' + Math.round(naira).toLocaleString('en-NG');
	}

	function formatDate(iso: string) {
		return new Date(iso).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' });
	}

	let fromVal = $state(data.from ?? '');
	let toVal   = $state(data.to   ?? '');

	$effect(() => { fromVal = data.from ?? ''; });
	$effect(() => { toVal   = data.to   ?? ''; });

	let copyFeedback = $state('');

	async function copyOrders() {
		const lines: string[] = [];

		for (const o of data.orders) {
			lines.push(`Order #${o.order_number} — ${formatDate(o.created_at)}`);
			lines.push(`${o.customer_name} | ${o.customer_phone ?? '—'}`);
			lines.push(`Address: ${o.delivery_address ?? 'Not provided'}`);
			lines.push(`Status: ${STATUS_LABELS[o.status] ?? o.status} | Total: ${formatNaira(Number(o.subtotal))}`);
			if (Array.isArray(o.order_items) && o.order_items.length > 0) {
				for (const item of o.order_items as any[]) {
					lines.push(`• ${item.product_name}, ${item.size}, ${item.colour_name} x${item.quantity}`);
				}
			}
			lines.push('');
		}

		await navigator.clipboard.writeText(lines.join('\n').trim());
		copyFeedback = 'Copied!';
		setTimeout(() => (copyFeedback = ''), 2000);
	}
</script>

<svelte:head><title>Orders — SWM Admin</title></svelte:head>

<div class="page">
	<h1 class="page-title">Orders</h1>

	{#if form?.error}
		<p class="alert-error" role="alert">{form.error}</p>
	{/if}

	<!-- Date filter -->
	<form method="GET" action="/admin/orders" class="date-row">
		<input type="hidden" name="status" value={data.status} />
		<input type="hidden" name="q" value={data.q} />
		<label class="date-label">
			<span>Start date</span>
			<input type="date" name="from" bind:value={fromVal} class="date-input" />
		</label>
		<label class="date-label">
			<span>End date</span>
			<input type="date" name="to" bind:value={toVal} class="date-input" />
		</label>
		<button type="submit" class="btn btn-outline show-btn">Show orders</button>
		{#if fromVal || toVal}
			<a href="/admin/orders?status={data.status}" class="clear-link">Clear dates</a>
		{/if}
		{#if data.orders.length > 0}
			<button type="button" class="copy-icon-btn" onclick={copyOrders} title="Copy all orders to clipboard" aria-label="Copy all orders">
				{#if copyFeedback}
					<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
				{:else}
					<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
				{/if}
			</button>
		{/if}
	</form>

	<!-- Search -->
	<form method="GET" action="/admin/orders" class="search-bar">
		<input type="hidden" name="status" value={data.status} />
		<input type="hidden" name="from" value={data.from} />
		<input type="hidden" name="to" value={data.to} />
		<input type="search" name="q" value={data.q} placeholder="Search name, email or order #" class="search-input" />
		<button type="submit" class="btn btn-outline">Search</button>
	</form>

	<!-- Status filter tabs -->
	<nav class="status-tabs" aria-label="Filter by status">
		{#each STATUSES as s}
			<a
				href="/admin/orders?status={s}{data.q ? `&q=${encodeURIComponent(data.q)}` : ''}{data.from ? `&from=${data.from}` : ''}{data.to ? `&to=${data.to}` : ''}"
				class="tab"
				class:active={data.status === s}
			>{s === 'all' ? 'All' : STATUS_LABELS[s]}</a>
		{/each}
	</nav>

	{#if data.orders.length === 0}
		<p class="empty">No orders found.</p>
	{:else}
		<div class="table-wrap">
			<table class="orders-table">
				<thead>
					<tr>
						<th>Order #</th>
						<th>Customer</th>
						<th>Date</th>
						<th>Status</th>
						<th>Amount</th>
						<th>Next action</th>
					</tr>
				</thead>
				<tbody>
					{#each data.orders as order (order.id)}
						<tr>
							<td>
								<a href="/admin/orders/{order.id}" class="order-link">
									#{order.order_number}
								</a>
							</td>
							<td>
								<div class="customer-name">{order.customer_name}</div>
								<div class="customer-email">{order.customer_email}</div>
							</td>
							<td class="date-cell">{formatDate(order.created_at)}</td>
							<td><span class="badge badge-{order.status}">{STATUS_LABELS[order.status]}</span></td>
							<td class="amount-cell">{formatNaira(order.subtotal)}</td>
							<td>
								{#if VALID_NEXT[order.status]?.length}
									<form method="POST" action="?/updateStatus" use:enhance>
										<input type="hidden" name="id" value={order.id} />
										<select name="status" class="status-select" onchange={(e) => e.currentTarget.closest('form')?.requestSubmit()}>
											<option value="" disabled selected>Move to…</option>
											{#each VALID_NEXT[order.status] as next}
												<option value={next}>{STATUS_LABELS[next]}</option>
											{/each}
										</select>
									</form>
								{:else}
									<span class="terminal">—</span>
								{/if}
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/if}
</div>

<style>
	.page { display: flex; flex-direction: column; gap: var(--space-lg); }

	.page-title { font-size: var(--text-h1); }

	.alert-error {
		background: rgba(188, 108, 37, 0.10);
		color: var(--color-copperwood);
		border: 1px solid rgba(188, 108, 37, 0.30);
		border-radius: var(--radius-sm);
		padding: var(--space-sm) var(--space-md);
		font-size: var(--text-small);
		max-width: none;
	}

	.status-tabs {
		display: flex;
		gap: 2px;
		flex-wrap: wrap;
	}

	.tab {
		padding: 6px 14px;
		font-size: var(--text-small);
		font-weight: 500;
		color: var(--text-secondary);
		text-decoration: none;
		border-radius: var(--radius-sm);
		transition: background var(--transition-fast), color var(--transition-fast);
	}

	.tab:hover { background: var(--bg-raised); color: var(--text-primary); }
	.tab.active { background: var(--color-black-forest); color: var(--color-cornsilk); }

	.date-row {
		display: flex;
		align-items: flex-end;
		gap: var(--space-sm);
		flex-wrap: wrap;
	}

	.date-label {
		display: flex;
		flex-direction: column;
		gap: 6px;
		font-size: var(--text-small);
		font-weight: 600;
		color: var(--text-primary);
	}

	.date-input {
		width: 145px;
		flex-shrink: 0;
	}

	.show-btn {
		flex-shrink: 0;
	}

	.clear-link {
		font-size: var(--text-small);
		color: var(--text-secondary);
		text-decoration: underline;
		cursor: pointer;
	}

	.search-bar {
		display: flex;
		gap: var(--space-sm);
	}

	.search-input {
		flex: 1;
		min-width: 0;
	}

	.copy-icon-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 38px;
		height: 38px;
		padding: 0;
		background: var(--bg-raised);
		border: 1px solid var(--border-color);
		border-radius: var(--radius-sm);
		color: var(--text-primary);
		cursor: pointer;
		flex-shrink: 0;
		transition: background var(--transition-fast), color var(--transition-fast);
	}

	.copy-icon-btn:hover {
		background: var(--color-black-forest);
		color: var(--color-cornsilk);
		border-color: var(--color-black-forest);
	}

	.empty {
		color: var(--text-secondary);
		font-size: var(--text-small);
		max-width: none;
	}

	.table-wrap { overflow-x: auto; }

	.orders-table {
		width: 100%;
		border-collapse: collapse;
		font-size: var(--text-small);
	}

	.orders-table th {
		text-align: left;
		padding: var(--space-xs) var(--space-sm);
		font-size: var(--text-micro);
		font-weight: 600;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--text-secondary);
		border-bottom: 1px solid var(--border-color);
		white-space: nowrap;
	}

	.orders-table td {
		padding: var(--space-sm);
		border-bottom: 1px solid var(--border-color);
		vertical-align: middle;
	}

	.order-link {
		font-weight: 600;
		color: var(--text-primary);
		text-decoration: none;
	}

	.order-link:hover { text-decoration: underline; }

	.customer-name { font-weight: 500; }
	.customer-email { font-size: var(--text-micro); color: var(--text-secondary); }

	.date-cell { white-space: nowrap; color: var(--text-secondary); }
	.amount-cell { font-weight: 600; white-space: nowrap; }

	.badge {
		display: inline-block;
		padding: 2px 8px;
		border-radius: 999px;
		font-size: var(--text-micro);
		font-weight: 600;
		letter-spacing: 0.04em;
		text-transform: uppercase;
	}

	.badge-pending  { background: #e5e7eb; color: #374151; }
	.badge-paid     { background: #dbeafe; color: #1e40af; }
	.badge-fulfilled { background: #fef3c7; color: #92400e; }
	.badge-delivered { background: #d1fae5; color: #065f46; }
	.badge-cancelled { background: #fee2e2; color: #991b1b; }
	.badge-refunded  { background: #ede9fe; color: #5b21b6; }

	.status-select {
		font-size: var(--text-micro);
		padding: 4px 8px;
		border: 1px solid var(--border-color);
		border-radius: var(--radius-sm);
		background: var(--bg-page);
		color: var(--text-primary);
		cursor: pointer;
	}

	.terminal { color: var(--text-secondary); }
</style>
