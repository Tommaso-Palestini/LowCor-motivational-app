import { toDateString } from "./dates";
import { locale } from "../i18n";

// Obiettivi di risparmio: { id, name, target, deposits: [{ id, amount, date }], createdAt }.
// Gli importi sono in centesimi interi, così le somme non perdono centesimi per strada.
export const SAVING_NAME_MAX = 40;
const AMOUNT_MAX = 100_000_000_00;

// "12,50" o "12.5" o "1.200" → centesimi; null se non è un importo positivo
export function parseAmount(text) {
  let clean = String(text ?? "").trim().replace(/[€\s]/g, "");
  if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(clean)) {
    clean = clean.replace(/\./g, "");
  }
  clean = clean.replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(clean)) {
    return null;
  }
  const cents = Math.round(Number(clean) * 100);
  return cents > 0 && cents <= AMOUNT_MAX ? cents : null;
}

export function formatMoney(cents, { compact = false } = {}) {
  return (cents / 100).toLocaleString(locale(), {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: compact || cents % 100 === 0 ? 0 : 2,
    maximumFractionDigits: compact ? 0 : 2,
  });
}

// { savings, id }; id è null se manca il nome o l'importo non è valido
export function addSaving(savings, { name, target }, now = new Date()) {
  const clean = String(name ?? "").trim().slice(0, SAVING_NAME_MAX);
  const cents = typeof target === "number" ? target : parseAmount(target);
  if (!clean || !cents || cents <= 0 || cents > AMOUNT_MAX) {
    return { savings, id: null };
  }
  const id = crypto.randomUUID();
  return { savings: [...savings, { id, name: clean, target: Math.round(cents), deposits: [], createdAt: now.toISOString() }], id };
}

export function deposit(savings, savingId, amount, now = new Date()) {
  if (!Number.isInteger(amount) || amount <= 0 || amount > AMOUNT_MAX) {
    return savings;
  }
  return savings.map((saving) =>
    saving.id === savingId
      ? { ...saving, deposits: [...saving.deposits, { id: crypto.randomUUID(), amount, date: toDateString(now) }] }
      : saving,
  );
}

export function deleteSaving(savings, savingId) {
  return savings.filter((saving) => saving.id !== savingId);
}

export function savedAmount(saving) {
  return saving.deposits.reduce((sum, item) => sum + item.amount, 0);
}

// Da 0 a 1: quanto è pieno il salvadanaio
export function fillRatio(saving) {
  return saving.target > 0 ? Math.min(savedAmount(saving) / saving.target, 1) : 0;
}

// Quante monete cadono per un versamento: una per i piccoli, fino a cinque per i grandi
export function coinsFor(amount) {
  return Math.min(5, Math.max(1, Math.ceil(Math.log10(amount / 100 + 1) * 2)));
}
