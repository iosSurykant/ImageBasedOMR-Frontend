import { useLocation } from "react-router-dom";
import ResultList from "./ResultList";

const ResultTablePage = () => {
  const { state } = useLocation();

  return (
    <ResultList
      tableHeaders={state?.tableHeaders}
      tableData={state?.tableData}
      resultBlob={state?.resultBlob}
      resultUrl={state?.resultUrl}
    />
  );
};

export default ResultTablePage;