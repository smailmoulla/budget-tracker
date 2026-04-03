import { useState, useEffect, useCallback } from "react";
import {
  fetchExpenses, addExpense, deleteExpense,
  fetchBudget, setBudget,
  fetchBankAccount, setBankBalance,
  fetchBankTransactions, addBankTransaction, deleteBankTransaction,
  signOut,
} from "./api";

// ── Config ───────────────────────────────────────────────────────────────────
const CATEGORIES = [
  { id: "food",          label: "Food & Dining",    icon: "🍽️", color: "bg-orange-500/20 text-orange-300 border-orange-500/30" },
  { id: "transport",     label: "Transport",         icon: "🚗", color: "bg-blue-500/20 text-blue-300 border-blue-500/30" },
  { id: "shopping",      label: "Shopping",          icon: "🛍️", color: "bg-pink-500/20 text-pink-300 border-pink-500/30" },
  { id: "health",        label: "Health",            icon: "💊", color: "bg-green-500/20 text-green-300 border-green-500/30" },
  { id: "entertainment", label: "Entertainment",     icon: "🎬", color: "bg-purple-500/20 text-purple-300 border-purple-500/30" },
  { id: "bills",         label: "Bills & Utilities", icon: "📄", color: "bg-yellow-500/20 text-yellow-300 border-yellow-500/30" },
  { id: "other",         label: "Other",             icon: "📦", color: "bg-gray-500/20 text-gray-300 border-gray-500/30" },
];

const MONTHS = [
  "January","February","March","April","May","June",
  "July","August","September","October","November","December",
];

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "bank",     label: "Bank Account" },
];

// ── Helpers ──────────────────────────────────────────────────────────────────
const now   = new Date();
const TODAY = now.toISOString().slice(0, 10);
const fmt   = (n) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);
const getCat = (id) => CATEGORIES.find((c) => c.id === id) ?? CATEGORIES.at(-1);

