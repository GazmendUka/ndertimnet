export default function jobCategory(job) {
  if (job?.industry_detail?.name) {
    const detail = job.profession_detail?.name;
    return detail && detail !== job.industry_detail.name ? `${job.industry_detail.name} / ${detail}` : job.industry_detail.name;
  }
  if (job?.category_mode === "mixed") return "Punime të ndryshme";
  if (job?.category_mode === "unsure") return "Nuk jam i sigurt";
  const p = job?.profession_detail;
  return p?.industry_detail?.name ? `${p.industry_detail.name} / ${p.name}` : p?.name || "Pa kategori";
}
