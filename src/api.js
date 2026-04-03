/**
 * api.js — All Supabase database operations for BudgetTracker.
 *
 * Tables:
 *   expenses        (id, user_id, description, amount, category, date, created_at)
 *   bank_accounts   (id, user_id, balance, updated_at)          ← one row per user
 *   bank_transactions (id, user_id, description, amount, type, date, created_at)
 *   budgets         (id, user_id, year, month, amount)           ← one row per user/month
 */

import { supabase } from "./supabaseClient";

// ─── Auth ────────────────────────────────────────────────────────────────────

export async function signUp(email, password, fullName) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName } },
  });
  if (error) throw error;
  return data;
}

export async function signIn(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function getSession() {
  const { data } = await supabase.auth.getSession();
  return data.session;
}

export function onAuthStateChange(callback) {
  return supabase.auth.onAuthStateChange((_event, session) => callback(session));
}

// ─── Expenses ─────────────────────────────────────────────────────────────────

export async function fetchExpenses(userId, year, month) {
  // Build date range for the given month
  const from = `${year}-${String(month + 1).padStart(2, "0")}-01`;
  const to   = new Date(year, month + 1, 0).toISOString().slice(0, 10); // last day of month

  const { data, error } = await supabase
    .from("expenses")
    .select("*")
    .eq("user_id", userId)
    .gte("date", from)
    .lte("date", to)
    .order("date", { ascending: false });

  if (error) throw error;
  return data;
}

export async function addExpense(userId, { description, amount, category, date }) {
  const { data, error } = await supabase
    .from("expenses")
    .insert({ user_id: userId, description, amount, category, date })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteExpense(id) {
  const { error } = await supabase.from("expenses").delete().eq("id", id);
  if (error) throw error;
}

// ─── Budgets ──────────────────────────────────────────────────────────────────

export async function fetchBudget(userId, year, month) {
  const { data, error } = await supabase
    .from("budgets")
    .select("amount")
    .eq("user_id", userId)
    .eq("year", year)
    .eq("month", month)
    .maybeSingle(); // returns null if not found (no error)
  if (error) throw error;
  return data?.amount ?? 0;
}

export async function setBudget(userId, year, month, amount) {
  // Upsert: insert or update if (user_id, year, month) already exists
  const { error } = await supabase
    .from("budgets")
    .upsert({ user_id: userId, year, month, amount }, { onConflict: "user_id,year,month" });
  if (error) throw error;
}

// ─── Bank account ─────────────────────────────────────────────────────────────

export async function fetchBankAccount(userId) {
  const { data, error } = await supabase
    .from("bank_accounts")
    .select("balance")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  return data?.balance ?? 0;
}

export async function setBankBalance(userId, balance) {
  const { error } = await supabase
    .from("bank_accounts")
    .upsert({ user_id: userId, balance, updated_at: new Date().toISOString() }, { onConflict: "user_id" });
  if (error) throw error;
}

// ─── Bank transactions ────────────────────────────────────────────────────────

export async function fetchBankTransactions(userId) {
  const { data, error } = await supabase
    .from("bank_transactions")
    .select("*")
    .eq("user_id", userId)
    .order("date", { ascending: false });
  if (error) throw error;
  return data;
}

export async function addBankTransaction(userId, { description, amount, type, date }) {
  const { data, error } = await supabase
    .from("bank_transactions")
    .insert({ user_id: userId, description, amount, type, date })
    .select()
    .single();
  if (error) throw error;

  // Update running balance
  const current = await fetchBankAccount(userId);
  const newBalance = type === "credit" ? current + amount : current - amount;
  await setBankBalance(userId, newBalance);

  return data;
}

export async function deleteBankTransaction(userId, tx) {
  const { error } = await supabase.from("bank_transactions").delete().eq("id", tx.id);
  if (error) throw error;

  // Reverse the effect on balance
  const current = await fetchBankAccount(userId);
  const newBalance = tx.type === "credit" ? current - tx.amount : current + tx.amount;
  await setBankBalance(userId, newBalance);
}
