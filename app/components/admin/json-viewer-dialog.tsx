import { Copy } from "lucide-react";
import React, { createContext, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog";
import { Button } from "../ui/button";

interface Props {
  children: React.ReactNode;
}

interface JsonViewerContextType {
  handleViewJson: (json: object, title: string) => void;
}

export const JsonViewerContext = createContext<JsonViewerContextType>({
  handleViewJson: () => {},
});

export default function JsonViewerDialog({ children }: Props) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedJson, setSelectedJson] = useState(null);
  const [dialogTitle, setDialogTitle] = useState("");

  const handleViewJson = (json: object, title: string) => {
    setSelectedJson(json);
    setDialogTitle(title);
    setIsModalOpen(true);
  };

  const handleCopyJson = () => {
    if (selectedJson) {
      navigator.clipboard.writeText(JSON.stringify(selectedJson, null, 2));
      alert("JSON copied to clipboard!");
    }
  };

  return (
    <JsonViewerContext.Provider
      value={{
        handleViewJson,
      }}
    >
      {children}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="max-h-[70vh] overflow-auto">
          <DialogHeader>
            <DialogTitle className="flex justify-start items-center gap-3">
              {dialogTitle}
              <Button
                className="mr-4 flex items-center space-x-2"
                size="sm"
                onClick={handleCopyJson}
              >
                <Copy className="w-4 h-4" />
              </Button>
            </DialogTitle>
          </DialogHeader>
          <div className="p-2 rounded-lg bg-gray-200 overflow-auto">
            <pre className="text-sm">
              {JSON.stringify(selectedJson, null, 2)}
            </pre>
          </div>
        </DialogContent>
      </Dialog>
    </JsonViewerContext.Provider>
  );
}
