import type { Asset, AssetDraft, AssetTransactionDraft, AssetValuation, AssetValuationDraft } from "../../types/finance.ts";

export function createAssetId() {
  return `asset-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function createAssetValuationId() {
  return `valuation-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function createAssetTransactionId() {
  return `asset-transaction-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function latestAssetValuation(asset: Asset): AssetValuation | null {
  if (asset.valuations.length) return [...asset.valuations].sort((left, right) => right.date.localeCompare(left.date))[0];
  if (asset.currentValue !== undefined && asset.valuationDate) return { id: `${asset.id}-current`, date: asset.valuationDate, value: asset.currentValue, source: "manual" };
  return null;
}

export function assetMetrics(asset: Asset) {
  const latest = latestAssetValuation(asset);
  const realizedGain = asset.transactions.reduce((total, transaction) => total + (transaction.realizedGain || 0), 0);
  const unrealizedGain = latest ? latest.value - asset.cost : null;
  return { latest, investedAmount: asset.cost, currentValue: latest?.value ?? null, unrealizedGain, realizedGain, totalGain: unrealizedGain === null ? realizedGain : unrealizedGain + realizedGain, valuationAvailable: latest !== null };
}

export function maturityState(asset: Asset, today = new Date()) {
  if (!asset.maturityDate) return { label: "No maturity", tone: "neutral" };
  const date = new Date(`${asset.maturityDate}T00:00:00`);
  if (Number.isNaN(date.getTime())) return { label: "Date unavailable", tone: "neutral" };
  if (date.getTime() < today.getTime()) return { label: "Matured", tone: "matured" };
  return { label: "Matures " + formatShortDate(asset.maturityDate), tone: "upcoming" };
}

export function upsertAsset(assets: Asset[], draft: AssetDraft, existingId?: string) {
  if (existingId) return assets.map((asset) => asset.id === existingId ? { ...asset, ...draft } : asset);
  return [{ ...draft, id: createAssetId(), valuations: [], transactions: [] }, ...assets];
}

export function appendAssetValuation(assets: Asset[], assetId: string, draft: AssetValuationDraft) {
  const valuation: AssetValuation = { ...draft, id: createAssetValuationId(), source: "manual" };
  return assets.map((asset) => asset.id === assetId
    ? { ...asset, valuationDate: draft.date, currentValue: draft.value, valuations: [...asset.valuations, valuation] }
    : asset);
}

export function appendAssetTransaction(assets: Asset[], assetId: string, draft: AssetTransactionDraft) {
  return assets.map((asset) => asset.id === assetId ? { ...asset, transactions: [...asset.transactions, { ...draft, id: createAssetTransactionId() }] } : asset);
}

function formatShortDate(value: string) {
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" }).format(date);
}
