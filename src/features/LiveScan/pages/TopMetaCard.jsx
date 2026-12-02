import { useSelector } from "react-redux";

function TopMetaCard({ tstName, tId, totalCount }) {
  const { list } = useSelector((state) => state.templates);

  console.log("list", list)

  // Normalize: accept an array, or a wrapper like { data: [...] }
  const templates = Array.isArray(list) ? list : Array.isArray(list?.data) ? list.data : [];
  // const templates = list ? list : []
  console.log(templates)
  console.log(tId)

  const templateName = templates.find(
    (template) => Number(template.id) === Number(tId)
  );

  console.log(templateName)

  return (
    <div className="omr-card top-meta-card mb-3">
      <div className="flex flex-wrap items-center justify-between top-meta-text">
        <div className="flex items-center flex-wrap">
          <div>
            <span className="top-meta-label">TEST:</span>
            <span className="top-meta-value" style={{ fontWeight: "700" }}>{tstName}</span>
          </div>
          <span className="top-meta-divider">|</span>
          <div>
            <span className="top-meta-label">Template:</span>
            <span className="top-meta-value">{templateName?.fileName}</span>
          </div>
        </div>
        <div className="mt-2 md:mt-0">
          <span className="top-meta-label">Total Images:</span>
          <span className="total-images-highlight">{totalCount}</span>
        </div>
      </div>
    </div>
  );
}

export default TopMetaCard;