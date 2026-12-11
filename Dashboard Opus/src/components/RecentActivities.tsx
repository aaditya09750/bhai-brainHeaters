import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, ChevronsUpDown, ChevronUp, ChevronDown, ListFilter, MoreVertical, Check } from "lucide-react";
import { cn } from "../utils/cn";

type Status = "Delivered" | "In transit" | "Pending" | "Processing";
type Row = {
  id: string;
  category: string;
  weight: number;
  company: string;
  arrival: string;
  arrivalTs: number;
  route: string;
  shipper: string;
  price: number;
  status: Status;
};

const CATEGORIES = ["Electronic", "Building materials", "Furniture", "Textiles", "Food & Beverage", "Automotive", "Pharma"];
const COMPANIES = ["Generic SO.", "Abuilding CO.", "Nordic Home", "FreshLine", "AutoParts GmbH", "MediCore", "Textura"];
const ROUTES = ["London - Prague", "Berlin - Poznan", "Hannover - Warsaw", "Paris - Vienna", "Madrid - Lyon", "Oslo - Hamburg", "Rome - Munich"];
const SHIPPERS = ["DHL", "Amazon", "FedEx", "UPS", "DPD", "GLS"];
const STATUSES: Status[] = ["Delivered", "Delivered", "In transit", "Pending", "Processing"];

function suffix(d: number) {
  if (d > 3 && d < 21) return "th";
  switch (d % 10) {
    case 1: return "st";
    case 2: return "nd";
    case 3: return "rd";
    default: return "th";
  }
}

const ROWS: Row[] = Array.from({ length: 40 }, (_, i) => {
  if (i === 0)
    return { id: "#10986-08-778bg", category: "Electronic", weight: 2600, company: "Generic SO.", arrival: "6th July, 2023", arrivalTs: 6, route: "London - Prague", shipper: "DHL", price: 5678, status: "Delivered" };
  if (i === 1)
    return { id: "#10568-12-873fwg", category: "Building materials", weight: 6568, company: "Abuilding CO.", arrival: "2nd July, 2023", arrivalTs: 2, route: "Berlin - Poznan", shipper: "Amazon", price: 12500, status: "Delivered" };
  const day = ((i * 7) % 28) + 1;
  const hex = ((i * 2654435761) >>> 0).toString(36).slice(0, 3);
  return {
    id: `#${10000 + ((i * 377) % 9000)}-${String((i % 12) + 1).padStart(2, "0")}-${100 + ((i * 53) % 900)}${hex}`,
    category: CATEGORIES[i % CATEGORIES.length],
    weight: 400 + ((i * 1733) % 9200),
    company: COMPANIES[(i * 3) % COMPANIES.length],
    arrival: `${day}${suffix(day)} July, 2023`,
    arrivalTs: day,
    route: ROUTES[(i * 5) % ROUTES.length],
    shipper: SHIPPERS[i % SHIPPERS.length],
    price: 900 + ((i * 4217) % 18000),
    status: STATUSES[(i * 7) % STATUSES.length],
  };
});

const FILTERS = ["All", "Delivered", "In transit", "Pending", "Processing"] as const;
type Filter = (typeof FILTERS)[number];
type SortKey = "id" | "category" | "weight" | "company" | "arrivalTs" | "route" | "shipper" | "price" | "status";

const COLUMNS: { key: SortKey; label: string }[] = [
  { key: "id", label: "Order ID" },
  { key: "category", label: "Category" },
  { key: "weight", label: "Weight" },
  { key: "company", label: "Company" },
  { key: "arrivalTs", label: "Arrival time" },
  { key: "route", label: "Route" },
  { key: "shipper", label: "Shipper" },
  { key: "price", label: "Price" },
  { key: "status", label: "Status" },
];

const STATUS_STYLE: Record<Status, string> = {
  Delivered: "bg-[#1d3324] text-[#6fd08c]",
  "In transit": "bg-[#33361a] text-lime",
  Pending: "bg-[#3a2419] text-accent",
  Processing: "bg-[#262a33] text-[#8fb2ef]",
};

const PAGE = 10;

