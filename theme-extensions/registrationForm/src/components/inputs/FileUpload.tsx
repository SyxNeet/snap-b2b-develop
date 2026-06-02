import React, { useRef, useState } from "react";
import type { AppearanceSettings, QuestionConfig } from "../../types";
import { AttachmentIcon } from "../../icons/AttachmentIcon";
import { CloseIcon } from "../../icons/CloseIcon";
import { getTranslatedText } from "../RegistrationForm";

interface FileUploadProps {
  id: number;
  config?: QuestionConfig;
  error?: string;
  files?: File[];
  onChange?: (files: File[]) => void;
  appearanceSettings?: AppearanceSettings;
  getFontWeightValue?: (weight?: "regular" | "medium" | "bold") => string;
  currentLanguage?: string;
  formId?: string;
}

const FileUpload: React.FC<FileUploadProps> = ({
  id,
  config,
  error: externalErrorMessage,
  files = [],
  onChange,
  appearanceSettings,
  getFontWeightValue,
  currentLanguage,
  formId,
}) => {
  // Translation helper function - aligned with other inputs
  const getTranslatedField = (
    questionId: number,
    fieldType: 'label' | 'description' | 'placeholder' | 'errorMessage' | 'options' | 'maxSizePerFileErrorMessage' | 'totalSizeErrorMessage' | 'clickToUploadMessage',
    currentLang?: string,
    fid?: string
  ): string | string[] => {
    if (!currentLang || currentLang === 'Default') {
      return fieldType === 'options' ? [] : '';
    }

    const fullTranslationData = (window as any).sb2bGlData?.translationData;
    if (!fullTranslationData) {
      return fieldType === 'options' ? [] : '';
    }

    const formTranslationKey = fid ? `${fid}_registration_form` : null;
    const formTranslations = formTranslationKey ? fullTranslationData[formTranslationKey] : null;

    if (!formTranslations || !formTranslations.translations || !formTranslations.translations[currentLang]) {
      return fieldType === 'options' ? [] : '';
    }

    try {
      const languageTranslations = formTranslations.translations[currentLang];
      if (languageTranslations.questions) {
        const questions = languageTranslations.questions;
        const foundQuestion = questions.find((q: any) => q.id === questionId);

        if (foundQuestion && foundQuestion.config) {
          const cfg = foundQuestion.config;

          if (fieldType === 'options' && cfg.options) {
            return cfg.options.map((option: any) => option.value || option);
          }

          const translatedValue = cfg[fieldType];
          if (translatedValue) {
            return translatedValue;
          }
        }
      }

      return fieldType === 'options' ? [] : '';
    } catch (error) {
      console.error('Error getting translated field:', error);
      return fieldType === 'options' ? [] : '';
    }
  };

  const {
    label,
    description,
    required,
    hideLabel,
    allowMultipleFiles,
    accept = "*/*",
  } = config || {};

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [internalError, setInternalError] = useState<string | undefined>(
    undefined,
  );

  const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20MB
  const TOTAL_FILE_SIZE = 50 * 1024 * 1024; // 50MB

  const SUPPORTED_EXTENSIONS = [
    // Images
    "jpg", "jpeg", "png", "gif", "webp", "svg",
    // Video
    "mp4", "mov",
    // Documents
    "pdf", "doc", "docx", "xls", "xlsx", "ppt", "pptx", "txt", "csv", "json",
    // Archives
    "zip","rar",
  ];

  const validateFiles = (newFiles: File[], currentFiles: File[]) => {
    // Check for unsupported file types
    const unsupportedFile = newFiles.find(file => {
      const extension = file.name.split('.').pop()?.toLowerCase();
      return !extension || !SUPPORTED_EXTENSIONS.includes(extension);
    });

    if (unsupportedFile) {
      const unsupportedFileErrorMessage = `File type not supported: ${unsupportedFile.name}. Supported types: Images, Video, Documents, Zip`;
      setInternalError(unsupportedFileErrorMessage);
      return false;
    }

    // Check for duplicates
    const duplicateFile = newFiles.find(newFile => 
      currentFiles.some(existingFile => 
        existingFile.name === newFile.name && 
        existingFile.size === newFile.size && 
        existingFile.lastModified === newFile.lastModified
      )
    );

    if (duplicateFile) {
      setInternalError(`File "${duplicateFile.name}" is already selected.`);
      return false;
    }

    const tooLarge = newFiles.find((file) => file.size > MAX_FILE_SIZE);
    if (tooLarge) {
      const maxSizePerFileErrorMessage = getTranslatedText("A file is too large. Max size is 20MB.", 'formText', 'maxSizePerFileErrorMessage', currentLanguage,formId) as string;
      setInternalError(maxSizePerFileErrorMessage);
      return false;
    }
    const totalSize = [...currentFiles, ...newFiles].reduce((sum, file) => sum + file.size, 0);
    if (totalSize > TOTAL_FILE_SIZE) {
      const totalSizeErrorMessage = getTranslatedText("The total size of the files is too large. Max size is 50MB.", 'formText', 'totalSizeErrorMessage', currentLanguage,formId) as string;
      setInternalError(
        totalSizeErrorMessage
      );
      return false;
    }
    setInternalError(undefined);
    return true;
  };

  const handleFileChange: React.ChangeEventHandler<HTMLInputElement> = (
    event,
  ) => {
    const selectedFiles = Array.from(event.target.files || []);
    if (!validateFiles(selectedFiles, files)) return;
    
    // Append new files to existing files
    const newFileList = [...files, ...selectedFiles];
    onChange?.(newFileList);
    
    // Reset input value to allow selecting the same file again if needed
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleDrop: React.DragEventHandler<HTMLDivElement> = (event) => {
    event.preventDefault();
    const droppedFiles = Array.from(event.dataTransfer.files || []);
    if (!validateFiles(droppedFiles, files)) return;
    
    // Append dropped files to existing files
    const newFileList = [...files, ...droppedFiles];
    onChange?.(newFileList);
  };

  const handleDragOver: React.DragEventHandler<HTMLDivElement> = (event) => {
    event.preventDefault();
  };

  const removeFile = (index: number) => {
    const newFiles = files.filter((_, i) => i !== index);
    onChange?.(newFiles);
  };

  return (
    <div className="sb2b__file-upload-container">
      {!hideLabel && (
        <div className="sb2b__file-upload-label-container">
          <label
            className="sb2b__file-upload-label"
            style={{
              color: appearanceSettings?.labelColor || "#303030",
              fontSize: `${appearanceSettings?.fontSize || 14}px`,
              fontWeight:
                getFontWeightValue?.(
                  appearanceSettings?.fontWeight || "medium",
                ) || "550",
              lineHeight: "normal",
            }}
            htmlFor={String(id)}
          >
            {getTranslatedField(id, 'label', currentLanguage, formId) || label || ""}
          </label>
          {required && <span className="sb2b__file-upload-required">*</span>}
        </div>
      )}

      {description && (
        <p
          className="sb2b__file-upload-description"
          style={{
            fontSize: `${appearanceSettings?.fontSize || 14}px`,
            lineHeight: "normal",
          }}
        >
          {getTranslatedField(id, 'description', currentLanguage, formId) || description}
        </p>
      )}

      <div
        className={`sb2b__file-upload-dropzone ${
          internalError || externalErrorMessage
            ? "sb2b__file-upload-dropzone--error"
            : ""
        }`}
        onClick={() => fileInputRef.current?.click()}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
      >
        {files.length > 0 ? (
          <div className="sb2b__registration-file-upload-list">
            {files.map((file, index) => (
              <div
                key={index}
                className="sb2b__registration-file-upload-file-item"
              >
                <span className="sb2b__registration-file-upload-file-name">
                  {file.name}
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    removeFile(index);
                  }}
                  className="sb2b__registration-file-upload-remove-btn"
                >
                  <CloseIcon className="sb2b__registration-file-upload-remove-icon" />
                </button>
              </div>
            ))}
            {/* Allow clicking to add more files even when some are selected */}
             <div className="sb2b__registration-file-upload-add-more">
                <span className="sb2b__registration-file-upload-click">
                  {getTranslatedText("Click to upload", 'formText', 'clickToUploadMessage', currentLanguage,formId) as string}
                </span>
            </div>
          </div>
        ) : (
          <div className="sb2b__registration-file-upload-content">
            <AttachmentIcon className="sb2b__registration-file-upload-icon" />

            <div className="sb2b__registration-file-upload-text">
              <span className="sb2b__registration-file-upload-click">
                {getTranslatedText("Click to upload", 'formText', 'clickToUploadMessage', currentLanguage,formId) as string}
              </span>
              {/* or drag and drop */}
            </div>
          </div>
        )}
      </div>

      <input
        ref={fileInputRef}
        id={String(id)}
        className="sb2b__file-upload-input"
        name={String(id)}
        type="file"
        multiple={true} // Always allow multiple selection
        accept={accept}
        onChange={handleFileChange}
        required={Boolean(required) && files.length === 0} // Only required if no files are selected
      />

      {/* {files.length > 0 && (
        <div className="sb2b__file-upload-files-container">
          <p className="sb2b__file-upload-files-title">Selected files:</p>
          <div className="sb2b__file-upload-files-list">
            {files.map((file, index) => (
              <div key={index} className="sb2b__file-upload-file-item">
                <span className="sb2b__file-upload-file-name">{file.name}</span>
                <button
                  type="button"
                  onClick={() => removeFile(index)}
                  className="sb2b__file-upload-remove-btn"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        </div>
      )} */}

      {(internalError || externalErrorMessage) && (
        <p className="sb2b__file-upload-error">
          {internalError || (getTranslatedField(id, 'errorMessage', currentLanguage, formId) as string) || externalErrorMessage}
        </p>
      )}
    </div>
  );
};

export default FileUpload;
