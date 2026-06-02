import { useContext } from "react";
import { JsonViewerContext } from "~/components/admin/json-viewer-dialog";

export const useJsonViewer = () => {
  const { handleViewJson } = useContext(JsonViewerContext);

  return { handleViewJson };
};
