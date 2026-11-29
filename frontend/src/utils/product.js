export const features = (p) => (p.spec ? p.spec.split(" · ").filter(Boolean) : []);

export const describe = (p) => {
  const catLabel = p.category && p.category !== "None" ? p.category.toLowerCase() : "hardware";
  const featList = features(p);
  const featText = featList.length > 0 ? featList.join(", ").toLowerCase() : "reliable performance";
  return (
    `The ${p.name} from ${p.brand} is a reliable choice in our ${catLabel} range. ` +
    `It offers ${featText}, backed by CSZ’s genuine-parts guarantee and 12 months of warranty.`
  );
};
