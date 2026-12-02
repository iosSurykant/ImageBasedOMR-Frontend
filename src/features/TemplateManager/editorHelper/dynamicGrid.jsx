const DynamicGrid = ({ width, height, rows, cols, name, radius: radiusFactor = 0.35, bubbleColor = "transparent", borderColor = "#555d6e", selectedBoxId, box }) => {
  const numRows = Number(rows);
  const numCols = Number(cols);
  const gridWidth = Number(width);
  const gridHeight = Number(height);
  const totalBubbles = numRows * numCols;
  if (!numRows || !numCols || totalBubbles <= 0 || !gridWidth || !gridHeight) {
    return null;
  }
  const cellWidth = gridWidth / numCols;
  const cellHeight = gridHeight / numRows;
  const factor = Number(radiusFactor) > 1 ? Number(radiusFactor) / 10 : Number(radiusFactor);
  const bubbleSize = Math.max(
    Math.min(cellWidth, cellHeight) * factor * 2,
    2
  );
  return (
    <div
      className={`relative w-full h-full overflow-visible box-border bg-[rgba(36,96,251,0.22)] select-none ${box.id === selectedBoxId ? "border border-red-600" : "border border-[#2460FB]"}`}
    >
      {/* Field Name */}
      {name && (
        <div className="absolute bottom-full left-[-1px] rounded-[2px] text-[4px] leading-[8px] font-normal text-white bg-[#2460FB] px-[2px] py-[1px] whitespace-nowrap pointer-events-none font-[outfit,sans-serif] z-[9999]">
          {name}
        </div>
      )}

      <svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${gridWidth} ${gridHeight}`}
        preserveAspectRatio="none"
        className="block w-full h-full overflow-hidden pointer-events-none"
      >
        {Array.from({ length: totalBubbles }).map(
          (_, index) => {
            const row = Math.floor(index / numCols);
            const col = index % numCols;
            const centerX =
              col * cellWidth +
              cellWidth / 2;
            const centerY =
              row * cellHeight +
              cellHeight / 2;

            return (
              <rect
                key={index}
                x={centerX - bubbleSize / 2}
                y={centerY - bubbleSize / 2}
                width={bubbleSize}
                height={bubbleSize}
                fill={bubbleColor}
                stroke={borderColor}
                strokeWidth="0.5"
                vectorEffect="non-scaling-stroke"
              />
            );
          }
        )}
      </svg>
    </div>
  );
};

export default DynamicGrid;