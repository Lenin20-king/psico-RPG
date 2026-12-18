// Patrón declarativo: { className, items: [{ variant: "rect" | "circle", width, height, radius }] }
const renderItem = ({ variant = "rect", width = "100%", height = "16px", radius = "8px", className = "", items }) => {
  if (items) {
    return `<div class="${className}">${items.map(renderItem).join("")}</div>`;
  }
  const style =
    variant === "circle"
      ? `width:${width};height:${width};border-radius:50%`
      : `width:${width};height:${height};border-radius:${radius}`;
  return `<div class="sk ${className}" style="${style}" aria-hidden="true"></div>`;
};

const Skeleton = ({ className = "", items = [] } = {}) =>
  `<div class="sk-container ${className}" aria-busy="true">${items.map(renderItem).join("")}</div>`;

const PageSkeleton = () =>
  Skeleton({
    className: "page-sk",
    items: [
      { variant: "rect", width: "100%", height: "130px", radius: "16px" },
      { variant: "rect", width: "45%", height: "22px", radius: "8px" },
      { variant: "rect", width: "100%", height: "86px", radius: "14px" },
      { variant: "rect", width: "100%", height: "86px", radius: "14px" },
    ],
  });

export { Skeleton, PageSkeleton };