// ── Reusable UI ──────────────────────────────────────────────────────────────
function Modal({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4">
      <div className="w-full max-w-sm bg-gray-900 border border-gray-700 rounded-2xl p-6 shadow-2xl">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-bold text-lg text-gray-100">{title}</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-200 text-xl leading-none transition">✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

function Field({ label, type = "text", value, onChange }) {
  return (
    <div className="mb-4">
      <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-4 py-2.5 rounded-lg bg-gray-950 border border-gray-700 text-gray-100
                   text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/30 transition"
      />
    </div>
  );
}

function PrimaryBtn({ onClick, children, className = "", disabled }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60
                  text-white text-sm font-bold transition ${className}`}
    >
      {children}
    </button>
  );
}

function StatCard({ label, value, sub, accent }) {
  return (
    <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5 flex flex-col gap-1">
      <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{label}</span>
      <span className={`text-3xl font-black tracking-tight ${accent ?? "text-gray-100"}`}>{value}</span>
      {sub && <span className="text-xs text-gray-500 mt-0.5">{sub}</span>}
    </div>
  );
}

function SpendBar({ spent, budget }) {
  const pct   = budget > 0 ? Math.min((spent / budget) * 100, 100) : 0;
  const color = pct > 90 ? "bg-red-500" : pct > 65 ? "bg-yellow-500" : "bg-indigo-500";
  return (
    <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5">
      <div className="flex justify-between text-xs text-gray-400 mb-2">
        <span className="font-semibold uppercase tracking-wide">Monthly spend</span>
        <span>{pct.toFixed(0)}% of budget used</span>
      </div>
      <div className="h-3 bg-gray-800 rounded-full overflow-hidden">
        <div className={`h-full rounded-full transition-all duration-700 ${color}`} style={{ width: `${pct}%` }} />
      </div>
      <div className="flex justify-between mt-2 text-xs text-gray-500">
        <span>{fmt(spent)} spent</span>
        <span>{fmt(Math.max(budget - spent, 0))} left</span>
      </div>
    </div>
  );
}

function CategoryBreakdown({ expenses }) {
  const totals = CATEGORIES
    .map((cat) => ({ ...cat, total: expenses.filter((e) => e.category === cat.id).reduce((s, e) => s + e.amount, 0) }))
    .filter((c) => c.total > 0)
    .sort((a, b) => b.total - a.total);

  if (!totals.length)
    return <p className="text-gray-600 text-sm text-center py-6">No expenses this month.</p>;

  const max = totals[0].total;
  return (
    <div className="space-y-3">
      {totals.map((cat) => (
        <div key={cat.id} className="flex items-center gap-3">
          <span className="text-base w-6 text-center">{cat.icon}</span>
          <div className="flex-1">
            <div className="flex justify-between text-xs mb-1">
              <span className="text-gray-300 font-medium">{cat.label}</span>
              <span className="text-gray-400">{fmt(cat.total)}</span>
            </div>
            <div className="h-1.5 bg-gray-800 rounded-full overflow-hidden">
              <div className="h-full bg-indigo-500 rounded-full transition-all duration-500"
                   style={{ width: `${(cat.total / max) * 100}%` }} />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function ExpenseRow({ expense, onDelete }) {
  const cat = getCat(expense.category);
  return (
    <div className="flex items-center gap-3 py-3 border-b border-gray-800 last:border-0 group">
      <span className={`text-lg w-9 h-9 flex items-center justify-center rounded-xl border text-sm ${cat.color}`}>
        {cat.icon}
      </span>
      <div className="flex-1 min-w-0">
        <p className="text-sm text-gray-200 font-medium truncate">{expense.description}</p>
        <p className="text-xs text-gray-500">{cat.label} · {expense.date}</p>
      </div>
      <span className="text-sm font-bold text-red-400">-{fmt(expense.amount)}</span>
      <button onClick={() => onDelete(expense.id)}
        className="text-gray-700 hover:text-red-400 transition opacity-0 group-hover:opacity-100 text-xs ml-1">✕</button>
    </div>
  );
}

// ── Modals ────────────────────────────────────────────────────────────────────
function SetBudgetModal({ current, onSave, onClose }) {
  const [amount, setAmount] = useState(current > 0 ? String(current) : "");
  const [saving, setSaving] = useState(false);
  const handleSave = async () => {
    const n = parseFloat(amount);
    if (!isNaN(n) && n >= 0) {
      setSaving(true);
      await onSave(n);
      onClose();
    }
  };
  return (
    <Modal title="Set monthly budget" onClose={onClose}>
      <p className="text-xs text-gray-500 mb-4">
        Set a spending limit for this month. This is separate from your bank balance.
      </p>
      <Field label="Monthly budget ($)" type="number" value={amount} onChange={setAmount} />
      <PrimaryBtn onClick={handleSave} disabled={saving} className="w-full mt-1">
        {saving ? "Saving…" : "Save budget"}
      </PrimaryBtn>
    </Modal>
  );
}

function AddExpenseModal({ onSave, onClose }) {
  const [desc, setDesc]     = useState("");
  const [amount, setAmount] = useState("");
  const [cat, setCat]       = useState("food");
  const [date, setDate]     = useState(TODAY);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    const n = parseFloat(amount);
    if (!desc.trim() || isNaN(n) || n <= 0) return;
    setSaving(true);
    await onSave({ description: desc.trim(), amount: n, category: cat, date });
    onClose();
  };

  return (
    <Modal title="Add expense" onClose={onClose}>
      <Field label="Description" value={desc} onChange={setDesc} />
      <Field label="Amount ($)"  type="number" value={amount} onChange={setAmount} />
      <Field label="Date"        type="date"   value={date}   onChange={setDate} />
      <div className="mb-4">
        <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Category</label>
        <div className="grid grid-cols-2 gap-2">
          {CATEGORIES.map((c) => (
            <button key={c.id} onClick={() => setCat(c.id)}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-medium transition
                ${cat === c.id ? "border-indigo-500 bg-indigo-500/10 text-indigo-300" : "border-gray-700 text-gray-400 hover:border-gray-600"}`}>
              {c.icon} {c.label}
            </button>
          ))}
        </div>
      </div>
      <PrimaryBtn onClick={handleSave} disabled={saving} className="w-full mt-1">
        {saving ? "Adding…" : "Add expense"}
      </PrimaryBtn>
    </Modal>
  );
}

