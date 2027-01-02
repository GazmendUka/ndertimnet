// frontend/src/components/jobrequests/JobRequestForm.jsx

import React, { useEffect, useMemo, useState } from "react";
import { categoryLabel } from "./CategoryPicker";

export default function JobRequestForm({
  mode = "create",
  initialData = null,
  professions = [],
  onSubmit,
  loading = false,
}) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [budget, setBudget] = useState("");
  const [industry, setIndustry] = useState("");
  const [profession, setProfession] = useState("");
  const [categoryMode, setCategoryMode] = useState("");

  const [error, setError] = useState(null);
  const hasPreservedLegacyCategory = mode === "edit" && ["mixed", "unsure"].includes(categoryMode) && categoryMode === initialData?.category_mode;
  const industries = useMemo(() => {
    const byId = new Map();

    professions.forEach((p) => {
      const item = p.industry_detail;
      if (item?.id && !byId.has(item.id)) {
        byId.set(item.id, item);
      }
    });

    return Array.from(byId.values());
  }, [professions]);

  const filteredProfessions = useMemo(() => {
    if (!industry) return [];
    return professions.filter(
      (p) => String(p.industry_detail?.id || "") === String(industry)
    );
  }, [industry, professions]);

  // Prefill on edit
  useEffect(() => {
    if (initialData) {
      setTitle(initialData.title || "");
      setDescription(initialData.description || "");
      setBudget(initialData.budget ?? "");
      setIndustry(String(initialData.industry_detail?.id || initialData.industry || ""));
      setCategoryMode(initialData.category_mode || "");
      setProfession(
        initialData.profession
          ? String(initialData.profession)
          : ""
      );
    }
  }, [initialData]);

  useEffect(() => {
    if (!profession || !professions.length) return;

    const selected = professions.find((p) => String(p.id) === String(profession));
    if (selected?.industry_detail?.id) {
      setIndustry(String(selected.industry_detail.id));
    }
  }, [profession, professions]);

  const handleSubmit = (e) => {
    e.preventDefault();

    if (loading) return;
    setError(null);

    if (!title.trim()) {
      setError("Titulli është i detyrueshëm.");
      return;
    }

    if (!industries.some(item => String(item.id) === industry) && !hasPreservedLegacyCategory) {
      setError("Kategoria kryesore është e detyrueshme.");
      return;
    }

    const payload = {
      title: title.trim(),
      description: description.trim(),
      budget: budget === "" ? null : Number(budget),
      profession: profession ? Number(profession) : null,
      industry: industry ? Number(industry) : null,
      category_mode: categoryMode,
    };

    onSubmit(payload);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
          {error}
        </div>
      )}

      {/* Title */}
      <div>
        <label className="block text-sm font-medium mb-1">
          Titulli
        </label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="premium-input"
          disabled={loading}
        />
      </div>

      {/* Description */}
      <div>
        <label className="block text-sm font-medium mb-1">
          Përshkrimi
        </label>
        <textarea
          rows="4"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="premium-input min-h-[120px]"
          disabled={loading}
        />
      </div>

      {/* Budget */}
      <div>
        <label className="block text-sm font-medium mb-1">
          Buxheti (€)
        </label>
        <input
          type="number"
          value={budget}
          onChange={(e) => setBudget(e.target.value)}
          className="premium-input"
          disabled={loading}
        />
      </div>

      {/* Industry */}
      <div>
        <label className="block text-sm font-medium mb-1">
          Kategoria kryesore
        </label>
        <select
          value={categoryMode || industry}
          onChange={(e) => {
            const value = e.target.value;
            setCategoryMode("");
            setIndustry(value);
            setProfession("");
          }}
          className="premium-input"
          disabled={loading}
        >
          <option value="">Zgjidh kategorinë</option>
          {industries.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
          {hasPreservedLegacyCategory && <option value={categoryMode} disabled>{categoryLabel(categoryMode, industries)} (zgjedhja e mëparshme)</option>}
        </select>
        {hasPreservedLegacyCategory && <p className="mt-2 text-sm text-gray-600">Zgjedhja e mëparshme ruhet nëse nuk e ndryshoni. Mund të zgjidhni një kategori kryesore.</p>}
      </div>

      {/* Profession */}
      {filteredProfessions.length > 1 && <div>
        <label className="block text-sm font-medium mb-1">
          Lloji i punës (opsional)
        </label>
        <select
          value={profession}
          onChange={(e) => setProfession(e.target.value)}
          className="premium-input"
          disabled={loading || !industry}
        >
          <option value="">E gjithë kategoria / nuk jam i sigurt</option>
          {filteredProfessions.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>}

      <button
        type="submit"
        disabled={loading}
        className="premium-btn btn-dark w-full sm:w-auto"
      >
        {loading
          ? "Duke ruajtur..."
          : mode === "edit"
          ? "Përditëso kërkesën"
          : "Krijo kërkesën"}
      </button>
    </form>
  );
}
