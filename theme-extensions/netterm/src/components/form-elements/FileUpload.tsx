import React, { useRef, useState } from "react";
import type { FileUploadProps } from "../../types/form";
import FormLabel from "./components/FormLabel";
import FormDescription from "./components/FormDescription";
import FormErrorMessage from "./components/FormErrorMessage";
import { getFormFieldContainerClassesWithType } from "../../utils/form-utils";
import { getGeneralTranslatedText, getTranslatedText } from "../../utils/translation";
import CloseIcon from "../icon/CloseIcon";
import { AttachmentIcon } from "../icon/AttachmentIcon";

const FileUpload: React.FC<FileUploadProps> = ({
  id,
  label,
  isRequired,
  columnWidth,
  description,
  isHideLabel,
  isAllowMultiple,
  errorMessage: externalErrorMessage,
  files = [],
  onChange,
  accept = "*/*",
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [internalError, setInternalError] = useState<string | undefined>(
    undefined,
  );

  const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20MB
  const TOTAL_FILE_SIZE = 50 * 1024 * 1024; // 50MB

  const translatedLabel = getTranslatedText('label', label || "", id);
  const translatedDescription = getTranslatedText('description', description || "", id);

  const validateFiles = (selectedFiles: File[]): boolean => {
    const tooLarge = selectedFiles.find((file) => file.size > MAX_FILE_SIZE);
    if (tooLarge) {
      setInternalError(getGeneralTranslatedText('maxSizePerFileErrorMessage', 'A file is too large. Max size is 20MB.'));
      return false;
    }
    const totalSize = selectedFiles.reduce((sum, file) => sum + file.size, 0);
    if (totalSize > TOTAL_FILE_SIZE) {
      setInternalError(
        getGeneralTranslatedText('totalSizeErrorMessage', 'The total size of the files is too large. Max size is 50MB.'),
      );
      return false;
    }
    setInternalError(undefined);
    return true;
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(event.target.files || []);
    if (!validateFiles(selectedFiles)) return;
    onChange?.(selectedFiles);
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    const droppedFiles = Array.from(event.dataTransfer.files);
    if (!validateFiles(droppedFiles)) return;
    onChange?.(droppedFiles);
  };

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
  };

  const removeFile = (index: number) => {
    const newFiles = files.filter((_, i) => i !== index);
    onChange?.(newFiles);
  };

  return (
    <div
      className={getFormFieldContainerClassesWithType(
        "file-upload",
        columnWidth,
      )}
    >
      <FormLabel
        label={translatedLabel}
        isRequired={isRequired}
        isHideLabel={isHideLabel}
      />

      <FormDescription description={translatedDescription} />

      <div
        className={`sb2b__netterm-file-upload-dropzone w2-border-2 w2-border-dashed w2-rounded-[8px] w2-p-[12px] w2-text-center w2-cursor-pointer w2-transition-all w2-duration-[200ms] w2-bg-white ${
          internalError || externalErrorMessage
            ? "w2-border-[#8e1f0b] w2-bg-[#fef2f2]"
            : "w2-border-[#d1d5db] hover:w2-border-[#3b82f6] hover:w2-bg-[#f8fafc]"
        }`}
        onClick={() => fileInputRef.current?.click()}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
      >
        {files.length > 0 ? (
          <div className="sb2b__netterm-file-upload-list w2-flex items-center w2-gap-[8px] w2-flex-wrap">
            {files.map((file, index) => (
              <div
                key={index}
                className="sb2b__netterm-file-upload-file-item w2-flex w2-items-center w2-justify-start w2-gap-[2px] w2-bg-[#e3e3e3] w2-px-[8px] w2-py-[2px] w2-rounded-[6px]"
              >
                <span className="sb2b__netterm-file-upload-file-name w2-text-[13px] w2-text-[#303030] w2-leading-[15px] w2-break-all w2-text-start">
                  {file.name}
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    removeFile(index);
                  }}
                  className="sb2b__netterm-file-upload-remove-btn w2-text-[#8a8a8a] hover:w2-text-[#303030] hover:w2-bg-[#d4d4d4] w2-text-[12px] w2-transition-colors w2-p-[4px] w2-rounded-[6px]"
                >
                  <CloseIcon className="w2-w-[12px] w2-h-[12px]" />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="sb2b__netterm-file-upload-content w2-flex w2-flex-col w2-gap-[12px]">
            <AttachmentIcon className="sb2b__netterm-file-upload-icon w2-mx-auto !w2-h-[38px] !w2-w-[38px] w2-text-[#9ca3af] w2-rotate-45" />

            <div className="sb2b__netterm-file-upload-text w2-text-[14px] w2-text-[#6b7280]">
              <span className="sb2b__netterm-file-upload-click w2-font-medium w2-text-[#3b82f6] hover:w2-text-[#2563eb] w2-transition-colors">
                {getGeneralTranslatedText('clickToUploadMessage', 'Click to upload or drag and drop')}
              </span>

            </div>
          </div>
        )}
      </div>

      <input
        className="sb2b__netterm-file-upload-input w2-hidden"
        ref={fileInputRef}
        type="file"
        multiple={isAllowMultiple}
        accept={accept}
        onChange={handleFileChange}
        required={isRequired}
      />

      <FormErrorMessage errorMessage={internalError || externalErrorMessage} />
    </div>
  );
};

export default FileUpload;