function UpdateBankModal({ current, onSave, onClose }) {
  const [amount, setAmount] = useState(String(current));
  const [saving, setSaving] = useState(false);
  const handleSave = async () => {
    const n = parseFloat(amount);
    if (!isNaN(n)) { setSaving(true); await onSave(n); onClose(); }
  };
  return (
    <Modal title="Update balance" onClose={onClose}>
      <Field label="New balance ($)" type="number" value={amount} onChange={setAmount} />
      <PrimaryBtn onClick={handleSave} disabled={saving} className="w-full mt-1">
        {saving ? "Saving…" : "Update"}
      </PrimaryBtn>
    </Modal>
  );
}

function AddBankTxModal({ onSave, onClose }) {
  const [desc, setDesc]     = useState("");
  const [amount, setAmount] = useState("");
  const [type, setType]     = useState("credit");
  const [date, setDate]     = useState(TODAY);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    const n = parseFloat(amount);
    if (!desc.trim() || isNaN(n) || n <= 0) return;
    setSaving(true);
    await onSave({ description: desc.trim(), amount: n, type, date });
    onClose();
  };

  return (
    <Modal title="Add transaction" onClose={onClose}>
      <div className="flex gap-2 mb-4">
        {["credit", "debit"].map((t) => (
          <button key={t} onClick={() => setType(t)}
            className={`flex-1 py-2 rounded-lg text-sm font-semibold border transition capitalize
              ${type === t
                ? t === "credit" ? "bg-green-500/20 border-green-500/50 text-green-300" : "bg-red-500/20 border-red-500/50 text-red-300"
                : "border-gray-700 text-gray-500 hover:text-gray-300"}`}>
            {t === "credit" ? "↑ Money in" : "↓ Money out"}
          </button>
        ))}
      </div>
      <Field label="Description" value={desc} onChange={setDesc} />
      <Field label="Amount ($)"  type="number" value={amount} onChange={setAmount} />
      <Field label="Date"        type="date"   value={date}   onChange={setDate} />
      <PrimaryBtn onClick={handleSave} disabled={saving} className="w-full mt-1">
        {saving ? "Adding…" : "Add transaction"}
      </PrimaryBtn>
    </Modal>
  );
}

// ── Overview tab ──────────────────────────────────────────────────────────────
function OverviewTab({ userId, year, month, setYear, setMonth }) {
  const [expenses, setExpenses] = useState([]);
  const [budget,   setBudgetLocal] = useState(0);
  const [loading,  setLoading]  = useState(true);
  const [modal,    setModal]    = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    const [exps, bud] = await Promise.all([
      fetchExpenses(userId, year, month),
      fetchBudget(userId, year, month),
    ]);
    setExpenses(exps);
    setBudgetLocal(bud);
    setLoading(false);
  }, [userId, year, month]);

  useEffect(() => { load(); }, [load]);

  const spent = expenses.reduce((s, e) => s + e.amount, 0);

  const handleAddExpense = async (expData) => {
    const newExp = await addExpense(userId, expData);
    setExpenses((prev) => [newExp, ...prev]);
  };

  const handleDeleteExpense = async (id) => {
    await deleteExpense(id);
    setExpenses((prev) => prev.filter((e) => e.id !== id));
  };

  const handleSetBudget = async (amount) => {
    await setBudget(userId, year, month, amount);
    setBudgetLocal(amount);
  };

  return (
    <>
      {/* Month navigator */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-black tracking-tight">
          {MONTHS[month]} {year}
        </h2>
        <div className="flex items-center gap-2">
          <button onClick={() => {
              const d = new Date(year, month - 1, 1);
              setYear(d.getFullYear()); setMonth(d.getMonth());
            }}
            className="w-8 h-8 rounded-lg border border-gray-700 text-gray-400 hover:bg-gray-800 transition flex items-center justify-center text-sm">
            ‹
          </button>
          <button onClick={() => {
              const d = new Date(year, month + 1, 1);
              setYear(d.getFullYear()); setMonth(d.getMonth());
            }}
            className="w-8 h-8 rounded-lg border border-gray-700 text-gray-400 hover:bg-gray-800 transition flex items-center justify-center text-sm">
            ›
          </button>
        </div>
      </div>

      {loading ? (
        <div className="text-center text-gray-600 py-20">Loading…</div>
      ) : (
        <div className="space-y-4">
          {/* Stats row */}
          <div className="grid grid-cols-3 gap-4">
            <StatCard label="Total spent"  value={fmt(spent)}           accent="text-red-400" />
            <StatCard label="Budget"       value={budget > 0 ? fmt(budget) : "—"} />
            <StatCard label="Transactions" value={expenses.length} sub="this month" />
          </div>

          {/* Spend bar */}
          {budget > 0 && <SpendBar spent={spent} budget={budget} />}

          {/* Actions */}
          <div className="flex gap-2">
            <button onClick={() => setModal("budget")}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg border border-gray-700 text-sm text-gray-300 hover:bg-gray-800 transition font-medium">
              🎯 {budget > 0 ? "Edit budget" : "Set budget"}
            </button>
            <PrimaryBtn onClick={() => setModal("expense")}>+ Add expense</PrimaryBtn>
          </div>

          {/* Category breakdown */}
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5">
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-4">Spending by category</h3>
            <CategoryBreakdown expenses={expenses} />
          </div>

          {/* Expense list */}
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5">
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Expenses</h3>
            {expenses.length === 0
              ? <p className="text-gray-600 text-sm text-center py-6">No expenses this month.</p>
              : <div className="max-h-80 overflow-y-auto pr-1 -mr-1">
                  {expenses.map((e) => (
                    <ExpenseRow key={e.id} expense={e} onDelete={handleDeleteExpense} />
                  ))}
                </div>
            }
          </div>
        </div>
      )}

      {modal === "budget"  && <SetBudgetModal  current={budget} onSave={handleSetBudget} onClose={() => setModal(null)} />}
      {modal === "expense" && <AddExpenseModal  onSave={handleAddExpense} onClose={() => setModal(null)} />}
    </>
  );
}

