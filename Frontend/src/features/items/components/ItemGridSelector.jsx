// Grid Options
const gridOptions = [6, 9];

function ItemGridSelector({ limit, onLimitChange }) {
  return (
    <>
      <div className="item-grid-selector">
        {gridOptions.map((option) => (
          <button
            key={option}
            type="button"
            className={`item-grid-btn ${limit === option ? "active" : ""}`}
            onClick={() => onLimitChange(option)}
            aria-label={`Show ${option} items`}
            aria-pressed={limit === option}
            title={`${option} Cards`}
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 32 32"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.3"
              aria-hidden="true"
            >
              {Array.from({ length: option }, (_, index) => (
                <rect
                  key={index}
                  x={2 + (index % 3) * 10}
                  y={(option === 6 ? 6 : 1) + Math.floor(index / 3) * 10}
                  width="7.5"
                  height="8"
                  rx="2"
                />
              ))}
            </svg>
          </button>
        ))}
      </div>
    </>
  );
}

export default ItemGridSelector;