export function RecentActivities() {
  const [filter, setFilter] = useState<Filter>("All");
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 } | null>(null);
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const rows = useMemo(() => {
    let r = filter === "All" ? ROWS : ROWS.filter((x) => x.status === filter);
    if (sort) {
      r = [...r].sort((a, b) => {
        const av = a[sort.key];
        const bv = b[sort.key];
        return (av > bv ? 1 : av < bv ? -1 : 0) * sort.dir;
      });
    }
    return r;
  }, [filter, sort]);

  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const current = rows.slice(page * PAGE, page * PAGE + PAGE);
  const allSelected = current.length > 0 && current.every((r) => selected.has(r.id));

  const toggleSort = (key: SortKey) => {
    setSort((s) => (s?.key === key ? (s.dir === 1 ? { key, dir: -1 } : null) : { key, dir: 1 }));
  };
  const toggle = (id: string) =>
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const toggleAll = () =>
    setSelected((s) => {
      const n = new Set(s);
      current.forEach((r) => (allSelected ? n.delete(r.id) : n.add(r.id)));
      return n;
    });

  return (
    <section aria-labelledby="recent-title">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2">
          <h2 id="recent-title" className="shrink-0 text-[14px] font-semibold text-white">
            Recent Activities
          </h2>
          <div className="scroll-thin -mx-1 flex min-w-0 max-w-full items-center gap-0.5 overflow-x-auto px-1">
            {FILTERS.map((f) => (
              <button
                key={f}
                onClick={() => {
                  setFilter(f);
                  setPage(0);
                }}
                className={cn(
                  "flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] transition-all duration-300 lg:px-2.5 lg:py-1",
                  filter === f ? "border-[#3a3a3a] bg-[#0f0f0f] text-white" : "border-transparent text-muted hover:text-white"
                )}
              >
                {filter === f && <span className="h-1.5 w-1.5 rounded-full bg-accent" />}
                {f}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 text-[12px] text-soft lg:justify-end">
          <div className="flex items-center gap-2">
            <label className="flex items-center gap-1.5 lg:hidden">
              <span className="sr-only">Sort orders</span>
              <select
                aria-label="Sort orders"
                value={sort ? `${sort.key}:${sort.dir}` : ""}
                onChange={(e) => {
                  const val = e.target.value;
                  if (!val) setSort(null);
                  else {
                    const [key, dir] = val.split(":") as [SortKey, "1" | "-1"];
                    setSort({ key, dir: Number(dir) as 1 | -1 });
                  }
                }}
                className="h-9 rounded-full border border-line bg-panel px-3 text-[12px] text-soft outline-none focus:border-accent/50"
              >
                <option value="">Sort: Default</option>
                <option value="arrivalTs:-1">Arrival: Newest</option>
                <option value="arrivalTs:1">Arrival: Oldest</option>
                <option value="price:-1">Price: High to Low</option>
                <option value="price:1">Price: Low to High</option>
                <option value="weight:-1">Weight: Heaviest</option>
                <option value="status:1">Status: A-Z</option>
              </select>
            </label>
            <button className="flex h-9 items-center gap-1.5 rounded-full px-2.5 transition-colors hover:bg-white/[0.04] hover:text-white lg:h-auto lg:px-2 lg:py-1">
              <ListFilter className="h-4 w-4" strokeWidth={1.7} />
              Customize
            </button>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={toggleAll}
              className="rounded-full border border-line px-2.5 py-1 text-[11px] text-soft transition-colors hover:border-[#3d3d3d] hover:text-white lg:hidden"
            >
              {allSelected ? "Clear page" : "Select page"}
            </button>
            <span className="tabular-nums text-muted">
              {rows.length === 0 ? 0 : page * PAGE + 1}-{Math.min(rows.length, (page + 1) * PAGE)} of {rows.length}
            </span>
            <div className="flex items-center gap-1">
              <button
                aria-label="Previous page"
                disabled={page === 0}
                onClick={() => setPage((p) => p - 1)}
                className="grid h-9 w-9 place-items-center rounded-full text-white transition-colors hover:bg-white/[0.06] disabled:text-[#4a4a4a] disabled:hover:bg-transparent lg:h-7 lg:w-7"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                aria-label="Next page"
                disabled={page >= pages - 1}
                onClick={() => setPage((p) => p + 1)}
                className="grid h-9 w-9 place-items-center rounded-full text-white transition-colors hover:bg-white/[0.06] disabled:text-[#4a4a4a] disabled:hover:bg-transparent lg:h-7 lg:w-7"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile & Tablet Card Grid */}
      <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2 lg:hidden">
        {current.map((r, i) => {
          const isSel = selected.has(r.id);
          return (
            <article
              key={r.id}
              style={{ animationDelay: `${i * 30}ms` }}
              className={cn(
                "cell-in rounded-[18px] border p-4 transition-colors",
                isSel ? "border-accent/40 bg-accent/[0.06]" : "border-line/60 bg-panel"
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 items-center gap-3">
                  <Checkbox checked={isSel} onChange={() => toggle(r.id)} label={`Select ${r.id}`} />
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-semibold text-white">{r.id}</p>
                    <p className="truncate text-[11px] text-muted">{r.category}</p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <span className={cn("inline-block rounded-full px-2.5 py-1 text-[10px] font-semibold", STATUS_STYLE[r.status])}>
                    {r.status}
                  </span>
                  <button
                    aria-label={`Actions for ${r.id}`}
                    className="grid h-9 w-9 place-items-center rounded-full text-soft transition-colors hover:bg-white/[0.06] hover:text-white"
                  >
                    <MoreVertical className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2.5 border-t border-line/50 pt-3 text-[12px]">
                <div className="min-w-0">
                  <dt className="text-[10px] text-muted">Route</dt>
                  <dd className="mt-0.5 truncate text-soft">{r.route}</dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-[10px] text-muted">Arrival time</dt>
                  <dd className="mt-0.5 truncate text-soft">{r.arrival}</dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-[10px] text-muted">Company</dt>
                  <dd className="mt-0.5 truncate text-soft">{r.company}</dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-[10px] text-muted">Shipper</dt>
                  <dd className="mt-0.5 truncate text-soft">{r.shipper}</dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-[10px] text-muted">Weight</dt>
                  <dd className="mt-0.5 tabular-nums text-soft">{r.weight.toLocaleString("en-US")} t</dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-[10px] text-muted">Price</dt>
                  <dd className="mt-0.5 font-semibold tabular-nums text-white">${r.price.toLocaleString("en-US")}</dd>
                </div>
              </dl>
            </article>
          );
        })}
        {current.length === 0 && (
          <p className="col-span-full py-10 text-center text-sm text-muted">
            No shipments match this filter.
          </p>
        )}
      </div>

      {/* Desktop Data Table */}
      <div className="scroll-thin mt-3 hidden overflow-x-auto lg:block">
        <table className="w-full border-separate border-spacing-0 text-left">
          <thead>
            <tr className="text-[11px] text-soft">
              <th className="w-10 rounded-l-2xl bg-panel-2 py-3 pl-4">
                <Checkbox checked={allSelected} onChange={toggleAll} label="Select all rows" />
              </th>
              {COLUMNS.map((c) => (
                <th key={c.key} className="whitespace-nowrap bg-panel-2 px-2 py-3 font-medium xl:px-3">
                  <button
                    onClick={() => toggleSort(c.key)}
                    className={cn(
                      "flex items-center gap-1 transition-colors hover:text-white",
                      sort?.key === c.key && "text-white"
                    )}
                  >
                    {c.label}
                    {sort?.key === c.key ? (
                      sort.dir === 1 ? <ChevronUp className="h-3 w-3 text-accent" /> : <ChevronDown className="h-3 w-3 text-accent" />
                    ) : (
                      <ChevronsUpDown className="h-3 w-3 opacity-60" />
                    )}
                  </button>
                </th>
              ))}
              <th className="w-10 rounded-r-2xl bg-panel-2" />
            </tr>
          </thead>
          <tbody className="text-[12px]">
            {current.map((r, i) => {
              const isSel = selected.has(r.id);
              return (
                <tr
                  key={r.id}
                  style={{ animationDelay: `${i * 30}ms` }}
                  className={cn(
                    "cell-in group transition-colors",
                    isSel ? "bg-accent/[0.06]" : "hover:bg-white/[0.025]"
                  )}
                >
                  <td className="rounded-l-2xl border-b border-line/50 py-3 pl-4">
                    <Checkbox checked={isSel} onChange={() => toggle(r.id)} label={`Select ${r.id}`} />
                  </td>
                  <td className="whitespace-nowrap border-b border-line/50 px-2 py-3 font-medium text-white xl:px-3">{r.id}</td>
                  <td className="border-b border-line/50 px-2 py-3 text-soft xl:px-3">{r.category}</td>
                  <td className="whitespace-nowrap border-b border-line/50 px-2 py-3 tabular-nums text-soft xl:px-3">
                    {r.weight.toLocaleString("en-US")} t
                  </td>
                  <td className="border-b border-line/50 px-2 py-3 text-soft xl:px-3">{r.company}</td>
                  <td className="whitespace-nowrap border-b border-line/50 px-2 py-3 text-soft xl:px-3">{r.arrival}</td>
                  <td className="whitespace-nowrap border-b border-line/50 px-2 py-3 text-soft xl:px-3">{r.route}</td>
                  <td className="whitespace-nowrap border-b border-line/50 px-2 py-3 text-soft xl:px-3">{r.shipper}</td>
                  <td className="whitespace-nowrap border-b border-line/50 px-2 py-3 tabular-nums text-soft xl:px-3">
                    ${r.price.toLocaleString("en-US")}
                  </td>
                  <td className="whitespace-nowrap border-b border-line/50 px-2 py-3 xl:px-3">
                    <span className={cn("inline-block rounded-full px-2.5 py-1 text-[10px] font-semibold", STATUS_STYLE[r.status])}>
                      {r.status}
                    </span>
                  </td>
                  <td className="rounded-r-2xl border-b border-line/50 pr-3 text-right">
                    <button
                      aria-label={`Actions for ${r.id}`}
                      className="grid h-7 w-7 place-items-center rounded-full text-soft transition-colors hover:bg-white/[0.06] hover:text-white"
                    >
                      <MoreVertical className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              );
            })}
            {current.length === 0 && (
              <tr>
                <td colSpan={11} className="py-10 text-center text-muted">
                  No shipments match this filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function Checkbox({ checked, onChange, label }: { checked: boolean; onChange: () => void; label: string }) {
  return (
    <button
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className={cn(
        "relative grid h-4 w-4 shrink-0 place-items-center rounded-[5px] border transition-all duration-200 before:absolute before:-inset-2.5",
        checked ? "border-accent bg-accent text-[#1a1a1a]" : "border-[#4a4a4a] hover:border-soft"
      )}
    >
      {checked && <Check className="h-3 w-3" strokeWidth={3} />}
    </button>
  );
}
