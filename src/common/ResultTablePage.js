import React from "react";
import { useLocation } from "react-router-dom";
import ResultList from "./ResultList";

const ResultTablePage = () => {
  const { state } = useLocation();

  return (
    <ResultList
      tableHeaders={state?.tableHeaders}
      tableData={state?.tableData}
      resultBlob={state?.resultBlob}
    />
  );
};

export default ResultTablePage;