// ── Bank tab ──────────────────────────────────────────────────────────────────
function BankTab({ userId }) {
  const [balance,      setBalanceLocal]  = useState(0);
  const [transactions, setTransactions]  = useState([]);
  const [loading,      setLoading]       = useState(true);
  const [modal,        setModal]         = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    const [bal, txs] = await Promise.all([
      fetchBankAccount(userId),
      fetchBankTransactions(userId),
    ]);
    setBalanceLocal(bal);
    setTransactions(txs);
    setLoading(false);
  }, [userId]);

  useEffect(() => { load(); }, [load]);

  const credits = transactions.filter((t) => t.type === "credit").reduce((s, t) => s + t.amount, 0);
  const debits  = transactions.filter((t) => t.type === "debit").reduce((s, t) => s + t.amount, 0);

  const handleUpdateBalance = async (val) => {
    await setBankBalance(userId, val);
    setBalanceLocal(val);
  };

  const handleAddTx = async (txData) => {
    const newTx = await addBankTransaction(userId, txData);
    setTransactions((prev) => [newTx, ...prev]);
    setBalanceLocal((b) => txData.type === "credit" ? b + txData.amount : b - txData.amount);
  };

  const handleDeleteTx = async (tx) => {
    await deleteBankTransaction(userId, tx);
    setTransactions((prev) => prev.filter((t) => t.id !== tx.id));
    setBalanceLocal((b) => tx.type === "credit" ? b - tx.amount : b + tx.amount);
  };

  return (
    <>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-black tracking-tight">Bank Account</h2>
        <div className="flex gap-2">
          <button onClick={() => setModal("balance")}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg border border-gray-700 text-sm text-gray-300 hover:bg-gray-800 transition font-medium">
            ✏️ Update balance
          </button>
          <PrimaryBtn onClick={() => setModal("tx")}>+ Add transaction</PrimaryBtn>
        </div>
      </div>

      {loading ? (
        <div className="text-center text-gray-600 py-20">Loading…</div>
      ) : (
        <>
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-8 mb-4 text-center">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Current balance</p>
            <p className={`text-5xl font-black tracking-tight ${balance >= 0 ? "text-gray-100" : "text-red-400"}`}>
              {fmt(balance)}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 mb-4">
            <StatCard label="Total money in"  value={fmt(credits)} accent="text-green-400" sub="All credited transactions" />
            <StatCard label="Total money out" value={fmt(debits)}  accent="text-red-400"   sub="All debited transactions" />
          </div>

          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5">
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Transaction history</h3>
            {transactions.length === 0
              ? <p className="text-gray-600 text-sm text-center py-6">No transactions yet.</p>
              : <div className="max-h-80 overflow-y-auto pr-1 -mr-1">
                  {transactions.map((tx) => (
                    <div key={tx.id} className="flex items-center gap-3 py-3 border-b border-gray-800 last:border-0 group">
                      <span className={`w-9 h-9 rounded-xl flex items-center justify-center text-sm font-bold
                        ${tx.type === "credit" ? "bg-green-500/20 text-green-300" : "bg-red-500/20 text-red-300"}`}>
                        {tx.type === "credit" ? "↑" : "↓"}
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-gray-200 font-medium truncate">{tx.description}</p>
                        <p className="text-xs text-gray-500">{tx.date}</p>
                      </div>
                      <span className={`text-sm font-bold ${tx.type === "credit" ? "text-green-400" : "text-red-400"}`}>
                        {tx.type === "credit" ? "+" : "-"}{fmt(tx.amount)}
                      </span>
                      <button onClick={() => handleDeleteTx(tx)}
                        className="text-gray-700 hover:text-red-400 transition opacity-0 group-hover:opacity-100 text-xs ml-1">✕</button>
                    </div>
                  ))}
                </div>
            }
          </div>
        </>
      )}

      {modal === "balance" && <UpdateBankModal current={balance} onSave={handleUpdateBalance} onClose={() => setModal(null)} />}
      {modal === "tx"      && <AddBankTxModal  onSave={handleAddTx}                           onClose={() => setModal(null)} />}
    </>
  );
}

