import { useEffect, useRef, useState } from "react";

export const CollectionSelect = ({
  collections,
  selectedCollection,
  onSelect,
  onSearch,
  placeholder = "Select collection",
  searchPlaceholder = "Search collection",
  allCollectionsLabel = "All Products",
  showAll = true,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [inputValue, setInputValue] = useState("");
  const dropdownRef = useRef(null);

  const selectedItem = collections.find((c) => c.id === selectedCollection);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (isOpen) {
        onSearch(inputValue);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [inputValue, onSearch, isOpen]);

  return (
    <div
      className="sb2b__quick-order-form-collection-select sb2b__tw-relative"
      ref={dropdownRef}
    >
      <div
        className="sb2b__collection-select-trigger sb2b--text sb2b__tw-font-[450] sb2b__tw-relative sb2b__tw-bg-white sb2b__tw-border sb2b__tw-border-solid sb2b__tw-border-[#C2C2C2] sb2b__tw-rounded-[8px] sb2b__tw-px-[16px] sb2b__tw-py-[8.5px] sb2b__tw-cursor-pointer sb2b__tw-flex sb2b__tw-justify-between sb2b__tw-items-center"
        onClick={() => setIsOpen(!isOpen)}
      >
        <span className="sb2b__tw-text-ellipsis sb2b__tw-overflow-hidden sb2b__tw-whitespace-nowrap">
          {selectedItem ? selectedItem.title : (showAll ? allCollectionsLabel : placeholder)}
        </span>
        <span className="sb2b__btn-select-arrow" style={{ 
            backgroundImage: `url("data:image/svg+xml,%3csvg width='16' height='16' viewBox='0 0 16 16' fill='none' xmlns='http://www.w3.org/2000/svg'%3e%3cpath d='M13.3345 5H2.66785L8.0012 11L13.3345 5Z' fill='%234A4A4A'/%3e%3c/svg%3e")`,
            width: '16px',
            height: '16px',
            backgroundRepeat: 'no-repeat',
            backgroundPosition: 'center',
            display: 'inline-block'
        }}></span>
      </div>

      {isOpen && (
        <div className="sb2b__collection-select-dropdown sb2b__tw-absolute sb2b__tw-top-[100%] sb2b__tw-left-0 sb2b__tw-w-full sb2b__tw-bg-white sb2b__tw-border sb2b__tw-border-solid sb2b__tw-border-[#C2C2C2] sb2b__tw-rounded-[8px] sb2b__tw-mt-[4px] sb2b__tw-z-50 sb2b__tw-shadow-md sb2b__tw-overflow-hidden">
          
            <div className="sb2b__collection-select-search sb2b__tw-p-[8px] sb2b__tw-border-b sb2b__tw-border-solid sb2b__tw-border-[#E3E3E3]">
              <input
                type="text"
                className="sb2b__input-search sb2b--text sb2b__tw-w-full sb2b__tw-px-[8px] sb2b__tw-py-[6px] sb2b__tw-border sb2b__tw-border-solid sb2b__tw-border-[#E3E3E3] sb2b__tw-rounded-[4px] sb2b__tw-outline-none"
                placeholder={searchPlaceholder}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onClick={(e) => e.stopPropagation()}
                autoFocus
              />
            </div>
          
          <ul className="sb2b__collection-select-list sb2b__tw-list-none sb2b__tw-m-0 !sb2b__tw-p-0 sb2b__tw-max-h-[200px] sb2b__tw-overflow-y-auto">
            {showAll && (
              <li
                className={`sb2b__collection-select-item sb2b--text sb2b__tw-px-[16px] sb2b__tw-py-[8px] sb2b__tw-cursor-pointer hover:sb2b__tw-bg-[#F3F3F3] ${!selectedCollection ? "sb2b__tw-bg-[#E0F0FF]" : ""}`}
                onClick={() => {
                  onSelect("");
                  setIsOpen(false);
                }}
              >
                {allCollectionsLabel}
              </li>
            )}
            {collections.map((item) => (
              <li
                key={item.id}
                className={`sb2b__collection-select-item sb2b--text sb2b__tw-px-[16px] sb2b__tw-py-[8px] sb2b__tw-cursor-pointer hover:sb2b__tw-bg-[#F3F3F3] ${selectedCollection === item.id ? "sb2b__tw-bg-[#E0F0FF]" : ""}`}
                onClick={() => {
                  onSelect(item.id);
                  setIsOpen(false);
                }}
              >
                {item.title}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};
