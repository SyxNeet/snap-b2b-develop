import { icons as simpleLineIcons } from "@iconify-json/simple-line-icons";
import { Icon } from "@iconify/react";
import { useMemo, useState } from "react";

const simpleIcons = Object.keys(simpleLineIcons.icons).map(
  (name) => `${simpleLineIcons.prefix}:${name}`,
);

interface PolarisIconPickerProps {
  value?: string;
  onChange?: (iconName: string) => void;
  label?: string;
  isOpen?: boolean;
  onClose?: () => void;
}

export default function PolarisIconPicker({
  value,
  onChange,
  label = "Select an Icon",
  isOpen = false,
  onClose,
}: PolarisIconPickerProps) {
  const [query, setQuery] = useState("");

  const filteredIcons = useMemo(() => {
    if (!query.trim()) return simpleIcons;
    return simpleIcons.filter((name) =>
      name.toLowerCase().includes(query.toLowerCase()),
    );
  }, [query]);

  return (
    isOpen && (
      <>
        {/* Overlay */}
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4"
          onClick={onClose}
        >
          {/* Modal */}
          <div
            className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="px-6 py-4 border-b border-gray-200 flex items-start justify-between">
              <div>
                <h2 className="text-xl font-semibold text-gray-900 mb-1">
                  {label}
                </h2>
                <p className="text-sm text-gray-600">
                  Choose an icon for this collection
                </p>
              </div>
              <button
                onClick={onClose}
                className="flex items-center justify-center w-8 h-8 rounded-full hover:bg-gray-100 transition-colors"
              >
                <svg
                  className="w-5 h-5 text-gray-500"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>

            {/* Search Bar */}
            <div className="px-6 py-4 border-b border-gray-200">
              <input
                type="text"
                placeholder="Search..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            {/* Icon Grid */}
            <div className="flex-1 overflow-hidden">
              <div className="h-96 overflow-y-auto p-6">
                <div className="grid grid-cols-6 gap-3">
                  {filteredIcons.map((iconName) => {
                    const isSelected = iconName === value;

                    return (
                      <button
                        key={iconName}
                        onClick={() => {
                          onChange?.(iconName);
                          onClose?.();
                        }}
                        className={`flex flex-col items-center justify-center p-3 rounded-md border transition-colors ${
                          isSelected
                            ? "bg-gray-700 border-gray-700 text-white"
                            : "bg-white border-gray-200 text-gray-700 hover:bg-gray-50"
                        }`}
                      >
                        <Icon
                          icon={iconName}
                          width="24"
                          height="24"
                          className={
                            isSelected ? "text-white" : "text-gray-700"
                          }
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </>
    )
  );
}