// ── Dashboard root ────────────────────────────────────────────────────────────
export default function DashboardPage({ session }) {
  const user   = session.user;
  const name   = user.user_metadata?.full_name ?? user.email.split("@")[0];

  const [year,       setYear]       = useState(now.getFullYear());
  const [month,      setMonth]      = useState(now.getMonth());
  const [tab,        setTab]        = useState("overview");
  const [showLogout, setShowLogout] = useState(false);

  const handleLogout = async () => {
    await signOut();
    // App.jsx listens to onAuthStateChange and will switch to AuthPage automatically
  };

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100 font-sans">

      {/* ── Header ── */}
      <header className="sticky top-0 z-40 flex items-center justify-between px-6 h-16
                         border-b border-gray-800 bg-gray-950/90 backdrop-blur">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-sm font-black">💰</div>
          <span className="font-bold text-sm">BudgetTracker</span>
        </div>

        <div className="flex bg-gray-900 border border-gray-800 rounded-xl p-1 gap-1">
          {TABS.map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`px-4 py-1.5 rounded-lg text-sm font-semibold transition ${
                tab === t.id ? "bg-indigo-600 text-white" : "text-gray-500 hover:text-gray-300"}`}>
              {t.label}
            </button>
          ))}
        </div>

        <div className="relative">
          <button onClick={() => setShowLogout((s) => !s)}
            className="flex items-center gap-2 hover:opacity-80 transition">
            <span className="text-sm text-gray-400 hidden sm:block">
              Hey, <span className="text-gray-200 font-semibold">{name}</span>
            </span>
            <div className="w-8 h-8 rounded-full bg-indigo-600/30 border border-indigo-500/40
                            flex items-center justify-center text-xs font-bold text-indigo-300">
              {name[0].toUpperCase()}
            </div>
          </button>

          {showLogout && (
            <div className="absolute right-0 top-11 w-40 bg-gray-900 border border-gray-700 rounded-xl shadow-2xl overflow-hidden z-50">
              <button onClick={handleLogout}
                className="w-full flex items-center gap-2 px-4 py-3 text-sm text-red-400 hover:bg-gray-800 transition text-left">
                <span>⎋</span> Sign out
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8">
        {tab === "overview"
          ? <OverviewTab
              userId={user.id}
              year={year} month={month}
              setYear={setYear} setMonth={setMonth}
            />
          : <BankTab userId={user.id} />
        }
      </main>
    </div>
  );
}
